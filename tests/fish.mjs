import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Texture } from '../assets/vendor/three.module.js';
import { GLTFLoader } from '../assets/vendor/GLTFLoader.js';

// Node has no image decoder. Verify the embedded PNGs and let the real
// loader handle the mesh data, transforms and material assignments.
const loader = new GLTFLoader().register(parser => ({
 name: 'FishTestImages',
 async loadTexture(index) {
  const source = parser.json.images[parser.json.textures[index].source];
  assert.equal(source.mimeType, 'image/png');
  const png = await parser.getDependency('bufferView', source.bufferView);
  assert.equal(new DataView(png).getUint32(0), 0x89504e47);
  return new Texture();
 },
}));
const bytes = await readFile(new URL('../assets/models/fish.glb', import.meta.url));
const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
const skins = new Set();
for (const species of ['BrownTrout', 'EuropeanPerch', 'ArcticChar']) {
 const mesh = scene.getObjectByName(species);
 assert.ok(mesh?.isMesh && mesh.material.map, species);
 skins.add(mesh.material.map);
 const geometry = mesh.geometry;
 const { position, normal, uv } = geometry.attributes;
 assert.equal(position.count, normal.count);
 assert.equal(position.count, uv.count);
 assert.ok(uv.array.every(n => n >= 0 && n <= 1));
 geometry.computeBoundingBox();
 const { min, max } = geometry.boundingBox;
 assert.equal(max.x, 0);
 assert.equal(min.x, -1);
 assert.ok(min.y < -.14 && max.y > .18 && min.z < -.08 && max.z > .08);
 assert.ok(Array.from({ length: position.count }, (_, i) => position.getX(i) === 0 &&
  position.getY(i) === 0 && position.getZ(i) === 0).some(Boolean), 'Lip at line attachment');
 console.log(species, geometry.index.count / 3, 'triangles');
}
assert.equal(skins.size, 3);
