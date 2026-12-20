import * as T from '../assets/vendor/three.module.js';
import { createTrout } from './trout.js';

const { clamp, lerp, smoothstep } = T.MathUtils;
const chargeTime = 1.25;
const swingTime = .16;
const retrieveSpeed = 5.8;
const fishingRadius = 2.1;
const segments = 20;
const defaultBaitDepth = .34;
const minimumBaitDepth = .20;
const baitDepthStep = .25;
const baitDepthSpeed = 1.45;
const baitClearance = .18;
const hookWindow = 2;
const runDuration = 1.65;
const restDuration = 2.25;
const lowerTime = .95;
const swimAwayTime = 1.1;
const swimAwayDistance = 3.1;

function createRod(arm) {
 const rod = new T.Group();
 rod.position.set(0, -.57, .06);
 arm.add(rod);
 const graphite = new T.MeshStandardMaterial({ color: '#26474b', roughness: .8 });
 const cork = new T.MeshStandardMaterial({ color: '#bd9667', roughness: .9 });
 const metal = new T.MeshStandardMaterial({ color: '#8caaa8', roughness: .65 });
 function part(geometry, material, x, y, z, parent = rod) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
 }
 part(new T.CylinderGeometry(.046, .054, .47, 10), cork, 0, .04, 0);
 part(new T.CylinderGeometry(.009, .035, 1.94, 8), graphite, 0, 1.23, 0);
 const reel = part(new T.CylinderGeometry(.085, .105, .16, 10), graphite, 0, .23, .12);
 reel.rotation.x = Math.PI / 2;
 const handle = new T.Group();
 handle.position.set(.08, .23, .12);
 rod.add(handle);
 part(new T.BoxGeometry(.035, .105, .025), metal, 0, .043, 0, handle);
 part(new T.SphereGeometry(.032, 8, 6), graphite, .024, .096, 0, handle);
 return { rod, handle };
}

export function createFishing(scene, world, groundHeight, water, population, onCatch = () => {}, dinghy = null, onCue) {
 const { bothy, fisherman, arms } = world;
 const spotX = bothy.minX - 4.7, spotZ = bothy.maxZ + 4;
 const arm = arms[1];
 const { rod, handle } = createRod(arm);
 const rodTip = new T.Vector3(), origin = new T.Vector3(), landing = new T.Vector3();
 const splash = new T.Vector3(), hookedAt = new T.Vector3();
 const releaseStart = new T.Vector3(), releasePoint = new T.Vector3();
 const releaseRotation = new T.Euler();
 const trout = createTrout(scene);
 const fishingCentre = new T.Vector3();
 const facing = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
 const releaseDirection = new T.Vector3();
 let fromBoat = false, castBlocked = false;

 function openWater(x, z, depth = .5) {
  const { deck } = world;
  return groundHeight(x, z) < -depth
   && !(x >= deck.minX - .3 && x <= deck.maxX + .3 && Math.abs(z - deck.z) <= deck.width / 2 + .3);
 }

 function clearWaterPath(x, z, endX, endZ) {
  const steps = Math.max(1, Math.ceil(Math.hypot(endX - x, endZ - z)));
  for (let i = 0; i <= steps; i++) {
   if (!openWater(lerp(x, endX, i / steps), lerp(z, endZ, i / steps))) return false;
  }
  return true;
 }

 const markerGeometry = new T.RingGeometry(.34, .43, 32).rotateX(-Math.PI / 2);
 const markerVertices = markerGeometry.attributes.position;
 for (let i = 0; i < markerVertices.count; i++) {
  const x = spotX + markerVertices.getX(i), z = spotZ + markerVertices.getZ(i);
  markerVertices.setXYZ(i, x, groundHeight(x, z) + .025, z);
 }
 const marker = new T.Mesh(markerGeometry, new T.MeshBasicMaterial({
  color: '#e9d5a7', transparent: true, opacity: .8, depthWrite: false,
 }));
 marker.name = 'Bank fishing spot';
 scene.add(marker);

 const float = new T.Group();
 float.name = 'Fishing float';
 const lower = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshStandardMaterial({ color: '#f5e5c5' }));
 lower.scale.set(.14, .20, .14);
 const cap = new T.Mesh(new T.CylinderGeometry(.085, .13, .16, 12), new T.MeshStandardMaterial({ color: '#c34431' }));
 cap.position.y = .19;
 float.add(lower, cap);
 scene.add(float);

 const lineMesh = new T.BufferGeometry();
 const linePoints = new T.BufferAttribute(new Float32Array((segments + 1) * 3), 3);
 linePoints.setUsage(T.DynamicDrawUsage);
 lineMesh.setAttribute('position', linePoints);
 const line = new T.Line(lineMesh, new T.LineBasicMaterial({ color: '#354f50', transparent: true, opacity: .78 }));
 line.frustumCulled = false;
 scene.add(line);

 const bait = new T.Group();
 bait.name = 'Submerged bait';
 const worm = new T.CatmullRomCurve3([
  new T.Vector3(0, .07, 0), new T.Vector3(-.045, .02, 0),
  new T.Vector3(-.012, -.045, 0), new T.Vector3(.062, -.044, .018),
 ]);
 const hookBait = new T.Mesh(new T.TubeGeometry(worm, 8, .019, 5), new T.MeshBasicMaterial({ color: '#e6af87' }));
 const leader = new T.Line(
  new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 1, 0)]),
  new T.LineBasicMaterial({ color: '#a3b4a9', transparent: true, opacity: .65 }),
 );
 bait.add(hookBait, leader);
 scene.add(bait);

 const ripple = new T.Mesh(
  new T.RingGeometry(.88, 1, 32).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: '#edf4da', transparent: true, depthWrite: false }),
 );
 ripple.name = 'Fishing ripple';
 scene.add(ripple);
 let state = 'walking', age = 0, power = 0, aimYaw = Math.PI / 2, castYaw = aimYaw;
 let flightTime = 0, rippleAge = Infinity, reeling = false;
 let hookedFish = null;
 let tension = 0, stamina = 0, escapeReason = '';
 let swimPhase = 0;
 let targetBaitDepth = defaultBaitDepth, currentBaitDepth = defaultBaitDepth;
 let baitLimit = 0, baitMoving = false, hookedBaitDepth = defaultBaitDepth;

 function changeState(next) {
  state = next;
  age = 0;
 }

 function canFish() {
  if (dinghy && dinghy.state !== 'ashore') return dinghy.state === 'aboard' && dinghy.anchored;
  const { x, y, z } = fisherman.position;
  return Math.hypot(x - spotX, z - spotZ) <= fishingRadius && Math.abs(y - groundHeight(x, z)) < .08;
 }

 function enter() {
  if (state !== 'walking' || !canFish()) return false;
  fromBoat = Boolean(dinghy?.anchored);
  castBlocked = false;
  aimYaw = fromBoat ? dinghy.heading + Math.PI / 2 : Math.PI / 2;
  if (fromBoat) {
   fishingCentre.copy(world.boat.position);
   // Prefer a bearing with clear water ahead, without limiting subsequent aim.
   for (let i = 0; i < 8; i++) {
    const angle = aimYaw + i * Math.PI / 4;
    if (clearWaterPath(fishingCentre.x, fishingCentre.z, fishingCentre.x - Math.sin(angle) * 12, fishingCentre.z - Math.cos(angle) * 12)) {
     aimYaw = angle;
     break;
    }
   }
  } else fisherman.rotation.y = -Math.PI / 2;
  marker.visible = false;
  handle.rotation.x = 0;
  rod.rotation.z = 0;
  rod.visible = float.visible = line.visible = true;
  changeState('ready');
  return true;
 }

 function leave() {
  population.setBait(null);
  if (hookedFish) {
   population.recover(hookedFish, 'Returned to the loch when the rod was stowed');
   hookedFish = null;
  } else if (population.claim) population.recover(population.claim, 'Bait withdrawn');
  if (state !== 'walking') arm.rotation.x = 0;
  fromBoat = false;
  castBlocked = false;
  marker.visible = true;
  rod.visible = float.visible = line.visible = ripple.visible = bait.visible = false;
  trout.model.visible = false;
  rippleAge = Infinity;
  reeling = false;
  escapeReason = '';
  changeState('walking');
 }

 function isPulling() {
  return stamina > 0 && age % (runDuration + restDuration) < runDuration;
 }

 function canAdjustBait() {
  return bait.visible && !reeling && (state === 'floating' || state === 'investigating');
 }

 function adjustBaitDepth(direction) {
  if (!canAdjustBait() || !direction) return false;
  const selected = Math.min(targetBaitDepth, baitLimit);
  const next = clamp(selected + Math.sign(direction) * baitDepthStep, minimumBaitDepth, baitLimit);
  if (next === selected) return false;
  targetBaitDepth = next;
  loseBait();
  return true;
 }

 function press() {
  if (state === 'ready' || state === 'landed' || state === 'released' || state === 'escaped') {
   castBlocked = false;
   float.visible = line.visible = true;
   trout.model.visible = false;
   escapeReason = '';
   changeState('charging');
   return true;
  }
  if (state === 'bite') {
   const fish = population.claim;
   if (!population.hook(fish)) return false;
   hookedFish = fish;
   hookedAt.copy(fish.position);
   float.position.copy(hookedAt);
   hookedBaitDepth = water.renderedHeight(hookedAt.x, hookedAt.z) - hookedAt.y;
   float.visible = false;
   tension = .5;
   stamina = 1;
   changeState('fighting');
   return true;
  }
  if (state === 'investigating') loseBait();
  if (state === 'floating' || state === 'fighting') {
   reeling = true;
   if (bait.visible) population.setBait(bait.position, true);
   return true;
  }
  return false;
 }

 function release() {
  reeling = false;
  if (state !== 'charging') return;
  power = clamp(age / chargeTime, 0, 1);
  castYaw = aimYaw;
  changeState('swing');
 }

 function releaseCatch() {
  if (state !== 'landed') return false;
  const { model } = trout;
  releaseStart.copy(model.position);
  releaseRotation.copy(model.rotation);
  if (fromBoat) {
   // Lower the fish beside the hull, then let it swim away along the cast bearing.
   releaseDirection.set(-Math.sin(castYaw), 0, -Math.cos(castYaw));
   releasePoint.copy(fisherman.position).addScaledVector(releaseDirection, 3.2);
   releasePoint.y = 0;
  } else {
   // Use the shallow shelf beside the rod and keep the splash clear of the fisherman.
   const x = spotX - 5.5;
   const z = model.position.z + (x - model.position.x) * Math.cos(aimYaw) / Math.sin(aimYaw) - 2.1;
   releasePoint.set(x, 0, z);
  }
  line.visible = ripple.visible = false;
  rippleAge = Infinity;
  changeState('releasing');
  return true;
 }

 function cancelPress() {
  reeling = false;
  if (state === 'charging') changeState('ready');
 }

 function startFlight() {
  origin.copy(rodTip);
  const distance = lerp(9.5, 23, power);
  landing.set(origin.x - Math.sin(castYaw) * distance, 0, origin.z - Math.cos(castYaw) * distance);
  if (fromBoat && !clearWaterPath(fishingCentre.x, fishingCentre.z, landing.x, landing.z)) {
   castBlocked = true;
   changeState('ready');
   return;
  }
  landing.y = water.surfaceHeight(landing.x, landing.z) + .09;
  targetBaitDepth = currentBaitDepth = defaultBaitDepth;
  flightTime = lerp(.92, 1.55, power);
  changeState('airborne');
  onCue?.('cast', origin, lerp(.66, 1, power));
 }

 function startRipple(position, impact = 0) {
  splash.copy(position);
  rippleAge = 0;
  if (impact && onCue) {
   splash.y = water.surfaceHeight(splash.x, splash.z);
   onCue('splash', splash, impact);
  }
 }

 function loseBait() {
  population.setBait(bait.visible ? bait.position : null, true);
  if (state !== 'investigating') return;
  trout.model.visible = false;
  rippleAge = Infinity;
  changeState('floating');
 }

 function displayResident(fish) {
  const { model } = trout;
  model.position.lerpVectors(fish.previous, fish.position, population.interpolation);
  model.rotation.set(0, fish.yaw, 0);
  model.scale.setScalar(fish.lengthCm / 100 * 1.6);
  model.visible = true;
 }

 function finishEncounter(next, reason = '') {
  reeling = false;
  escapeReason = reason;
  float.visible = ripple.visible = false;
  trout.model.visible = line.visible = next === 'landed';
  population.setBait(null);
  if (next === 'escaped') {
   population.recover(hookedFish ?? population.claim, reason);
   hookedFish = null;
  }
  rippleAge = Infinity;
  changeState(next);
 }

 function retrieveFloat(dt) {
  const dx = rodTip.x - float.position.x, dz = rodTip.z - float.position.z;
  const distance = Math.hypot(dx, dz);
  const travel = reeling ? Math.min(distance, retrieveSpeed * dt) : 0;
  if (travel > 0) {
   float.position.x += dx * travel / distance;
   float.position.z += dz * travel / distance;
  }
  const { x, z } = float.position;
  const surface = Math.max(water.surfaceHeight(x, z) + .09, groundHeight(x, z) + .11);
  const remaining = distance - travel;
  float.position.y = lerp(surface, rodTip.y - .42, 1 - smoothstep(remaining, .25, 2.7));
  return remaining;
 }

 function updateFight(dt) {
  if (stamina === 0) {
   if (retrieveFloat(dt) <= .25) {
    finishEncounter('landed');
    const { lengthCm, weightKg } = hookedFish;
    onCatch({
     species: 'Brown trout',
     location: fromBoat ? `Loch · ${Math.round(Math.abs(hookedAt.x))} m ${hookedAt.x < 0 ? 'W' : 'E'}, ${Math.round(Math.abs(hookedAt.z))} m ${hookedAt.z < 0 ? 'N' : 'S'}` : 'Bothy bank',
     ...(fromBoat ? { position: { x: hookedAt.x, z: hookedAt.z } } : {}),
     lengthCm,
     weightKg,
     landedAt: new Date().toISOString(),
    });
   }
   return;
  }

  const pulling = isPulling();
  const tensionRate = pulling ? .46 : .13;
  const slackRate = pulling ? .1 : .4;
  tension = clamp(tension + dt * (reeling ? tensionRate : -slackRate), 0, 1);
  if (tension === 1 || tension === 0) {
   finishEncounter('escaped', tension === 1 ? 'The line snapped.' : 'The line went slack.');
   return;
  }
  if (reeling && !pulling) stamina = Math.max(0, stamina - .30 * dt);

  const towardBank = (1 - stamina) * .62;
  const thrash = Math.sin(age * 7) * (pulling ? .65 : .22);
  const x = lerp(hookedAt.x, rodTip.x, towardBank) + Math.cos(castYaw) * thrash;
  const z = lerp(hookedAt.z, rodTip.z, towardBank) - Math.sin(castYaw) * thrash;
  float.position.set(x, water.surfaceHeight(x, z) + .06, z);
  if (pulling && rippleAge >= .52 && age >= (hookedBaitDepth - .6) * .5) startRipple(float.position, .53);
 }

 function updateRelease() {
  const { model } = trout;
  const entryYaw = -Math.PI + Math.atan2(releasePoint.z - releaseStart.z, releaseStart.x - releasePoint.x);
  if (age < lowerTime) {
   const reach = smoothstep(age, 0, lowerTime);
   const x = lerp(releaseStart.x, releasePoint.x, reach);
   const z = lerp(releaseStart.z, releasePoint.z, reach);
   const y = lerp(releaseStart.y, water.surfaceHeight(x, z) + .08, (age / lowerTime) ** 1.6);
   model.position.set(x, y, z);
   model.rotation.set(
    lerp(releaseRotation.x, 0, reach),
    lerp(releaseRotation.y, entryYaw, reach),
    lerp(releaseRotation.z, -.08, reach),
   );
   return;
  }

  if (rippleAge === Infinity) startRipple(releasePoint, .92);
  const progress = clamp((age - lowerTime) / swimAwayTime, 0, 1);
  const dive = smoothstep(progress, .24, 1);
  const swimX = fromBoat ? releaseDirection.x * swimAwayDistance : -swimAwayDistance;
  const swimZ = fromBoat ? releaseDirection.z * swimAwayDistance : -swimAwayDistance * Math.cos(aimYaw) / Math.sin(aimYaw) - .85;
  const x = releasePoint.x + progress * swimX;
  const z = releasePoint.z + progress * swimZ;
  model.position.set(x, water.surfaceHeight(x, z) + .08 - dive * .55, z);
  population.trackHooked(hookedFish, model.position);
  model.rotation.y = lerp(entryYaw, -Math.PI + Math.atan2(swimZ, -swimX), progress);
  model.rotation.z = -.08 - dive * .27;
  if (progress === 1) {
   population.recover(hookedFish, 'Released and recovering');
   hookedFish = null;
   model.visible = false;
   changeState('released');
  }
 }

 function updateTrout(dt) {
  const { model, swim } = trout;
  if (!model.visible) return;
  const pulling = state === 'fighting' && isPulling();
  const tired = stamina === 0;
  const watchingBait = state === 'investigating' || state === 'bite';
  const releasing = state === 'releasing';
  let effort = watchingBait ? .48 : pulling ? 1 : tired ? .24 : .52;
  if (releasing) effort = lerp(.24, .8, smoothstep(age, .55, lowerTime));
  swimPhase += lerp(6, 15, effort) * dt;
  swim(swimPhase, effort);

  if (releasing) {
   updateRelease();
   return;
  }

  const blend = 1 - Math.exp(-dt * 12);
  if (watchingBait) return;

  if (state === 'landed') {
   const sway = Math.sin(age * 7) * .05 * Math.exp(-age);
   model.position.x = lerp(model.position.x, rodTip.x, blend);
   model.position.y = lerp(model.position.y, rodTip.y - .64, blend);
   model.position.z = lerp(model.position.z, rodTip.z + sway, blend);
   model.rotation.y = lerp(model.rotation.y, castYaw - Math.PI + sway, blend);
   model.rotation.z = lerp(model.rotation.z, .94 + sway, blend);
   model.rotation.x = lerp(model.rotation.x, -.15, blend);
   return;
  }

  const { x, y, z } = float.position;
  const surface = water.renderedHeight(x, z);
  const bed = groundHeight(x, z);
  const rise = smoothstep(age, 0, .85 + .38 * hookedBaitDepth);
  const breach = pulling ? Math.max(0, Math.sin(age * 7)) ** 3 * rise : 0;
  const swimHeight = Math.max(bed + .14, surface - lerp(hookedBaitDepth, .16, rise) + breach * .50);
  model.position.set(x, tired ? Math.max(y - .18, swimHeight) : swimHeight, z);
  population.trackHooked(hookedFish, model.position);
  model.rotation.y = lerp(model.rotation.y, castYaw + (tired ? -Math.PI / 2 : Math.cos(age * 7) * .64), blend);
  model.rotation.z = lerp(model.rotation.z, tired ? .68 : breach * .38, blend);
  model.rotation.x = lerp(model.rotation.x, Math.sin(swimPhase) * .27 * effort, blend);
 }

 function updateBait(dt) {
  const { x, y, z } = float.position;
  const surface = water.renderedHeight(x, z);
  const depth = surface - groundHeight(x, z);
  const belowFloat = Math.max(minimumBaitDepth, surface - y + .04);
  if (depth < .65 || y >= surface + .35) return;
  baitLimit = depth - baitClearance;
  const target = Math.min(targetBaitDepth, baitLimit);
  currentBaitDepth = Math.min(baitLimit, currentBaitDepth + clamp(target - currentBaitDepth, -baitDepthSpeed * dt, baitDepthSpeed * dt));
  baitMoving = Math.abs(target - currentBaitDepth) > .001;
  bait.position.set(x, surface - Math.min(baitLimit, Math.max(belowFloat, currentBaitDepth)), z);
  leader.scale.y = y - bait.position.y;
  bait.visible = true;
 }

 function updateFloat(dt) {
  if (state === 'airborne') {
   const progress = Math.min(1, age / flightTime);
   float.position.lerpVectors(origin, landing, progress);
   float.position.y += 4 * lerp(1.7, 3.4, power) * progress * (1 - progress);
   if (progress === 1) {
    changeState('floating');
    population.disturb(landing, lerp(.19, .29, power), 13);
    startRipple(landing, lerp(.62, .88, power));
   }
  }
  if (state === 'floating' || state === 'investigating') {
   const remaining = retrieveFloat(dt);
   if (reeling && remaining <= .25) {
    reeling = false;
    population.setBait(null);
    changeState('ready');
   } else {
    updateBait(dt);
    population.setBait(bait.visible ? bait.position : null, reeling || baitMoving);
    if (reeling || !bait.visible || baitMoving) {
     if (population.claim) population.recover(population.claim, 'Bait moved before the strike');
     loseBait();
    } else if (population.claim) {
     displayResident(population.claim);
     changeState('bite');
     startRipple(float.position, .77);
    } else if (population.visitor) {
     displayResident(population.visitor);
     if (state !== 'investigating') changeState('investigating');
    } else if (state === 'investigating') {
     trout.model.visible = false;
     changeState('floating');
    }
   }
  }
  if (state === 'bite') {
   if (age >= hookWindow) {
    finishEncounter('escaped', 'Missed the bite.');
   } else if (age > 0) {
    const { x, z } = float.position;
    float.position.y = water.surfaceHeight(x, z) - .26 + Math.cos(age * 24) * .22;
    updateBait(dt);
    if (rippleAge >= .4) startRipple(float.position);
   }
  }
  if (state === 'fighting') updateFight(dt);
  if (state === 'ready' || state === 'charging' || state === 'swing') {
   float.position.copy(rodTip);
   float.position.y -= .42;
  }
 }

 function update(dt, yaw) {
  if (state === 'walking') return;
  age += dt;
  if (state === 'ready' || state === 'charging') aimYaw = yaw;
  if (fromBoat) {
   // Preserve hull pitch and roll while the seated fisherman turns to aim.
   facing.setFromAxisAngle(up, aimYaw - Math.PI - dinghy.heading);
   fisherman.quaternion.copy(world.boat.quaternion).multiply(facing);
  } else fisherman.rotation.y = aimYaw - Math.PI;
  const charge = state === 'charging' ? Math.min(1, age / chargeTime) : 0;
  const throwing = state === 'swing' || state === 'airborne';
  const fighting = state === 'fighting';
  const presenting = state === 'landed';
  const lowering = state === 'releasing' && age < lowerTime;
  const armAngle = throwing || lowering ? -1.08 : lerp(fighting ? -.95 : -.67, .32, charge);
  const rodRestAngle = fighting ? lerp(.33, .96, tension) : reeling || presenting ? 1 : .72;
  const rodAngle = throwing ? 1.21 : lowering ? 1.28 : lerp(rodRestAngle, -.88, charge);
  const blend = 1 - Math.exp(-dt * (throwing ? 25 : 13));
  arm.rotation.x = lerp(arm.rotation.x, armAngle, blend);
  rod.rotation.x = lerp(rod.rotation.x, rodAngle - arm.rotation.x, blend);
  rod.rotation.z = lerp(rod.rotation.z, presenting ? .17 : 0, blend);
  if (reeling) handle.rotation.x += dt * 15;
  rodTip.set(0, 2.20, 0);
  rod.localToWorld(rodTip);

  if (state === 'swing' && age >= swingTime) startFlight();
  bait.visible = false;
  updateFloat(dt);
  updateTrout(dt);
  const lineEnd = state === 'fighting' || state === 'landed' ? trout.model.position : float.position;
  const restingFloat = state === 'floating' || state === 'investigating';
  const sag = state === 'fighting' ? lerp(.65, .04, tension) : restingFloat && !reeling ? .5 : .12;
  for (let i = 0; i <= segments; i++) {
   const p = i / segments;
   linePoints.setXYZ(i,
    lerp(rodTip.x, lineEnd.x, p),
    lerp(rodTip.y, lineEnd.y, p) - sag * 4 * p * (1 - p),
    lerp(rodTip.z, lineEnd.z, p),
   );
  }
  linePoints.needsUpdate = true;

  rippleAge += dt;
  ripple.visible = rippleAge < 1;
  if (ripple.visible) {
   ripple.position.set(splash.x, water.surfaceHeight(splash.x, splash.z) + .075, splash.z);
   let radius = lerp(.2, 1.45, rippleAge);
   if (state === 'bite') radius = lerp(.45, 2.15, rippleAge / .4);
   if (state === 'investigating') radius = lerp(.2, .85, rippleAge);
   ripple.scale.set(radius, 1, radius);
   ripple.material.opacity = .8 * (1 - rippleAge);
  }
 }

 leave();
 return {
  get state() { return state; },
  get residentOnLine() { return hookedFish ?? (trout.model.visible ? population.visitor : null); },
  get baitPosition() { return bait.visible ? bait.position : null; },
  get fromBoat() { return fromBoat; },
  get aimYaw() { return aimYaw; },
  get castYaw() { return castYaw; },
  get underwaterSubject() {
   if (state === 'fighting') {
    const { x, z } = trout.model.position;
    if (water.renderedHeight(x, z) - groundHeight(x, z) >= .65) return trout.model.position;
   }
   return bait.visible ? bait.position : null;
  },
  get castBlocked() { return castBlocked; },
  get active() { return state !== 'walking'; },
  get charge() { return state === 'charging' ? Math.min(1, age / chargeTime) : 0; },
  get hookTimeLeft() { return state === 'bite' ? 1 - age / hookWindow : 0; },
  get pulling() { return state === 'fighting' && isPulling(); },
  get tension() { return tension; },
  get stamina() { return stamina; },
  get escapeReason() { return escapeReason; },
  get reeling() { return reeling; },
  get canAdjustBait() { return canAdjustBait(); },
  get canRaiseBait() { return targetBaitDepth > minimumBaitDepth; },
  get canLowerBait() { return targetBaitDepth < baitLimit; },
  get baitDepth() {
   const { x, y, z } = bait.position;
   return water.renderedHeight(x, z) - y;
  },
  adjustBaitDepth, canFish, enter, leave, press, release, releaseCatch, cancelPress, update,
 };
}
