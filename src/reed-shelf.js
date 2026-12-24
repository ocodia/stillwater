import * as T from '../assets/vendor/three.module.js';
import { bedLibrary } from './bed-library.js';
import { random } from './random.js';
import { shadeReedbank } from './reedbank-light.js';

// Bake contact shading with a soft margin around each footprint in the
// same coordinate system as the terrain, including the roots of the reeds.
export function sedimentMap(items, rng, west = 242, north = 48, span = 32) {
 const size = 1024;
 const scale = size / span;
 const pixels = new Uint8Array(size * size);
 for (let i = 0; i < pixels.length; i++) pixels[i] = 176 + rng() * 79;
 for (const { x, z, sx, sz, yaw } of items) {
  const cx = (x - west) * scale, cz = (z - north) * scale;
  const a = Math.max(1, sx * scale * 1.34375), b = Math.max(1, sz * scale * 1.34375);
  const reach = Math.max(a, b);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let j = Math.max(0, Math.floor(cz - reach)); j < Math.min(size, cz + reach); j++) {
   for (let i = Math.max(0, Math.floor(cx - reach)); i < Math.min(size, cx + reach); i++) {
    const dx = i + .5 - cx, dz = j + .5 - cz;
    const d = ((dx*c - dz*s)/a)**2 + ((dz*c + dx*s)/b)**2;
    if (d < 1) pixels[j*size+i] *= .26 + .74 * d;
   }
  }
 }
 const map = new T.DataTexture(pixels, size, size, T.RedFormat);
 map.generateMipmaps = true;
 map.minFilter = T.LinearMipMapLinearFilter;
 map.magFilter = T.LinearFilter;
 map.needsUpdate = true;
 return map;
}

export function createShelfScatter(groundHeight, rocks, weeds) {
 const rng = random(6437);
 const gravel = [], tufts = [];
 function stone(x, z, radius) {
  const y = groundHeight(x,z);
  if (y > -.15 || y < -6) return;
  gravel.push({ x, y, z, sx: radius, sy: Math.min(.16, radius * (.36 + .32*rng())), sz: radius * (.58 + .38*rng()),
   yaw: rng()*Math.PI*2, tint: new T.Color().setHSL(.09 + rng()*.09, .09 + rng()*.18, .52 + .45*rng()) });
 }
 // Broken trails of gravel, with a skirt of smaller chips around each stone.
 for (let i = 0; i < 310; i++) {
  const anchor = rocks[i];
  const x = anchor?.x ?? 245 + rng()*21;
  const z = anchor?.z ?? 52 + rng()*24;
  const radius = anchor?.sx ?? .045 + .32*rng()**2;
  if (!anchor) stone(x,z,radius);
  for (let j = 0; j < 18; j++) {
   const angle = rng()*Math.PI*2;
   const spread = radius + rng()**2*1.35;
   stone(x + Math.cos(angle)*spread, z + Math.sin(angle)*spread*.65, .013 + .074*rng()**3);
  }
  if (i%5 === 0 && x > 252) {
   for (let j = 0; j < 4; j++) {
    const px = x + rng()*.86, pz = z + rng()*.5, y = groundHeight(px,pz);
    if (y > -.55 || y < -3.3) continue;
    const size = .13 + .35*rng();
    tufts.push({ x:px, y, z:pz, sx:size, sy:size, sz:size, yaw:rng()*6.28 });
   }
  }
 }
 // Low stones break up the open sand between stands of sedge.
 for (const [x,z,r] of [[258,59.2,.47],[256.9,60.1,.31],[255.8,59.9,.36],[255.4,60,.18],
                         [254.8,62,.4],[253.2,61.6,.29],[259.6,58.6,.48],[260.4,61.2,.4]]) {
  stone(x,z,r);
 }
 // The foreground of a bank cast extends back towards the jetty.
 for (let i = 0; i < 80; i++) {
  const x = 251 + rng()*15, z = 48 + rng()*6;
  stone(x, z, .06 + .24*rng());
  for (let n = 0; n < 10; n++) stone(x+rng()-.5, z+rng()-.5, .02 + .048*rng());
 }
 const roots = [...weeds,...tufts].map(p => ({...p, sx:p.sx*.48, sz:p.sz*.48}));
 return { gravel, tufts, map: sedimentMap([...gravel,...rocks,...roots],rng) };
}

export function loadShelf(scene, water, populate, { fallback, rocks, sedge, scatter, reedMaterial, pads, reeds }) {
 const group = new T.Group();
 group.name = 'Reedbank shelf';
 scene.add(group);
 let bloom, chips;
 const stoneMaterial = new T.MeshStandardMaterial({vertexColors:true, roughness:1});
 stoneMaterial.onBeforeCompile = shader => shadeReedbank(shader,water);
 bedLibrary('reedbank')
  .then(({scene:library}) => {
   const models = {};
   for (const name of ['Granite','Cobble','Slab','Sedge','Grass','Bloom','Pebble','Roots']) {
    const geometry = library.getObjectByName(name)?.geometry;
    if (!geometry?.attributes.color) throw new Error('Missing Reedbank mesh ' + name);
    models[name] = geometry;
   }
   const stones = [...rocks,...scatter.gravel.filter(p => p.sx >= .10)];
   const pebbles = scatter.gravel.filter(p => p.sx < .10);
   chips = populate('Reedbank pebbles', models.Pebble, stoneMaterial, pebbles, group);
   const runners = reeds.filter((p,i) => i%3 === 0 && p.y < -.4);
   populate('Reedbank roots', models.Roots, stoneMaterial, runners, group);
   for (const [index,name] of ['Granite','Cobble','Slab'].entries()) {
    const pieces = stones.filter((stone,i) => i%3 === index);
    populate('Reedbank '+name, models[name], stoneMaterial, pieces, group);
   }
   populate('Reedbank sedge',models.Sedge,reedMaterial,sedge,group);
   populate('Reedbank grass',models.Grass,reedMaterial,scatter.tufts,group);
   const flowers = pads.filter((_, i) => i % 6 === 0).map(p => ({...p, y:0, sx:1, sy:1, sz:1}));
   bloom = populate('Reedbank flowers', models.Bloom, reedMaterial, flowers);
   bloom.instanceMatrix.setUsage(T.DynamicDrawUsage);
   for (const mesh of fallback) mesh.visible = false;
  }).catch(error => console.warn('Using procedural Reedbank',error));
 const matrix = new T.Matrix4();
 return (lilyPads, visible, eco) => {
  group.visible = visible;
  if (!bloom) return;
  chips.visible = !eco;
  for (let i=0; i<bloom.count; i++) {
   lilyPads.getMatrixAt(i*6,matrix);
   matrix.makeTranslation(matrix.elements[12],matrix.elements[13],matrix.elements[14]);
   bloom.setMatrixAt(i,matrix);
  }
  bloom.instanceMatrix.needsUpdate = true;
 };
}
