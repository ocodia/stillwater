import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three.module.js';
import {height, random, createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {populate} from '../src/props.js';
import {createWalker} from '../src/walking.js';
import {createDinghy} from '../src/dinghy.js';
import {createLochCamera} from '../src/camera.js';
import {createFishing} from '../src/fishing.js';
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
assert.equal(wildRise.count, 1, 'An ambient rise can occur with no cast in progress');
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
rockDinghy(150, 1);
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
rockDinghy(120);
assert.equal(wake.visible, false, 'The wake dissipates once the boat stops');
rockDinghy(25, 0, -1);
assert.ok(dinghy.heading > .5, 'The dinghy can turn left at rest');
rockDinghy(25, 0, 1);
assert.ok(Math.abs(dinghy.heading) < 1e-6, 'Right steering turns the bow back');
for (let frame = 0; frame < 480 && world.boat.position.x < mooredX - 2; frame++) rockDinghy(1, -1);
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
rockDinghy(22, 0, 1);
assert.ok(dinghy.heading < 0, 'Right steering can aim toward the jetty');
rockDinghy(150, 1);
assert.ok(world.boat.position.x > mooredX - .4, 'The hull stops against the jetty');
rockDinghy(3, 0, -1);
rockDinghy(480, -1);
const shoreX = world.boat.position.x;
assert.ok(shoreX > mooredX + 4 && shoreX < world.deck.maxX - 2, 'The dinghy reaches the shallows without climbing onto land');
rockDinghy(90, -1);
assert.equal(world.boat.position.x, shoreX, 'Rowing toward the bank cannot push through it');
rockDinghy(95, 1);
assert.equal(wake.visible, true);
const wakePositions = wake.geometry.attributes.position;
const firstWakeZ = () => (wakePositions.getZ(1) + wakePositions.getZ(4)) / 2;
const oldTrailZ = firstWakeZ();
const straightZ = world.boat.position.z;
rockDinghy(48, 1, -1);
assert.ok(world.boat.position.z > straightZ + .5, 'Steering bends the rowing path');
assert.ok(Math.abs(firstWakeZ() - oldTrailZ) < 1e-5, 'The old wake stays in place when the dinghy turns');
dinghy.reset();
walker.reset();
assert.equal(world.boat.position.x, mooredX, 'Jetty reset returns the dinghy to its starting berth');
assert.equal(wake.visible, false, 'Jetty reset clears the old trail');

const catches = [];
const fishing = createFishing(scene, world, groundHeight, water, record => catches.push(record), dinghy, recordCue);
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

function cast(chargeFrames) {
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
}

cast(78);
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

cast(10);
assert.ok(float.position.x > longCastX + 5, 'A shorter charge gives a shorter cast on the same bearing');
advanceTo('investigating');
assert.equal(trout.visible, true, 'The trout appears and approaches before biting');
assert.equal(fishing.hookTimeLeft, 0, 'Investigating does not start the hook window');
const distanceToBait = () => Math.hypot(trout.position.x - float.position.x, trout.position.z - float.position.z);
const approachDistance = distanceToBait();
advanceFishing(6);
assert.ok(distanceToBait() < approachDistance, 'The trout swims toward the bait');
assert.equal(fishing.press(), true, 'The reel can interrupt the approach');
advanceFishing(6);
assert.equal(fishing.state, 'floating');
assert.equal(trout.visible, false, 'The trout loses interest when the bait moves');
fishing.release();
advanceFishing(30);
assert.equal(fishing.state, 'floating', 'Moving the bait resets its settling time');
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
advanceFishing(720);
assert.equal(fishing.state, 'floating', 'Bait outside the patrol area cannot trigger a bite');
assert.equal(trout.visible, false);
fishing.leave();
assert.equal(fishing.enter(), true);

function hookTrout() {
 cast(78);
 advanceTo('investigating');
 advanceTo('bite');
 assert.equal(fishing.press(), true);
 assert.equal(fishing.state, 'fighting');
 assert.equal(trout.visible, true);
 assert.equal(float.visible, false);
 assert.equal(fishing.reeling, false, 'The hook press is separate from holding to reel');
 fishing.release();
}

hookTrout();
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
rockDinghy(150, 1);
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
rockDinghy(90, 1);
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

console.log({meshes,triangles,instances});
