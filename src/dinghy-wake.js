import {
 BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, MathUtils,
} from '../assets/vendor/three.module.js';

const { clamp, lerp, smoothstep } = MathUtils;
const lifetime = 2.7;
const samplePeriod = .09;
const maxRows = Math.ceil(lifetime / samplePeriod) + 2;
const verticesPerRow = 6;
const indicesPerRow = 24;
const ribbonColumns = [0, 1, 3, 4];

export function createDinghyWake(scene, water) {
 const geometry = new BufferGeometry();
 const positions = new BufferAttribute(new Float32Array(maxRows * verticesPerRow * 3), 3).setUsage(DynamicDrawUsage);
 const colours = new BufferAttribute(new Float32Array(maxRows * verticesPerRow * 4), 4).setUsage(DynamicDrawUsage);
 const indices = new BufferAttribute(new Uint16Array((maxRows - 1) * indicesPerRow), 1).setUsage(DynamicDrawUsage);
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

 const tint = new Color('#e8f3e7');
 const samples = [];
 const stern = {};

 function clear() {
  samples.length = 0;
  wake.visible = false;
  geometry.setDrawRange(0, 0);
 }

 function writeRow(row, point, time) {
  const age = time - point.time;
  const progress = clamp(age / lifetime, 0, 1);
  const spread = .43 + age * lerp(.38, .82, point.strength);
  const width = lerp(.14, .38, progress);
  const alpha = .27 * point.strength * (1 - progress) ** 1.65;
  for (let i = 0; i < verticesPerRow; i++) {
   const side = i < 3 ? -1 : 1;
   const edge = i % 3 - 1;
   const offset = side * (spread + edge * width);
   const x = point.x + point.acrossX * offset, z = point.z + point.acrossZ * offset;
   const vertex = row * verticesPerRow + i;
   positions.setXYZ(vertex, x, water.renderedHeight(x, z) + .025, z);
   colours.setXYZW(vertex, tint.r, tint.g, tint.b, edge === 0 ? alpha : 0);
  }
 }

 function update(time, position, heading, speed) {
  while (samples.length && time - samples[0].time >= lifetime) samples.shift();
  const moving = Math.abs(speed) > .45;
  if (moving) {
   const direction = Math.sign(speed);
   const forwardX = -Math.cos(heading) * direction, forwardZ = Math.sin(heading) * direction;
   stern.time = time;
   stern.x = position.x - forwardX * 1.80;
   stern.z = position.z - forwardZ * 1.80;
   stern.acrossX = -forwardZ;
   stern.acrossZ = forwardX;
   stern.direction = direction;
   stern.strength = smoothstep(Math.abs(speed), .45, 5.8);
   if (!samples.length || time - samples[samples.length - 1].time >= samplePeriod) samples.push({ ...stern });
  }

  const preview = moving && samples[samples.length - 1].time < time;
  const rows = samples.length + Number(preview);
  let count = 0, previous;
  for (let row = 0; row < rows; row++) {
   const point = samples[row] ?? stern;
   writeRow(row, point, time);
   // Keep separate trails when the boat stops or starts backing up.
   if (previous && previous.direction === point.direction && point.time - previous.time < samplePeriod * 2) {
    for (const column of ribbonColumns) {
     const a = (row - 1) * verticesPerRow + column, b = a + verticesPerRow;
     indices.array[count++] = a;
     indices.array[count++] = b;
     indices.array[count++] = a + 1;
     indices.array[count++] = a + 1;
     indices.array[count++] = b;
     indices.array[count++] = b + 1;
    }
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
