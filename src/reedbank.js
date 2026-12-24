import { createShelfScatter, loadShelf } from './reed-shelf.js';
import { shadeReedbank } from './reedbank-light.js';
import * as T from '../assets/vendor/three.module.js';
import { random } from './random.js';
import { createPerchShoreCover, reedbankArea } from './perch-shores.js';

function plantGeometry(cattail) {
 const positions = [], colours = [];
 const stem = new T.Color('#8a9252'), leaf = new T.Color(cattail ? '#738849' : '#59754d');
 const head = new T.Color('#734d32');

 function append(part, colour) {
  const triangles = part.index ? part.toNonIndexed() : part;
  const points = triangles.attributes.position;
  for (let i = 0; i < points.count; i++) {
   positions.push(points.getX(i), points.getY(i), points.getZ(i));
   colours.push(colour.r, colour.g, colour.b);
  }
  if (triangles !== part) triangles.dispose();
  part.dispose();
 }

 if (cattail) {
  append(new T.CylinderGeometry(.017, .032, 1.48, 5).translate(0, .74, 0), stem);
  append(new T.CapsuleGeometry(.043, .21, 3, 6).translate(0, 1.34, 0), head);
 }
 for (let blade = 0; blade < 5; blade++) {
  const vertices = [], indices = [];
  const angle = blade * 2.4;
  const dx = Math.cos(angle), dz = Math.sin(angle);
  for (let i = 0; i <= 5; i++) {
   const t = i / 5;
   const arc = (.15 + .11 * blade) * t ** 1.65;
   const y = t * (cattail ? 1.06 + .13 * blade : .9 + .08 * blade) - .30 * t ** 3;
   const width = (cattail ? .043 : .055) * Math.sin(Math.PI * t);
   vertices.push(dx * arc - dz * width, y, dz * arc + dx * width);
   vertices.push(dx * arc + dz * width, y, dz * arc - dx * width);
   if (i < 5) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
   }
  }
  const surface = new T.BufferGeometry();
  surface.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  surface.setIndex(indices);
  append(surface, leaf.clone().lerp(stem, blade * .13));
 }

 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
 geometry.computeVertexNormals();
 return geometry;
}

export function createReedbank(scene, groundHeight, water, bothy) {
 const rng = random(381), dummy = new T.Object3D(), shade = new T.Color();
 const x0 = bothy.minX - 10.3, z0 = bothy.maxZ + 7.8;
 const reedMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: T.DoubleSide });
 reedMaterial.onBeforeCompile = shader => {
  shadeReedbank(shader, water);
  shader.uniforms.reedTime = water.uniforms.time;
  shader.uniforms.reedWind = water.uniforms.wind;
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nuniform float reedTime, reedWind;')
   .replace('#include <begin_vertex>', `#include <begin_vertex>
    float phase = dot(instanceMatrix[3].xz, vec2(.38, .57));
    float bow = position.y * position.y * .038 * reedWind;
    transformed.x += bow * sin(reedTime * 1.65 + phase);
    transformed.z += bow * .45 * cos(reedTime * 1.2 + phase);
   `);
 };

 function populate(name, geometry, material, plants, parent = scene) {
  const mesh = new T.InstancedMesh(geometry, material, plants.length);
  mesh.name = name;
  plants.forEach(({ x, y, z, sx, sy, sz, yaw, tint }, i) => {
   dummy.position.set(x, y, z);
   dummy.scale.set(sx, sy, sz);
   dummy.rotation.set(0, yaw, 0);
   dummy.updateMatrix();
   mesh.setMatrixAt(i, dummy.matrix);
   if (tint) mesh.setColorAt(i, typeof tint === 'number' ? shade.setScalar(tint) : tint);
  });
  parent.add(mesh);
  return mesh;
 }

 const reeds = [], weeds = [], rocks = [], pads = [];
 // Leave an open lane from the bothy fishing spot to the short-cast pocket.
 for (const [dx, dz, count] of [[.9, -3.2, 14], [.7, .1, 24], [-.2, 2.4, 22], [-1.25, 4.9, 16]]) {
  for (let i = 0; i < count; i++) {
   const x = x0 + dx + (rng() - .5) * 2.5, z = z0 + dz + (rng() - .5) * 2.9;
   const y = groundHeight(x, z);
   if (y < -1.85 || y > .18) continue;
   const reach = (.62 + rng() * .86 - y) / 1.48;
   const tint = new T.Color().setScalar(.72 + rng() * .28);
   reeds.push({ x, y, z, sx: .63 + rng() * .50, sy: reach, sz: .81, yaw: rng() * Math.PI * 2, tint });
  }
 }
 for (let i = 0; i < 69; i++) {
  const x = x0 - .8 - rng() * 5.4, z = z0 - 4 + rng() * 10;
  const y = groundHeight(x, z);
  const size = .31 + rng() * .48;
  weeds.push({ x, y, z, sx: size * .85, sy: size, sz: size, yaw: rng() * Math.PI * 2 });
 }
 for (let i = 0; i < 26; i++) {
  const x = x0 + .4 - rng() * 7.6, z = z0 - 4 + rng() * 11.3;
  const size = .16 + rng() ** 1.6 * .67;
  const y = groundHeight(x, z) + size * .13;
  rocks.push({ x, y, z, sx: size * 1.27, sy: size * .57, sz: size * .82, yaw: rng() * Math.PI * 2,
   tint: new T.Color().setHSL(.14 + rng() * .06, .12, .35 + rng() * .20) });
 }
 for (let i = 0; i < 13; i++) {
  const x = x0 - 1.4 - rng() * 2.9, z = z0 + .3 + rng() * 4.1;
  const size = .16 + rng() * .19;
  pads.push({ x, z, size, yaw: rng() * Math.PI * 2 });
 }

 // A looser outer fringe between the pads and the open gravel.
 for (const [x,z] of [[260.1,60.5],[260.6,61.1],[259.5,60.8],[260.8,61.8],[261.1,60.6],[259.1,61.3]]) {
  pads.push({x,z,size:.21 + rng()*.09,yaw:rng()*Math.PI*2});
 }
 for (let i = 0; i < 12; i++) {
  const x = 261 + rng()*1.65, z = 59.9 + rng()*1.64, y = groundHeight(x,z);
  reeds.push({x,y,z,sx:.42,sy:(.45+rng()*.71-y)/1.48,sz:.48,yaw:rng()*6.28,tint:.87});
 }
 const cattailGeometry = plantGeometry(true);
 populate('Reedbank cattails', cattailGeometry, reedMaterial, reeds);
 const oldPlants = populate('Reedbank submerged plants', plantGeometry(false), reedMaterial, weeds);
 const oldRocks = populate('Reedbank rocks', new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: .97 }), rocks);
 const lilyPads = new T.InstancedMesh(new T.CircleGeometry(1, 14, .16, 5.96).rotateX(-Math.PI / 2),
  new T.MeshStandardMaterial({ color: '#97a53e', roughness: .87, side: T.DoubleSide }), pads.length);
 lilyPads.name = 'Reedbank lily pads';
 lilyPads.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(lilyPads);

 const sedge = weeds.filter((p, i) => p.x > 260 || i % 3 === 0);
 const scatter = createShelfScatter(groundHeight, rocks, sedge);
 water.uniforms.shelfMap.value = scatter.map;
 const updateShelf = typeof document === 'undefined' ? null :
  loadShelf(scene, water, populate, {
   fallback: [oldRocks, oldPlants], rocks, sedge, scatter, reedMaterial, pads, reeds,
  });
 const stems = new T.InstancedMesh(new T.CylinderGeometry(.009,.014,1,5),
  new T.MeshStandardMaterial({color:'#78712b'}), pads.length);
 stems.name = 'Reedbank lily stems';
 stems.material.onBeforeCompile = shader => shadeReedbank(shader,water);
 scene.add(stems);

 stems.instanceMatrix.setUsage(T.DynamicDrawUsage);
 for (const pad of pads) pad.root = groundHeight(pad.x, pad.z);

 function update(visible = true, eco = false) {
  for (const [i, pad] of pads.entries()) {
   const { x, z, size, yaw } = pad;
   dummy.position.set(x, water.renderedHeight(x, z) + .025, z);
   dummy.scale.set(size, 1, size * .82);
   dummy.rotation.set(0, yaw, .085);
   dummy.updateMatrix();
   lilyPads.setMatrixAt(i, dummy.matrix);
   const root = pad.root;
   const height = dummy.position.y - root;
   dummy.position.y = root + height/2;
   dummy.rotation.set(0, 0, 0);
   dummy.scale.set(1, height, 1);
   dummy.updateMatrix();
   stems.setMatrixAt(i,dummy.matrix);
  }
  lilyPads.instanceMatrix.needsUpdate = true;
  stems.instanceMatrix.needsUpdate = true;
  stems.visible = visible;
  updateShelf?.(lilyPads, visible, eco);
 }

 update();
 lilyPads.computeBoundingSphere();
 lilyPads.boundingSphere.radius += .4;
 const margins = createPerchShoreCover(groundHeight).map(({ area, sites, routes, beds }) => {
  for (const [index, bed] of beds.entries()) {
   const reeds = populate(`${area.name} · reed bed ${index + 1}`, cattailGeometry, reedMaterial, bed);
   reeds.computeBoundingSphere();
   reeds.boundingSphere.radius += 1;
  }
  return { area, sites, routes };
 });
 const perchCover = {
  area: reedbankArea,
  sites: [
   { id: 'cattails', name: 'Cattail shoal', x: x0 - .9, z: z0 + .35, colour: '#68e1eb' },
   { id: 'rocks', name: 'Rock shoal', x: x0 - 3.7, z: z0 + 1.45, colour: '#f2d37d' },
  ],
  routes: [
   [[-2.9, -3.8], [-6, -5.3], [-9.1, -2.2], [-5.7, -.7], [-2.5, -2.1]],
   [[-5.1, 1.55], [-9.4, .2], [-11.9, 3.3], [-8.25, 5.8]],
   [[-3.7, 5.5], [-7.1, 8.8], [-11, 7.7], [-8.5, 4.6]],
  ].map(route => route.map(([x, z]) => ({ x: x0 + x, z: z0 + z }))),
  rocks, margins,
 };
 return { update, perchCover };
}
