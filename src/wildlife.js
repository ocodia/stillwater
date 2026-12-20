import * as T from '../assets/vendor/three.module.js';
import { random } from './random.js';
import { createBirdGeometry, createInsectGeometry, createFlyingBatch } from './wildlife-flight.js';

const { lerp, smoothstep } = T.MathUtils;
const tau = Math.PI * 2;
const budgets = {
 Auto: { birds: 12, insects: 20 },
 Eco: { birds: 7, insects: 10 },
 High: { birds: 16, insects: 28 },
};
const riseLifetime = 2.45;

function shorelineSites(groundHeight, deck) {
 const sites = [];
 function findBank(waterX, waterZ, landX, landZ) {
  if (groundHeight(waterX, waterZ) >= .4 || groundHeight(landX, landZ) < .4) return;
  for (let i = 0; i < 11; i++) {
   const x = (waterX + landX) * .5, z = (waterZ + landZ) * .5;
   if (groundHeight(x, z) < .4) {
    waterX = x;
    waterZ = z;
   } else {
    landX = x;
    landZ = z;
   }
  }
  if (Math.abs(landZ - deck.z) < deck.width * .5 + 1 && landX >= deck.minX && landX <= deck.maxX + 1) return;
  sites.push({ x: landX, z: landZ });
 }
 // Populate the playable bank more densely than the rest of the loch.
 for (let i = 0; i <= 12; i++) {
  const offset = Math.ceil(i / 2) * (i % 2 ? -5 : 5);
  findBank(deck.minX - 18, deck.z + offset, deck.maxX + 15, deck.z + offset);
 }
 for (let i = 0; i < 86; i++) {
  const angle = i * tau / 86;
  const x = Math.cos(angle) * 240, z = Math.sin(angle) * 520;
  findBank(x * .79, z * .79, x * 1.22, z * 1.22);
 }
 return sites;
}

function createRiseMeshes(scene) {
 const geometry = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
 const ages = new T.InstancedBufferAttribute(new Float32Array(1), 1);
 ages.setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('riseAge', ages);
 const rings = new T.InstancedMesh(geometry, new T.ShaderMaterial({
  uniforms: T.UniformsUtils.clone(T.UniformsLib.fog),
  fog: true, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  vertexShader: `
   #include <fog_pars_vertex>
   attribute float riseAge;
   varying float age;
   varying vec2 ringUv;
   void main(){
    age = riseAge;
    ringUv = uv * 2. - 1.;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
   }
  `,
  fragmentShader: `
   #include <fog_pars_fragment>
   varying float age;
   varying vec2 ringUv;
   void main(){
    float r = length(ringUv);
    float outer = 1. - smoothstep(.024, .059, abs(r - (.12 + .76 * age)));
    float inner = 1. - smoothstep(.018, .049, abs(r - (.065 + .59 * age)));
    float fade = smoothstep(0., .12, age) * (1. - smoothstep(.36, 1., age));
    vec3 color = mix(vec3(.08, .22, .24), vec3(.52, .72, .68), inner * .78);
    gl_FragColor = vec4(color, fade * (.51 * outer + .30 * inner * smoothstep(.16, .31, age)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }
  `,
 }), 1);
 const backs = new T.InstancedMesh(new T.SphereGeometry(1, 8, 5),
  new T.MeshStandardMaterial({ color: '#516454', roughness: .92 }), 1);
 rings.name = 'Wild fish rise rings';
 backs.name = 'Wild fish backs';
 for (const mesh of [rings, backs]) {
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
 }
 return { rings, backs, ages };
}

export function createWildlife(scene, groundHeight, water, world) {
 const { deck } = world;
 const rng = random(503);
 const riseRandom = random(2113);
 const birds = createFlyingBatch(scene, 'Wild birds', createBirdGeometry(), budgets.High.birds, .9);
 const insects = createFlyingBatch(scene, 'Shoreline insects', createInsectGeometry(), budgets.High.insects, 1.35);
 const flocks = [
  { x: deck.maxX - 26, z: deck.z + 1, radiusX: 21, radiusZ: 14, phase: -.18, height: 4.5, threshold: .14 },
  { x: 155, z: deck.z - 58, radiusX: 49, radiusZ: 54, phase: 1.2, height: 14, threshold: .40 },
  { x: -44, z: -105, radiusX: 64, radiusZ: 54, phase: 3.8, height: 17, threshold: .30 },
  { x: 38, z: 213, radiusX: 70, radiusZ: 64, phase: 2.1, height: 14, threshold: .24 },
 ].map(flock => ({
  ...flock, birds: Array.from({ length: 4 }, (_, i) => ({
   offset: i * .053, side: (i - 1.5) * 2.5, scale: lerp(.74, 1.17, rng()),
   phase: rng() * tau, tempo: lerp(8, 13, rng()),
  })),
 }));
 const sites = shorelineSites(groundHeight, deck).map(site => ({
  ...site, insects: Array.from({ length: 3 }, (_, i) => ({
   phase: rng() * tau, threshold: .13 + .22 * i, speed: lerp(1.5, 2.9, rng()),
   radius: lerp(.69, 1.85, rng()), height: lerp(.53, 1.53, rng()), size: lerp(.13, .24, rng()),
  })),
 }));
 const rise = { age: riseLifetime, x: 0, z: 0, size: 0, heading: 0 };
 const { rings, backs, ages } = createRiseMeshes(scene);
 const pose = new T.Object3D();
 pose.rotation.order = 'YXZ';
 let limits = budgets.Auto;
 let time = 0, birdActivity = 0, insectActivity = 0, riseIn = 1.9;

 function updateBirds(player, wind, light) {
  let count = 0;
  for (const flock of flocks) {
   const visible = smoothstep(birdActivity, flock.threshold, flock.threshold + .22);
   if (!visible || Math.hypot(flock.x - player.x, flock.z - player.z) > 225) continue;
   for (const bird of flock.birds) {
    if (count >= limits.birds) break;
    const angle = time * (.133 + .028 * wind) + flock.phase - bird.offset;
    const x = flock.x + flock.radiusX * Math.cos(angle) + bird.side * Math.cos(angle);
    const z = flock.z + flock.radiusZ * Math.sin(angle) + bird.side * Math.sin(angle);
    const distance = Math.hypot(x - player.x, z - player.z);
    const opacity = visible * (1 - smoothstep(distance, 130, 185));
    if (opacity < .02) continue;
    const height = Math.max(0, groundHeight(x, z)) + flock.height + 1.75 * Math.sin(angle * 2 + bird.offset);
    pose.position.set(x, height, z);
    pose.rotation.set(.09 * Math.cos(angle * 2), Math.atan2(-flock.radiusX * Math.sin(angle), flock.radiusZ * Math.cos(angle)), -.17);
    pose.scale.setScalar(bird.scale);
    pose.updateMatrix();
    birds.set(count++, pose.matrix, bird.phase, bird.tempo, opacity);
   }
  }
  birds.finish(count, time, light);
 }

 function updateInsects(player, wind, light) {
  let count = 0;
  if (insectActivity > .13) {
   for (const site of sites) {
    if (count >= limits.insects) break;
    const distance = Math.hypot(site.x - player.x, site.z - player.z);
    const proximity = 1 - smoothstep(distance, 14, 31);
    if (proximity < .02) continue;
    for (const insect of site.insects) {
     if (count >= limits.insects) break;
     const opacity = proximity * smoothstep(insectActivity, insect.threshold, insect.threshold + .19);
     if (opacity < .02) continue;
     const angle = time * insect.speed + insect.phase;
     const x = site.x + Math.cos(angle) * insect.radius + wind * .29 * Math.sin(time * 1.4 + insect.phase);
     const z = site.z + Math.sin(angle * .92) * insect.radius;
     pose.position.set(x, Math.max(0, groundHeight(x, z)) + insect.height + Math.sin(angle * 1.7) * .24, z);
     pose.rotation.set(.18 * Math.sin(angle), -angle, .3 * Math.sin(angle * .93));
     pose.scale.setScalar(insect.size);
     pose.updateMatrix();
     insects.set(count++, pose.matrix, insect.phase, 30 + insect.speed * 3, opacity);
    }
   }
  }
  insects.finish(count, time, light);
 }

 function scheduleRise(player, activity) {
  const radius = lerp(9, 23, riseRandom()), firstAngle = riseRandom() * tau;
  for (let attempt = 0; attempt < 7; attempt++) {
   const angle = firstAngle + attempt * 2.39996;
   const x = player.x + radius * Math.cos(angle), z = player.z + radius * Math.sin(angle);
   const depth = groundHeight(x, z);
   const atJetty = x >= deck.minX - 1 && x <= deck.maxX + 1 && Math.abs(z - deck.z) <= deck.width / 2 + .8;
   if (atJetty || depth > -.6 || depth < -45) continue;
   rise.x = x;
   rise.z = z;
   rise.age = 0;
   rise.size = lerp(.95, 1.45, riseRandom());
   rise.heading = riseRandom() * tau;
   return lerp(8, 4.7, activity) + riseRandom() * 4;
  }
  return 1.6;
 }

 function updateRises(player, dt, activity, overview) {
  rise.age = Math.min(riseLifetime, rise.age + dt);
  if (!overview) {
   riseIn -= dt * activity;
   if (riseIn <= 0 && rise.age >= riseLifetime) riseIn = scheduleRise(player, activity);
  }
  const { x, z, age, size, heading } = rise;
  rings.visible = !overview && age < riseLifetime && Math.hypot(x - player.x, z - player.z) < 45;
  backs.visible = rings.visible && age < .37;
  rings.count = Number(rings.visible);
  backs.count = Number(backs.visible);
  if (!rings.visible) return;
  const surface = water.renderedHeight(x, z);
  const slopeX = water.renderedHeight(x + .46, z) - water.renderedHeight(x - .46, z);
  const slopeZ = water.renderedHeight(x, z + .46) - water.renderedHeight(x, z - .46);
  pose.position.set(x, surface + .037, z);
  pose.rotation.set(-Math.atan(slopeZ / .92), 0, Math.atan(slopeX / .92));
  pose.scale.setScalar(size);
  pose.updateMatrix();
  rings.setMatrixAt(0, pose.matrix);
  ages.setX(0, age / riseLifetime);
  rings.instanceMatrix.needsUpdate = true;
  ages.needsUpdate = true;
  if (backs.visible) {
   const travel = age / .37;
   pose.position.set(x + Math.cos(heading) * .22 * travel, surface - .055 + .13 * Math.sin(Math.PI * travel), z - Math.sin(heading) * .22 * travel);
   pose.rotation.set(0, heading, -.26 * Math.cos(Math.PI * travel));
   pose.scale.set(.37, .11, .13);
   pose.updateMatrix();
   backs.setMatrixAt(0, pose.matrix);
   backs.instanceMatrix.needsUpdate = true;
  }
 }

 return {
  setQuality(quality) { limits = budgets[quality]; },
  update(state, player, dt, overview = false) {
   time += dt;
   const { wind, precipitation, visibility } = state.weather;
   const elevation = state.sunDirection.y;
   const daylight = smoothstep(elevation, -.06, .27);
   const calm = 1 - smoothstep(wind, .6, 2.6);
   const dry = 1 - smoothstep(precipitation, .04, .78);
   const approach = 1 - Math.exp(-dt * 1.5);
   birdActivity = lerp(birdActivity, daylight * (.43 + .57 * calm) * (.16 + .84 * dry) * Math.sqrt(visibility), approach);
   insectActivity = lerp(insectActivity, daylight * calm * dry, approach);
   const light = .53 + .65 * daylight;
   updateBirds(player, wind, light);
   if (overview) insects.finish(0, time, light);
   else updateInsects(player, wind, light);
   const crepuscular = smoothstep(elevation, -.17, .10) * (1 - .33 * smoothstep(elevation, .37, .77));
   const riseActivity = crepuscular * (.23 + .77 * calm) * dry;
   updateRises(player, dt, riseActivity, overview);
  },
 };
}
