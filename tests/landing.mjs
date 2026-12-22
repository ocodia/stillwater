import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3, Scene} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {createTerrain} from '../src/terrain.js';
import {populate} from '../src/props.js';
import {buildLanding} from '../src/landing.js';
import {createWalker} from '../src/walking.js';

const bytes = await readFile(new URL('../assets/environment/landing.glb',import.meta.url));
const {scene: library} = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
const scene = new Scene();
const ground = createTerrain(scene);
const world = populate(scene,ground);
const landing = buildLanding(library,world,ground);
world.landingObstacles = landing.userData.obstacles;
let triangles = 0;
for (const mesh of landing.children) {
 assert.ok(mesh.geometry.attributes.color, mesh.name);
 assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
 triangles += mesh.geometry.index.count/3 * mesh.count;
}
assert.ok(triangles < 150000);
const jetty = new Box3().setFromObject(landing.getObjectByName('Jetty'));
assert.ok(Math.abs(jetty.min.x - world.deck.minX) < .02);
assert.ok(Math.abs(jetty.max.x - world.deck.maxX) < .02);
const walker = createWalker(world,ground);
function walk(w,d,frames) {
 for (let i=0;i<frames;i++) walker.update(w,d,-Math.PI/2,1/60);
}
walk(1,0,340);
walk(0,1,169);
walk(1,0,60);
assert.ok(walker.position.x > 273.5 && walker.position.x < 274);
walk(-1,0,76);
walk(0,1,122);
assert.ok(Math.hypot(walker.position.x-269.3,walker.position.z-60.5)<.6);
console.log({triangles,bytes:bytes.length});
