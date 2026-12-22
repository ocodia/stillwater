import { MathUtils, Vector3 } from '../assets/vendor/three.module.js';
import { createFishHabitat, fishClearance } from './fish-habitat.js';
import { random } from './random.js';

const { clamp, lerp, smoothstep } = MathUtils;
const step = .125;
const biteReach = .21;
const stockSize = 440;

export function createTroutPopulation(groundHeight, water, { seed = 1729, count = stockSize, habitat = createFishHabitat(groundHeight, water) } = {}) {
 const rng = random(seed);
 const fish = [];
 const disturbances = [];
 const events = [];
 const desired = new Vector3(), candidate = new Vector3();
 let bait = null, claim = null, visitor = null, surfaceRise = null;
 let accumulator = 0, time = 0, daylight = .55, clarity = .9;

 function firstPosition(cell, depth) {
  const x = cell.x + (rng() - .5) * 8, z = cell.z + (rng() - .5) * 8;
  const point = habitat.bed(x, z) < -.76 ? new Vector3(x, 0, z) : new Vector3(cell.x, 0, cell.z);
  point.y = Math.max(habitat.bed(point.x, point.z) + fishClearance, water.renderedHeight(point.x, point.z) - depth);
  return point;
 }

 // Stratify the stock by basin and favour the margins without making every trout a shoreline fish.
 const shelf = habitat.cells.filter(cell => cell.depth < 10);
 const offshore = habitat.cells.filter(cell => cell.depth >= 10);
 for (let region = 0; region < 6; region++) {
  const inRegion = cell => Number(cell.x >= 0) + 2 * (cell.z < -155 ? 0 : cell.z < 170 ? 1 : 2) === region;
  const near = shelf.filter(inRegion), deep = offshore.filter(inRegion);
  const all = habitat.cells.filter(inRegion);
  for (let slot = region; slot < count && all.length; slot += 6) {
   const lengthCm = Math.round(23 + 31 * rng() ** 1.3);
   const preferShelf = rng() < lerp(.82, .50, (lengthCm - 23) / 31);
   const pool = preferShelf && near.length ? near : deep.length ? deep : all;
   const cell = pool[Math.floor(rng() * pool.length)];
   const preferredDepth = preferShelf ? .38 + rng() * 2.6 : 2.8 + rng() * 10;
   const position = firstPosition(cell, preferredDepth);
   fish.push({
    id: fish.length + 1, species: 'brown-trout', lengthCm, weightKg: Math.round(86 * (lengthCm / 42) ** 3) / 100,
    position, previous: position.clone(), lastWater: position.clone(),
    yaw: rng() * Math.PI * 2, speed: 0, cell, home: cell, previousCell: null, goal: cell,
    preferredDepth, appetite: .23 + rng() * .69, caution: .17 + rng() * .57,
    stress: 0, state: 'cruising', reason: 'Exploring its home water', explanation: '',
    nextCheck: rng(), decideAt: rng() * 1.8, inspectFor: 0, ignoreUntil: 0,
   });
  }
 }

 function reasonFor(trout, reason, record = false) {
  trout.reason = reason;
  if (!record || trout.explanation === reason) return;
  trout.explanation = reason;
  events.push({ time, id: trout.id, reason });
  if (events.length > 24) events.shift();
 }

 function change(trout, state, reason, duration = 0, record = false) {
  trout.state = state;
  trout.decideAt = time + duration;
  reasonFor(trout, reason, record);
 }

 function foodAt(cell) {
  return Math.min(cell.capacity, cell.food + (time - cell.fedAt) * .0035);
 }

 function chooseGoal(trout) {
  const cell = habitat.cellAt(trout.position.x, trout.position.z);
  if (cell?.neighbours.length) trout.cell = cell;
  const current = trout.cell;
  let best = -Infinity;
  for (const next of current.neighbours) {
   const homeDistance = Math.hypot(next.x - trout.home.x, next.z - trout.home.z);
   const depthCost = Math.max(0, trout.preferredDepth - next.depth + .25) * .12;
   const heading = Math.atan2(current.z - next.z, next.x - current.x);
   const continuity = Math.cos(heading - trout.yaw) * .27;
   const score = rng() * .78 + foodAt(next) * trout.appetite + next.cover * (.17 + .3 * trout.stress)
    + continuity - homeDistance * .008 - depthCost - (next === trout.previousCell ? .36 : 0);
   if (score > best) {
    best = score;
    trout.goal = next;
   }
  }
  trout.previousCell = current;
 }

 function move(trout, point, targetSpeed) {
  const position = trout.position;
  const dx = point.x - position.x, dy = point.y - position.y, dz = point.z - position.z;
  const distance = Math.hypot(dx, dy, dz);
  const speed = lerp(trout.speed, targetSpeed, .32);
  const travel = Math.min(speed * step, distance);
  if (travel <= .001) {
   trout.speed = 0;
   return true;
  }

  const fraction = travel / distance;
  const x = position.x + dx * fraction, z = position.z + dz * fraction;
  const floor = habitat.bed(x, z) + fishClearance;
  const ceiling = water.renderedHeight(x, z) - .09;
  if (floor > ceiling) {
   trout.speed = 0;
   return false;
  }
  position.set(x, clamp(position.y + dy * fraction, floor, ceiling), z);
  if (Math.hypot(dx, dz) > .025) {
   const yaw = Math.atan2(-dz, dx);
   trout.yaw += Math.atan2(Math.sin(yaw - trout.yaw), Math.cos(yaw - trout.yaw)) * .46;
  }
  trout.speed = speed;
  trout.lastWater.copy(position);
  return true;
 }

 function disturb(position, strength, radius) {
  disturbances.push({ x: position.x, z: position.z, strength, radius, until: time + 5 });
  if (disturbances.length > 18) disturbances.shift();
 }

 function disturbanceAt(trout) {
  let intensity = 0;
  for (const event of disturbances) {
   const distance = Math.hypot(trout.position.x - event.x, trout.position.z - event.z);
   intensity = Math.max(intensity, event.strength * (1 - smoothstep(distance, 0, event.radius)) * ((event.until - time) / 5));
  }
  return intensity;
 }

 function baitRejection(trout) {
  const sight = (4.4 + 6 * clarity) * (.55 + .45 * daylight);
  if (trout.position.distanceToSquared(bait.position) > sight * sight) return 'Bait outside sensing range';
  if (bait.moving) return 'Passed moving bait';
  if (trout.stress > .28 + (1 - trout.caution) * .27) return 'Wary after nearby disturbance';
  if (time < trout.ignoreUntil || trout.state === 'recovering') return 'Still wary after a previous encounter';
  if (trout.appetite < .32 + trout.caution * .16) return 'Feeding drive too low';
  if (!habitat.clearPath(trout.position, bait.position)) return 'No clear underwater path to bait';
  return null;
 }

 function pass(trout, reason) {
  trout.ignoreUntil = time + 4 + rng() * 8;
  trout.inspectFor = 0;
  chooseGoal(trout);
  change(trout, 'cruising', reason, 0, true);
 }

 function investigate(trout, canBite) {
  const rejection = bait && !claim && canBite() ? baitRejection(trout) : bait ? 'Another fish took the bait' : 'Bait withdrawn';
  if (rejection) {
   pass(trout, rejection);
   return;
  }
  const distance = trout.position.distanceTo(bait.position);
  if (distance > biteReach) {
   // Stop at contact rather than swimming through the hook at high approach speed.
   desired.lerpVectors(trout.position, bait.position, (distance - biteReach + .012) / distance);
   if (!move(trout, desired, .85 + trout.appetite * .70)) pass(trout, 'Approach blocked by shallow water');
   return;
  }
  trout.speed = 0;
  trout.inspectFor += step;
  if (trout.inspectFor < .42 + trout.caution * 1.25) return;
  const confidence = trout.appetite - .52 * trout.stress - .28 * trout.caution;
  if (confidence < .29 + rng() * .17) {
   pass(trout, 'Inspected bait and passed');
   return;
  }
  claim = trout;
  change(trout, 'biting', 'Took bait at contact', 0, true);
 }

 function naturalMovement(trout) {
  const { cell, position } = trout;
  const depth = water.renderedHeight(position.x, position.z) - position.y;
  if (trout.state === 'recovering' && time >= trout.decideAt) {
   change(trout, 'cruising', 'Resumed patrol after recovery');
   chooseGoal(trout);
  }
  if (trout.state === 'holding' && time >= trout.decideAt) {
   chooseGoal(trout);
   change(trout, 'cruising', 'Left cover to forage');
  }
  if (trout.state === 'foraging' && time >= trout.decideAt) {
   const meal = Math.min(.25, foodAt(cell));
   cell.food = foodAt(cell) - meal;
   cell.fedAt = time;
   trout.appetite = Math.max(.05, trout.appetite - meal);
   if (depth < .35 && daylight > .33) {
    surfaceRise = { position: position.clone(), yaw: trout.yaw, lengthCm: trout.lengthCm };
    reasonFor(trout, 'Fed at the surface');
   }
   chooseGoal(trout);
   change(trout, 'cruising', 'Moved on after feeding');
  }
  if (trout.state === 'cruising' && Math.hypot(trout.goal.x - position.x, trout.goal.z - position.z) < .7) {
   trout.cell = trout.goal;
   const food = foodAt(trout.cell);
   if (trout.appetite > .57 && food > .29 && rng() < food * .59) {
    change(trout, 'foraging', 'Feeding on natural food', 2.5 + rng() * 6);
   } else if (trout.cell.cover > .43 && rng() < .27) {
    change(trout, 'holding', 'Holding in cover', 4 + rng() * 13);
   } else chooseGoal(trout);
  }

  const holding = trout.state === 'holding' || trout.state === 'foraging';
  const x = holding ? position.x : trout.goal.x;
  const z = holding ? position.z : trout.goal.z;
  const surface = water.renderedHeight(position.x, position.z);
  const feedingRise = trout.state === 'foraging' && daylight > .43 && trout.cell.cover > .38 && trout.id % 3 === 0;
  const desiredDepth = feedingRise ? .23 : trout.preferredDepth + (1 - daylight) * .85 + trout.stress * 1.3;
  desired.set(x, Math.max(habitat.bed(position.x, position.z) + fishClearance, surface - desiredDepth), z);
  if (!move(trout, desired, holding ? .30 : trout.state === 'recovering' ? .84 : .52 + trout.appetite * .66)) {
   chooseGoal(trout);
   // Rejoin the connected grid from a cast or release position outside a centreline.
   if (trout.goal === trout.cell) trout.goal = trout.home;
  }
 }

 function tick(canBite) {
  time += step;
  visitor = null;
  let nearestVisitor = Infinity;
  while (disturbances.length && disturbances[0].until <= time) disturbances.shift();
  for (const trout of fish) {
   trout.previous.copy(trout.position);
   if (trout.state === 'hooked' || trout.state === 'biting') continue;
   trout.appetite = Math.min(1, trout.appetite + step / 170);
   trout.stress = Math.max(trout.stress - step * .12, disturbanceAt(trout));
   if (trout.state === 'investigating') investigate(trout, canBite);
   else if (bait && !claim && canBite() && time >= trout.nextCheck) {
    trout.nextCheck = time + .55 + rng() * .9;
    const rejection = baitRejection(trout);
    if (!rejection) {
     trout.inspectFor = 0;
     change(trout, 'investigating', 'Detected bait and turned to inspect', 0, true);
    } else if (trout.position.distanceToSquared(bait.position) <= 144) {
     reasonFor(trout, rejection, true);
    }
   }
   if (trout.state === 'investigating') {
    const distance = trout.position.distanceToSquared(bait.position);
    if (distance < nearestVisitor) {
     nearestVisitor = distance;
     visitor = trout;
    }
   } else if (trout.state !== 'biting') naturalMovement(trout);
  }
 }

 function update(dt, conditions, canBite = () => true) {
  accumulator += Math.min(dt, .25);
  const sun = conditions.sunDirection.y;
  const targetLight = .20 + .80 * smoothstep(sun, -.16, .44) * (1 - .36 * conditions.weather.cloudCover);
  daylight = lerp(daylight, targetLight, 1 - Math.exp(-dt / 5));
  clarity = lerp(clarity, conditions.weather.visibility, 1 - Math.exp(-dt / 5));
  while (accumulator >= step) {
   accumulator -= step;
   tick(canBite);
  }
 }

 function setBait(position, moving = false) {
  bait = position ? { position, moving } : null;
 }

 function assessBait(trout) {
  if (!bait) return '';
  if (trout === claim) return 'Took bait at contact';
  if (claim) return 'Another trout took the bait';
  return baitRejection(trout) ?? 'Bait is within reach of its senses';
 }

 function hook(trout) {
  if (claim !== trout || !trout) return false;
  claim = null;
  trout.appetite = Math.max(.1, trout.appetite - .12);
  change(trout, 'hooked', 'Hooked after taking bait', 0, true);
  return true;
 }

 function trackHooked(trout, position) {
  trout.position.copy(position);
  const { x, y, z } = position;
  if (y > habitat.bed(x, z) + fishClearance && y < water.renderedHeight(x, z) - .06) {
   trout.lastWater.copy(position);
  }
 }

 function recover(trout, reason) {
  if (!trout) return;
  if (claim === trout) claim = null;
  if (visitor === trout) visitor = null;
  trout.position.copy(trout.lastWater);
  trout.previous.copy(trout.lastWater);
  trout.stress = Math.max(trout.stress, .65);
  trout.ignoreUntil = time + 16 + rng() * 11;
  chooseGoal(trout);
  change(trout, 'recovering', reason, 5 + rng() * 6, true);
 }

 function readRise() {
  const rise = surfaceRise;
  surfaceRise = null;
  return rise;
 }

 return {
  fish, events, update, setBait, assessBait, disturb, hook, trackHooked, recover, readRise,
  get visitor() { return claim ?? visitor; },
  get claim() { return claim; },
  get interpolation() { return accumulator / step; },
  get habitatCount() { return habitat.cells.length; },
  get time() { return time; },
 };
}
