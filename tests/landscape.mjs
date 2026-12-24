import assert from 'node:assert/strict';
import {Scene} from '../assets/vendor/three.module.js';
import {createTerrain} from '../src/terrain.js';
import {createWater} from '../src/water.js';
import {islandAt} from '../src/landscape.js';

const scene = new Scene();
const water = createWater(scene);
const ground = createTerrain(scene,water);
const terrain = scene.getObjectByName('Loch terrain').geometry;
const {position,landField} = terrain.attributes;
const heights = water.uniforms.bedMap.value.image.data;
const delta = new Float32Array(position.count);
const original = new Float32Array(position.count);
let west=0, island=0, north=0, south=0, east=0;
for (let i=0;i<position.count;i++) {
 const x=position.getX(i), z=position.getZ(i), y=position.getY(i);
 const old=ground.original(x,z);
 original[i]=old;
 assert.ok(Math.abs(ground(x,z)-y)<.001);
 assert.equal(heights[i],y);

 delta[i]=Math.abs(old-y);
 if (delta[i]<.001) continue;
 assert.ok(old>.6 && y>.6);
 assert.ok(Math.hypot(x-278,z-49)>52,'The landing and walking area stay fixed');
 if (islandAt(x,z)) island++;
 else if (z>520) south++;
 else if (z< -520) north++;
 else if (x>0) east++;
 else west++;
}
for (const value of landField.array) assert.ok(value>=0 && value<=1);
for (let i=0;i<terrain.index.count;i+=3) {
 const [a,b,c]=terrain.index.array.subarray(i,i+3);
 if (Math.min(original[a],original[b],original[c])<=.6)
  assert.ok(Math.max(delta[a],delta[b],delta[c])<.001,'Preserve every shoreline and bed triangle');
}
assert.ok(island>5 && Math.min(north,south,east,west)>1000);
assert.ok(ground(45,-134)>ground(38,-120),'Island summit is offset toward the north');
console.log({island,west,north,south,east});
