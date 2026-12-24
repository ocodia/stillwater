import {
 BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, MathUtils,
} from '../assets/vendor/three.module.js';

import { createBladeWater } from './blade-water.js';

const { clamp, smoothstep } = MathUtils;
const lifetime = 3.5;
const samplePeriod = .09;
const maxRows = Math.ceil(lifetime / samplePeriod) + 2;
const bowRows = 18;
const verticesPerRow = 13;
// Crest, shaded inner trough, then a softer broken centre strip.
const strips = [[0,1,2,6,7],[3,4,5,8,9],[10,11,12]];
const indicesPerRow = 60;

export function createDinghyWake(scene, water, ground, oars) {
 const geometry = new BufferGeometry();
 const positions = new BufferAttribute(new Float32Array((maxRows+bowRows) * verticesPerRow * 3), 3).setUsage(DynamicDrawUsage);
 const colours = new BufferAttribute(new Float32Array((maxRows+bowRows) * verticesPerRow * 4), 4).setUsage(DynamicDrawUsage);
 const indices = new BufferAttribute(new Uint16Array((maxRows+bowRows) * indicesPerRow), 1).setUsage(DynamicDrawUsage);
 geometry.setAttribute('position', positions);
 geometry.setAttribute('color', colours);
 geometry.setIndex(indices);
 const material = new MeshBasicMaterial({
  transparent: true, vertexColors: true, side: DoubleSide, depthWrite: false, toneMapped: false,
 });
 const wake = new Mesh(geometry, material);
 wake.name = 'Dinghy wake';
 wake.frustumCulled = false;
 wake.visible = false;
 scene.add(wake);

 const blades = createBladeWater(scene,water,ground,oars);
 const pulses = water.uniforms.wakePulses.value;
 let pulseIndex = 0, lastPulse = -Infinity;
 const dark = new Color('#17464a');
 const tint = new Color('#e8f3e7');
 const samples = [];
 const stern = {};

 function clear() {
  samples.length = 0;
  blades.clear();
  lastPulse = -Infinity;
  water.uniforms.hullFlow.value.set(0,0,0,0);
  for (const pulse of pulses) pulse.set(0,0,0,0);
  water.uniforms.wakeActive.value = false;
  wake.visible = false;
  geometry.setDrawRange(0, 0);
 }

 let count;
 function connect(row, bow) {
  for (const strip of strips) {
   if (bow && strip[0]===10) continue;
   for (let i=1;i<strip.length;i++) {
    const a = (row-1)*verticesPerRow+strip[i-1], b = a+verticesPerRow;
    const c = (row-1)*verticesPerRow+strip[i], d = c+verticesPerRow;
    indices.array[count++] = a;
    indices.array[count++] = b;
    indices.array[count++] = c;
    indices.array[count++] = c;
    indices.array[count++] = b;
    indices.array[count++] = d;
   }
  }
 }

 function writeRow(row, point, time, bow = false) {
  const age = time-point.time;
  const t = bow ? (row-maxRows)/(bowRows-1) : clamp(age/lifetime,0,1);
  const spread = bow ? .22+.80*Math.sin(t*2.87)+.21*t : .64+age*(.42+.36*point.strength);
  const width = bow ? .12+.07*t : .19+.22*t;
  const fade = bow ? smoothstep(t,0,.17) : (1-t)**1.45;
  const alpha = point.strength*fade*(bow ? .41 : .35);
  const light = water.uniforms.ambientLight.value;
  function vertex(i,offset,opacity,colour=tint) {
   const x = point.x+point.acrossX*offset, z = point.z+point.acrossZ*offset;
   const y = water.renderedHeight(x,z);
   const index = row*verticesPerRow+i;
   positions.setXYZ(index,x,y+.012,z);
   colours.setXYZW(index,colour.r*light,colour.g*light,colour.b*light,
    opacity*smoothstep(y-ground(x,z),.015,.19));
  }
  for (const side of [-1,1]) {
   const i = side<0 ? 0 : 3, j = side<0 ? 6 : 8;
   const phase = point.x*7+side*point.z*11+age*5;
   const line = spread+.035*Math.sin(point.time*13+(bow ? 12*t : 0));
   vertex(i,side*(line+width),0);
   vertex(i+1,side*line,alpha*(.8+.2*Math.sin(phase*2)));
   vertex(i+2,side*(line-.55*width),0);
   vertex(j,side*(line-.86*width),alpha*.8,dark);
   vertex(j+1,side*(line-1.3*width),0,dark);
  }
  if (!bow) {
   vertex(10,-.44-t*.25,0);
   vertex(11,.11*Math.sin(point.time*14),alpha*(.25+.18*Math.cos(age*13+point.time*6)));
   vertex(12,.44+t*.25,0);
  }
 }

 const shoulder = {};
 function update(time, position, heading, speed, rowing) {
  blades.update(time,rowing);
  while (samples.length && time - samples[0].time >= lifetime) samples.shift();
  count = 0;
  const moving = Math.abs(speed) > .45;
  water.uniforms.hullFlow.value.set(position.x,position.z,heading,moving ? speed : 0);
  if (moving) {
   const direction = Math.sign(speed);
   const forwardX = -Math.cos(heading) * direction, forwardZ = Math.sin(heading) * direction;
   stern.time = time;
   stern.x = position.x - forwardX * 1.80;
   stern.z = position.z - forwardZ * 1.80;
   stern.acrossX = -forwardZ;
   stern.acrossZ = forwardX;
   stern.direction = direction;
   stern.strength = smoothstep(Math.abs(speed), .35, 2.25);
   if (time-lastPulse>=.64 && ground(position.x,position.z)>-6) {
    pulses[pulseIndex].set(position.x,position.z,time,stern.strength);
    pulseIndex = (pulseIndex+1)%pulses.length;
    lastPulse = time;
   }
   Object.assign(shoulder,stern);
   for (let i=0;i<bowRows;i++) {
    const along = 1.92-3.72*i/(bowRows-1);
    shoulder.x = position.x+along*forwardX;
    shoulder.z = position.z+along*forwardZ;
    writeRow(maxRows+i,shoulder,time,true);
    if (i) connect(maxRows+i,true);
   }
   if (!samples.length || time - samples[samples.length - 1].time >= samplePeriod) samples.push({ ...stern });
  }

  const preview = moving && samples[samples.length - 1].time < time;
  const rows = samples.length + Number(preview);
  water.uniforms.wakeActive.value = time-lastPulse<5;
  let previous;
  for (let row = 0; row < rows; row++) {
   const point = samples[row] ?? stern;
   writeRow(row, point, time);
   // Keep separate trails when the boat stops or starts backing up.
   if (previous && previous.direction === point.direction && point.time - previous.time < samplePeriod * 2) {
    connect(row,false);
   }
   previous = point;
  }
  wake.visible = count > 0;
  geometry.setDrawRange(0, count);
  if (wake.visible) positions.needsUpdate = colours.needsUpdate = indices.needsUpdate = true;
 }

 clear();
 return { update, clear };
}
