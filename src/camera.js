import { MathUtils, Vector3 } from '../assets/vendor/three.module.js';

const followYaw = -Math.PI / 2, followPitch = .32, followZoom = 6.5;
const eyeTarget = 1.2;

export function createLochCamera(camera, groundHeight, bothy, playerPosition) {
 const target = new Vector3(), focus = new Vector3(), direction = new Vector3();
 let overview = false;
 let yaw, pitch, zoom, goalYaw, goalPitch, goalZoom, boom;

 function resetOrbit(angle, elevation, distance) {
  yaw = goalYaw = angle;
  pitch = goalPitch = elevation;
  boom = zoom = goalZoom = distance;
 }

 function follow() {
  overview = false;
  target.copy(playerPosition);
  target.y += eyeTarget;
  resetOrbit(followYaw, followPitch, followZoom);
 }

 function showOverview() {
  overview = true;
  target.set(0, 0, 0);
  focus.copy(target);
  resetOrbit(1.35, .79, 920);
 }

 function orbit(dx, dy) {
  goalYaw -= dx * .005;
  goalPitch = MathUtils.clamp(goalPitch + dy * .004, .12, overview ? 1.47 : 1.22);
 }

 function scaleZoom(factor) {
  goalZoom = MathUtils.clamp(goalZoom * factor, overview ? 3 : 3.2, overview ? 1300 : 13);
 }

 function clearDistance() {
  const step = zoom / Math.ceil(zoom / .18);
  for (let distance = step; distance <= zoom + 1e-6; distance += step) {
   const x = target.x + direction.x * distance;
   const y = target.y + direction.y * distance;
   const z = target.z + direction.z * distance;
   const byBothy = x > bothy.minX - .18 && x < bothy.maxX + .18
    && z > bothy.minZ - .18 && z < bothy.maxZ + .18 && y < bothy.roofY + .18;
   if (y < Math.max(.85, groundHeight(x, z) + .28) || byBothy) {
    return Math.max(.14, distance - step);
   }
  }
  return zoom;
 }

 function update(forward, right, dt) {
  const blend = 1 - Math.exp(-dt * 10);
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
  get isOverview() { return overview; },
  follow, showOverview, orbit, scaleZoom, update,
 };
}
