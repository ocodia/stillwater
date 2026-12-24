import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Matrix4, PerspectiveCamera, Scene, Vector3} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {buildHeadlands} from '../src/headlands.js';
import {createTerrain} from '../src/terrain.js';
import {buildWoodland} from '../src/woodland.js';
import {buildLanding} from '../src/landing.js';
import {createBankCover} from '../src/bank-cover.js';
import {pathDistance} from '../src/bank-paths.js';
import {populate} from '../src/props.js';
import {createWater} from '../src/water.js';
import {createAtmosphere} from '../src/atmosphere.js';
import {createEnvironment} from '../src/environment.js';

const scene = new Scene(), water = createWater(scene);
const ground = createTerrain(scene,water);
const bytes = await readFile(new URL('../assets/environment/headlands.glb',import.meta.url));
const library = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
const rocks = buildHeadlands(library.scene,ground);
const matrix = new Matrix4(), vertex = new Vector3();
let trees = 0, crags = 0;
for (const mesh of rocks.children) {
 assert.ok(mesh.castShadow && mesh.receiveShadow && mesh.geometry.attributes.color);
 for (let i=0;i<mesh.count;i++) {
  mesh.getMatrixAt(i,matrix);
  const root = new Vector3().setFromMatrixPosition(matrix);
  if (['SilverBirch','ScotsPine'].includes(mesh.name)) {
   trees++;
   assert.ok(Math.abs(root.y-ground(root.x,root.z))<.001);
   continue;
  }
  crags++;
  const p = mesh.geometry.attributes.position;
  let bottom = Infinity, top = -Infinity;
  for (let j=0;j<p.count;j++) {
   vertex.fromBufferAttribute(p,j).applyMatrix4(matrix);
   const y = ground(vertex.x,vertex.z);
   assert.ok(y>-.01,'Keep the navigable shelf open');
   bottom = Math.min(bottom,vertex.y-y);
   top = Math.max(top,vertex.y-y);
  }
  assert.ok(bottom<0 && top>0,'Outcrops must meet the bank');
 }
}
assert.ok(trees>=200 && crags>=90);
const environment = createEnvironment(), eye = new Vector3(254,4,45);
const light = createAtmosphere(scene,water,new Vector3(277.5,1.55,54));
const sun = scene.children.find(o=>o.isDirectionalLight);
const lamp = scene.children.find(o=>o.isPointLight);
environment.setMinute(720);
light.update(environment.update(0),eye);
assert.ok(light.shadowsActive && sun.target.position.equals(eye));
assert.equal(lamp.intensity,0);
const clearStrength = sun.shadow.intensity;
environment.setWeatherOverride('Rain');
light.update(environment.update(9),eye);
assert.ok(sun.shadow.intensity < clearStrength);
light.setQuality('Eco');
light.update(environment.update(0),eye);
assert.equal(light.shadowsActive,false);
light.setQuality('High');
environment.setMinute(0);
light.update(environment.update(0),eye);
assert.ok(lamp.intensity>0 && !light.shadowsActive);
const obstacles = rocks.userData.obstacles.length;
rocks.updateDetail(new Vector3(0,920,0),true);
assert.ok(rocks.children.reduce((n,m)=>n+m.count,0)<trees+crags);
assert.equal(rocks.userData.obstacles.length,obstacles);
// Include the landing and both generators. Check that each root
// appears exactly once when switching between models and distant silhouettes.
const world=populate(scene,ground);
const {treeSources}=world;
const kit=await readFile(new URL('../assets/environment/landing.glb',import.meta.url));
const landingLibrary=await new GLTFLoader().parseAsync(Uint8Array.from(kit).buffer,'');
const landing=buildLanding(landingLibrary.scene,world,ground);
const roots=meshes=>{
 const positions=[];
 for (const mesh of meshes) {
  if (!mesh.visible) continue;
  for(let i=0;i<mesh.count;i++) {
   mesh.getMatrixAt(i,matrix);
   const [x,y,z]=matrix.elements.slice(12,15);
   if (mesh.customDepthMaterial) assert.ok(Math.abs(ground(x,z)-y)<.001);
   positions.push([x,z].map(n=>n.toFixed(3)).join(','));
  }
 }
 return positions.sort();
};
const originals=[treeSources.stands,treeSources.trunk,landing.getObjectByName('Pine'),landing.getObjectByName('Birch')];
const isTree=m=>/^(ScotsPine|SilverBirch)/.test(m.name);
const expected=roots([...originals,...rocks.children.filter(isTree)]);
const file=await readFile(new URL('../assets/environment/woodland.glb',import.meta.url));
const woodland=await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,'');
const woods=buildWoodland(woodland.scene,water,ground,treeSources,rocks,landing);
const models=woods.group.children;
assert.equal(woods.roots.length,expected.length);
assert.equal(rocks.userData.obstacles.length,obstacles);
assert.equal(new Set(models.map(m=>m.name)).size,18);
assert.ok([...originals,treeSources.pine,treeSources.birch,...rocks.children.filter(isTree)].every(m=>!m.visible));
for (const m of models) {
 assert.ok(m.layers.isEnabled(1) && m.customDepthMaterial);
 assert.equal(m.castShadow,!/Mid|Far/.test(m.name));
 const uv=m.geometry.attributes.uv;
 assert.deepEqual(new Set(Array.from({length:uv.count},(_,i)=>uv.getX(i))),new Set([0,1]));
 assert.equal(uv.getY(0),m.name.startsWith('Scots') ? 0 : 1);
}
for (const m of models.filter(m=>m.castShadow)) {
 const mid=woods.group.getObjectByName(m.name+'Mid'), far=woods.group.getObjectByName(m.name+'Far');
 assert.ok(far.geometry.index.count<mid.geometry.index.count && mid.geometry.index.count<m.geometry.index.count);
}
const eyes=[[84,3,-132],[-186,3,330],[254,4,45],[-151,4,-376],[0,920,0]];
for (const coords of eyes) {
 const eye=new Vector3(...coords);
 woods.update(eye,false);
 assert.deepEqual(roots(models),expected);
 const full=roots(models.filter(m=>m.castShadow)).length;
 assert.ok(eye.y>900 ? full===0 : full>0);
 woods.update(eye,true);
 assert.ok(roots(models.filter(m=>m.castShadow)).length<=full);
 assert.deepEqual(roots(models),expected);
}
// Turn the boat camera around without moving it. Trees in either view
// must survive culling, including those visible only below the horizon.
const camera=new PerspectiveCamera(56,16/9,.12,3500);
camera.position.set(119,4,-120);
for (const yaw of [0,1.57,3.14,-1.57]) {
 camera.rotation.set(-.12,yaw,0,'YXZ');
 camera.updateMatrixWorld();
 woods.update(camera.position,false,camera);
 assert.ok(woods.roots.some(t=>t.level===3));
 for (const tree of woods.roots) {
  for (const side of [1,-1]) {
   vertex.set(tree.x,side*(tree.y+tree.size*5),tree.z).project(camera);
   if (Math.max(Math.abs(vertex.x),Math.abs(vertex.y),Math.abs(vertex.z))<1)
    assert.notEqual(tree.level,3);
  }
 }
}
// A short retreat across the entry threshold should not swap the tree again.
const tree=woods.roots.find(t=>t.size>.9 && t.size<1.1);
function approach(distance) {
 woods.update(new Vector3(tree.x+distance*tree.size,tree.y+tree.size*5,tree.z),false);
 return tree.level;
}
assert.deepEqual([54,60,66,60,54].map(approach),[0,0,1,1,0]);
const bank=new Scene();
const cover=createBankCover(bank,landingLibrary.scene,ground,woodland.scene,woods.roots);
const active=new Set();
for (const coords of eyes) {
 cover.update(new Vector3(...coords),false);
 for (const mesh of bank.children) {
  if (!mesh.visible) continue;
  assert.ok(coords[1]<900);
  active.add(mesh.name);
  for (let i=0;i<mesh.count;i++) {
   mesh.getMatrixAt(i,matrix);
   const [x,y,z]=matrix.elements.slice(12,15);
   assert.ok(pathDistance(x,z)>1.449);
   assert.ok(ground(x,z)>=(mesh.name==='Bank Sedge' ? -.161 : 0));
   assert.ok(Math.abs(ground(x,z)-y)<.22);
  }
 }
}
assert.equal(active.size,7);
const snapshot=()=>bank.children.map(m=>m.instanceMatrix.array.slice(0,m.count*16));
cover.update(new Vector3(...eyes[1]),false);
const first=snapshot();
cover.update(new Vector3(...eyes[3]),true);
cover.update(new Vector3(...eyes[1]),false);
assert.deepEqual(snapshot(),first);
cover.dispose();
assert.equal(bank.children.length,0);
console.log({trees,crags,woodland:expected.length,cover:active.size});
