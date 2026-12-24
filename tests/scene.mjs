import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three.module.js';
import {height, random, createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {populate} from '../src/props.js';
import {createReedbank} from '../src/reedbank.js';
import {createWalker} from '../src/walking.js';
import {createDinghy} from '../src/dinghy.js';
import {createLochCamera} from '../src/camera.js';
import {createUnderwaterView, depthTicks} from '../src/underwater.js';
import {createFishFollowView} from '../src/fish-follow-view.js';
import {createFishing} from '../src/fishing.js';
import {createTroutPopulation} from '../src/trout-population.js';
import {createPerchPopulation} from '../src/perch-population.js';
import {createCharPopulation} from '../src/char-population.js';
import {createFishHabitat} from '../src/fish-habitat.js';
import {createFishingPopulation} from '../src/fishing-population.js';
import {createPerchView, createCharView} from '../src/resident-fish-view.js';
import {createEnvironment} from '../src/environment.js';
import {createAtmosphere} from '../src/atmosphere.js';
import {createWeather} from '../src/weather.js';
import {createWildlife} from '../src/wildlife.js';

const forecast = createWeather(42);
const sameForecast = createWeather(42);
const otherForecast = createWeather(12345);
const conditionsSeen = new Set();
let previousWeather = { ...forecast.update(0) };
let seedChangedForecast = false;
for (let second = 0; second < 1200; second++) {
 const weather = forecast.update(1);
 assert.deepEqual(weather, sameForecast.update(1), 'The same seed reproduces the weather schedule');
 const otherWind = otherForecast.update(1).wind;
 seedChangedForecast ||= weather.wind !== otherWind;
 conditionsSeen.add(forecast.automaticCondition);
 assert.ok(weather.cloudCover >= 0 && weather.cloudCover <= 1);
 assert.ok(weather.precipitation >= 0 && weather.precipitation <= 1);
 assert.ok(weather.visibility > 0 && weather.visibility <= 1);
 assert.ok(weather.wind >= .4 && weather.wind <= 2.6);
 assert.ok(Math.abs(weather.wind - previousWeather.wind) < .2, 'Natural winds change gradually');
 assert.ok(Math.abs(weather.visibility - previousWeather.visibility) < .06, 'Natural visibility changes gradually');
 previousWeather = { ...weather };
}
assert.ok(seedChangedForecast);
assert.equal(conditionsSeen.size, 6);

const manual = createWeather(42);
const unaltered = createWeather(42);
const clear = { ...manual.update(0) };
manual.setOverride('Rain');
assert.deepEqual(manual.update(0), clear, 'Selecting an override does not jump');
const midRain = { ...manual.update(4) };
assert.ok(midRain.precipitation > clear.precipitation && midRain.precipitation < .85);
manual.setOverride('Mist');
assert.deepEqual(manual.update(0), midRain, 'Interrupting a blend preserves the displayed weather');
const mist = { ...manual.update(8) };
assert.ok(mist.visibility < clear.visibility && mist.precipitation === 0);
assert.deepEqual(manual.update(70), mist, 'The manual preset holds through forecast changes');
manual.setOverride('Auto');
assert.deepEqual(manual.update(0), mist, 'Resuming automatic weather does not jump');
assert.deepEqual(manual.update(8), unaltered.update(90), 'Auto rejoins the independently advancing forecast');

const environment = createEnvironment();
environment.setWeatherOverride('Clear');
assert.equal(environment.minute, 480, 'The loch starts at 08:00');
environment.update(720);
assert.equal(environment.minute, 840, 'Twelve real minutes advance six loch hours');
environment.setMinute(1439);
const beforeMidnight = environment.update(0);
const midnightSky = beforeMidnight.skyTop.clone();
const beforeMidnightSun = beforeMidnight.sunDirection.clone();
const atMidnight = environment.update(2);
assert.equal(environment.minute, 0);
assert.ok(atMidnight.skyTop.equals(midnightSky), 'The night palette is continuous across midnight');
assert.ok(atMidnight.sunDirection.distanceTo(beforeMidnightSun) < .005);

const pacedEnvironment = createEnvironment();
pacedEnvironment.setTimeRate(.5);
pacedEnvironment.update(120);
assert.equal(pacedEnvironment.minute, 510, 'Slow advances the clock at half speed');
pacedEnvironment.setTimeRate(0);
const pausedSun = pacedEnvironment.update(0).sunDirection.clone();
pacedEnvironment.setWeatherOverride('Rain');
const pausedWeather = pacedEnvironment.update(60);
assert.equal(pacedEnvironment.minute, 510, 'Paused holds the selected time');
assert.ok(pausedWeather.sunDirection.equals(pausedSun));
assert.ok(pausedWeather.weather.precipitation > .8, 'Weather advances with the clock paused');
pacedEnvironment.setMinute(1439);
pacedEnvironment.update(120);
assert.equal(pacedEnvironment.minute, 1439, 'The time slider still works while paused');
pacedEnvironment.setTimeRate(1);
assert.equal(pacedEnvironment.minute, 1439, 'Changing clock speed preserves the selected time');
pacedEnvironment.update(2);
assert.equal(pacedEnvironment.minute, 0, 'Normal time resumes and crosses midnight');

const lightScene = new T.Scene();
const litWater = createWater(lightScene);
const atmosphere = createAtmosphere(lightScene, litWater);
const testCamera = new T.Vector3();
const nightWaterLight = atMidnight.waterLight;
atmosphere.update(atMidnight, testCamera);
assert.equal(litWater.uniforms.sunStrength.value, 0, 'No daylight glints at midnight');
assert.ok(lightScene.fog.color.equals(atMidnight.fog));
let previousLight = nightWaterLight;
let previousSun = atMidnight.sunStrength;
for (let minute = 1; minute <= 1440; minute++) {
 environment.setMinute(minute);
 const light = environment.update(0);
 assert.ok(Math.abs(light.waterLight - previousLight) < .01, 'Water lighting follows the daylight smoothly');
 assert.ok(Math.abs(light.sunStrength - previousSun) < .04, 'Direct sunlight fades in and out smoothly');
 previousLight = light.waterLight;
 previousSun = light.sunStrength;
}
environment.setMinute(720);
const noon = environment.update(0);
atmosphere.update(noon, testCamera);
assert.ok(litWater.uniforms.ambientLight.value > nightWaterLight);
assert.ok(litWater.uniforms.sunStrength.value > 0 && litWater.uniforms.sun.value.equals(noon.sunDirection));
assert.ok(lightScene.fog.color.equals(noon.fog) && !noon.skyTop.equals(midnightSky));
const clearFogDensity = lightScene.fog.density;
environment.setWeatherOverride('Mist');
assert.equal(environment.minute, 720, 'Changing the weather preset keeps the clock');
const mistyNoon = environment.update(8);
atmosphere.update(mistyNoon, testCamera);
assert.ok(lightScene.fog.density > clearFogDensity);
assert.equal(lightScene.fog.density, mistyNoon.fogDensity);

const sky = lightScene.getObjectByName('Loch sky');
const streaks = lightScene.getObjectByName('Rain streaks');
assert.equal(streaks.visible, false, 'Mist does not produce rain streaks');
assert.equal(litWater.uniforms.precipitation.value, 0);
environment.setWeatherOverride('Rain');
const rain = environment.update(8);
const stillHeight = litWater.surfaceHeight(11, 22);
const beforeDrift = sky.material.uniforms.cloudDrift.value.clone();
atmosphere.update(rain, testCamera, .1);
assert.ok(sky.material.uniforms.cloudDrift.value.distanceTo(beforeDrift) > 0, 'Wind carries the cloud layers');
assert.equal(sky.material.uniforms.cloudCover.value, rain.weather.cloudCover);
assert.equal(litWater.uniforms.precipitation.value, rain.weather.precipitation);
assert.equal(litWater.surfaceHeight(11, 22), stillHeight, 'Rain rings change the shading and preserve wave height');
assert.equal(streaks.visible, true);
const autoStreakVertices = streaks.geometry.drawRange.count;
const streakBuffer = streaks.geometry.attributes.position;
atmosphere.setQuality('Eco');
atmosphere.update(rain, testCamera, .1);
assert.ok(streaks.geometry.drawRange.count < autoStreakVertices);
assert.equal(litWater.uniforms.fineRainRipples.value, false);
atmosphere.setQuality('High');
atmosphere.update(rain, testCamera, .1);
assert.ok(streaks.geometry.drawRange.count > autoStreakVertices);
assert.ok(streaks.geometry.drawRange.count <= streakBuffer.count);
assert.equal(streaks.geometry.attributes.position, streakBuffer, 'All quality levels reuse the rain buffer');
assert.equal(litWater.uniforms.fineRainRipples.value, true);
atmosphere.update(rain, new T.Vector3(0, 500, 0), .1);
assert.equal(streaks.visible, false, 'Overview does not render near-camera rain');
atmosphere.update(rain, testCamera, .1, true);
assert.equal(sky.visible, true, 'The cutaway retains the sky');
assert.equal(streaks.material.uniforms.cutaway.value, true, 'The cutaway keeps rain above the waterline');
atmosphere.update(rain, testCamera, .1);
assert.equal(streaks.material.uniforms.cutaway.value, false, 'Surfacing restores ordinary rain');
assert.equal(lightScene.fog.density, rain.fogDensity);
environment.setWeatherOverride('Clear');
atmosphere.update(environment.update(8), testCamera);
assert.equal(streaks.visible, false);
assert.equal(streaks.geometry.drawRange.count, 0);
assert.equal(litWater.uniforms.precipitation.value, 0);

assert.deepEqual([random(7)(),random(7)()], [random(7)(),random(7)()]);
assert.ok(height(0,0)<0);
assert.ok(height(38,-120)>0);
const scene = new T.Scene();
const groundHeight = createTerrain(scene);
const water = createWater(scene);
const world = populate(scene, groundHeight);
const reedbank = createReedbank(scene, groundHeight, water, world.bothy);
const instanceMatrix = new T.Matrix4();
const root = new T.Vector3();
for (const name of ['Reedbank cattails', 'Reedbank submerged plants', 'Reedbank rocks']) {
 const instances = scene.getObjectByName(name);
 assert.ok(instances.isInstancedMesh && instances.count > 0);
 if (name === 'Reedbank rocks') continue;
 for (let i = 0; i < instances.count; i++) {
  instances.getMatrixAt(i, instanceMatrix);
  root.setFromMatrixPosition(instanceMatrix);
  assert.ok(Math.abs(root.y - groundHeight(root.x, root.z)) < .0001, 'Reedbank plants root on rendered terrain');
 }
}
const marginBounds = [
 [150, 278, 71, 342], [-206, -53, -531, -330], [49, 186, -482, -330],
];
for (const [index, { area, sites, routes }] of reedbank.perchCover.margins.entries()) {
 const [minX, maxX, minZ, maxZ] = marginBounds[index];
 const inMargin = ({ x, z }) => x >= minX && x <= maxX && z >= minZ && z <= maxZ;
 const beds = scene.children.filter(mesh => mesh.name.startsWith(`${area.name} · reed bed`));
 assert.ok(beds.length >= 4 && beds.every(mesh => mesh.isInstancedMesh), 'Reeds span each marked shore in batches');
 for (const mesh of beds) {
  for (let i = 0; i < mesh.count; i++) {
   mesh.getMatrixAt(i, instanceMatrix);
   root.setFromMatrixPosition(instanceMatrix);
   assert.ok(inMargin(root));
   assert.ok(Math.abs(root.y - groundHeight(root.x, root.z)) < .0001 && root.y >= -1.551 && root.y <= .241);
  }
 }
 for (const point of [...sites, ...routes.flat()]) {
  assert.ok(inMargin(point) && groundHeight(point.x, point.z) < -1.55, 'Perch cover and routes sit in the marked shallows');
 }
}
const pads = scene.getObjectByName('Reedbank lily pads');
assert.ok(pads.count > 0);
const stems = scene.getObjectByName('Reedbank lily stems');
assert.equal(stems.count, pads.count);
water.uniforms.time.value = 14.6;
water.uniforms.wind.value = 2.6;
reedbank.update();
for (let i = 0; i < pads.count; i++) {
 pads.getMatrixAt(i, instanceMatrix);
 root.setFromMatrixPosition(instanceMatrix);
 assert.ok(Math.abs(root.y - water.renderedHeight(root.x, root.z) - .025) < .0001, 'Pads follow the visible waves');
 stems.getMatrixAt(i, instanceMatrix);
 const tip = new T.Vector3(0, .5, 0).applyMatrix4(instanceMatrix);
 const base = new T.Vector3(0, -.5, 0).applyMatrix4(instanceMatrix);
 assert.ok(tip.distanceTo(root) < .0001, 'Stem stays attached to the pad');
 assert.ok(Math.abs(base.y - groundHeight(base.x, base.z)) < .0001, 'Stem reaches the shelf');
}
water.uniforms.time.value = 0;
water.uniforms.wind.value = .8;
const cutaway = createUnderwaterView(scene, groundHeight, water);
const section = scene.getObjectByName('Waterline cutaway');
const shallowBait = new T.Vector3(258, water.renderedHeight(258, 62) - .34, 62);
const bankAngler = new T.Vector3(272, groundHeight(272, 62), 62);
const deepBait = new T.Vector3(120, water.renderedHeight(120, 45) - .34, 45);
const boatAngler = new T.Vector3(145, .2, 45);
cutaway.open(Math.PI / 2, 16 / 9);
assert.equal(cutaway.update(shallowBait, bankAngler, 1 / 60), true);
const shallowDepth = cutaway.depth;
const shallowDistance = cutaway.camera.position.distanceTo(shallowBait);
assert.ok(shallowDepth > 1 && shallowDepth < 5);
assert.ok(cutaway.scaleTop > 0 && cutaway.scaleBottom < 1 && cutaway.scaleBottom > cutaway.scaleTop);
const fisherman = bankAngler.clone().add(new T.Vector3(0, 1.8, 0)).project(cutaway.camera);
const bait = shallowBait.clone().project(cutaway.camera);
assert.ok(fisherman.x > -1 && bait.x < 1 && fisherman.y < 1 && fisherman.y > bait.y);
assert.equal(cutaway.update(deepBait, boatAngler, 1 / 60), true);
assert.ok(cutaway.depth > shallowDepth && cutaway.camera.position.distanceTo(deepBait) > shallowDistance);
assert.ok(cutaway.scaleBottom < 1, 'The offshore survey fits the full water column');
assert.deepEqual(depthTicks(2.4, 120), [0, .5, 1, 1.5, 2, 2.4]);
assert.deepEqual(depthTicks(24, 10), [0, 5, 10, 15, 20, 24]);
assert.deepEqual(depthTicks(2.05, 120), [0, .5, 1, 1.5, 2.05], 'The bed readout replaces a nearby tick');
cutaway.scaleZoom(.01);
assert.equal(cutaway.update(deepBait, boatAngler, 1), true);
assert.ok(cutaway.scaleBottom > 1, 'A close view can inspect the bait while clipping offscreen depth ticks');
cutaway.open(Math.PI / 2, 320 / 750);
water.uniforms.wind.value = 2.6;
cutaway.setVisible(true);
for (let frame = 0; frame < 12; frame++) {
 water.uniforms.time.value += 1 / 60;
 cutaway.orbit(16);
 assert.equal(cutaway.update(shallowBait, bankAngler, 1 / 60), true);
 const positions = section.geometry.attributes.position;
 const i = Math.floor(positions.count / 6) * 3;
 const top = new T.Vector3().fromBufferAttribute(positions, i);
 const bed = new T.Vector3().fromBufferAttribute(positions, i + 1);
 assert.ok(Math.abs(top.y - Math.max(bed.y, water.renderedHeight(top.x, top.z))) < .0001, 'The cut face follows the rendered wave');
 assert.ok(Math.abs(bed.y - groundHeight(bed.x, bed.z)) < .0001, 'The cut face ends at the lakebed');
 assert.ok(Math.abs(cutaway.clippingPlanes[0].distanceToPoint(top)) < .0001);
 assert.ok(cutaway.clippingPlanes[0].distanceToPoint(bankAngler) > 0, 'The clip plane preserves the angler');
 assert.ok(water.uniforms.cutBoundary.value > water.uniforms.cutDirection.value.dot(shallowBait), 'Opaque waves start behind the bait');
}
assert.equal(cutaway.update(new T.Vector3(38, 0, -120), bankAngler, 1 / 60), false, 'Dry land cannot host the cutaway');
cutaway.open(Math.PI / 2, 320 / 750);
const hull = new T.Vector3();
const rower = new T.Vector3();
cutaway.scaleZoom(.01);
for (let step = 0; step < 28; step++) {
 const offset = step * 5.5;
 hull.set(247 - offset, .1, 47);
 rower.set(hull.x + .6, .35, hull.z + .1);
 cutaway.survey(hull, rower, .2, step / 7);
 assert.equal(cutaway.isSurvey, true);
 assert.equal(cutaway.shoreOffset, 0);
 assert.equal(cutaway.waterSample.x, hull.x, 'The survey follows the hull while rowing');
 assert.equal(cutaway.waterSample.z, hull.z);
 const bed = groundHeight(hull.x, hull.z);
 assert.ok(Math.abs(cutaway.depth - (water.renderedHeight(hull.x, hull.z) - bed)) < 1e-6);
 const face = rower.clone().add(new T.Vector3(0, 1.9, 0)).project(cutaway.camera);
 const hullBed = new T.Vector3(hull.x, bed, hull.z).project(cutaway.camera);
 assert.ok(Math.abs(face.x) < .95 && Math.abs(face.y) < .95, 'The fisherman stays in frame as the dinghy turns');
 assert.ok(Math.abs(hullBed.x) < .95 && Math.abs(hullBed.y) < .95, 'The bed under the dinghy stays in frame when zoomed in');
}
const bankScout = new T.Vector3(270, groundHeight(270, 61), 61);
cutaway.survey(bankScout, bankScout, .2);
assert.ok(cutaway.shoreOffset > 0 && cutaway.shoreOffset <= 28);
assert.ok(cutaway.waterSample && cutaway.depth >= .65, 'Dry-bank scouting samples nearby water');
const inlandScout = new T.Vector3(330, groundHeight(330, 61), 61);
cutaway.survey(inlandScout, inlandScout, .2);
assert.equal(cutaway.waterSample, null, 'A dry inland view has no water depth');
assert.ok(Number.isFinite(cutaway.camera.position.y));
// Aboard at the reference depth, the opaque lip should be below the frame centreline bed.
cutaway.open(Math.PI / 2, 16 / 9);
const reedStation = new T.Vector3(258, .08, 64);
cutaway.survey(reedStation, reedStation, 1, 0);
const edge = section.geometry.attributes.position;
const lip = new T.Vector3().fromBufferAttribute(edge, (edge.count - 3) / 2 + 1);
assert.ok(lip.project(cutaway.camera).y < -1, 'Reedbank view exposes the sandy foreground');
assert.ok(cutaway.scaleBottom < 1 && cutaway.scaleBottom > .6);
cutaway.setVisible(false);
assert.equal(water.uniforms.reedSection.value.w, 0, 'Surface view clears the underwater tint');
assert.equal(section.visible, false);
water.uniforms.time.value = 0;
water.uniforms.wind.value = .8;
let meshes=0, triangles=0, instances=0;
scene.traverse(o=>{if(o.isMesh){meshes++; triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1); if(o.isInstancedMesh)instances+=o.count;}});
assert.ok(meshes>30 && instances>500 && Number.isFinite(triangles));
assert.ok(world.boat.isGroup);
assert.match(water.mesh.material.fragmentShader, /^[ \t]*#include <tonemapping_fragment>$/m);

const wildlifeScene = new T.Scene();
const wildlifeWater = createWater(wildlifeScene);
const wildlife = createWildlife(wildlifeScene, groundHeight, wildlifeWater, world);
const wildlifeEnvironment = createEnvironment();
const wildBirds = wildlifeScene.getObjectByName('Wild birds');
const wildInsects = wildlifeScene.getObjectByName('Shoreline insects');
const wildRise = wildlifeScene.getObjectByName('Wild fish rise rings');
const wildBack = wildlifeScene.getObjectByName('Wild fish backs');
function watchWildlife(seconds, overview = false) {
 for (let frame = 0; frame < seconds * 20; frame++) {
  wildlifeWater.uniforms.time.value += .05;
  wildlife.update(wildlifeEnvironment.update(.05), world.spawn, .05, overview);
 }
}

watchWildlife(2.3);
assert.ok(wildBirds.count > 0 && wildInsects.count > 0, 'Calm daylight has birds and bank insects');
assert.equal(wildRise.count, 0, 'Wildlife does not invent a fish rise');
const feedingPosition = new T.Vector3(world.spawn.x - 9, -.22, world.spawn.z);
wildlife.update(wildlifeEnvironment.update(0), world.spawn, 0, false, { position: feedingPosition, yaw: .6, lengthCm: 42 });
assert.equal(wildRise.count, 1, 'An ambient rise follows a resident feeding event');
assert.equal(wildBack.count, 1);
const wildlifeMatrix = new T.Matrix4();
wildRise.getMatrixAt(0, wildlifeMatrix);
const risePosition = new T.Vector3().setFromMatrixPosition(wildlifeMatrix);
assert.ok(groundHeight(risePosition.x, risePosition.z) < -.6, 'Fish rise in water');
assert.ok(Math.abs(risePosition.y - wildlifeWater.renderedHeight(risePosition.x, risePosition.z) - .037) < .001);
wildBirds.getMatrixAt(0, wildlifeMatrix);
const initialFlight = wildlifeMatrix.clone();
watchWildlife(.5);
wildBirds.getMatrixAt(0, wildlifeMatrix);
assert.ok(!wildlifeMatrix.equals(initialFlight), 'Birds follow their flight paths');
wildlife.setQuality('Eco');
watchWildlife(.05);
assert.ok(wildBirds.count <= 7 && wildInsects.count <= 10, 'Eco caps visible wildlife');
watchWildlife(.05, true);
assert.equal(wildInsects.count, 0);
assert.equal(wildRise.count, 0);
wildlifeEnvironment.setWeatherOverride('Rain');
watchWildlife(11);
assert.equal(wildBirds.count, 0, 'Heavy rain quiets bird activity');
assert.equal(wildInsects.count, 0);
assert.equal(wildRise.count, 0);
wildlifeEnvironment.setWeatherOverride('Clear');
wildlifeEnvironment.setMinute(0);
watchWildlife(12);
assert.equal(wildBirds.count, 0, 'The daytime birds settle after dark');
assert.equal(wildInsects.count, 0);
assert.equal(wildRise.count, 0);

const cueEvents = [];
const recordCue = (name, position, strength) => cueEvents.push({ name, position: position.clone(), strength });
const cueNamesSince = index => cueEvents.slice(index).map(event => event.name);
const walker = createWalker(world, groundHeight, recordCue);
const camera = new T.PerspectiveCamera();
const rig = createLochCamera(camera, groundHeight, world.bothy, walker.position);
const dt = 1 / 60;
function walk(forward, right, frames) {
 for (let frame = 0; frame < frames; frame++) {
  const previousY = walker.position.y;
  walker.update(forward, right, rig.yaw, dt);
  rig.update(forward, right, dt);
  assert.ok(Math.abs(walker.position.y - previousY) < .05, 'Walking should keep a continuous foot height');
  assert.ok(camera.position.y > groundHeight(camera.position.x, camera.position.z));
 }
}

walk(0, 1, 90);
assert.ok(walker.position.z < world.deck.z + world.deck.width / 2, 'The jetty edge blocks walking into water');
assert.ok(cueNamesSince(0).includes('woodStep'));
const atDeckEdge = cueEvents.length;
walk(0, 1, 90);
assert.equal(cueEvents.length, atDeckEdge, 'Pushing against the deck edge makes no extra footfalls');
walker.reset();
rig.follow();
walk(1, 0, 350);
assert.ok(walker.position.x > world.deck.maxX && walker.position.y > world.deck.y, 'The deck meets the bank');
assert.ok(cueNamesSince(atDeckEdge).includes('bankStep'));
walk(0, 1, 169);
assert.ok(walker.position.z > world.bothy.minZ && walker.position.z < world.bothy.maxZ);
walk(1, 0, 60);
assert.ok(walker.position.x < world.bothy.minX && walker.position.x > world.bothy.minX - .5, 'The bothy wall stops the fisherman');

const atBothy = walker.position.clone();
rig.showOverview();
rig.update(0, 0, dt);
assert.ok(camera.position.y > 500);
rig.follow();
walk(0, 0, 60);
assert.ok(walker.position.equals(atBothy), 'Overview preserves the walking position');
assert.ok(camera.position.distanceTo(atBothy) < 10);

walk(0, -1, 169);
walk(-1, 0, 360);
assert.ok(walker.position.distanceTo(world.spawn) < .4, 'The fisherman can walk back to the jetty start');

const dinghy = createDinghy(world, water, groundHeight, recordCue);
const wake = scene.getObjectByName('Dinghy wake');
assert.equal(wake.visible, false, 'A stationary boat starts without a wake');
walker.reset();
rig.follow();
assert.equal(dinghy.board(), false, 'The fisherman must walk over to the dinghy');
walk(1, 0, 47);
assert.equal(dinghy.canBoard(), true);
assert.equal(dinghy.board(), true);
assert.equal(dinghy.state, 'boarding');
assert.equal(dinghy.disembark(), false);
walker.stop();

function rockDinghy(frames, throttle = 0, steer = 0) {
 for (let frame = 0; frame < frames; frame++) {
  water.uniforms.time.value += dt;
  dinghy.update(water.uniforms.time.value, dt, throttle, steer);
  rig.update(0, 0, dt);
 }
}

rockDinghy(45);
assert.equal(dinghy.state, 'aboard');
assert.ok(world.fishermanBody.position.y < 0, 'The fisherman sits on the bench');
const wind = water.uniforms.wind.value;
water.uniforms.wind.value = 0;
rockDinghy(110);
assert.ok(Math.abs(world.boat.rotation.x) < 1e-4 && Math.abs(world.boat.rotation.z) < 1e-4, 'The hull levels out on flat water');
water.uniforms.wind.value = wind;
const firstSeat = walker.position.clone();
rig.showOverview();
rockDinghy(60);
assert.equal(dinghy.state, 'aboard', 'Overview preserves the boarding state');
assert.ok(firstSeat.distanceTo(walker.position) > .001, 'The seated fisherman rocks with the boat');
assert.ok(Math.abs(world.boat.rotation.x) > .001 && Math.abs(world.boat.rotation.z) > .001, 'Waves tilt the hull on both axes');
assert.ok(walker.position.distanceTo(world.boat.localToWorld(world.boatSeat.clone())) < 1e-6);
rig.follow();
const mooredX = world.boat.position.x;
const beforeRowing = cueEvents.length;
rockDinghy(372, 1);
assert.ok(world.boat.position.x < mooredX - 9, 'Forward rowing carries the boat out onto the loch');
assert.equal(wake.visible, true, 'Rowing creates a wake');
assert.ok(cueNamesSince(beforeRowing).includes('row'), 'Deployed oars sound on the rowing cycle');
function lastWakeX() {
 const { index, attributes, drawRange } = wake.geometry;
 return attributes.position.getX(index.getX(drawRange.count - 1));
}
assert.ok(lastWakeX() > world.boat.position.x + 1.5, 'The wake trails the stern when rowing forward');
assert.equal(dinghy.disembark(), false, 'The player stays aboard away from the jetty');
assert.ok(walker.position.distanceTo(world.boat.localToWorld(world.boatSeat.clone())) < 1e-6);
const underWayX = world.boat.position.x;
const beforeCoast = cueEvents.length;
rockDinghy(200);
assert.ok(world.boat.position.x < underWayX - 1, 'The dinghy coasts when rowing stops');
assert.equal(cueEvents.length, beforeCoast, 'Coasting produces no oar hits');
rockDinghy(330);
assert.equal(wake.visible, false, 'The wake dissipates once the boat stops');
rockDinghy(75, 0, -1);
assert.ok(dinghy.heading > .5, 'The dinghy can turn left at rest');
rockDinghy(75, 0, 1);
rockDinghy(120);
assert.ok(Math.abs(dinghy.heading) < .04, 'Right steering turns the bow back');
for (let frame = 0; frame < 900 && world.boat.position.x < mooredX - 2; frame++) rockDinghy(1, -1);
assert.ok(world.boat.position.x >= mooredX - 2, 'Backward rowing brings the dinghy back alongside');
assert.equal(wake.visible, true);
assert.ok(lastWakeX() < world.boat.position.x - 1.5, 'Backing up leaves the wake on the opposite side');
assert.equal(dinghy.canDisembark(), false, 'The dinghy has to slow down before stepping off');
rockDinghy(120);
assert.equal(dinghy.canDisembark(), true);
assert.equal(dinghy.disembark(), true);
assert.equal(dinghy.state, 'disembarking');
rockDinghy(45);
assert.equal(dinghy.state, 'ashore');
assert.equal(walker.position.y, world.deck.y);
assert.ok(Math.abs(walker.position.z - world.deck.z) < world.deck.width / 2);
assert.ok(Math.abs(world.fishermanBody.position.y) < 1e-6);
assert.equal(dinghy.canBoard(), true);

const returnedZ = walker.position.z;
walk(0, -1, 12);
assert.ok(walker.position.z < returnedZ - .5, 'Walking resumes on the jetty');
assert.equal(dinghy.board(), true);
rockDinghy(12);
dinghy.reset();
walker.reset();
rockDinghy(45);
assert.equal(dinghy.state, 'ashore');
assert.ok(walker.position.equals(world.spawn), 'Jetty reset clears a pending transfer');

walk(1, 0, 47);
assert.equal(dinghy.board(), true);
rockDinghy(45);
rockDinghy(47, 0, 1);
assert.ok(dinghy.heading < 0, 'Right steering can aim toward the jetty');
rockDinghy(372, 1);
assert.ok(world.boat.position.x > mooredX - .4, 'The hull stops against the jetty');
dinghy.reset();
walker.reset();
walk(1, 0, 47);
assert.equal(dinghy.board(), true);
rockDinghy(45);
rockDinghy(900, -1);
const shoreX = world.boat.position.x;
assert.ok(shoreX > mooredX + 4 && shoreX < world.deck.maxX - 2, 'The dinghy reaches the shallows without climbing onto land');
rockDinghy(90, -1);
assert.ok(Math.abs(world.boat.position.x - shoreX) < .001, 'Rowing toward the bank cannot push through it');
rockDinghy(660, 1);
assert.equal(wake.visible, true);
const wakePositions = wake.geometry.attributes.position;
const firstWakeZ = () => (wakePositions.getZ(1) + wakePositions.getZ(4)) / 2;
const oldTrailZ = firstWakeZ();
const straightZ = world.boat.position.z;
rockDinghy(132, 1, -1);
assert.ok(world.boat.position.z > straightZ + .5, 'Steering bends the rowing path');
assert.ok(Math.abs(firstWakeZ() - oldTrailZ) < 1e-5, 'The old wake stays in place when the dinghy turns');
dinghy.reset();
walker.reset();
assert.equal(world.boat.position.x, mooredX, 'Jetty reset returns the dinghy to its starting berth');
assert.equal(wake.visible, false, 'Jetty reset clears the old trail');

const catches = [];
const resident = createTroutPopulation(groundHeight, water);
const repeated = createTroutPopulation(groundHeight, water);
assert.equal(resident.fish.length, 440);
assert.ok(resident.habitatCount > 1000);
assert.equal(new Set(resident.fish.map(fish => fish.id)).size, 440);
const initial = resident.fish.map(fish => fish.position.clone());
assert.ok(initial.some(position => position.z < -300) && initial.some(position => position.z > 300), 'Fish occupy the far ends of the loch');
assert.ok(initial.some(position => position.x < -130) && initial.some(position => position.x > 200), 'Fish occupy both shores');
const fishEnvironment = createEnvironment();
for (let frame = 0; frame < 480; frame++) {
 const conditions = fishEnvironment.update(.125);
 water.uniforms.time.value += .125;
 resident.update(.125, conditions);
 repeated.update(.125, conditions);
 for (const [index, fish] of resident.fish.entries()) {
  assert.ok(fish.position.equals(repeated.fish[index].position), 'A fixed seed reproduces fish movement');
  const { x, y, z } = fish.position;
  assert.ok(y >= groundHeight(x, z) + .15 && y <= water.renderedHeight(x, z), 'Residents stay in the rendered water');
 }
}
assert.ok(resident.fish.filter((fish, i) => fish.position.distanceTo(initial[i]) > 5).length > 230, 'Fish patrol without a cast');
assert.equal(resident.claim, null);

const charScene = new T.Scene();
const charWater = createWater(charScene);
const deepHabitat = createFishHabitat(groundHeight, charWater);
const char = createCharPopulation(deepHabitat, charWater);
const sameChar = createCharPopulation(deepHabitat, charWater);
const charEnvironment = createEnvironment();
const charRoster = char.fish.slice();
assert.equal(charRoster.length, 44);
assert.equal(new Set(charRoster.map(fish => fish.id)).size, charRoster.length);
assert.equal(new Set(charRoster.map(fish => fish.basin)).size, 4);
assert.ok(charRoster.every(fish => fish.route.length === 4));
const visited = new Map(charRoster.map(fish => [fish, new Set()]));
const feedingChar = new Set();
const watchedChar = char.fish[12];
const followView = createFishFollowView(groundHeight, charWater);
followView.resize(16 / 9);
followView.open(watchedChar.yaw);
assert.equal(followView.update(watchedChar.position, 0), true);
const initialEye = followView.camera.position.clone();
for (let i = 0; i < 1280; i++) {
 const conditions = charEnvironment.update(.125);
 charWater.uniforms.time.value += .125;
 charWater.uniforms.wind.value = conditions.weather.wind;
 char.update(.125, conditions);
 sameChar.update(.125, conditions);
 if (i === 20) followView.orbit(80);
 if (i === 40) followView.scaleZoom(.65);
 assert.equal(followView.update(watchedChar.position, .125), true);
 const eye = followView.camera.position;
 assert.ok(eye.y < charWater.renderedHeight(eye.x, eye.z) - .13 && eye.y >= groundHeight(eye.x, eye.z) + .13);
 const onScreen = watchedChar.position.clone().project(followView.camera);
 assert.ok(Math.abs(onScreen.x) < .4 && Math.abs(onScreen.y) < .4 && onScreen.z < 1, 'The camera stays with the swimming fish');
 for (const [index, fish] of char.fish.entries()) {
  const { x, y, z } = fish.position;
  assert.equal(fish, charRoster[index], 'Resident IDs remain attached to the same fish');
  assert.ok(fish.position.equals(sameChar.fish[index].position), 'Following a fish leaves its seeded route unchanged');
  assert.ok(y >= groundHeight(x, z) + 1.09 && charWater.renderedHeight(x, z) - y > 10);
  visited.get(fish).add(fish.waypoint);
  if (fish.state === 'feeding') {
   feedingChar.add(fish);
   const { temperature, oxygen } = char.profileAt(fish);
   assert.ok(temperature < 11.1 && oxygen >= 6.45);
  }
 }
}
assert.ok(initialEye.distanceTo(followView.camera.position) > 2, 'Following moves the camera through the loch');
assert.ok(feedingChar.size >= 25);
assert.ok(charRoster.every(fish => visited.get(fish).size === fish.route.length), 'Char complete their deep circuits');
const updateCharView = createCharView(charScene, char, charWater);
const charBatch = charScene.getObjectByName('Resident Arctic char');
const deepSurvey = createUnderwaterView(charScene, groundHeight, charWater);
const surveyHull = new T.Vector3(110, 0, 47.5);
deepSurvey.open(Math.PI / 2, 16 / 9);
deepSurvey.survey(surveyHull, surveyHull, .125, 0);
updateCharView(deepSurvey.waterSample, null, 1);
assert.ok(charBatch.visible && charBatch.count >= 8, 'Regular Cutaway shows resident char above the deep shelf');
assert.ok(charRoster.some(fish => {
 const projected = fish.position.clone().project(deepSurvey.camera);
 return projected.z < 1 && Math.abs(projected.x) < .96 && Math.abs(projected.y) < .96
  && deepSurvey.clippingPlanes[0].distanceToPoint(fish.position) > 0;
}), 'A resident char is in the visible cross-section');
updateCharView(null, null, 1);
assert.equal(charBatch.visible, false, 'The char batch is hidden on the surface');

const perch = createPerchPopulation(groundHeight, water, reedbank.perchCover);
const quietPerch = createPerchPopulation(groundHeight, water, reedbank.perchCover);
const perchScene = new T.Scene();
const updatePerchView = createPerchView(perchScene, perch, water);
const perchBatch = perchScene.getObjectByName('Resident European perch');
const shoalingPerch = perch.fish.filter(fish => fish.shoal);
const adultPerch = perch.fish.filter(fish => fish.route);
assert.equal(perch.shoals.length, 13);
assert.ok(perch.shoals.every(shoal => shoalingPerch.filter(fish => fish.shoal === shoal).length === 6));
assert.equal(adultPerch.length, 8);
assert.ok(Math.min(...adultPerch.map(fish => fish.lengthCm)) > Math.max(...shoalingPerch.map(fish => fish.lengthCm)));
const originalPerch = perch.fish.slice();
const feedingPerch = new Set();
const adultWaypoints = new Map(adultPerch.map(fish => [fish, new Set()]));
function advancePerch(seconds) {
 for (let i = 0; i < seconds * 8; i++) {
  const conditions = fishEnvironment.update(.125);
  water.uniforms.time.value += .125;
  perch.update(.125, conditions);
  quietPerch.update(.125, conditions);
  for (const fish of perch.fish) {
   const { x, y, z } = fish.position;
   assert.ok(y >= groundHeight(x, z) + .15 && y < water.renderedHeight(x, z), 'Shoaling and fleeing perch keep to the water');
   if (fish.state === 'feeding') {
    feedingPerch.add(fish);
    adultWaypoints.get(fish)?.add(fish.waypoint);
   }
  }
 }
}

function shoalSpread() {
 return Math.max(...shoalingPerch.flatMap(fish => shoalingPerch
  .filter(neighbour => neighbour.shoal === fish.shoal)
  .map(neighbour => fish.position.distanceTo(neighbour.position))));
}

advancePerch(9);
assert.ok(feedingPerch.size > 1, 'Perch feed with the rod stowed');
assert.ok(shoalingPerch.every(fish => Math.hypot(fish.position.x - fish.shoal.x, fish.position.z - fish.shoal.z) < 2.4));
updatePerchView(new T.Vector3(263, -.5, 65), null, 1);
assert.equal(perchBatch.count, 15, 'The two original shoals and three adults are drawn beside the bothy');
updatePerchView(null, null, 1);
assert.equal(perchBatch.visible, false, 'The batch stays hidden outside the cutaway');
perch.disturb(new T.Vector3(200, 0, 45), .46, 13);
advancePerch(1);
assert.ok(perch.fish.every((fish, i) => fish.position.equals(quietPerch.fish[i].position)), 'Distant noise and changes of view leave perch paths alone');
assert.ok(adultPerch.every(fish => !fish.shoal && fish.route.length > 2));
assert.equal(new Set(adultPerch.map(fish => fish.route)).size, adultPerch.length);

const groupedSpread = shoalSpread();
const beforeAlarm = perch.fish.map(fish => fish.position.clone());
const disturbanceSource = createFishingPopulation(createTroutPopulation(groundHeight, water, { count: 0 }), perch);
disturbanceSource.disturb(new T.Vector3(259, 0, 63), .46, 13);
assert.ok(perch.fish.some(fish => fish.state === 'fleeing'));
assert.ok(perch.fish.every((fish, i) => fish.position.equals(beforeAlarm[i])), 'Disturbance changes direction without teleporting the fish');
advancePerch(2);
assert.ok(shoalSpread() > groupedSpread + 1, 'Shoalmates scatter in different directions');
const scatteredSpread = shoalSpread();
assert.ok(perch.fish.some(fish => fish.state === 'hiding'));
advancePerch(15);
assert.ok(shoalingPerch.every(fish => fish.state === 'shoaling' || fish.state === 'feeding'), 'The shoals re-form once the water is quiet');
assert.ok(shoalSpread() < scatteredSpread - 1);
assert.ok(shoalingPerch.every(fish => Math.hypot(fish.position.x - fish.shoal.x, fish.position.z - fish.shoal.z) < 2.4));
assert.equal(perch.fish.length, originalPerch.length);
assert.ok(perch.fish.every((fish, i) => fish === originalPerch[i]), 'The same individuals return to cover');
advancePerch(65);
for (const fish of adultPerch) {
 if (fish.id <= 15) assert.equal(adultWaypoints.get(fish).size, fish.route.length, 'Each bothy adult visits every patch on its route');
 assert.ok(fish.state === 'foraging' || fish.state === 'feeding', 'The adults resume independent foraging after disturbance');
}
for (const { area, sites } of reedbank.perchCover.margins) {
 const site = sites[0];
 const focus = new T.Vector3(site.x, -.85, site.z);
 updatePerchView(focus, null, 1);
 assert.ok(perchBatch.count >= 6, 'The nearest shoal draws in the cutaway on each marked shore');
 perch.disturb(focus, .46, 13);
 assert.ok(perch.fish.some(fish => fish.shoal?.id === site.id && fish.state === 'fleeing'));
 assert.ok(perch.fish.every(fish => fish.area === area || fish.state !== 'fleeing'), 'Disturbance stays in the local habitat');
 advancePerch(16);
 assert.ok(perch.fish.filter(fish => fish.shoal?.id === site.id).every(fish => fish.state === 'shoaling' || fish.state === 'feeding'));
 perch.setBait(focus, false);
 for (let i = 0; i < 30 && !perch.claim; i++) advancePerch(1);
 assert.equal(perch.claim?.shoal?.id, site.id, 'A resident perch can find settled bait beside the new reeds');
 perch.recover(perch.claim, 'Bait withdrawn');
 perch.setBait(null);
}
advancePerch(175);
for (const fish of adultPerch) assert.equal(adultWaypoints.get(fish).size, fish.route.length);

const catchPopulation = createTroutPopulation(groundHeight, water, { count: 1 });
const fixtureTrout = catchPopulation.fish[0];
const testBait = new T.Vector3(254, water.renderedHeight(254, 62) - .75, 62);
fixtureTrout.position.copy(testBait);
fixtureTrout.goal = { x: testBait.x + .5, z: testBait.z };
fixtureTrout.state = 'investigating';
fixtureTrout.appetite = .45;
fixtureTrout.caution = .60;
catchPopulation.setBait(testBait);
for (let i = 0; i < 15; i++) catchPopulation.update(.125, fishEnvironment.update(.125));
assert.equal(catchPopulation.claim, null, 'An inspection can end without a bite');
assert.ok(catchPopulation.events.some(event => event.id === fixtureTrout.id && event.reason === 'Inspected bait and passed'));
catchPopulation.setBait(null);
const fishing = createFishing(scene, world, groundHeight, water, createFishingPopulation(catchPopulation), record => catches.push(record), dinghy, recordCue);
const float = scene.getObjectByName('Fishing float');
const ripple = scene.getObjectByName('Fishing ripple');
const trout = scene.getObjectByName('Brown trout');
const tailVertices = trout.getObjectByName('Trout tail').geometry.attributes.position;
assert.equal(trout.visible, false);
assert.equal(fishing.enter(), false, 'Fishing is available at the bank spot');
walker.reset();
rig.follow();
walk(1, 0, 350);
walk(0, 1, 290);
walk(-1, 0, 70);
assert.equal(fishing.enter(), true);
rig.fish();
assert.equal(fishing.releaseCatch(), false, 'Release is only available after landing a trout');

function advanceFishing(frames) {
 for (let frame = 0; frame < frames; frame++) {
  water.uniforms.time.value += dt;
  dinghy.update(water.uniforms.time.value, dt, 0, 0, fishing.active);
  rig.update(0, 0, dt);
  catchPopulation.update(dt, fishEnvironment.update(dt));
  fishing.update(dt, rig.yaw);
 }
}

function advanceTo(state, timeout = 720) {
 for (let frame = 0; frame < timeout && fishing.state !== state; frame++) advanceFishing(1);
 assert.equal(fishing.state, state);
}

const beforeCancel = cueEvents.length;
fishing.press();
advanceFishing(30);
fishing.cancelPress();
assert.equal(fishing.state, 'ready', 'Cancelling a charge leaves the line ready');
assert.equal(cueEvents.length, beforeCancel, 'Cancelling a charge makes no cast or splash');

function introduceFixtureTrout() {
 const bait = fishing.baitPosition;
 fixtureTrout.position.set(bait.x - 1.1, bait.y, bait.z);
 fixtureTrout.previous.copy(fixtureTrout.position);
 fixtureTrout.lastWater.copy(fixtureTrout.position);
 fixtureTrout.goal = { x: bait.x + 1, z: bait.z };
 fixtureTrout.state = 'cruising';
 fixtureTrout.appetite = .94;
 fixtureTrout.stress = 0;
 fixtureTrout.caution = .2;
 fixtureTrout.ignoreUntil = 0;
 fixtureTrout.nextCheck = 0;
 fixtureTrout.decideAt = 0;
}

function cast(chargeFrames, setup = true) {
 const beforeCast = cueEvents.length;
 assert.equal(fishing.press(), true);
 advanceFishing(chargeFrames);
 fishing.release();
 advanceTo('airborne', 20);
 assert.deepEqual(cueNamesSince(beforeCast), ['cast'], 'The cast sounds when the float leaves the rod');
 advanceTo('floating', 100);
 assert.deepEqual(cueNamesSince(beforeCast), ['cast', 'splash'], 'The splash follows actual water contact');
 assert.ok(cueEvents.at(-1).position.distanceTo(float.position) < .15);
 assert.ok(groundHeight(float.position.x, float.position.z) < water.surfaceHeight(float.position.x, float.position.z));
 const projected = float.position.clone().project(camera);
 assert.ok(Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1, 'The fishing view includes the float');
 if (setup) introduceFixtureTrout();
}

cast(78);
assert.equal(fishing.underwaterSubject, scene.getObjectByName('Submerged bait').position);
const longCastX = float.position.x;
assert.equal(fishing.press(), true);
advanceFishing(60);
assert.ok(float.position.x > longCastX + 4, 'Reeling pulls the float back toward the bank');
fishing.release();
const pausedX = float.position.x;
advanceFishing(60);
assert.equal(float.position.x, pausedX, 'Releasing the reel keeps the float in place');
assert.equal(fishing.press(), true);
advanceFishing(240);
assert.equal(fishing.state, 'ready');
assert.equal(fishing.underwaterSubject, null, 'The view becomes unavailable when the float is retrieved');

cast(10);
assert.ok(float.position.x > longCastX + 5, 'A shorter charge gives a shorter cast on the same bearing');
advanceTo('investigating');
assert.equal(trout.visible, true, 'The trout appears and approaches before biting');
assert.equal(fishing.hookTimeLeft, 0, 'Investigating does not start the hook window');
const distanceToBait = () => Math.hypot(trout.position.x - float.position.x, trout.position.z - float.position.z);
const approachDistance = distanceToBait();
advanceFishing(15);
assert.ok(distanceToBait() < approachDistance, 'The trout swims toward the bait');
assert.equal(fishing.press(), true, 'The reel can interrupt the approach');
advanceFishing(6);
assert.equal(fishing.state, 'floating');
assert.equal(trout.visible, false, 'The trout loses interest when the bait moves');
fishing.release();
advanceFishing(18);
assert.equal(fishing.state, 'floating', 'A trout leaves when the bait moves');
assert.match(fixtureTrout.explanation, /moving bait/);
introduceFixtureTrout();
advanceTo('investigating');
advanceTo('bite');
assert.ok(distanceToBait() <= .25, 'The bite follows contact with the bait');
assert.ok(ripple.visible && fishing.hookTimeLeft > .5, 'The bite starts a splash and a hook window');
advanceTo('escaped', 121);
assert.equal(trout.visible, false);
assert.equal(fishing.escapeReason, 'Missed the bite.');
assert.equal(fishing.press(), true, 'A missed bite allows a new cast');
fishing.cancelPress();

cast(78);
float.position.x -= 40;
assert.ok(groundHeight(float.position.x, float.position.z) < water.surfaceHeight(float.position.x, float.position.z) - .4);
advanceFishing(5400);
assert.equal(fishing.state, 'floating', 'An empty cast never schedules a fish or bite');
assert.equal(catchPopulation.fish.length, 1);
assert.equal(trout.visible, false);
fishing.leave();
assert.equal(fishing.enter(), true);

function hookTrout() {
 cast(78);
 advanceTo('investigating');
 advanceTo('bite');
 assert.equal(fishing.press(), true);
 assert.equal(fishing.state, 'fighting');
 assert.equal(fishing.residentOnLine, fixtureTrout, 'The hooked fish is the resident that took the bait');
 assert.equal(trout.visible, true);
 assert.equal(float.visible, false);
 assert.equal(fishing.reeling, false, 'The hook press is separate from holding to reel');
 fishing.release();
}

hookTrout();
assert.equal(fishing.underwaterSubject, trout.position, 'The camera follows the hooked fish');
const firstTailPose = tailVertices.array.slice();
advanceFishing(8);
assert.notDeepEqual(tailVertices.array, firstTailPose, 'The trout flexes its tail during the fight');
const swimmingView = trout.position.clone().project(camera);
assert.ok(Math.abs(swimmingView.x) < 1 && Math.abs(swimmingView.y) < 1, 'The fight camera includes the trout');
fishing.press();
advanceFishing(90);
assert.equal(fishing.state, 'escaped');
assert.equal(fishing.escapeReason, 'The line snapped.');
assert.equal(float.visible, false);
assert.equal(ripple.visible, false);
assert.equal(trout.visible, false, 'An escaped trout clears the model');
fishing.release();

hookTrout();
advanceFishing(240);
assert.equal(fishing.state, 'escaped');
assert.equal(fishing.escapeReason, 'The line went slack.');
assert.equal(catches.length, 0, 'Escaped fish do not produce catch records');

hookTrout();
for (let frame = 0; frame < 720 && fishing.state === 'fighting'; frame++) {
 if (fishing.pulling && fishing.reeling) fishing.release();
 if (!fishing.pulling && !fishing.reeling) fishing.press();
 advanceFishing(1);
}
assert.equal(fishing.state, 'landed', 'Reeling between runs tires and lands the trout');
assert.equal(fishing.underwaterSubject, null, 'The view becomes unavailable on landing');
assert.equal(fishing.stamina, 0);
assert.equal(fishing.reeling, false);
assert.equal(float.visible, false);
advanceFishing(60);
assert.equal(trout.visible, true, 'The landed fish remains visible beside the fisherman');
assert.ok(trout.position.y > groundHeight(trout.position.x, trout.position.z), 'The landed fish is held above the bank');
const landedView = trout.position.clone().project(camera);
assert.ok(Math.abs(landedView.x) < 1 && Math.abs(landedView.y) < 1, 'The fishing camera includes the held trout');
assert.equal(catches.length, 1, 'A landed fish produces one record even while the summary stays open');
assert.equal(catches[0].species, 'Brown trout');
assert.equal(catches[0].location, 'Bothy bank');
assert.ok(catches[0].lengthCm > 0 && catches[0].weightKg > 0);
assert.ok(Number.isFinite(Date.parse(catches[0].landedAt)));
const catchAtLanding = { ...catches[0] };
const heldPosition = trout.position.clone();
const beforeRelease = cueEvents.length;
assert.equal(fishing.releaseCatch(), true);
assert.equal(fishing.state, 'releasing');
assert.equal(fishing.releaseCatch(), false, 'A release cannot be started twice');
assert.equal(fishing.press(), false, 'A new cast waits until the trout has swum away');
advanceFishing(36);
assert.ok(trout.position.x < heldPosition.x && trout.position.y < heldPosition.y, 'The trout moves down toward the loch');
assert.equal(cueEvents.length, beforeRelease, 'Lowering the trout is quiet until it enters the water');
advanceFishing(24);
assert.equal(ripple.visible, true, 'The returning trout splashes at the surface');
assert.ok(groundHeight(ripple.position.x, ripple.position.z) < water.surfaceHeight(ripple.position.x, ripple.position.z));
advanceTo('released');
assert.deepEqual(cueNamesSince(beforeRelease), ['splash'], 'Releasing the trout sounds once');
assert.equal(trout.visible, false, 'The released trout dives out of view');
assert.ok(trout.position.y < water.surfaceHeight(trout.position.x, trout.position.z));
assert.equal(fishing.releaseCatch(), false, 'A released trout cannot be released again');
assert.deepEqual(catches, [catchAtLanding], 'Release preserves the original catch record');

hookTrout();
fishing.press();
fishing.leave();
assert.equal(fishing.reeling, false, 'Leaving clears the active fight and reel input');
assert.equal(float.visible, false);
assert.equal(ripple.visible, false);
assert.equal(trout.visible, false, 'Leaving puts away the trout');
advanceFishing(180);
assert.equal(fishing.state, 'walking');
assert.equal(catches.length, 1, 'Leaving a fight does not record a catch');
assert.equal(fishing.enter(), true, 'Fishing can be restarted at the same spot');
assert.equal(fishing.state, 'ready');
cast(10);
advanceTo('investigating');
fishing.leave();
assert.equal(trout.visible, false, 'Leaving clears the approaching trout');
// Repeat the entire catch loop from the dinghy.
walker.reset();
rig.follow();
assert.equal(dinghy.dropAnchor(), false, 'Cannot anchor from land');
walk(1, 0, 47);
assert.equal(dinghy.board(), true);
rockDinghy(45);
assert.equal(fishing.enter(), false, 'Fishing requires the anchor');
assert.equal(dinghy.dropAnchor(), false, 'Do not anchor beside the jetty');
rockDinghy(372, 1);
assert.equal(dinghy.dropAnchor(), false, 'Slow the dinghy before anchoring');
rockDinghy(180);
assert.equal(dinghy.dropAnchor(), true);
assert.equal(dinghy.anchored, true);
const anchorRope = scene.getObjectByName('Anchor rope');
assert.equal(anchorRope.visible, true);
const anchoredPosition = world.boat.position.clone();
const anchoredHeading = dinghy.heading;
const beforeAnchoredInput = cueEvents.length;
const rougheningWeather = createWeather();
rougheningWeather.setOverride('Rain');
for (let frame = 0; frame < 480; frame++) {
 water.uniforms.wind.value = rougheningWeather.update(dt).wind;
 rockDinghy(1, 1, 1);
}
assert.ok(water.uniforms.wind.value > 2.5, 'Wind builds while the boat is anchored');
const waterVertex = water.mesh.geometry.attributes.position;
const vertexX = waterVertex.getX(400), vertexZ = waterVertex.getZ(400);
assert.ok(Math.abs(water.renderedHeight(vertexX, vertexZ) - water.surfaceHeight(vertexX, vertexZ)) < 1e-7);
assert.equal(world.boat.position.x, anchoredPosition.x);
assert.equal(world.boat.position.z, anchoredPosition.z);
assert.equal(dinghy.heading, anchoredHeading);
assert.equal(cueEvents.length, beforeAnchoredInput, 'Rowing input while anchored produces no cues');
assert.notEqual(world.boat.position.y, anchoredPosition.y, 'Anchored boat still rocks in waves');
assert.equal(wake.visible, false);
assert.equal(dinghy.disembark(), false);
assert.equal(fishing.enter(), true);
assert.equal(fishing.fromBoat, true);
rig.fish(-Math.PI / 2, true);
advanceFishing(1);
const beforeBlockedCast = cueEvents.length;
assert.equal(fishing.press(), true);
advanceFishing(78);
fishing.release();
advanceTo('ready', 20);
assert.equal(fishing.castBlocked, true);
assert.equal(cueEvents.length, beforeBlockedCast, 'A cast toward shore produces no release or impact cue');
fishing.leave();
assert.equal(fishing.enter(), true);
rig.fish(fishing.aimYaw, true);
advanceFishing(60);
const firstAngle = rig.yaw;
rig.orbit(-300, 0);
advanceFishing(60);
assert.ok(rig.yaw > firstAngle + 1, 'Boat fishing can aim beyond the bank arc');
cast(10);
assert.ok(Math.abs(float.position.z - anchoredPosition.z) > 8, 'A sideways cast lands away from the bow');
fishing.press();
advanceFishing(240);
assert.equal(fishing.state, 'ready');
fishing.leave();
assert.equal(fishing.enter(), true);
rig.fish(fishing.aimYaw, true);
advanceFishing(60);
// Catch and release, using the same hook and tension mechanics as the bank.
hookTrout();
const hookPosition = float.position.clone();
for (let frame = 0; frame < 900 && fishing.state === 'fighting'; frame++) {
 if (fishing.pulling && fishing.reeling) fishing.release();
 if (!fishing.pulling && !fishing.reeling) fishing.press();
 advanceFishing(1);
}
assert.equal(fishing.state, 'landed');
assert.equal(catches.length, 2);
assert.match(catches[1].location, /^Loch · /);
assert.equal(catches[1].position.x, hookPosition.x);
assert.equal(catches[1].position.z, hookPosition.z);
advanceFishing(60);
assert.ok(walker.position.distanceTo(world.boat.localToWorld(world.boatSeat.clone())) < 1e-6);
assert.equal(fishing.releaseCatch(), true);
advanceTo('released');
assert.equal(trout.visible, false);
assert.ok(trout.position.y < water.surfaceHeight(trout.position.x, trout.position.z));
assert.equal(catches.length, 2);
fishing.leave();
rig.showOverview();
rockDinghy(60);
assert.equal(dinghy.anchored, true);
assert.equal(dinghy.state, 'aboard');
assert.equal(dinghy.raiseAnchor(), true);
assert.equal(anchorRope.visible, false);
rig.row(dinghy.heading);
rockDinghy(202, 1);
assert.ok(world.boat.position.x < anchoredPosition.x - 4, 'Rowing resumes after raising anchor');
rockDinghy(180);
assert.equal(dinghy.dropAnchor(), true);
assert.equal(fishing.enter(), true);
fishing.leave();
dinghy.reset();
walker.reset();
assert.equal(dinghy.anchored, false);
assert.equal(anchorRope.visible, false);
assert.equal(wake.visible, false);
assert.equal(dinghy.state, 'ashore');
assert.ok(walker.position.equals(world.spawn));

// Reach the inside edge of Reedbank by rowing round the end of the jetty.
rig.follow();
walk(1, 0, 47);
assert.equal(dinghy.board(), true);
rockDinghy(45);
rockDinghy(232, 1);
rockDinghy(96);
rockDinghy(80, 0, -1);
rockDinghy(90);
rockDinghy(200, 1);
rockDinghy(108);
rockDinghy(80, 0, -1);
rockDinghy(90);
assert.equal(dinghy.dropAnchor(), true);
assert.equal(fishing.enter(), true);
rig.fish(fishing.aimYaw, true);
assert.equal(fishing.adjustBaitDepth(1), false, 'The control appears after the float lands');
cast(3);
const reedPocket = fishing.underwaterSubject;
assert.ok(reedPocket.x > 255 && reedPocket.x < 261 && reedPocket.z > 58 && reedPocket.z < 64);
assert.ok(Math.abs(fishing.baitDepth - .34) < 1e-8, 'Each cast begins at the original float depth');
assert.equal(fishing.adjustBaitDepth(1), true);
assert.equal(fishing.adjustBaitDepth(1), true);
assert.equal(fishing.adjustBaitDepth(1), true);
advanceFishing(12);
assert.ok(fishing.baitDepth > .34 && fishing.baitDepth < 1.09, 'Bait travels to its new depth');
advanceFishing(24);
assert.ok(Math.abs(fishing.baitDepth - 1.09) < 1e-8);
advanceTo('investigating');
assert.equal(fishing.adjustBaitDepth(-1), true);
assert.equal(fishing.state, 'floating', 'Changing the depth interrupts the approach');
advanceFishing(25);
assert.equal(fishing.state, 'floating', 'Changing depth makes the resident abandon its approach');
introduceFixtureTrout();
advanceTo('bite');
assert.ok(trout.position.distanceTo(fishing.underwaterSubject) < .25, 'The trout reaches the actual submerged bait');
assert.equal(fishing.adjustBaitDepth(1), false, 'Depth cannot change during a bite');
assert.equal(fishing.press(), true);
assert.equal(fishing.adjustBaitDepth(-1), false, 'Depth cannot change during a fight');
fishing.release();
advanceFishing(1);
assert.ok(trout.position.y < water.renderedHeight(trout.position.x, trout.position.z) - .50, 'The hooked trout starts its fight at bait depth');
fishing.leave();
assert.equal(fishing.enter(), true);
rig.fish(fishing.aimYaw, true);
cast(3);
assert.ok(Math.abs(fishing.baitDepth - .34) < 1e-8);
let steps = 0;
while (fishing.adjustBaitDepth(1)) steps++;
assert.ok(steps > 3, 'The line can be lowered to the local bed clearance');
water.uniforms.wind.value = 2.6;
for (let i = 0; i < 100; i++) {
 advanceFishing(1);
 const bait = fishing.underwaterSubject;
 assert.ok(bait.y >= groundHeight(bait.x, bait.z) + .179, 'The bait stays clear of the bed as waves pass');
}
assert.ok(fishing.baitDepth > 1.75);
assert.equal(fishing.press(), true);
advanceTo('ready');
fishing.release();
assert.equal(fishing.adjustBaitDepth(-1), false);
fishing.leave();

// Fish a real Reedbank shoal through the float rig with no perch positions forced.
const reedScene = new T.Scene();
const reedWater = createWater(reedScene);
const reedGround = createTerrain(reedScene, reedWater);
const reedWorld = populate(reedScene, reedGround);
const reedCover = createReedbank(reedScene, reedGround, reedWater, reedWorld.bothy).perchCover;
const reedPerch = createPerchPopulation(reedGround, reedWater, reedCover);
const reedTrout = createTroutPopulation(reedGround, reedWater, { count: 1 });
const reedPopulation = createFishingPopulation(reedTrout, reedPerch);
const reedEnvironment = createEnvironment();
const perchCatches = [];
const reedFishing = createFishing(reedScene, reedWorld, reedGround, reedWater, reedPopulation, record => perchCatches.push(record));
const perchModel = reedScene.getObjectByName('European perch');
const bankX = reedWorld.bothy.minX - 4.7, bankZ = reedWorld.bothy.maxZ + 4;
const reedRoster = reedPerch.fish.slice();
reedWorld.fisherman.position.set(bankX, reedGround(bankX, bankZ), bankZ);

function advanceReedFishing(frames) {
 for (let i = 0; i < frames; i++) {
  const conditions = reedEnvironment.update(dt);
  reedWater.uniforms.time.value += dt;
  reedWater.uniforms.wind.value = conditions.weather.wind;
  reedPopulation.update(dt, conditions);
  reedFishing.update(dt, Math.PI / 2);
 }
}

function reachReedState(state, limit) {
 for (let frame = 0; frame < limit && reedFishing.state !== state; frame++) advanceReedFishing(1);
 assert.equal(reedFishing.state, state);
}

advanceReedFishing(550);
assert.equal(reedFishing.enter(), true);
assert.equal(reedFishing.press(), true);
advanceReedFishing(5);
reedFishing.release();
reachReedState('floating', 120);
advanceReedFishing(540);
assert.equal(reedPerch.visitor, null, 'Perch stay away from the default shallow bait');
assert.equal(reedFishing.state, 'floating');
for (let i = 0; i < 3; i++) assert.equal(reedFishing.adjustBaitDepth(1), true);
advanceReedFishing(120);
assert.equal(reedPerch.visitor, null, 'Lowered bait must settle before perch start to inspect it');
assert.ok(Math.abs(reedFishing.baitDepth - 1.09) < .001);
reachReedState('investigating', 900);
assert.equal(reedFishing.fishName, 'Perch');
assert.equal(reedFishing.adjustBaitDepth(-1), true);
advanceReedFishing(60);
assert.equal(reedFishing.state, 'floating', 'A depth change breaks the approach');
assert.equal(reedFishing.adjustBaitDepth(1), true);
reachReedState('bite', 2700);

const hookedPerch = reedPerch.claim, hookBait = reedFishing.baitPosition.clone();
const competitor = reedTrout.fish[0];
assert.ok(reedRoster.includes(hookedPerch) && hookedPerch.position.distanceTo(hookBait) < .22);
assert.equal(reedFishing.residentOnLine, hookedPerch);
assert.equal(perchModel.visible, true);
assert.equal(reedScene.getObjectByName('Brown trout').visible, false);
competitor.position.copy(hookBait);
competitor.state = 'investigating';
competitor.appetite = 1;
competitor.caution = 0;
advanceReedFishing(60);
assert.equal(reedTrout.claim, null, 'A trout cannot take bait already claimed by a perch');
assert.equal(reedPopulation.claim, hookedPerch);

assert.equal(reedFishing.press(), true);
reedFishing.release();
advanceReedFishing(1);
assert.equal(reedFishing.underwaterSubject, perchModel.position);
assert.ok(perchModel.position.y < reedWater.renderedHeight(perchModel.position.x, perchModel.position.z) - .75);
assert.equal(reedTrout.assessBait(competitor), '', 'The hook is unavailable to other fish during the fight');
for (let frame = 0; frame < 900 && reedFishing.state === 'fighting'; frame++) {
 assert.equal(reedFishing.residentOnLine, hookedPerch);
 if (reedFishing.pulling && reedFishing.reeling) reedFishing.release();
 if (!reedFishing.pulling && !reedFishing.reeling) reedFishing.press();
 advanceReedFishing(1);
}
assert.equal(reedFishing.state, 'landed');
assert.equal(reedFishing.residentOnLine, hookedPerch);
assert.equal(reedFishing.press(), false, 'A new cast waits for release');
assert.equal(perchCatches.length, 1);
const [perchCatch] = perchCatches;
assert.equal(perchCatch.species, 'European perch');
assert.equal(perchCatch.location, 'Reedbank');
assert.equal(perchCatch.residentId, hookedPerch.id);
assert.equal(perchCatch.lengthCm, hookedPerch.lengthCm);
assert.equal(perchCatch.weightKg, hookedPerch.weightKg);
assert.equal(reedFishing.releaseCatch(), true);
reachReedState('released', 150);
assert.equal(perchModel.visible, false);
assert.equal(perchCatches.length, 1, 'Releasing does not write another catch');
assert.ok(hookedPerch.position.distanceTo(perchModel.position) < .09, 'The same perch returns at the end of its swim away');
advanceReedFishing(720);
assert.ok(reedPerch.fish.length === reedRoster.length && reedPerch.fish.every((fish, i) => fish === reedRoster[i]));
assert.ok(hookedPerch.state === 'feeding' || hookedPerch.state === (hookedPerch.shoal ? 'shoaling' : 'foraging'),
 'The released perch returns to its shoal or feeding route');

// Row to the deep shelf and land a resident char with the weighted rig.
const bottomScene = new T.Scene();
const bottomWater = createWater(bottomScene);
const bottomGround = createTerrain(bottomScene, bottomWater);
const bottomWorld = populate(bottomScene, bottomGround);
const bottomHabitat = createFishHabitat(bottomGround, bottomWater);
const bottomChar = createCharPopulation(bottomHabitat, bottomWater);
const bottomTrout = createTroutPopulation(bottomGround, bottomWater, { habitat: bottomHabitat });
const bottomRoster = bottomChar.fish.slice();
const bottomPopulation = createFishingPopulation(bottomTrout, null, bottomChar);
const bottomDinghy = createDinghy(bottomWorld, bottomWater, bottomGround);
const bottomEnvironment = createEnvironment();
const bottomCatches = [];
const bottomFishing = createFishing(bottomScene, bottomWorld, bottomGround, bottomWater, bottomPopulation,
 record => bottomCatches.push(record), bottomDinghy);
const sinker = bottomScene.getObjectByName('Bottom sinker');
const bottomLine = bottomScene.getObjectByName('Fishing line').geometry.attributes.position;
const charModel = bottomScene.getObjectByName('Arctic char');

function bottomStep(row = 0) {
 const conditions = bottomEnvironment.update(dt);
 bottomWater.uniforms.time.value += dt;
 bottomWater.uniforms.wind.value = conditions.weather.wind;
 bottomDinghy.update(bottomWater.uniforms.time.value, dt, row, 0, bottomFishing.active);
 bottomPopulation.update(dt, conditions);
 bottomFishing.update(dt, bottomFishing.aimYaw);
}

function bottomUntil(criterion, limit, row = 0) {
 for (let frame = 0; frame < limit && !criterion(); frame++) bottomStep(row);
 assert.ok(criterion());
}

assert.equal(bottomFishing.setRig('bottom'), false, 'Bottom fishing starts in the anchored dinghy');
bottomWorld.fisherman.position.x += 2;
assert.equal(bottomDinghy.board(), true);
bottomUntil(() => bottomDinghy.state === 'aboard', 50);
assert.equal(bottomFishing.enter(), false, 'The underway dinghy cannot deploy the rig');
bottomUntil(() => bottomWorld.boat.position.x < 115, 5400, 1);
bottomUntil(() => bottomDinghy.canAnchor(), 200);
assert.equal(bottomDinghy.dropAnchor(), true);
assert.equal(bottomFishing.enter(), true);
assert.equal(bottomFishing.rig, 'float');
assert.equal(bottomFishing.setRig('bottom'), true);
assert.equal(bottomFishing.press(), true);
bottomFishing.release();
assert.equal(bottomFishing.state, 'lowering');
assert.equal(bottomFishing.setRig('float'), false, 'The deployed rig must be retrieved before switching');
bottomUntil(() => bottomFishing.baitPosition && bottomFishing.baitDepth > 10, 200);
assert.equal(bottomChar.claim, null);
assert.equal(bottomChar.visitor, null);
assert.equal(bottomScene.getObjectByName('Fishing float').visible, false);
assert.ok(sinker.visible);
assert.equal(bottomFishing.underwaterSubject, bottomFishing.baitPosition);
assert.ok(Math.abs(bottomLine.getY(bottomLine.count - 1) - bottomFishing.baitPosition.y) < .001);
bottomUntil(() => bottomFishing.state === 'soaking', 450);
const bed = bottomGround(bottomFishing.baitPosition.x, bottomFishing.baitPosition.z);
assert.ok(Math.abs(bottomFishing.baitPosition.y - bed - 3) < .001);
const bottomCutaway = createUnderwaterView(bottomScene, bottomGround, bottomWater);
bottomCutaway.open(bottomFishing.castYaw, 16 / 9);
bottomCutaway.update(bottomFishing.underwaterSubject, bottomWorld.fisherman.position, dt, bottomFishing.castYaw, true);
for (const zoom of [.75, .44]) {
 bottomCutaway.scaleZoom(zoom);
 bottomCutaway.update(bottomFishing.underwaterSubject, bottomWorld.fisherman.position, 1, bottomFishing.castYaw, true);
 const closeBait = bottomFishing.baitPosition.clone().project(bottomCutaway.camera);
 assert.ok(Math.abs(closeBait.y) < .90 && Math.abs(closeBait.x) < .90, 'Zoom keeps the bottom bait in view');
}
bottomCutaway.open(bottomFishing.castYaw, 320 / 750);
bottomCutaway.update(bottomFishing.underwaterSubject, bottomWorld.fisherman.position, dt, bottomFishing.castYaw, true);
bottomCutaway.scaleZoom(.60);
bottomCutaway.update(bottomFishing.underwaterSubject, bottomWorld.fisherman.position, 1, bottomFishing.castYaw, true);
assert.ok(bottomFishing.baitPosition.clone().project(bottomCutaway.camera).y > -.25, 'Pinching keeps bait above the narrow fishing HUD');
assert.equal(bottomFishing.adjustBaitDepth(-1), true);
bottomUntil(() => bottomFishing.baitPosition.y - bed > 3.99, 60);
assert.equal(bottomFishing.adjustBaitDepth(1), true);
bottomUntil(() => Math.abs(bottomFishing.baitPosition.y - bed - 3) < .001, 60);

bottomUntil(() => bottomFishing.state === 'investigating', 2400);
assert.equal(bottomFishing.fishName, 'Char');
assert.ok(charModel.visible);
bottomUntil(() => bottomFishing.state === 'bite', 950);
const hookedChar = bottomFishing.residentOnLine;
const hookAt = hookedChar.position.clone();
assert.ok(bottomRoster.includes(hookedChar));
assert.ok(hookAt.distanceTo(bottomFishing.baitPosition) < .2);
assert.equal(bottomFishing.press(), true);
bottomFishing.release();
bottomStep();
assert.equal(bottomFishing.state, 'fighting');
assert.equal(bottomFishing.underwaterSubject, charModel.position);
assert.ok(Math.abs(charModel.position.y - hookAt.y) < .1, 'The hooked char begins at the bite depth');
for (let i = 0; i < 1200 && bottomFishing.state === 'fighting'; i++) {
 assert.equal(bottomFishing.residentOnLine, hookedChar);
 if (bottomFishing.pulling && bottomFishing.reeling) bottomFishing.release();
 if (!bottomFishing.pulling && !bottomFishing.reeling) bottomFishing.press();
 bottomStep();
}
assert.equal(bottomFishing.state, 'landed');
assert.equal(bottomCatches.length, 1);
const [charCatch] = bottomCatches;
assert.equal(charCatch.species, 'Arctic char');
assert.equal(charCatch.residentId, hookedChar.id);
assert.equal(charCatch.lengthCm, hookedChar.lengthCm);
assert.equal(charCatch.weightKg, hookedChar.weightKg);
assert.deepEqual(charCatch.position, { x: hookAt.x, z: hookAt.z });
assert.equal(bottomFishing.releaseCatch(), true);
bottomUntil(() => bottomFishing.state === 'released', 150);
assert.equal(hookedChar.state, 'recovering');
assert.ok(hookedChar.position.distanceTo(charModel.position) < .1, 'The resident resumes simulation at the release point');
bottomUntil(() => hookedChar.state === 'cruising', 2100);
assert.ok(bottomChar.fish.every((fish, index) => fish === bottomRoster[index]));
assert.equal(bottomCatches.length, 1);
assert.equal(bottomDinghy.anchored, true);
assert.equal(bottomFishing.setRig('float'), true);
bottomPopulation.setBait(hookAt, false);
for (let i = 0; i < 180; i++) bottomStep();
assert.equal(bottomChar.claim, null, 'The float rig remains a separate technique');

console.log({meshes,triangles,instances});
