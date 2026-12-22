import { MathUtils, Vector3 } from '../assets/vendor/three.module.js';
import { fishClearance } from './fish-habitat.js';
import { random } from './random.js';

const { clamp, lerp, smoothstep } = MathUtils;
const step = .125;
const turn = Math.PI * 2;
const detours = [.7, -.7, 1.4, -1.4];
const surfaceClearance = .23;
const biteReach = .19;
const shoalSize = 6;
// Keep the shoals in water deep enough to clear the shelf even at a wave trough.
const shallowestFloor = -.62;

export function createPerchPopulation(groundHeight, water, cover, seed = 1729) {
 const rng = random(seed);
 const traits = random(seed ^ 8591);
 const fish = [], shoals = [], events = [];
 const areas = [...new Set([cover.area, ...cover.margins.map(margin => margin.area)])];
 const localFish = new Map(areas.map(area => [area, []]));
 const rockBounds = cover.rocks.reduce((bounds, rock) => {
  const radius = rock.sx + .24;
  bounds.minX = Math.min(bounds.minX, rock.x - radius);
  bounds.maxX = Math.max(bounds.maxX, rock.x + radius);
  bounds.minZ = Math.min(bounds.minZ, rock.z - radius);
  bounds.maxZ = Math.max(bounds.maxZ, rock.z + radius);
  return bounds;
 }, { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
 let accumulator = 0, time = 0, light = .7, clarity = 1;
 let bait = null, stillSince = 0, visitor = null, claim = null;

 function floorAt(x, z) {
  const bed = groundHeight(x, z) + fishClearance;
  if (x < rockBounds.minX || x > rockBounds.maxX || z < rockBounds.minZ || z > rockBounds.maxZ) return bed;
  let floor = bed;
  for (const rock of cover.rocks) {
   const radius = rock.sx + .24;
   const distanceSquared = (x - rock.x) ** 2 + (z - rock.z) ** 2;
   if (distanceSquared < radius ** 2) {
    const top = rock.y + rock.sy + fishClearance;
    floor = Math.max(floor, lerp(bed, top, 1 - smoothstep(Math.sqrt(distanceSquared), rock.sx * .8, radius)));
   }
  }
  return floor;
 }

 function shoalGoal(perch) {
  const { shoal, phase, goal } = perch;
  const loop = time * .28 + shoal.phase;
  const drift = loop + Math.PI / 2;
  const along = Math.cos(phase) * .85, across = Math.sin(phase) * .59;
  let x = shoal.x + Math.cos(loop) * .78 + Math.cos(drift) * along - Math.sin(drift) * across;
  let z = shoal.z + Math.sin(loop) * 1.02 + Math.sin(drift) * along + Math.cos(drift) * across
   + Math.cos(time * .7 + phase) * .18;
  x += Math.sin(time * .9 + phase) * .19;
  const feeding = perch.state === 'feeding';
  let bed = floorAt(x, z);
  // Slide the orbit out from a shallow reed root or rock crown.
  for (let offset = 0; bed > shallowestFloor && offset < 4; offset++) {
   x += .35 * Math.cos(shoal.offshore ?? Math.PI);
   z += .35 * Math.sin(shoal.offshore ?? Math.PI);
   bed = floorAt(x, z);
  }
  const surface = water.renderedHeight(x, z) - surfaceClearance;
  const depth = perch.depth + .36 * (1 - light) + .11 * Math.sin(time + phase);
  goal.set(x, feeding ? Math.min(surface, bed + .06) : Math.max(bed, surface - depth), z);
 }

 function routeGoal(perch) {
  const { x, z, floor } = perch.route[perch.waypoint];
  const surface = water.renderedHeight(x, z) - surfaceClearance;
  const depth = perch.depth + .42 * (1 - light);
  const height = perch.state === 'feeding' ? Math.min(surface, floor + .19) : Math.max(floor, surface - depth);
  perch.goal.set(x, height, z);
 }

 function addPerch({ area, shoal, route, depth, size, phase, yaw, feedAt }) {
  const lengthCm = route ? 32 + Math.round(size * 8) : 16 + Math.round(size * 8);
  const perch = {
   id: fish.length + 1, species: 'european-perch', area, shoal, route, waypoint: 0, lengthCm,
   weightKg: Math.round(16 * (lengthCm / 22) ** 3) / 100,
   phase, depth, yaw, pitch: 0, speed: 0,
   position: new Vector3(), previous: new Vector3(), goal: new Vector3(), refuge: new Vector3(), lastWater: new Vector3(),
   state: route ? 'foraging' : 'shoaling', feedAt, until: 0, returnAt: 0,
   reason: route ? 'Following its own feeding route' : 'Circling cover with the shoal',
   appetite: .40 + traits() * .49, caution: traits(), nextCheck: 0, inspectFor: 0,
  };
  if (route) routeGoal(perch);
  else shoalGoal(perch);
  perch.position.copy(perch.goal);
  perch.previous.copy(perch.goal);
  perch.lastWater.copy(perch.goal);
  fish.push(perch);
  localFish.get(area).push(perch);
 }

 function prepareRoute(stops) {
  return stops.map(stop => ({ ...stop, floor: floorAt(stop.x, stop.z) }));
 }

 // Seed the bothy fish first so their IDs remain stable.
 let nextRoute = 0;
 for (const [group, site] of cover.sites.entries()) {
  const shoal = { ...site, area: cover.area, phase: rng() * turn };
  shoals.push(shoal);
  const count = shoalSize + (group === 0 ? 1 : 2);
  for (let i = 0; i < count; i++) {
   const size = rng();
   const phase = i / shoalSize * turn + rng() * .24;
   const depth = rng();
   const route = i < shoalSize ? null : prepareRoute(cover.routes[nextRoute++]);
   addPerch({
    area: cover.area, shoal: route ? null : shoal, route, size,
    phase, depth: route ? .91 + depth * .52 : .36 + group * .18 + depth * .36,
    yaw: -shoal.phase - Math.PI / 2, feedAt: 1 + rng() * 14,
   });
  }
 }

 const shoreSeed = random(seed ^ 4799);
 for (const { area, sites, routes } of cover.margins) {
  for (const site of sites) {
   const shoal = { ...site, phase: shoreSeed() * turn };
   shoals.push(shoal);
   for (let i = 0; i < shoalSize; i++) {
    addPerch({
     area, shoal, route: null, size: shoreSeed(), phase: i / shoalSize * turn + shoreSeed() * .24,
     depth: .44 + shoreSeed() * .45, yaw: -shoal.phase - Math.PI / 2, feedAt: 1 + shoreSeed() * 14,
    });
   }
  }
  for (const stops of routes) {
   addPerch({
    area, shoal: null, route: prepareRoute(stops), size: shoreSeed(), phase: shoreSeed() * turn,
    depth: 1.05 + shoreSeed() * .52, yaw: -stops[0].offshore, feedAt: 0,
   });
  }
 }

 function change(perch, state, reason, record = false) {
  perch.state = state;
  perch.reason = reason;
  if (record) {
   events.push({ id: perch.id, reason });
   if (events.length > 40) events.shift();
  }
 }

 function resume(perch, reason) {
  change(perch, perch.route ? 'foraging' : 'regrouping', reason, true);
 }

 function findRefuge(perch, source) {
  const { position, phase } = perch;
  const home = perch.shoal ?? perch.route[perch.waypoint];
  const away = Math.atan2(position.z - source.z, position.x - source.x);
  const spread = Math.cos(phase) * 1.05;
  const distance = 2.6 + rng() * 2.3;
  for (const bearing of [away + spread, away - spread, (home.offshore ?? Math.PI) + spread]) {
   const x = position.x + Math.cos(bearing) * distance;
   const z = position.z + Math.sin(bearing) * distance;
   if (Math.hypot(x - home.x, z - home.z) > 7.5) continue;
   let clear = true;
   for (let i = 1; i <= 8; i++) {
    const sx = lerp(position.x, x, i / 8), sz = lerp(position.z, z, i / 8);
    if (floorAt(sx, sz) > shallowestFloor) {
     clear = false;
     break;
    }
   }
   if (!clear) continue;
   const bed = floorAt(x, z);
   perch.refuge.set(x, Math.min(bed + .28 + rng() * .28, water.renderedHeight(x, z) - surfaceClearance), z);
   return;
  }
  perch.refuge.copy(position);
 }

 function disturb(source, strength, radius) {
  for (const perch of fish) {
   if (perch.state === 'hooked' || perch.state === 'biting') continue;
   const distance = Math.hypot(perch.position.x - source.x, perch.position.z - source.z);
   const alarm = strength * (1 - smoothstep(distance, 0, radius));
   if (alarm < .12 + .04 * Math.sin(perch.phase)) continue;
   perch.returnAt = Math.max(perch.returnAt, time + 3.4 + rng() * 2.7);
   if (perch.state === 'fleeing' && time < perch.until) continue;
   findRefuge(perch, source);
   change(perch, 'fleeing', 'Fled a nearby disturbance', true);
   perch.until = time + 1.7 + rng() * .5;
  }
 }

 function move(perch, speed) {
  const { position, goal } = perch;
  const dx = goal.x - position.x, dy = goal.y - position.y, dz = goal.z - position.z;
  const distance = Math.hypot(dx, dy, dz);
  const fraction = distance > 0 ? Math.min(speed * step / distance, 1) : 0;
  let x = position.x + dx * fraction, z = position.z + dz * fraction;
  let bed = floorAt(x, z);
  if (bed > shallowestFloor) {
   x = position.x;
   z = position.z;
   bed = floorAt(x, z);
   const travel = Math.hypot(dx, dz) * fraction;
   const bearing = Math.atan2(dz, dx);
   for (const offset of detours) {
    const nextX = position.x + Math.cos(bearing + offset) * travel;
    const nextZ = position.z + Math.sin(bearing + offset) * travel;
    const nextBed = floorAt(nextX, nextZ);
    if (nextBed > shallowestFloor) continue;
    x = nextX;
    z = nextZ;
    bed = nextBed;
    break;
   }
  }
  const movedX = x - position.x, movedZ = z - position.z;
  const surface = water.renderedHeight(x, z) - surfaceClearance;
  position.set(x, clamp(position.y + dy * fraction, bed, Math.max(bed, surface)), z);
  perch.speed = position.distanceTo(perch.previous) / step;
  if (Math.hypot(movedX, movedZ) > .006) {
   const yaw = Math.atan2(-movedZ, movedX) - perch.yaw;
   perch.yaw += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * (perch.state === 'fleeing' ? .65 : .34);
   perch.yaw = MathUtils.euclideanModulo(perch.yaw + Math.PI, turn) - Math.PI;
  }
  const pitch = Math.atan2(position.y - perch.previous.y, Math.max(.12, Math.hypot(movedX, movedZ)));
  perch.pitch = lerp(perch.pitch, clamp(pitch, -.54, .4), .45);
  perch.lastWater.copy(position);
 }

 function setBait(position, moving) {
  if (!bait || !position || moving) stillSince = time;
  bait = position;
 }

 function baitRejection(perch) {
  if (time - stillSince < 2.75) return 'Bait is still settling';
  const distance = perch.position.distanceTo(bait);
  if (distance > 3.7 + 2.7 * clarity) return 'Bait is outside sensing range';
  const depth = water.renderedHeight(bait.x, bait.z) - bait.y;
  if (depth < .54 || Math.abs(perch.position.y - bait.y) > .43) return 'Bait is outside its depth band';
  const samples = Math.max(1, Math.ceil(distance / .4));
  for (let i = 1; i <= samples; i++) {
   const fraction = i / samples;
   const x = lerp(perch.position.x, bait.x, fraction), z = lerp(perch.position.z, bait.z, fraction);
   const floor = floorAt(x, z);
   if (floor > shallowestFloor || lerp(perch.position.y, bait.y, fraction) < floor) return 'No clear path to bait';
  }
  return '';
 }

 function investigate(perch, canBite) {
  let rejection = !bait ? 'Bait withdrawn' : !canBite ? 'Another fish took the bait' : baitRejection(perch);
  if (!rejection && time >= perch.until) rejection = 'Stopped investigating';
  if (!rejection) {
   const distance = perch.position.distanceTo(bait);
   if (distance > biteReach) {
    perch.goal.lerpVectors(perch.position, bait, (distance - biteReach + .01) / distance);
    move(perch, 1.16);
    return;
   }
   perch.speed = 0;
   perch.inspectFor += step;
   if (perch.inspectFor < .5 + perch.caution * .62) return;
   if (perch.appetite - .13 * perch.caution > .36 + traits() * .19) {
    claim = perch;
    change(perch, 'biting', 'Took bait at contact', true);
    return;
   }
  }
  perch.nextCheck = time + 4 + traits() * 5;
  resume(perch, rejection || 'Inspected bait and passed');
 }

 function hook(perch) {
  if (!perch || perch !== claim) return false;
  claim = null;
  change(perch, 'hooked', 'Hooked after taking bait', true);
  perch.appetite = Math.max(.05, perch.appetite - .22);
  return true;
 }

 function trackHooked(perch, position, yaw) {
  perch.position.copy(position);
  const { x, y, z } = position;
  if (y >= floorAt(x, z) && y < water.renderedHeight(x, z) - .10) {
   perch.lastWater.copy(position);
   perch.yaw = yaw;
  }
 }

 function recover(perch, reason) {
  if (perch === claim) claim = null;
  if (perch === visitor) visitor = null;
  perch.position.copy(perch.lastWater);
  perch.previous.copy(perch.lastWater);
  perch.refuge.copy(perch.lastWater);
  perch.pitch = 0;
  change(perch, 'hiding', reason, true);
  perch.returnAt = time + 2;
  perch.nextCheck = time + 14 + traits() * 8;
 }

 function forage(perch) {
  const { route, position, goal } = perch;
  if (perch.state === 'feeding' && time >= perch.until) {
   const meal = clamp(perch.appetite - .47, 0, .10);
   perch.appetite -= meal;
   perch.waypoint = (perch.waypoint + 1) % route.length;
   change(perch, 'foraging', 'Moving to the next feeding patch');
  }
  routeGoal(perch);
  if (perch.state === 'foraging' && position.distanceToSquared(goal) < .16) {
   change(perch, 'feeding', 'Searching the bed for food');
   perch.until = time + (1.8 + traits() * 1.8) / light;
   routeGoal(perch);
  }
  move(perch, perch.state === 'feeding' ? .74 : lerp(.80, 1.30, light));
 }

 function tick(canBite) {
  time += step;
  visitor = null;
  let nearest = Infinity;
  for (const perch of fish) perch.previous.copy(perch.position);
  for (const perch of fish) {
   const { position, refuge, shoal, goal } = perch;
   if (perch.state === 'biting' || perch.state === 'hooked') continue;
   perch.appetite = Math.min(1, perch.appetite + step / 145);
   const baitAvailable = !claim && canBite();
   const searching = perch.state === 'shoaling' || perch.state === 'foraging';
   if (searching && time >= perch.nextCheck && bait && baitAvailable && !baitRejection(perch)) {
    perch.nextCheck = time + .7 + traits() * .9;
    if (perch.appetite >= .38 + .13 * perch.caution) {
     change(perch, 'investigating', 'Detected settled bait at its depth', true);
     perch.inspectFor = 0;
     perch.until = time + 8;
    }
   }
   if (perch.state === 'investigating') {
    investigate(perch, baitAvailable);
    if (perch.state === 'investigating') {
     const distance = position.distanceToSquared(bait);
     if (distance < nearest) {
      nearest = distance;
      visitor = perch;
     }
    }
    continue;
   }
   if (perch.state === 'fleeing' && (time >= perch.until || position.distanceToSquared(refuge) < .03)) {
    change(perch, 'hiding', 'Waiting in refuge');
    refuge.copy(position);
   }
   if (perch.state === 'hiding' && time >= perch.returnAt) {
    resume(perch, shoal ? 'Returning to the shoal' : 'Returning to its feeding route');
    perch.feedAt = time + 2 + rng() * 7;
   }
   if (perch.state === 'fleeing' || perch.state === 'hiding') {
    goal.copy(refuge);
    move(perch, 3.35);
    continue;
   }
   if (perch.route) {
    forage(perch);
    continue;
   }

   if (perch.state === 'feeding' && time >= perch.until) {
    change(perch, 'shoaling', 'Circling cover with the shoal');
    perch.appetite = Math.max(.05, perch.appetite - .07);
   }
   if (perch.state === 'shoaling' && time >= perch.feedAt) {
    change(perch, 'feeding', 'Dipping to feed beside cover');
    perch.until = time + .6 + rng() * .65;
    perch.feedAt = time + (8 + rng() * 11) / light;
   }
   shoalGoal(perch);
   if (perch.state === 'regrouping' && (position.distanceToSquared(goal) < .8
    || Math.hypot(position.x - shoal.x, position.z - shoal.z) < 1.25)) {
    change(perch, 'shoaling', 'Rejoined the shoal');
   }
   for (const other of localFish.get(perch.area)) {
    if (other === perch || other.state === 'hooked') continue;
    const dx = perch.previous.x - other.previous.x, dz = perch.previous.z - other.previous.z;
    const distance = Math.hypot(dx, dz);
    if (distance > .01 && distance < .37) {
     goal.x += dx * (.37 / distance - 1) * .75;
     goal.z += dz * (.37 / distance - 1) * .75;
    }
   }
   move(perch, perch.state === 'regrouping' ? 1.35 : perch.state === 'feeding' ? .86 : lerp(.50, .78, light));
  }
 }

 return {
  fish, shoals, areas, events, disturb, setBait, hook, trackHooked, recover,
  assessBait(perch) {
   if (!bait) return '';
   if (perch === claim) return 'Took bait at contact';
   if (claim) return 'Another perch took the bait';
   return baitRejection(perch) || 'Bait is within sensing range';
  },
  update(dt, conditions, canBite = () => true) {
   const sun = smoothstep(conditions.sunDirection.y, -.16, .44);
   const blend = 1 - Math.exp(-dt / 5);
   light = lerp(light, .35 + .65 * sun * (1 - .4 * conditions.weather.cloudCover), blend);
   clarity = lerp(clarity, conditions.weather.visibility, blend);
   accumulator += Math.min(dt, .25);
   while (accumulator >= step) {
    accumulator -= step;
    tick(canBite);
   }
  },
  get interpolation() { return accumulator / step; },
  get time() { return time; },
  get visitor() { return claim ?? visitor; },
  get claim() { return claim; },
 };
}
