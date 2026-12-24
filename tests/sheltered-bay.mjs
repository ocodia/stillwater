import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Matrix4, Scene, Vector3 } from '../assets/vendor/three.module.js';
import { GLTFLoader } from '../assets/vendor/GLTFLoader.js';
import { createWater } from '../src/water.js';
import { createTerrain } from '../src/terrain.js';
import { createUnderwaterView } from '../src/underwater.js';
import { buildBay } from '../src/sheltered-bay.js';
import { bay, bayWeight } from '../src/reedbank-light.js';

const scene = new Scene();
const water = createWater(scene);
const ground = createTerrain(scene,water);
const file = await readFile(new URL('../assets/environment/sheltered-bay.glb',import.meta.url));
const library = await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,'');
const group = buildBay(library.scene,ground,water);
const matrix = new Matrix4(), point = new Vector3();
let plants = 0;
for (const mesh of group.children) {
 const vertices = mesh.geometry.attributes.position;
 mesh.computeBoundingBox();
 assert.ok(mesh.boundingBox.max.z-mesh.boundingBox.min.z>8,mesh.name+" spans multiple clumps");
 for (let i=0;i<mesh.count;i++) {
  mesh.getMatrixAt(i,matrix);
  point.setFromMatrixPosition(matrix);
  assert.ok(Math.abs(point.y-ground(point.x,point.z))<.0001,'Root seated on the rendered terrain');
  if (mesh.name !== 'Shale') plants++;
  let bottom = Infinity, top = -Infinity;
  for (let j=0;j<vertices.count;j++) {
   point.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
   bottom = Math.min(bottom,point.y-ground(point.x,point.z));
   top = Math.max(top,point.y);
  }
  assert.ok(bottom < 0 && top < -.15,mesh.name+' must stay submerged and grounded');
 }
}
assert.ok(plants>150 && group.getObjectByName('Shale').count>2000);
assert.equal(bayWeight(258,64),0);
const camera = createUnderwaterView(scene,ground,water);
const hull = new Vector3(bay.x,.08,bay.z);
for (const aspect of [16/9,4/3,320/750]) {
 camera.open(1.3+Math.PI/2,aspect);
 camera.survey(hull,hull,1,1.3);
 assert.ok(Math.abs(camera.depth-5.2)<.1);
 assert.equal(water.uniforms.baySection.value,1);
 assert.ok(camera.scaleTop>.25 && camera.scaleBottom<.95);
 if(aspect>1) {
  const edge = scene.getObjectByName('Waterline cutaway').geometry.attributes.position;
  assert.ok(point.fromBufferAttribute(edge,(edge.count-1)/2).project(camera.camera).y < -1);
 }
}
camera.setVisible(false);
assert.equal(water.uniforms.baySection.value,0);
console.log({plants,stones:group.getObjectByName('Shale').count});
