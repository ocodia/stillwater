import { rockyWeight } from './rocky-shelf.js';
import { bayWeight, reedbankWeight } from './reedbank-light.js';
import {
 BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, MathUtils, Mesh,
 PerspectiveCamera, Plane, ShaderMaterial, Vector3,
} from '../assets/vendor/three.module.js';

const { clamp, lerp, smoothstep } = MathUtils;
const fieldOfView = 42;
const halfField = Math.tan(MathUtils.degToRad(fieldOfView / 2));
const closeZoom = .32;
const surveyZoom = .68;
const farZoom = 1.4;
const segments = 96;
const shoreSurveyRadius = 28;

function createWaterSection(scene, water) {
 const positions = new BufferAttribute(new Float32Array((segments + 1) * 9), 3).setUsage(DynamicDrawUsage);
 const depths = new BufferAttribute(new Float32Array((segments + 1) * 3), 1).setUsage(DynamicDrawUsage);
 const soil = new BufferAttribute(new Float32Array((segments + 1) * 3), 1).setUsage(DynamicDrawUsage);
 const geometry = new BufferGeometry();
 geometry.setAttribute('position', positions);
 geometry.setAttribute('depth', depths);
 geometry.setAttribute('soil', soil);
 const indices = [];
 for (let i = 0; i < segments; i++) {
  const top = i * 3;
  indices.push(top, top + 1, top + 3, top + 1, top + 4, top + 3);
  indices.push(top + 1, top + 2, top + 4, top + 2, top + 5, top + 4);
 }
 geometry.setIndex(indices);
 const mesh = new Mesh(geometry, new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
  uniforms: {
   baySection: water.uniforms.baySection,
   deepSection: water.uniforms.deepSection,
   reedSection: water.uniforms.reedSection,
   shallow: { value: new Color('#337a71') }, deep: { value: new Color('#184b57') },
   sediment: { value: new Color('#3b524a') },
   light: water.uniforms.ambientLight, rain: water.uniforms.precipitation,
   time: water.uniforms.time,
  },
  vertexShader: `
   attribute float depth, soil;
   varying float waterDepth, along, soilDepth, elevation;
   void main() {
    waterDepth = depth;
    soilDepth = soil;
    elevation = position.y;
    along = position.x + position.z * .61;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
   }
  `,
  fragmentShader: `
   uniform vec4 reedSection, deepSection;
   uniform vec3 shallow, deep, sediment;
   uniform float light, rain, time, baySection;
   varying float waterDepth, along, soilDepth, elevation;
   void main() {
    float distanceFade = 1. - exp(-max(0., waterDepth) * .105);
    vec3 tint = mix(shallow, deep, distanceFade);
    tint *= .27 + .78 * light;
    float ripple = .71 + .29 * sin(along * 2.3 + time * 1.4);
    float lip = 1. - smoothstep(.0, max(.08, fwidth(waterDepth) * 1.6), waterDepth);
    tint += vec3(.20, .33, .31) * lip * light * ripple * (1. - .7 * reedSection.w);
    float opacity = mix(.31 + .10 * rain, .80, distanceFade) + lip * .10;
    opacity = mix(opacity, .08 + .19 * distanceFade + .13 * rain + lip * .14, reedSection.w);
    tint = mix(tint, vec3(.012,.058,.078)*(.26+.79*light),deepSection.w);
    opacity = mix(opacity,.12 + .07*rain,deepSection.w);
    tint = mix(tint,vec3(.051,.093,.055)*(.24+.80*light),baySection);
    if (soilDepth > 0.) {
     float layers = .91 + .06 * sin(elevation * 2. + sin(along * .38))
        + .03 * sin(elevation * 5.9 - along * .91);
     float edge = 1. - smoothstep(0., .25, soilDepth);
     tint = sediment * (.45 + .72 * light) * layers * (1. - .44 * smoothstep(0., 5., soilDepth));
     tint += sediment * edge * .24;
     opacity = 1.;
    }
    gl_FragColor = vec4(tint, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
 }));
 mesh.name = 'Waterline cutaway';
 mesh.frustumCulled = false;
 mesh.renderOrder = 4;
 mesh.visible = false;
 scene.add(mesh);
 return { mesh, positions, depths, soil };
}

export function createUnderwaterView(scene, groundHeight, water, bedHeight = groundHeight) {
 const camera = new PerspectiveCamera(fieldOfView, 1, .1, 2400);
 const section = createWaterSection(scene, water);
 const normal = new Vector3(), right = new Vector3();
 const plane = new Plane(normal);
 const clippingPlanes = [plane];
 const surfacePoint = new Vector3(), bedPoint = new Vector3(), headPoint = new Vector3();
 const baitPoint = new Vector3();
 const midpoint = new Vector3(), station = new Vector3(), sampledFrom = new Vector3(Infinity, 0, Infinity);
 const nearbyWater = new Vector3();
 let aspect = 1, depth = 0, scaleX = .5, scaleTop = 0, scaleBottom = 0, shoreOffset = 0;
 let hasWater = false, foundWater = false, mode = null;
 let castYaw = 0, turn = 0, aimTurn = 0, zoom = 1, aimZoom = 1;

 function open(yaw, viewportAspect) {
  castYaw = yaw;
  turn = aimTurn = 0;
  zoom = aimZoom = 1;
  mode = null;
  sampledFrom.set(Infinity, 0, Infinity);
  resize(viewportAspect);
 }

 function resize(viewportAspect) {
  aspect = viewportAspect;
 }

 function withinWaterMesh(x, z) {
  const { minX, maxX, minZ, maxZ } = water.bounds;
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
 }

 function waterDepth(x, z) {
  return withinWaterMesh(x, z) ? Math.max(0, water.renderedHeight(x, z) - bedHeight(x, z)) : 0;
 }

 function survey(centre, angler, dt, heading, aim) {
  const { x, z } = centre;
  station.copy(centre);
  shoreOffset = 0;
  if (waterDepth(x, z) < (heading === undefined ? .35 : .08)) {
   if (Math.hypot(x - sampledFrom.x, z - sampledFrom.z) >= .55) {
    sampledFrom.copy(centre);
    foundWater = false;
    for (let distance = 1; distance <= shoreSurveyRadius && !foundWater; distance += 1.5) {
     for (let step = 0; step < 16; step++) {
      const angle = step * Math.PI / 8;
      const sx = x + Math.cos(angle) * distance;
      const sz = z + Math.sin(angle) * distance;
      if (waterDepth(sx, sz) < .65) continue;
      nearbyWater.set(sx, 0, sz);
      foundWater = true;
      break;
     }
    }
   }
   if (foundWater) {
    station.copy(nearbyWater);
    shoreOffset = Math.hypot(station.x - x, station.z - z);
   }
  }
  const shoreBearing = shoreOffset ? Math.atan2(x - station.x, z - station.z) : Math.PI / 2;
  const bearing = aim ?? (heading === undefined ? shoreBearing : heading + Math.PI / 2);
  frame(station, angler, dt, bearing, true);
 }

 function update(subject, angler, dt, bearing = castYaw, bottomRig = false) {
  if (waterDepth(subject.x, subject.z) < .65) return false;
  station.copy(subject);
  shoreOffset = 0;
  return frame(station, angler, dt, bearing, false, bottomRig);
 }

 function frame(subject, angler, dt, bearing, surveying, bottomRig = false) {
  const { x, z } = subject;
  const bed = bedHeight(x, z);
  depth = waterDepth(x, z);
  hasWater = Number.isFinite(depth) && depth >= .08;
  const surface = hasWater ? bed + depth : angler.y;
  if (surveying && hasWater) station.y = (bed + surface) / 2;

  const blend = 1 - Math.exp(-dt * 10);
  if (mode !== surveying) {
   if (mode === null) castYaw = bearing;
   mode = surveying;
   aimZoom = zoom = Math.max(1, zoom);
  }
  castYaw += Math.atan2(Math.sin(bearing - castYaw), Math.cos(bearing - castYaw)) * (1 - Math.exp(-dt * 4));
  turn = lerp(turn, aimTurn, blend);
  zoom = lerp(zoom, aimZoom, blend);
  const close = surveying ? 0 : 1 - smoothstep(zoom, closeZoom, .93);
  const mix = hasWater && water.bedField?.sample(x,z);
  const rock = mix ? mix.rock : hasWater ? rockyWeight(x,z) : 0;
  const sheltered = mix ? mix.mud : hasWater ? bayWeight(x,z) : 0;
  water.uniforms.baySection.value = sheltered;
  const sand = mix ? mix.sand : hasWater ? reedbankWeight(x,z) : 0;
  const shelf = Math.min(1,sheltered+(sand+rock)*smoothstep(aspect,.65,1.45));
  // Fit the underlying slope continuously while the depth tick tracks
  // individual block tops and branches under the hull or bait.
  const groundDepth = hasWater ? surface - groundHeight(x,z) : 0;
  const deep = mix ? mix.deep : smoothstep(groundDepth,13,22);
  const frameDepth = groundDepth;
  const fromBank = smoothstep(angler.y - surface, .35, .9);
  const orbitOffset = lerp(.12, .90, 1 - smoothstep(aspect, .43, 1.25));
  const angle = castYaw + Math.PI / 2 + orbitOffset + turn + lerp(lerp(-.32, .18, fromBank), -.12, rock) * shelf * (1-sheltered);
  normal.set(-Math.sin(angle), 0, -Math.cos(angle));
  right.set(-normal.z, 0, normal.x);
  midpoint.lerpVectors(angler, subject, lerp(.50, .94, close));
  const span = Math.abs((x - angler.x) * right.x + (z - angler.z) * right.z);
  const above = Math.max(2.8, angler.y - surface + 3) - .78 * shelf;
  const padding = surveying ? 8.8 - shelf * 1.8 : 5.4;
  const surveyHeight = Math.max((span + padding) / (.85 * aspect), (frameDepth + above) / (.76 - .065 * rock - .066 * deep), 7 - shelf * 1.6);
  let height = surveyHeight * (surveying ? Math.max(surveyZoom, zoom) : zoom);
  // Leave room for the depth scale and use more of the frame for deeper water.
  const basinOffset = deep * (1-close) * (surveying ? .084 : .047);
  const shelfOffset = surveying ? (.135 - .026 * rock) * shelf : 0;
  midpoint.addScaledVector(right, height * aspect * (lerp(.025, .065, close) + basinOffset + shelfOffset));
  const waterline = hasWater ? lerp(.38, .26, smoothstep(frameDepth, 4, 22)) - .032*rock - .056*deep - .052*sheltered : .59;
  // Survey zoom may change the perspective, but it always fits the hull and sampled bed.
  for (let attempt = 0; ; attempt++) {
   const distance = Math.max(4.4, height / (2 * halfField));
   midpoint.y = surface + lerp(clamp(.56 + height * .04, .80, 2.4), .11 + .12 * fromBank + .07 * water.uniforms.precipitation.value, Math.min(1,shelf+deep));
   camera.position.copy(midpoint).addScaledVector(normal, -distance);
   camera.lookAt(midpoint);
   camera.aspect = aspect;
   camera.updateProjectionMatrix();
   camera.updateMatrixWorld();
   const surfaceY = surfacePoint.set(x, surface, z).project(camera).y;
   let shift = surfaceY - (1 - 2 * lerp(waterline, .45, close));
   // At tight zoom the weighted rig can sit well below the framed waterline.
   if (bottomRig) {
    const baitY = baitPoint.copy(subject).project(camera).y;
    const portrait = 1 - smoothstep(aspect, .45, .9);
    const roomForControls = portrait * (1 - smoothstep(zoom, .79, 1));
    shift = Math.min(lerp(shift, baitY + .08, close), baitY + lerp(.82, .18, roomForControls));
   }
   camera.projectionMatrix.elements[9] += shift;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   if (!surveying || attempt >= 4) break;
   headPoint.set(angler.x, angler.y + 2.1, angler.z).project(camera);
   bedPoint.set(x, hasWater ? bed : angler.y, z).project(camera);
   // Scale by the measured overflow to avoid stepping between zoom levels
   // when the bed crosses a framing limit during a continuous row.
   const line = 1-2*waterline;
   const fit = Math.max((headPoint.y-line)/(.85-line),(line-bedPoint.y)/(line+.83),
    Math.abs(headPoint.x)/.80,Math.abs(bedPoint.x)/.80);
   if (headPoint.z >= 1 || bedPoint.z >= 1) height *= 1.25;
   else if (fit > 1.0001) height *= fit;
   else break;
  }

  // Move the foreground edge towards the eye until the centre of the
  // visible slope fills the frame. Use the same plane for clipping and soil.
  const eye = normal.dot(camera.position);
  const front = Math.min(normal.dot(angler), normal.dot(subject));
  const ordinaryCut = Math.max(eye + .55, front - 2.7);
  let cut = ordinaryCut;
  if (shelf > 0 && front > eye + 1.1) {
   const range = front - eye;
   let reach = range * .50;
   for (let i = 0; i < 4; i++) {
    const floor = groundHeight(camera.position.x + normal.x * reach, camera.position.z + normal.z * reach);
    // Aim just below the bottom of the view, retaining room for waves.
    const downward = Math.max(.2, 1.56 - camera.projectionMatrix.elements[9]);
    const fit = (camera.position.y - floor) / (halfField * downward);
    reach = lerp(reach, clamp(fit, range * .19, range * .48), .68);
   }
   cut = lerp(ordinaryCut, eye + Math.min(lerp(reach, Math.max(range*.32,range-8.1),rock), range - .55), shelf);
  }
  // Pull the deep section forward so the near silt hides the soil band.
  cut = lerp(cut, Math.max(eye + .55, front - (front-eye)*.44), deep);
  water.uniforms.deepSection.value.set(x,z,normal.dot(subject),deep);
  plane.constant = -cut;
  water.uniforms.reedSection.value.set(normal.x, normal.z, Math.max(cut, front - 4.4 - 3.7*rock), Math.min(1,Math.max(shelf,rock)+deep));
  // Start the opaque surface behind the tackle so a near-surface fish remains visible.
  water.uniforms.cutDirection.value.copy(normal);
  const waterWindow = surveying && hasWater ? clamp(10 + depth * .32, 10, 22) : .8;
  water.uniforms.cutBoundary.value = Math.max(normal.dot(angler), normal.dot(subject)) + lerp(waterWindow, .45, Math.min(1,shelf+deep));
  const sectionWidth = height * aspect * 1.13;
  const cutOffset = cut - normal.dot(midpoint);
  const cutX = midpoint.x + normal.x * cutOffset;
  const cutZ = midpoint.z + normal.z * cutOffset;
  for (let i = 0; i <= segments; i++) {
   const across = (i / segments - .5) * sectionWidth;
   const sectionX = cutX + right.x * across;
   const sectionZ = cutZ + right.z * across;
   const floor = groundHeight(sectionX, sectionZ);
   const surfaceY = withinWaterMesh(sectionX, sectionZ) ? water.renderedHeight(sectionX, sectionZ) : floor;
   const bedY = Number.isFinite(floor) ? floor : surface - height;
   const top = Number.isFinite(surfaceY) ? Math.max(surfaceY, bedY) : bedY;
   const bottom = Math.min(bedY - 1, surface - height * 1.8);
   const vertex = i * 3;
   section.positions.setXYZ(vertex, sectionX, top, sectionZ);
   section.positions.setXYZ(vertex + 1, sectionX, bedY, sectionZ);
   section.positions.setXYZ(vertex + 2, sectionX, bottom, sectionZ);
   section.depths.setX(vertex + 1, top - bedY);
   section.depths.setX(vertex + 2, top - bedY);
   section.soil.setX(vertex + 2, bedY - bottom);
  }
  section.positions.needsUpdate = section.depths.needsUpdate = true;
  section.soil.needsUpdate = true;

  if (hasWater) {
   surfacePoint.set(x, surface, z).project(camera);
   scaleX = .5 + .5 * surfacePoint.x;
   scaleTop = .5 - .5 * surfacePoint.y;
   scaleBottom = .5 - .5 * bedPoint.set(x, bed, z).project(camera).y;
  }
  return true;
 }

 return {
  camera, clippingPlanes, open, resize, survey, update,
  get waterSample() { return hasWater ? station : null; },
  get isSurvey() { return mode === true; },
  get shoreOffset() { return shoreOffset; },
  get depth() { return depth; },
  get scaleX() { return scaleX; },
  get scaleTop() { return scaleTop; },
  get scaleBottom() { return scaleBottom; },
  setVisible(visible) {
   section.mesh.visible = visible;
   if (!visible) {
    water.uniforms.reedSection.value.w = water.uniforms.deepSection.value.w = 0;
    water.uniforms.baySection.value = 0;
   }
  },
  orbit(dx) { aimTurn = clamp(aimTurn - dx * .004, -.52, .52); },
  scaleZoom(factor) { aimZoom = clamp(aimZoom * factor, mode === true ? surveyZoom : closeZoom, farZoom); },
 };
}

const steps = [.1, .2, .25, .5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100];

export function depthTicks(depth, pixelsPerMetre) {
 const spacing = steps.find(step => step * pixelsPerMetre >= 32 && depth / step <= 8) ?? steps.at(-1);
 const ticks = [0];
 for (let value = spacing; value < depth && (depth - value) * pixelsPerMetre >= 23; value += spacing) {
  ticks.push(value);
 }
 ticks.push(depth);
 return ticks;
}
