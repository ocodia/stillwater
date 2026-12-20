import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three.module.js';
import {height, random, createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {populate} from '../src/props.js';
import {createWalker} from '../src/walking.js';
import {createLochCamera} from '../src/camera.js';
import {createFishing} from '../src/fishing.js';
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
assert.ok(water.mesh.material.fragmentShader.includes('\n#include <tonemapping_fragment>'));

const walker = createWalker(world, groundHeight);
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
walker.reset();
rig.follow();
walk(1, 0, 350);
assert.ok(walker.position.x > world.deck.maxX && walker.position.y > world.deck.y, 'The deck meets the bank');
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

const fishing = createFishing(scene, world, groundHeight, water);
const float = scene.getObjectByName('Fishing float');
assert.equal(fishing.enter(), false, 'Fishing is available at the bank spot');
walker.reset();
rig.follow();
walk(1, 0, 350);
walk(0, 1, 290);
walk(-1, 0, 70);
assert.equal(fishing.enter(), true);
rig.fish();

function advanceFishing(frames) {
 for (let frame = 0; frame < frames; frame++) {
  water.uniforms.time.value += dt;
  rig.update(0, 0, dt);
  fishing.update(dt, rig.yaw);
 }
}

fishing.press();
advanceFishing(30);
fishing.cancelPress();
assert.equal(fishing.state, 'ready', 'Cancelling a charge leaves the line ready');

function cast(chargeFrames) {
 assert.equal(fishing.press(), true);
 advanceFishing(chargeFrames);
 fishing.release();
 advanceFishing(20);
 assert.equal(fishing.state, 'airborne');
 advanceFishing(100);
 assert.equal(fishing.state, 'floating');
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
fishing.leave();
assert.equal(float.visible, false, 'Leaving clears the active line and float');
assert.equal(fishing.enter(), true, 'Fishing can be restarted at the same spot');
fishing.leave();
console.log({meshes,triangles,instances});
