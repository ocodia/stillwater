import { MathUtils, Vector3 } from '../assets/vendor/three.module.js';

const followYaw = -Math.PI / 2, followPitch = .32, followZoom = 6.5;
const fishingYaw = Math.PI / 2;
const fishingArc = .42;
const eyeTarget = 1.2;

export function createLochCamera(camera, groundHeight, bothy, playerPosition) {
 const target = new Vector3(), focus = new Vector3(), direction = new Vector3();
 let mode = 'follow';
 let yaw, pitch, zoom, goalYaw, goalPitch, goalZoom, boom;
 let lastHeading, boatFishing = false;

 function resetOrbit(angle, elevation, distance) {
  yaw = goalYaw = angle;
  pitch = goalPitch = elevation;
  boom = zoom = goalZoom = distance;
 }

 function follow() {
  mode = 'follow';
  target.copy(playerPosition);
  target.y += eyeTarget;
  resetOrbit(followYaw, followPitch, followZoom);
 }

 function showOverview() {
  mode = 'overview';
  target.set(0, 0, 0);
  focus.copy(target);
  resetOrbit(1.35, .79, 920);
 }

 function fish(angle = fishingYaw, aboard = false) {
  boatFishing = aboard;
  mode = 'fishing';
  resetOrbit(angle, .36, 9.8);
  focusFishing();
  target.copy(focus);
 }

 function row(heading) {
  const eyeYaw = heading + Math.PI / 2;
  if (mode === 'overview') {
   resetOrbit(eyeYaw, .41, 9.4);
   target.copy(playerPosition);
   target.y += eyeTarget;
  } else {
   goalYaw = yaw + Math.atan2(Math.sin(eyeYaw - yaw), Math.cos(eyeYaw - yaw));
   goalPitch = .41;
   goalZoom = 9.4;
  }
  lastHeading = heading;
  mode = 'rowing';
 }

 function focusFishing() {
  const ahead = 3.6, shoulder = .65;
  focus.set(
   playerPosition.x - Math.sin(yaw) * ahead + Math.cos(yaw) * shoulder,
   playerPosition.y + .9,
   playerPosition.z - Math.cos(yaw) * ahead - Math.sin(yaw) * shoulder,
  );
 }

 function orbit(dx, dy) {
  goalYaw -= dx * .005;
  if (mode === 'fishing') {
   if (!boatFishing) goalYaw = MathUtils.clamp(goalYaw, fishingYaw - fishingArc, fishingYaw + fishingArc);
   goalPitch = MathUtils.clamp(goalPitch + dy * .004, .18, .7);
  } else {
   goalPitch = MathUtils.clamp(goalPitch + dy * .004, .12, mode === 'overview' ? 1.47 : 1.22);
  }
 }

 function scaleZoom(factor) {
  if (mode === 'fishing') {
   goalZoom = MathUtils.clamp(goalZoom * factor, 8, 13);
  } else {
   goalZoom = MathUtils.clamp(goalZoom * factor, 3, mode === 'overview' ? 1300 : 13);
  }
 }

 function clearDistance() {
  const step = zoom / Math.ceil(zoom / .18);
  for (let distance = step; distance <= zoom + 1e-6; distance += step) {
   const x = target.x + direction.x * distance;
   const y = target.y + direction.y * distance;
   const z = target.z + direction.z * distance;
   const byBothy = x > bothy.minX - .18 && x < bothy.maxX + .18
    && z > bothy.minZ - .18 && z < bothy.maxZ + .18 && y < bothy.roofY + .18;
   // Roof overhang and lamp bracket extend outside the wall footprint.
   const localY=y-(bothy.roofY-6.2);
   const byEaves=localY>2.8 && localY<5.45 &&
    x>bothy.minX-.64 && x<bothy.maxX+.64 && z>bothy.minZ-.69 && z<bothy.maxZ+.69;
   const byLamp=localY>1.47 && localY<2.41 && Math.abs(z-bothy.minZ-.8)<.32 &&
    x>bothy.minX-.63 && x<bothy.minX;
   if (y < Math.max(.85, groundHeight(x, z) + .28) || byBothy || byEaves || byLamp) {
    return Math.max(.14, distance - step);
   }
  }
  return zoom;
 }

 function update(forward, right, dt, heading = lastHeading) {
  const blend = 1 - Math.exp(-dt * 10);
  const overview = mode === 'overview';
  if (mode === 'fishing' && right) orbit(-right * dt * 230, 0);
  if (mode === 'rowing') {
   goalYaw += heading - lastHeading;
   lastHeading = heading;
  }
  yaw = MathUtils.lerp(yaw, goalYaw, blend);
  pitch = MathUtils.lerp(pitch, goalPitch, blend);
  zoom = MathUtils.lerp(zoom, goalZoom, blend);
  if (overview) {
   if (forward || right) {
    const speed = Math.max(8, goalZoom * .13) * dt;
    focus.x = MathUtils.clamp(focus.x + (-Math.sin(yaw) * forward + Math.cos(yaw) * right) * speed, -700, 700);
    focus.z = MathUtils.clamp(focus.z + (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * speed, -800, 800);
    focus.y = Math.max(2.8, groundHeight(focus.x, focus.z) + 2.8);
   }
  } else if (mode === 'fishing') {
   focusFishing();
  } else {
   focus.copy(playerPosition);
   focus.y += eyeTarget;
  }
  target.lerp(focus, blend);
  direction.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const clearance = overview ? zoom : clearDistance();
  boom = Math.min(clearance, MathUtils.lerp(boom, clearance, blend));
  camera.position.copy(target).addScaledVector(direction, boom);
  const floor = groundHeight(camera.position.x, camera.position.z) + (overview ? 1.5 : .28);
  camera.position.y = Math.max(camera.position.y, floor, .85);
  camera.lookAt(target);
 }

 follow();
 return {
  get yaw() { return yaw; },
  get isOverview() { return mode === 'overview'; },
  follow, showOverview, fish, row, orbit, scaleZoom, update,
 };
}
