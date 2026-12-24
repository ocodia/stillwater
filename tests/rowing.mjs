import assert from 'node:assert/strict';
import {Scene} from '../assets/vendor/three.module.js';
import {createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {populate} from '../src/props.js';
import {createDinghy} from '../src/dinghy.js';

const scene = new Scene();
const water = createWater(scene);
const ground = createTerrain(scene, water);
water.uniforms.wind.value = 0;

function trial(fps) {
 const world = populate(scene, ground);
 const {boat, fisherman, fishermanBody} = world;
 let hits = 0;
 const dinghy = createDinghy(world, water, ground, (name, point) => {
  if (name !== 'row') return;
  hits++;
  assert.ok(point.y < water.renderedHeight(point.x, point.z), 'Loaded blade is in the water');
 });
 function run(seconds, throttle = 0, steer = 0) {
  for (let i = 0; i < Math.round(seconds*fps); i++) {
   water.uniforms.time.value += 1/fps;
   dinghy.update(water.uniforms.time.value, 1/fps, throttle, steer);
  }
 }
 function start() {
  dinghy.reset();
  fisherman.position.copy(world.spawn);
  fisherman.position.x += 2;
  assert.ok(dinghy.board());
  run(1);
  boat.position.x = 200;
  run(.5);
  hits = 0;
 }
 start();
 run(.3, 1);
 assert.equal(boat.position.x, 200, 'No thrust during the reach');
 assert.ok(fishermanBody.rotation.x > .2);
 run(.8, 1);
 assert.equal(hits, 2);
 assert.ok(fishermanBody.rotation.x < -.1);
 assert.ok(Math.abs(boat.rotation.z) > .001, 'Weight shift pitches the hull on flat water');
 const finish = boat.position.x;
 run(.5, 1);
 const glide = finish - boat.position.x;
 const midway = boat.position.x;
 run(.5, 1);
 assert.ok(glide > midway - boat.position.x, 'The hull slows during recovery');
 assert.equal(hits, 2);
 const startCruise = boat.position.x;
 run(11, 1);
 const cruise = (startCruise - boat.position.x)/11;
 const release = boat.position.x;
 const entries = hits;
 run(16);
 assert.equal(entries, hits);
 const coast = release - boat.position.x;
 run(1.2, 0, -1);
 const turn = dinghy.heading;
 run(.5);
 assert.ok(dinghy.heading > turn, 'Turn continues briefly under momentum');
 assert.ok(dinghy.dropAnchor());
 const held = boat.position.clone();
 run(2, 1, 1);
 assert.equal(held.x, boat.position.x);
 assert.equal(held.z, boat.position.z);
 start();
 run(.1, 1);
 run(3);
 assert.ok(boat.position.x < 199.8 && boat.position.x > 198, 'Tap produces a short pull');
 assert.equal(hits, 2);
 start();
 run(1.1, 1);
 const forward = boat.position.x;
 run(1.3, -1);
 const braking = boat.position.x;
 run(1, -1);
 assert.ok(braking < forward && boat.position.x > braking, 'Reverse brakes before backing up');
 return {fps, cruise, coast, turn};
}
const trials = [30,60,120].map(trial);
console.table(trials);
for (const trial of trials) {
 assert.ok(trial.cruise > 1.8 && trial.cruise < 2.6);
 assert.ok(trial.coast >= 4 && trial.coast <= 6);
 for (const field of ['cruise','coast','turn']) assert.ok(Math.abs(trial[field]/trials[0][field]-1)<.05);
}
