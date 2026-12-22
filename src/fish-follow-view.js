import { MathUtils, PerspectiveCamera, Vector3 } from '../assets/vendor/three.module.js';

const { clamp, lerp } = MathUtils;
const alternateAngles = [.65, -.65, 1.3, -1.3, Math.PI];
const clearance = .14;
const fieldOfView = 42;
const halfField = Math.tan(MathUtils.degToRad(fieldOfView / 2));

export function createFishFollowView(groundHeight, water) {
 const camera = new PerspectiveCamera(fieldOfView, 1, .08, 120);
 const focus = new Vector3(), eye = new Vector3(), candidate = new Vector3(), centre = new Vector3();
 let bearing = 0, angle = 0, turn = 0, zoom = 1, targetZoom = 1, started = false;

 function resize(aspect) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9] = .35 * (1 - MathUtils.smoothstep(aspect, .42, .78));
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 }

 function open(yaw) {
  bearing = yaw;
  angle = turn = 0;
  zoom = targetZoom = 1;
  started = false;
 }

 function viewAlong(heading, distance, target) {
  const dx = Math.sin(heading), dz = Math.cos(heading);
  let reach = 0;
  const steps = Math.ceil(distance / .24);
  for (let i = 1; i <= steps; i++) {
   const offset = distance * i / steps;
   const x = focus.x + dx * offset, z = focus.z + dz * offset;
   const { minX, maxX, minZ, maxZ } = water.bounds;
   if (x < minX || x > maxX || z < minZ || z > maxZ) break;
   const bed = groundHeight(x, z) + clearance;
   const surface = water.renderedHeight(x, z) - clearance;
   if (focus.y + .55 < bed || surface < bed) break;
   reach = offset;
   target.set(x, clamp(focus.y + .52, bed, surface), z);
  }
  return reach;
 }

 function update(position, dt, yaw = 0, lengthCm = 0) {
  const blend = 1 - Math.exp(-dt * 11);
  angle = lerp(angle, turn, blend);
  zoom = lerp(zoom, targetZoom, blend);
  const halfLength = lengthCm * .0072;
  centre.set(position.x - Math.cos(yaw) * halfLength, position.y, position.z + Math.sin(yaw) * halfLength);
  if (started) focus.lerp(centre, blend);
  else focus.copy(centre);
  const floor = groundHeight(focus.x, focus.z), surface = water.renderedHeight(focus.x, focus.z);
  // A hooked fish can leave the water. Keep the lens and its aim inside the water column.
  if (surface - floor >= clearance * 2) focus.y = clamp(focus.y, floor + clearance, surface - clearance);
  const heading = bearing + angle;
  const baseDistance = lerp(4.8, 3.6, MathUtils.smoothstep(camera.aspect, .42, .78));
  const fit = lengthCm * .0175 / (2 * halfField * camera.aspect * .84);
  const distance = Math.max(baseDistance * zoom, fit);
  const reach = viewAlong(heading, distance, eye);
  if (reach < .85) {
   let best = reach;
   for (const offset of alternateAngles) {
    const trial = viewAlong(heading + offset, distance, candidate);
    if (trial <= best) continue;
    best = trial;
    eye.copy(candidate);
    if (best > 1.6) break;
   }
   if (!best) return false;
  }
  camera.position.copy(eye);
  camera.lookAt(focus);
  camera.updateMatrixWorld();
  started = true;
  return true;
 }

 return {
  camera, open, resize, update,
  orbit(dx) { turn += -dx * .005; },
  scaleZoom(factor) { targetZoom = clamp(targetZoom * factor, .46, 2.7); },
 };
}
