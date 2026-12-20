import * as T from '../assets/vendor/three.module.js';
import { createTrout } from './trout.js';

const { clamp, lerp, smoothstep } = T.MathUtils;
const chargeTime = 1.25;
const swingTime = .16;
const retrieveSpeed = 5.8;
const fishingRadius = 2.1;
const segments = 20;
const baitDepth = .34;
const settleTime = .65;
const detectionRange = 10;
const approachSpeed = 4;
const biteReach = .24;
const inspectTime = .55;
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

export function createFishing(scene, world, groundHeight, water, onCatch = () => {}, dinghy = null, onCue) {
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

 const ripple = new T.Mesh(
  new T.RingGeometry(.88, 1, 32).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: '#edf4da', transparent: true, depthWrite: false }),
 );
 ripple.name = 'Fishing ripple';
 scene.add(ripple);
 let state = 'walking', age = 0, power = 0, aimYaw = Math.PI / 2, castYaw = aimYaw;
 let flightTime = 0, rippleAge = Infinity, reeling = false;
 let settledFor = 0, inspectedFor = 0, patrolAngle = 0;
 let tension = 0, stamina = 0, escapeReason = '';
 let lengthCm = 0, swimPhase = 0;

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
  if (state !== 'walking') arm.rotation.x = 0;
  fromBoat = false;
  castBlocked = false;
  marker.visible = true;
  rod.visible = float.visible = line.visible = ripple.visible = false;
  trout.model.visible = false;
  rippleAge = Infinity;
  reeling = false;
  escapeReason = '';
  changeState('walking');
 }

 function isPulling() {
  return stamina > 0 && age % (runDuration + restDuration) < runDuration;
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
   hookedAt.copy(float.position);
   float.visible = false;
   tension = .5;
   stamina = 1;
   changeState('fighting');
   return true;
  }
  if (state === 'investigating') loseBait();
  if (state === 'floating' || state === 'fighting') {
   reeling = true;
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
  lengthCm = 30 + Math.floor(Math.random() * 19);
  trout.model.scale.setScalar(lengthCm / 100 * 1.6);
  origin.copy(rodTip);
  const distance = lerp(9.5, 23, power);
  landing.set(origin.x - Math.sin(castYaw) * distance, 0, origin.z - Math.cos(castYaw) * distance);
  if (fromBoat && !clearWaterPath(fishingCentre.x, fishingCentre.z, landing.x, landing.z)) {
   castBlocked = true;
   changeState('ready');
   return;
  }
  landing.y = water.surfaceHeight(landing.x, landing.z) + .09;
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

 function noticeBait(x, z) {
  // The trout cruises a fixed oval offshore, independent of the cast.
  let patrolX = spotX - 17 + Math.cos(patrolAngle) * 4;
  let patrolZ = spotZ + Math.sin(patrolAngle) * 6;
  if (fromBoat) {
   // Nearby simulated patrols cruise around the anchorage, independently of bait placement.
   let best = detectionRange;
   for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4 + Math.sin(patrolAngle) * .14;
    const radius = 17 + Math.cos(patrolAngle + i) * 2;
    const px = fishingCentre.x + Math.cos(angle) * radius;
    const pz = fishingCentre.z + Math.sin(angle) * radius;
    const distance = Math.hypot(x - px, z - pz);
    if (distance < best && clearWaterPath(px, pz, x, z)) {
     best = distance;
     patrolX = px;
     patrolZ = pz;
    }
   }
   if (best === detectionRange) return;
  }
  const dx = x - patrolX, dz = z - patrolZ;
  if (Math.hypot(dx, dz) > detectionRange) return;

  const { model } = trout;
  model.position.set(patrolX, water.surfaceHeight(patrolX, patrolZ) - baitDepth, patrolZ);
  model.rotation.set(0, Math.atan2(-dz, dx), 0, 'YXZ');
  model.visible = true;
  swimPhase = 0;
  inspectedFor = 0;
  changeState('investigating');
 }

 function loseBait() {
  settledFor = 0;
  if (state !== 'investigating') return;
  trout.model.visible = false;
  ripple.visible = false;
  rippleAge = Infinity;
  changeState('floating');
 }

 function investigateBait(dt, x, z) {
  const { model } = trout;
  const dx = x - model.position.x, dz = z - model.position.z;
  const distance = Math.hypot(dx, dz);
  const gap = distance - biteReach;
  if (gap > 0) {
   const travel = Math.min(gap, approachSpeed * dt);
   model.position.x += dx / distance * travel;
   model.position.z += dz / distance * travel;
   if (travel < gap) {
    inspectedFor = 0;
    return;
   }
  }
  inspectedFor += dt;
  if (inspectedFor >= inspectTime) {
   changeState('bite');
   startRipple(float.position, .77);
  }
 }

 function finishEncounter(next, reason = '') {
  reeling = false;
  escapeReason = reason;
  float.visible = ripple.visible = false;
  trout.model.visible = line.visible = next === 'landed';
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
    const weightKg = Math.round(86 * (lengthCm / 42) ** 3) / 100;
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
  if (pulling && rippleAge >= .52) startRipple(float.position, .53);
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
  model.rotation.y = lerp(entryYaw, -Math.PI + Math.atan2(swimZ, -swimX), progress);
  model.rotation.z = -.08 - dive * .27;
  if (progress === 1) {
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
  if (watchingBait) {
   const { x, z } = model.position;
   if (state === 'investigating') {
    const lift = lerp(-baitDepth, .11, smoothstep(age, 0, .65));
    model.position.y = water.surfaceHeight(x, z) + lift;
    if (age > .45 && rippleAge >= .52) startRipple(model.position);
   } else {
    model.position.x = lerp(x, float.position.x, blend);
    model.position.z = lerp(z, float.position.z, blend);
    model.position.y = water.surfaceHeight(x, z) + lerp(.11, -baitDepth, smoothstep(age, 0, .28));
   }
   return;
  }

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

  // The opaque loch hides the belly as the trout swims just at the surface.
  const { x, y, z } = float.position;
  const surface = Math.max(water.surfaceHeight(x, z), groundHeight(x, z));
  const breach = pulling ? Math.max(0, Math.sin(age * 7)) ** 3 : 0;
  model.position.set(x, Math.max(y, surface + .07) + breach * .28, z);
  model.rotation.y = lerp(model.rotation.y, castYaw + (tired ? -Math.PI / 2 : Math.cos(age * 7) * .64), blend);
  model.rotation.z = lerp(model.rotation.z, tired ? .68 : breach * .38, blend);
  model.rotation.x = lerp(model.rotation.x, Math.sin(swimPhase) * .27 * effort, blend);
 }

 function updateFloat(dt) {
  if (state === 'airborne') {
   const progress = Math.min(1, age / flightTime);
   float.position.lerpVectors(origin, landing, progress);
   float.position.y += 4 * lerp(1.7, 3.4, power) * progress * (1 - progress);
   if (progress === 1) {
    changeState('floating');
    settledFor = 0;
    startRipple(landing, lerp(.62, .88, power));
   }
  }
  if (state === 'floating' || state === 'investigating') {
   const remaining = retrieveFloat(dt);
   const { x, y, z } = float.position;
   const baitY = y - baitDepth;
   if (reeling && remaining <= .25) {
    reeling = false;
    changeState('ready');
   } else if (reeling || baitY <= groundHeight(x, z) + .1 || baitY >= water.surfaceHeight(x, z)) {
    loseBait();
   } else if (state === 'investigating') {
    investigateBait(dt, x, z);
   } else {
    settledFor += dt;
    if (settledFor >= settleTime) noticeBait(x, z);
   }
  }
  if (state === 'bite') {
   if (age >= hookWindow) {
    finishEncounter('escaped', 'Missed the bite.');
   } else {
    const { x, z } = float.position;
    float.position.y = water.surfaceHeight(x, z) - .26 + Math.cos(age * 24) * .22;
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
  patrolAngle = (patrolAngle + dt * .75) % (Math.PI * 2);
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
  get fromBoat() { return fromBoat; },
  get aimYaw() { return aimYaw; },
  get castBlocked() { return castBlocked; },
  get active() { return state !== 'walking'; },
  get charge() { return state === 'charging' ? Math.min(1, age / chargeTime) : 0; },
  get hookTimeLeft() { return state === 'bite' ? 1 - age / hookWindow : 0; },
  get pulling() { return state === 'fighting' && isPulling(); },
  get tension() { return tension; },
  get stamina() { return stamina; },
  get escapeReason() { return escapeReason; },
  get reeling() { return reeling; },
  canFish, enter, leave, press, release, releaseCatch, cancelPress, update,
 };
}
