import assert from 'node:assert/strict';
import {Scene, PerspectiveCamera, Vector3} from '../assets/vendor/three.module.js';
import {createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {createReflections, reflectObject} from '../src/reflections.js';

const scene = new Scene();
const water = createWater(scene);
const ground = createTerrain(scene,water);
const terrain = scene.getObjectByName('Loch terrain');
const {width,height,data} = water.uniforms.bedMap.value.image;
const {x:spanX,y:spanZ} = water.uniforms.bedSize.value;
assert.equal(data.length,terrain.geometry.attributes.position.count);
assert.ok(ground(-900,0)>175);
for (const [x,z] of [[267,45],[265,65],[38,-120],[36,-60],[12,13],[-212,22]]) {
 const col = (x/spanX+.5)*(width-1), row = (z/spanZ+.5)*(height-1);
 const i = Math.floor(row)*width+Math.floor(col);
 const u = col%1, v = row%1;
 const y = u+v<=1 ? data[i]*(1-u-v)+data[i+1]*u+data[i+width]*v :
  data[i+width+1]*(u+v-1)+data[i+1]*(1-v)+data[i+width]*(1-u);
 assert.ok(Math.abs(ground(x,z)-y)<1e-5);
}

const camera = new PerspectiveCamera(56,16/9,.12,3500);
camera.position.set(0,4,10);
camera.lookAt(0,0,0);
reflectObject(terrain);
const reflect = createReflections(scene,water);
let target = null, passes = 0;
const renderer = {
 getRenderTarget:()=>target,
 setRenderTarget(value){target=value;},
 render(scene,mirror){
  passes++;
  assert.ok(!mirror.layers.test(water.mesh.layers));
  assert.ok(mirror.layers.test(terrain.layers));
  assert.ok(Math.abs(mirror.position.y+camera.position.y-2*water.mesh.position.y)<1e-6);
  assert.ok(new Vector3(0,-1,0).project(mirror).z < -1);
  assert.ok(new Vector3(0,1,0).project(mirror).z > -1);
 },
};
reflect(renderer,camera,'Auto',true);
reflect(renderer,camera,'High',true);
assert.equal(target,null);
reflect(renderer,camera,'Eco',true);
reflect(renderer,camera,'Auto',false);
assert.equal(passes,2);
assert.equal(water.uniforms.reflectScene.value,false);
console.log('Shore elevations, reflection clipping and quality switches passed.');
