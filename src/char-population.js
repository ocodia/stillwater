import { MathUtils, Vector3 } from '../assets/vendor/three.module.js';
import { fishClearance } from './fish-habitat.js';
import { random } from './random.js';

const { clamp, lerp, smoothstep } = MathUtils;
const step = .125;
const deepEnough = 17;
const bedClearance = 1.1;
const biteReach = .19;
const basins = [
 { x: -70, z: -220, count: 9, name: 'North basin' },
 { x: 110, z: 50, count: 16, name: 'Off the jetty' },
 { x: -62, z: 45, count: 9, name: 'Central basin' },
 { x: -12, z: 220, count: 10, name: 'South basin' },
];

export function createCharPopulation(habitat, water, seed = 1729) {
 const rng = random(seed ^ 7619);
 const fish = [], events = [];
 const deep = new Map();
 let time = 0, accumulator = 0, daylight = .6, mixing = .28, clarity = .9;
 let bait = null, stillSince = 0, claim = null, visitor = null;

 for (const cell of habitat.cells) {
  if (cell.depth < deepEnough) continue;
  const neighbours = cell.neighbours.filter(next => {
   if (next.depth < deepEnough) return false;
   for (let i = 1; i < 8; i++) {
    if (habitat.bed(lerp(cell.x, next.x, i / 8), lerp(cell.z, next.z, i / 8)) > -deepEnough) return false;
   }
   return true;
  });
  if (neighbours.length) deep.set(cell, new Set(neighbours));
 }

 function availableCircuits(home) {
  const circuits = [];
  const neighbours = deep.get(home);
  for (const second of neighbours) {
   for (const third of deep.get(second)) {
    if (third === home) continue;
    for (const fourth of deep.get(third)) {
     if (fourth === home || fourth === second || !neighbours.has(fourth)) continue;
     circuits.push([home, second, third, fourth]);
    }
   }
  }
  return circuits;
 }

 function profile(x, z, depth) {
  const surfaceTemperature = 13.2 + 3.1 * daylight;
  const temperature = lerp(6.6, surfaceTemperature, Math.exp(-depth / (8 + 2.5 * mixing)));
  const oxygen = 9.6 - (4.4 - 1.6 * mixing) * smoothstep(depth, 16, 36);
  const peak = 11.8 + 5.4 * daylight + 1.8 * Math.sin(x * .024 + z * .018 + time * .006);
  const plankton = Math.exp(-(((depth - peak) / 4.7) ** 2));
  return { temperature, oxygen, plankton };
 }

 function feedingDepth(char, stop) {
  const limit = Math.min(char.depth - 2, stop.depth - bedClearance);
  let best = null, mostFood = .42;
  for (let depth = 11; depth <= limit; depth += .75) {
   const sample = profile(stop.x, stop.z, depth);
   if (sample.temperature > 11 || sample.oxygen < 6.5 || sample.plankton <= mostFood) continue;
   mostFood = sample.plankton;
   best = depth;
  }
  return best;
 }

 function restingDepth(char, stop) {
  return Math.min(char.depth, stop.depth - bedClearance);
 }

 for (const basin of basins) {
  const homes = [...deep.keys()]
   .filter(cell => Math.hypot(cell.x - basin.x, cell.z - basin.z) <= 29)
   .map(availableCircuits).filter(routes => routes.length);
  if (!homes.length) continue;
  for (let i = 0; i < basin.count; i++) {
   const circuits = homes[Math.floor(rng() * homes.length)];
   const route = circuits[Math.floor(rng() * circuits.length)].map(({ x, z, depth }) => ({ x, z, depth, floor: -depth + bedClearance }));
   const depth = 19 + rng() * 7;
   const fraction = rng();
   const x = lerp(route[0].x, route[1].x, fraction), z = lerp(route[0].z, route[1].z, fraction);
   const y = Math.max(habitat.bed(x, z) + bedClearance, -depth);
   const position = new Vector3(x, y, z);
   const lengthCm = 31 + Math.round(rng() * 18);
   fish.push({
    id: fish.length + 1, species: 'arctic-char', basin: basin.name, lengthCm,
    weightKg: Math.round(85 * (lengthCm / 42) ** 3) / 100,
    route, waypoint: 1, depth, feedingDepth: null, pitch: 0, speed: 0,
    yaw: Math.atan2(route[0].z - route[1].z, route[1].x - route[0].x),
    position, previous: position.clone(), lastWater: position.clone(),
    goal: new Vector3(route[1].x, -Math.min(depth, route[1].depth - bedClearance), route[1].z),
    state: 'cruising', reason: 'Following a deep-water circuit', appetite: .44 + rng() * .41,
    swimSpeed: .76 + rng() * .39, until: 0, waryUntil: 0, inspected: 0,
   });
  }
 }

 function change(char, state, reason, record = false) {
  char.state = state;
  char.reason = reason;
  if (record) {
   events.push({ id: char.id, reason });
   if (events.length > 40) events.shift();
  }
 }

 function advanceRoute(char, reason = 'Following a deep-water circuit', record = false) {
  char.waypoint = (char.waypoint + 1) % char.route.length;
  change(char, 'cruising', reason, record);
 }

 function setBait(position, moving) {
  if (!position || !bait || moving) stillSince = time;
  bait = position;
 }

 function baitRejection(char) {
  if (time - stillSince < 1.6) return 'Bait is still settling';
  if (time < char.waryUntil || char.state === 'recovering') return 'Still recovering from a disturbance';
  if (char.position.distanceToSquared(bait) > (6.3 + 4.4 * clarity) ** 2) return 'Bait is outside sensing range';
  if (bait.y > water.renderedHeight(bait.x, bait.z) - 9 || Math.abs(char.position.y - bait.y) > 6.2) {
   return 'Bait is outside its depth band';
  }
  if (char.appetite < .40) return 'Feeding drive too low';
  if (!habitat.clearPath(char.position, bait)) return 'No clear path to bait';
  return '';
 }

 function investigate(char, canBite) {
  let rejection = !bait ? 'Bait withdrawn' : !canBite ? 'Another fish took the bait' : baitRejection(char);
  if (!rejection && time >= char.until) rejection = 'Stopped investigating';
  if (!rejection) {
   const distance = char.position.distanceTo(bait);
   if (distance > biteReach) {
    char.goal.lerpVectors(char.position, bait, (distance - biteReach + .01) / distance);
    move(char, 1.42, fishClearance);
    return;
   }
   char.speed = 0;
   char.inspected += step;
   if (char.inspected < .75) return;
   if (char.appetite >= .47 + rng() * .16) {
    claim = char;
    change(char, 'biting', 'Took the bottom bait at contact', true);
    return;
   }
  }
  char.waryUntil = time + 5 + rng() * 4;
  change(char, 'recovering', rejection || 'Inspected bait and passed', true);
 }

 function hook(char) {
  if (!char || char !== claim) return false;
  claim = null;
  char.appetite = Math.max(.05, char.appetite - .18);
  change(char, 'hooked', 'Hooked after taking bottom bait', true);
  return true;
 }

 function trackHooked(char, position, yaw) {
  char.position.copy(position);
  const { x, y, z } = position;
  if (y >= habitat.bed(x, z) + fishClearance && y < water.renderedHeight(x, z) - .09) {
   char.lastWater.copy(position);
   char.yaw = yaw;
  }
 }

 function recover(char, reason) {
  if (claim === char) claim = null;
  if (visitor === char) visitor = null;
  char.position.copy(char.lastWater);
  char.previous.copy(char.lastWater);
  char.waryUntil = time + 15;
  change(char, 'recovering', reason, true);
 }

 function move(char, speed, clearance = bedClearance) {
  const { position, previous, goal } = char;
  const distance = position.distanceTo(goal);
  if (distance > .001) position.lerp(goal, Math.min(1, speed * step / distance));
  position.y = Math.max(position.y, habitat.bed(position.x, position.z) + clearance);
  char.lastWater.copy(position);
  const dx = position.x - previous.x, dz = position.z - previous.z;
  const horizontal = Math.hypot(dx, dz);
  if (horizontal > .002) {
   const turn = Math.atan2(-dz, dx) - char.yaw;
   char.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * .34;
  }
  const pitch = Math.atan2(position.y - previous.y, Math.max(.08, horizontal));
  char.pitch = lerp(char.pitch, clamp(pitch, -.46, .52), .20);
  char.speed = position.distanceTo(previous) / step;
 }

 function tick(canBite) {
  time += step;
  visitor = null;
  let nearest = Infinity;
  for (const char of fish) {
   const { position, previous, goal } = char;
   previous.copy(position);
   if (char.state === 'hooked' || char.state === 'biting') continue;
   char.appetite = Math.min(1, char.appetite + step / 116);
   const available = !claim && canBite();
   if (char.state === 'cruising' && bait && available && !baitRejection(char)) {
    char.inspected = 0;
    char.until = time + 11;
    change(char, 'investigating', 'Detected settled bottom bait', true);
   }
   if (char.state === 'investigating') {
    investigate(char, available);
    if (char.state === 'investigating') {
     const distance = position.distanceToSquared(bait);
     if (distance < nearest) {
      visitor = char;
      nearest = distance;
     }
    }
    continue;
   }
   let stop = char.route[char.waypoint];
   if (char.state === 'recovering') {
    goal.set(stop.x, -restingDepth(char, stop), stop.z);
    move(char, 1.38, fishClearance);
    if (position.distanceToSquared(goal) < .36) change(char, 'cruising', 'Returned to its deep-water route', true);
    continue;
   }
   if (char.state === 'cruising' && Math.hypot(position.x - stop.x, position.z - stop.z) < .25) {
    char.feedingDepth = char.appetite > .60 ? feedingDepth(char, stop) : null;
    if (char.feedingDepth) change(char, 'rising', 'Rising to a plankton layer', true);
    else advanceRoute(char);
   }
   if (char.state === 'rising' && position.y >= -char.feedingDepth - .22) {
    change(char, 'feeding', 'Feeding in the plankton layer', true);
    char.until = time + 3.2 + rng() * 3.4;
   }
   if (char.state === 'feeding' && time >= char.until) {
    char.appetite = Math.max(.05, char.appetite - .27);
    advanceRoute(char, 'Leaving the feeding layer for deeper water', true);
   }

   stop = char.route[char.waypoint];
   const depth = char.state === 'cruising' ? restingDepth(char, stop) : char.feedingDepth;
   goal.set(stop.x, -depth, stop.z);
   move(char, char.state === 'rising' ? 1.15 : char.swimSpeed);
  }
 }

 return {
  fish, events, setBait, hook, trackHooked, recover,
  assessBait(char) {
   if (!bait) return '';
   if (char === claim) return 'Took the bottom bait at contact';
   return baitRejection(char) || 'Bottom bait is within sensing range';
  },
  profileAt(char) {
   const { x, y, z } = char.position;
   return profile(x, z, water.renderedHeight(x, z) - y);
  },
  update(dt, conditions, canBite = () => true) {
   const blend = 1 - Math.exp(-dt / 14);
   daylight = lerp(daylight, smoothstep(conditions.sunDirection.y, -.12, .6) * (1 - .36 * conditions.weather.cloudCover), blend);
   mixing = lerp(mixing, smoothstep(conditions.weather.wind, .4, 2.6), blend);
   clarity = lerp(clarity, conditions.weather.visibility, blend);
   accumulator += Math.min(dt, .25);
   while (accumulator >= step) {
    accumulator -= step;
    tick(canBite);
   }
  },
  get interpolation() { return accumulator / step; },
  get time() { return time; },
  get claim() { return claim; },
  get visitor() { return claim ?? visitor; },
 };
}
