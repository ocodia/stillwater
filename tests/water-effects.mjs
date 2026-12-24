import assert from 'node:assert/strict';
import { Group, Scene, Vector3 } from '../assets/vendor/three.module.js';
import { createWater } from '../src/water.js';
import { createTerrain } from '../src/terrain.js';
import { createDinghyWake } from '../src/dinghy-wake.js';

const scene = new Scene();
const water = createWater(scene);
createTerrain(scene,water);
water.uniforms.wind.value = 0;
const {shoreMap,shoreBounds,hullFlow,wakeActive,wakePulses} = water.uniforms;
assert.equal(shoreMap.value,water.bedField.shoreMap);
const {data,width,height} = shoreMap.value.image;
const bounds = shoreBounds.value;
for (const [x,z] of [[38,-120],[100,-120],[258,63],[240,47],[-166,-375]]) {
 const i = Math.floor((x-bounds.x)*width/bounds.z);
 const j = Math.floor((z-bounds.y)*height/bounds.w);
 const expected = Math.min(16,water.bedField.sample(x,z).shore);
 assert.ok(Math.abs(16*data[4*(i+j*width)]/255-expected)<.04,'Shore distances match the habitat grid');
}

let bed = -2;
const oars = [new Group(),new Group()];
for (const oar of oars) oar.position.y = .45;
const effects = createDinghyWake(scene,water,()=>bed,oars);
const wake = scene.getObjectByName('Dinghy wake');
const blades = scene.getObjectByName('Oar splashes');
const boat = new Vector3();
function step(time,speed=0) {
 water.uniforms.time.value = time;
 effects.update(time,boat,0,speed,true);
 for (const {geometry} of [wake,blades]) {
  assert.ok(geometry.drawRange.count<=geometry.index.count);
  assert.ok(geometry.drawRange.count%3===0);
 }
}
step(0);
assert.ok(!wake.visible && !blades.visible);
oars[1].rotation.x = .51;
step(.1);
step(.21);
assert.ok(blades.visible && !wake.visible,'A single immersed blade splashes without forward motion');
const points = blades.geometry.attributes.position;
const top = () => {
 let highest = -Infinity;
 for (let i=0;i<blades.geometry.drawRange.count;i++)
  highest = Math.max(highest,points.getY(blades.geometry.index.getX(i)));
 return highest;
};
assert.ok(top()>.12,'Entry throws drops above the waterline');
oars[1].rotation.x = 0;
step(.32);
step(.42);
assert.ok(top()>.09,'Extraction sheds drops');
step(1);
assert.ok(blades.visible && top()<.07,'Eddies remain after spray falls');
step(3);
assert.ok(!blades.visible);
bed = .12;
oars[1].rotation.x = .51;
step(3.1);
assert.ok(!blades.visible,'No splashes on land');
effects.clear();
bed = -2;
oars[1].rotation.x = 0;
for (let i=0;i<300;i++) {
 boat.x -= .05;
 step(4+i*.025,2);
}
assert.ok(wake.visible && wakeActive.value);
assert.equal(hullFlow.value.w,2);
assert.ok(wakePulses.value.every(p=>p.w>0 && p.x>boat.x),'Delayed wash retains earlier positions');
const end = wake.geometry.drawRange.count;
step(11.5,-2);
assert.ok(wake.geometry.drawRange.count<=end,'No connecting face across a reversal');
step(12);
assert.ok(wake.visible && hullFlow.value.w===0,'Old trail outlasts attached bow waves');
step(15.2);
assert.ok(!wake.visible && wakeActive.value,'Shore pulses can travel beyond the visible trail');
step(17);
assert.ok(!wakeActive.value);
step(18,2);
effects.clear();
assert.ok(!wake.visible && !blades.visible && !wakeActive.value);
assert.ok(wakePulses.value.every(p=>p.w===0));
console.log('Shore texture, blade entries, spray, eddies, bounded wake history and delayed wash passed.');
