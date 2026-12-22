import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Matrix4, Scene, Vector3} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {buildHeadlands} from '../src/headlands.js';
import {createTerrain} from '../src/terrain.js';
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
console.log({trees,crags});
