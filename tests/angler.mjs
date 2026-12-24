import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3, Scene, Vector3} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {fitAngler} from '../src/angler.js';
import {createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {populate} from '../src/props.js';
import {createWalker} from '../src/walking.js';
import {createDinghy} from '../src/dinghy.js';

const scene = new Scene();
const water = createWater(scene), ground = createTerrain(scene,water);
const world = populate(scene,ground);
const walker = createWalker(world,ground);
const dinghy = createDinghy(world,water,ground);
const bytes = await readFile(new URL('../assets/models/angler.glb',import.meta.url));
const library = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
const {boat,legs,oars,arms} = world;
assert.throws(()=>fitAngler(new Scene(),world),/Missing angler/);
assert.ok(boat.children[0].visible,'An incomplete kit must leave the proxies intact');
const pose = fitAngler(library.scene,world);
const hull = boat.getObjectByName('ClinkerHull');
hull.geometry.computeBoundingBox();
const bounds = hull.geometry.boundingBox;
assert.ok(bounds.min.x>=-2.11 && bounds.max.x<=2.10);
assert.ok(bounds.min.z>=-.88 && bounds.max.z<=.88);
assert.ok(bounds.min.y<0 && bounds.max.y>.3);
const dt=1/60;
function step(throttle=0){
 water.uniforms.time.value+=dt;
 dinghy.update(water.uniforms.time.value,dt,throttle);
 pose(dinghy,{active:false});
}
step();
scene.updateMatrixWorld(true);
for (const leg of legs) {
 const foot = new Box3().setFromObject(leg.getObjectByName('Wellies'));
 assert.ok(Math.abs(foot.min.y-world.deck.y)<.001);
}
for(let i=0;i<47;i++) walker.update(1,0,-Math.PI/2,dt);
assert.ok(dinghy.board());
walker.stop();
for(let i=0;i<45;i++) step();
assert.equal(dinghy.state,'aboard');
// Get both rowlocks clear of the jetty before checking the full stroke.
for(let i=0;i<260;i++) step(1);
let submerged=false, lifted=false, squared=false, feathered=false;
for(let frame=0;frame<132;frame++){
 step(1);
 for(let i=0;i<2;i++){
  const side=i?1:-1;
  const grip=oars[i].localToWorld(new Vector3(0,0,-side*.46));
  const palm=arms[1-i].getObjectByName('Cuff').localToWorld(new Vector3(0,-.289,.029));
  assert.ok(palm.distanceTo(grip)<.008,'Palm follows the grip through each stroke');
  const toe=boat.worldToLocal(legs[i].getObjectByName('Wellies').localToWorld(new Vector3(0,-.53,.06)));
  assert.ok(Math.abs(toe.y-.118)<.035,'Seated boots stay on the floorboards');
  const blade=oars[i].localToWorld(new Vector3(0,0,side*1.24));
  const offset=blade.y-water.renderedHeight(blade.x,blade.z);
  submerged ||= offset<0;
  lifted ||= offset>.2;
  squared ||= offset<-.1 && Math.abs(oars[i].rotation.z)>1.4;
  feathered ||= offset>.2 && Math.abs(oars[i].rotation.z)<.05;
 }
}
assert.ok(lifted && submerged && squared && feathered);
for(let i=0;i<210;i++) step();
assert.ok(dinghy.dropAnchor());
for(let i=0;i<60;i++) step();
for(const oar of oars) assert.ok(Math.abs(oar.rotation.y)>1.5);
dinghy.reset();
walker.reset();
step();
assert.ok(walker.position.equals(world.spawn));
console.log('Blender hull bounds, boarding, grip, foot placement, oar stroke and anchoring passed.');
