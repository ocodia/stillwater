import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Matrix4, Scene, Vector3 } from '../assets/vendor/three.module.js';
import { GLTFLoader } from '../assets/vendor/GLTFLoader.js';
import { createWater } from '../src/water.js';
import { createTerrain } from '../src/terrain.js';
import { createUnderwaterView } from '../src/underwater.js';
import { bedMix } from '../src/bed-field.js';
import { buildLochBed } from '../src/loch-bed.js';

const scene = new Scene();
const water = createWater(scene);
const ground = createTerrain(scene,water);
const {sample} = water.bedField;
const gentle = bedMix(5,.08,12,.5,0);
assert.ok(gentle.mud>bedMix(5,.08,70,.5,0).mud);
assert.ok(gentle.mud>bedMix(5,.08,12,0,0).mud);
assert.ok(gentle.rock<bedMix(5,.35,12,.5,0).rock);
assert.ok(bedMix(17,.35,78,0,0).deep<bedMix(17,.08,78,0,0).deep);
assert.equal(sample(38,-120).shore,0,'Island counts as shoreline');
for (const [x,z,type] of [[258,64,'sand'],[-25,-120,'rock'],[-165.8,-376,'mud'],[143,47,'deep']]) {
 assert.equal(sample(x,z)[type],1,'Preserve '+type+' study');
}
const areas = [0,0,0,0];
let blends = 0;
for(let z=-600;z<=600;z+=4) for(let x=-320;x<=320;x+=4) {
 if (ground(x,z)>=0) continue;
 const {sand,rock,mud,deep,shore} = sample(x,z);
 assert.ok(Number.isFinite(shore) && Math.abs(sand+rock+mud+deep-1)<.01);
 const weights = [sand,rock,mud,deep];
 const peak = Math.max(...weights);
 areas[weights.indexOf(peak)]++;
 if (peak<.8) blends++;
}
assert.ok(areas.every(n=>n>500) && blends>1000);
const libraries = await Promise.all(['rocky-shelf','reedbank','sheltered-bay'].map(async name=>{
 const file = await readFile(new URL('../assets/environment/'+name+'.glb',import.meta.url));
 return (await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,'')).scene;
}));
const {group,bed,update} = buildLochBed(libraries,ground,ground,water);
const point = new Vector3(), matrix = new Matrix4();
function nearby(x,z) {
 update(new Vector3(x,0,z));
 const items = [];
 for(const mesh of group.children) for(let i=0;i<mesh.count;i++) {
  mesh.getMatrixAt(i,matrix);
  point.setFromMatrixPosition(matrix);
  assert.ok(Math.abs(ground(point.x,point.z)-point.y)<.0001);
  if (Math.hypot(point.x+152,point.z-358)<14) items.push(mesh.name+matrix.elements.join(','));
 }
 return items.sort();
}
const original = nearby(-152,358);
assert.ok(original.some(s=>s.startsWith('Pondweed')));
assert.deepEqual(nearby(-148,358),original,'Crossing a tile edge keeps the same roots');
update(new Vector3(-44,0,250));
let block;
for(const mesh of group.children.filter(m=>['TumbledBlock','SplitGranite'].includes(m.name))) {
 for(let i=0;i<mesh.count;i++) {
  mesh.getMatrixAt(i,matrix);
  point.setFromMatrixPosition(matrix);
  if (bed(point.x,point.z)>point.y+.5) block = point.clone();
 }
}
assert.ok(block);
const top = bed(block.x,block.z);
update(new Vector3(210,0,45),true);
assert.equal(group.getObjectByName('Pebble').count,0);
assert.equal(bed(block.x,block.z),top,'Offscreen rock height is independent of level of detail');
assert.deepEqual(nearby(-152,358),original,'Revisiting the bay reproduces the same scatter');
update(null);
assert.ok(!group.visible && !water.uniforms.scatterBounds.value.w);
const view = createUnderwaterView(scene,ground,water,bed);
view.open(Math.PI/2,16/9);
let previous;
for(let x=260;x>=90;x-=.25) {
 point.set(x,.08,45);
 view.survey(point,point,.1,0);
 assert.ok(Math.abs(view.depth-(water.renderedHeight(x,45)-bed(x,45)))<.0001);
 const distance = view.camera.position.distanceTo(point);
 if(previous) assert.ok(Math.abs(distance-previous)<.55,'Continuous survey zoom at '+x);
 previous = distance;
}
console.log({areas,blends});
