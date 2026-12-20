import { MathUtils } from '../assets/vendor/three.module.js';

const { lerp } = MathUtils;
const cellSize = 12;
export const fishClearance = .16;
const navigationDepth = .64;

export function createFishHabitat(groundHeight, water) {
 const { minX, maxX, minZ, maxZ } = water.bounds;
 const width = Math.ceil((maxX - minX) / cellSize);
 const height = Math.ceil((maxZ - minZ) / cellSize);
 const grid = Array(width * height).fill(null);
 const bed = (x, z) => x >= minX && x <= maxX && z >= minZ && z <= maxZ ? groundHeight(x, z) : Infinity;

 for (let row = 0; row < height; row++) {
  for (let column = 0; column < width; column++) {
   const x = minX + (column + .5) * cellSize;
   const z = minZ + (row + .5) * cellSize;
   const depth = -bed(x, z);
   if (depth < navigationDepth) continue;
   const slope = Math.max(Math.abs(bed(x - 4, z) + depth), Math.abs(bed(x + 4, z) + depth),
    Math.abs(bed(x, z - 4) + depth), Math.abs(bed(x, z + 4) + depth));
   const cover = MathUtils.clamp((1 - depth / 20) * .60 + slope * .10, 0, 1);
   const capacity = .36 + .62 * cover;
   grid[row * width + column] = { x, z, depth, cover, capacity, food: capacity, fedAt: 0, neighbours: [] };
  }
 }

 for (let row = 0; row < height; row++) {
  for (let column = 0; column < width; column++) {
   const cell = grid[row * width + column];
   if (!cell) continue;
   for (const [dx, dz] of [[0, 1], [1, -1], [1, 0], [1, 1]]) {
    if (row + dz < 0 || row + dz >= height || column + dx >= width) continue;
    const next = grid[(row + dz) * width + column + dx];
    if (!next) continue;
    // The rendered bed can rise between samples, especially beside the island and bank.
    let clear = true;
    for (let i = 1; i < 6; i++) {
     if (bed(lerp(cell.x, next.x, i / 6), lerp(cell.z, next.z, i / 6)) > -navigationDepth) clear = false;
    }
    if (!clear) continue;
    cell.neighbours.push(next);
    next.neighbours.push(cell);
   }
  }
 }

 const visited = new Set();
 let cells = [];
 for (const start of grid) {
  if (!start || visited.has(start)) continue;
  const connected = [start];
  visited.add(start);
  for (let i = 0; i < connected.length; i++) {
   for (const next of connected[i].neighbours) {
    if (visited.has(next)) continue;
    connected.push(next);
    visited.add(next);
   }
  }
  if (connected.length > cells.length) cells = connected;
 }

 function cellAt(x, z) {
  const column = Math.floor((x - minX) / cellSize), row = Math.floor((z - minZ) / cellSize);
  if (column < 0 || column >= width || row < 0 || row >= height) return null;
  return grid[row * width + column];
 }

 function clearPath(from, to) {
  const samples = Math.max(1, Math.ceil(from.distanceTo(to) / 1.4));
  for (let i = 1; i <= samples; i++) {
   const fraction = i / samples;
   const x = lerp(from.x, to.x, fraction), z = lerp(from.z, to.z, fraction);
   if (lerp(from.y, to.y, fraction) < bed(x, z) + fishClearance) return false;
   if (lerp(from.y, to.y, fraction) > water.renderedHeight(x, z) - .06) return false;
  }
  return true;
 }

 return { cells, bed, cellAt, clearPath };
}
