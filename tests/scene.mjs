import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three.module.js';
import {height, random, createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {populate} from '../src/props.js';
import {createWalker} from '../src/walking.js';
import {createLochCamera} from '../src/camera.js';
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
console.log({meshes,triangles,instances});
