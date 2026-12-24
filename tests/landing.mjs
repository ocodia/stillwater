import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3, Scene, Raycaster, Vector3, PerspectiveCamera} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {createTerrain} from '../src/terrain.js';
import {populate} from '../src/props.js';
import {createBankCover} from '../src/bank-cover.js';
import {buildLanding,landingDetail} from '../src/landing.js';
import {createLandingWeather} from '../src/landing-material.js';
import {createWater} from '../src/water.js';
import {createLochCamera} from '../src/camera.js';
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
// Use the actual rendered kit, including instancing offsets, to check the
// walking plane, paired boards and the depth of both masonry openings.
const pier=landing.getObjectByName('Jetty'), cottage=landing.getObjectByName('Bothy');
for (const part of [pier,cottage]) {
 const {position,uv,uv1}=part.geometry.attributes;
 assert.equal(uv.count,position.count);
 assert.equal(uv1.count,position.count);
 assert.ok(uv.array.every(Number.isFinite) && uv1.array.every(Number.isFinite));
 for(let i=0;i<uv1.count;i++) {
  const id=uv1.getX(i);
  assert.ok(Number.isInteger(id) && id>=0 && id<=11);
 }
}
// Posts and their bolts project past the walking surface.
const deckTop=new Box3(), point=new Vector3();
const {position,uv1}=pier.geometry.attributes;
for(let i=0;i<position.count;i++) {
 point.fromBufferAttribute(position,i).add(world.jetty.position);
 if (uv1.getX(i)===1 && Math.abs(point.y-world.deck.y)<.001) deckTop.expandByPoint(point);
}
assert.ok(Math.abs(deckTop.min.z-world.deck.z+world.deck.width/2)<.02);
assert.ok(Math.abs(deckTop.max.z-world.deck.z-world.deck.width/2)<.02);
const ray=new Raycaster();
for(let i=0;i<31;i++) for (const offset of [-.15,.15]) {
 ray.set(new Vector3(world.jetty.position.x+i*.6+offset,world.deck.y+.5,world.deck.z),new Vector3(0,-1,0));
 const [hit]=ray.intersectObject(pier);
 assert.ok(hit && Math.abs(hit.point.y-world.deck.y)<.001);
}
const faceAt=(z,y)=>{
 const p=world.hut.position;
 ray.set(new Vector3(p.x-6,p.y+y,p.z+z),new Vector3(1,0,0));
 return ray.intersectObject(cottage)[0].point.x-p.x;
};
const face=faceAt(-1.52,1.3);
assert.ok(face< -3.43);
assert.ok(faceAt(-.65,1.3)>face+.1);
assert.ok(faceAt(.84,1.45)>face+.14);
assert.ok(faceAt(1.09,.97)<face);
assert.ok(faceAt(-.65,2.38)<face);
// Keep all three sets of surfaces in local metres and the same world
// transform. Mesh selection must never recreate collision data.
const detail=landingDetail(landing,library,world);
const levelOf=(mesh)=>['','Mid','Far'].findIndex(suffix=>
 library.getObjectByName(mesh.name+suffix).geometry===mesh.geometry);
const obstacles=landing.userData.obstacles.slice();
const eye=new Vector3();
for (const part of [pier,cottage]) {
 const shapes=['','Mid','Far'].map(suffix=>library.getObjectByName(part.name+suffix).geometry);
 assert.ok(shapes[0].index.count>shapes[1].index.count && shapes[1].index.count>shapes[2].index.count);
 for (const shape of shapes) {
  shape.computeBoundingBox();
  const {min,max}=shape.boundingBox;
  assert.ok(shape.attributes.uv1 && shape.attributes.uv);
  if (part===pier) {
   assert.ok(Math.abs(min.x+.285)<.02 && Math.abs(max.x-18.285)<.02);
   assert.ok(max.z<1.47 && min.z> -1.47);
  } else {
   assert.ok(max.y>6 && max.y<6.2);
   const ids=new Set(Array.from({length:shape.attributes.uv1.count},(_,i)=>shape.attributes.uv1.getX(i)));
   for (const id of [3,4,9,11]) assert.ok(ids.has(id));
  }
 }
}
for (const [x,home,jettyLevel] of [[254,0,0],[263,0,0],[253,0,0],[248,1,0],
 [203,1,1],[151,2,1],[126,2,2],[153,2,1],[179,1,1],[263,0,0]]) {
 detail(eye.set(x,2,45),false);
 assert.deepEqual([levelOf(cottage),levelOf(pier)],[home,jettyLevel], 'distance at X '+x);
 assert.ok(faceAt(-.65,1.3)>faceAt(-1.52,1.3)+.09);
 assert.ok(faceAt(.84,1.45)>faceAt(-1.52,1.3)+.14);
}
detail(eye.set(231,2,45),true);
assert.equal(levelOf(pier),1);
assert.ok(!pier.castShadow && !cottage.castShadow);
assert.deepEqual(landing.userData.obstacles,obstacles);
const water=createWater(scene);
const weather=createLandingWeather(water,world.jetty.position);
water.uniforms.time.value=8;
water.uniforms.precipitation.value=.85;
weather.update(2,.6,true);
const {landingWet,pileHeight,lampGlow}=weather.uniforms;
assert.equal(lampGlow.value,.6);
const wet=landingWet.value;
assert.ok(wet>0 && wet<.85);
for (let i=0;i<10;i++) {
 const {x,y,z}=world.jetty.position;
 const expected=water.renderedHeight(x+.3+Math.floor(i/2)*4.1,z+(i%2 ? 1.25 : -1.25));
 assert.ok(Math.abs(y+pileHeight.value[i]-expected)<.00001);
}
water.uniforms.precipitation.value=0;
weather.update(2,0,false);
assert.ok(landingWet.value<wet && landingWet.value>wet*.75);
const lamp=obstacles.find(o=>o.radius===.18);
const camera=new PerspectiveCamera();
const stand=new Vector3(272,ground(272,lamp.z),lamp.z);
const rig=createLochCamera(camera,ground,world.bothy,stand);
rig.orbit(-Math.PI*200,0);
for(let i=0;i<100;i++) rig.update(0,0,1/60);
assert.ok(camera.position.x<lamp.x-.17 && camera.position.x>stand.x);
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
const bank = new Scene();
const cover = createBankCover(bank,library,ground);
const shore = {x:94,y:5,z:-120};
const snapshot = ()=>bank.children.map(m=>m.instanceMatrix.array.slice(0,m.count*16));
const count = ()=>bank.children.reduce((n,m)=>n+m.count,0);
cover.update(shore,false);
const first = snapshot(), full = count();
assert.ok(full>0);
cover.update(shore,true);
assert.ok(count()<full);
cover.update({x:254,y:4,z:45},false);
cover.update(shore,false);
assert.deepEqual(snapshot(),first);
cover.update({...shore,y:920},false);
assert.ok(bank.children.every(m=>!m.visible));
cover.update(shore,false);
assert.ok(bank.children.every(m=>m.visible));
console.log({triangles,bytes:bytes.length});
