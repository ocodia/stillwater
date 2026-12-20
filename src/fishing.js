import * as T from '../assets/vendor/three.module.js';

const { clamp, lerp, smoothstep } = T.MathUtils;
const chargeTime = 1.25;
const swingTime = .16;
const retrieveSpeed = 5.8;
const fishingRadius = 2.1;
const segments = 20;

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

export function createFishing(scene, world, groundHeight, water) {
 const { bothy, fisherman, arms } = world;
 const spotX = bothy.minX - 4.7, spotZ = bothy.maxZ + 4;
 const arm = arms[1];
 const { rod, handle } = createRod(arm);
 const rodTip = new T.Vector3(), origin = new T.Vector3(), landing = new T.Vector3();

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
 scene.add(ripple);
 let state = 'walking', age = 0, power = 0, aimYaw = Math.PI / 2, castYaw = aimYaw;
 let flightTime = 0, rippleAge = Infinity, reeling = false;

 function changeState(next) {
  state = next;
  age = 0;
 }

 function canFish() {
  const { x, y, z } = fisherman.position;
  return Math.hypot(x - spotX, z - spotZ) <= fishingRadius && Math.abs(y - groundHeight(x, z)) < .08;
 }

 function enter() {
  if (state !== 'walking' || !canFish()) return false;
  aimYaw = Math.PI / 2;
  fisherman.rotation.y = -Math.PI / 2;
  marker.visible = false;
  handle.rotation.x = 0;
  rod.visible = float.visible = line.visible = true;
  changeState('ready');
  return true;
 }

 function leave() {
  if (state !== 'walking') arm.rotation.x = 0;
  marker.visible = true;
  rod.visible = float.visible = line.visible = ripple.visible = false;
  rippleAge = Infinity;
  reeling = false;
  changeState('walking');
 }

 function press() {
  if (state === 'ready') {
   changeState('charging');
   return true;
  }
  if (state === 'floating') {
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

 function cancelPress() {
  reeling = false;
  if (state === 'charging') changeState('ready');
 }

 function startFlight() {
  origin.copy(rodTip);
  const distance = lerp(9.5, 23, power);
  landing.set(origin.x - Math.sin(castYaw) * distance, 0, origin.z - Math.cos(castYaw) * distance);
  landing.y = water.surfaceHeight(landing.x, landing.z) + .09;
  flightTime = lerp(.92, 1.55, power);
  changeState('airborne');
 }

 function updateFloat(dt) {
  if (state === 'airborne') {
   const progress = Math.min(1, age / flightTime);
   float.position.lerpVectors(origin, landing, progress);
   float.position.y += 4 * lerp(1.7, 3.4, power) * progress * (1 - progress);
   if (progress === 1) {
    changeState('floating');
    rippleAge = 0;
   }
  }
  if (state === 'floating') {
   const dx = rodTip.x - float.position.x, dz = rodTip.z - float.position.z;
   const distance = Math.hypot(dx, dz);
   const step = reeling ? Math.min(1, retrieveSpeed * dt / Math.max(distance, .01)) : 0;
   float.position.x += dx * step;
   float.position.z += dz * step;
   const { x, z } = float.position;
   const surface = Math.max(water.surfaceHeight(x, z) + .09, groundHeight(x, z) + .11);
   const remaining = distance * (1 - step);
   float.position.y = lerp(surface, rodTip.y - .42, 1 - smoothstep(remaining, .25, 2.7));
   if (reeling && remaining <= .25) {
    reeling = false;
    changeState('ready');
   }
  }
  if (state === 'ready' || state === 'charging' || state === 'swing') {
   float.position.copy(rodTip);
   float.position.y -= .42;
  }
 }

 function update(dt, yaw) {
  if (state === 'walking') return;
  age += dt;
  if (state === 'ready' || state === 'charging') aimYaw = yaw;
  fisherman.rotation.y = aimYaw - Math.PI;
  const charge = state === 'charging' ? Math.min(1, age / chargeTime) : 0;
  const throwing = state === 'swing' || state === 'airborne';
  const armAngle = throwing ? -1.08 : lerp(-.67, .32, charge);
  const rodAngle = throwing ? 1.21 : lerp(reeling ? 1.0 : .72, -.88, charge);
  const blend = 1 - Math.exp(-dt * (throwing ? 25 : 13));
  arm.rotation.x = lerp(arm.rotation.x, armAngle, blend);
  rod.rotation.x = lerp(rod.rotation.x, rodAngle - arm.rotation.x, blend);
  if (reeling) handle.rotation.x += dt * 15;
  rodTip.set(0, 2.20, 0);
  rod.localToWorld(rodTip);

  if (state === 'swing' && age >= swingTime) startFlight();
  updateFloat(dt);
  const sag = state === 'floating' && !reeling ? .5 : .12;
  for (let i = 0; i <= segments; i++) {
   const p = i / segments;
   linePoints.setXYZ(i,
    lerp(rodTip.x, float.position.x, p),
    lerp(rodTip.y, float.position.y, p) - sag * 4 * p * (1 - p),
    lerp(rodTip.z, float.position.z, p),
   );
  }
  linePoints.needsUpdate = true;

  rippleAge += dt;
  ripple.visible = rippleAge < 1;
  if (ripple.visible) {
   ripple.position.set(landing.x, water.surfaceHeight(landing.x, landing.z) + .075, landing.z);
   const radius = lerp(.2, 1.45, rippleAge);
   ripple.scale.set(radius, 1, radius);
   ripple.material.opacity = .8 * (1 - rippleAge);
  }
 }

 leave();
 return {
  get state() { return state; },
  get active() { return state !== 'walking'; },
  get charge() { return state === 'charging' ? Math.min(1, age / chargeTime) : 0; },
  get reeling() { return reeling; },
  canFish, enter, leave, press, release, cancelPress, update,
 };
}
