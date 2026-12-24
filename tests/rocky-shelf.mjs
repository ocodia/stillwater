import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Matrix4, Scene, Vector3 } from '../assets/vendor/three.module.js';
import { GLTFLoader } from '../assets/vendor/GLTFLoader.js';
import { createWater } from '../src/water.js';
import { createTerrain } from '../src/terrain.js';
import { buildRockyShelves } from '../src/rocky-shelf.js';
import { createUnderwaterView } from '../src/underwater.js';

const scene = new Scene();
const water = createWater(scene);
const ground = createTerrain(scene, water);
const file = await readFile(new URL('../assets/environment/rocky-shelf.glb',import.meta.url));
const library = await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '');
const { group, bed } = buildRockyShelves(library.scene, ground, water);
const camera = createUnderwaterView(scene, ground, water, bed);
const point = new Vector3(), matrix = new Matrix4();
assert.equal(group.children.length, 8);
let pieces = 0;
for (const patch of group.children) {
 const centre = patch.userData.centre;
 const deep = patch.name === 'Deep basin';
 if (!deep) {
  assert.ok(Math.abs(ground(centre.x,centre.z)+8.6) < .18);
  assert.ok(patch.getObjectByName('Windfall') && patch.getObjectByName('Snag'));
 } else {
  assert.equal(patch.children.length,3);
  assert.ok(patch.children.every(mesh=>!['Windfall','Snag'].includes(mesh.name)));
 }
 for (const mesh of patch.children) {
  const vertices = mesh.geometry.attributes.position;
  for (let i=0; i<mesh.count; i++) {
   mesh.getMatrixAt(i,matrix);
   let bottom = Infinity, highest = -Infinity;
   for (let j=0; j<vertices.count; j++) {
    point.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
    bottom = Math.min(bottom, point.y - ground(point.x,point.z));
    highest = Math.max(highest,point.y);
   }
   assert.ok(highest < -.3 && bottom < 0, mesh.name + ' must be submerged and seated');
   pieces++;
  }
 }
 if (deep) {
  assert.ok(bed(145,34) > ground(145,34)+2, 'Basin boulder contributes to rig clearance');
  const lip = scene.getObjectByName('Waterline cutaway').geometry.attributes.position;
  for (const [x,heading] of [[143,1.45],[108,0]]) {
   const station = new Vector3(x,.08,47);
   camera.open(heading + Math.PI/2,16/9);
   camera.survey(station,station,1,heading);
   assert.ok(camera.scaleBottom > .80 && camera.scaleBottom < .92);
   assert.ok(camera.scaleTop > .18 && camera.scaleTop < .23);
   assert.equal(water.uniforms.deepSection.value.w,1);
   assert.ok(point.fromBufferAttribute(lip,(lip.count-1)/2).project(camera.camera).y < -1);
   assert.equal(bed(x,47),ground(x,47));
  }
  camera.setVisible(false);
  assert.equal(water.uniforms.deepSection.value.w,0);
  continue;
 }
 const station = centre.clone();
 station.y = .1;
 station.x += Math.sign(centre.x)*8;
 const surface = water.renderedHeight(station.x,station.z);
 const floor = bed(station.x,station.z);
 assert.ok(floor > ground(station.x,station.z)+.2, 'Survey over a boulder');
 camera.open(Math.PI/2,16/9);
 camera.survey(station,station,1,0);
 assert.ok(Math.abs(camera.depth - (surface-floor)) < .0001);
 assert.ok(camera.scaleBottom < 1 && camera.scaleBottom > camera.scaleTop);
}
assert.equal(bed(258,64),ground(258,64));
console.log({sites:group.children.length,pieces});
