import * as T from '../assets/vendor/three.module.js';
import { bedLibrary } from './bed-library.js';
import { basin } from './deep-basin.js';
import { random } from './random.js';
import { bayWeight, reedbankWeight, shadeReedbank } from './reedbank-light.js';
import { createRelief, rockyWeight, shelfMaterial } from './rocky-shelf.js';
import { weedMaterial } from './sheltered-bay.js';

const {smoothstep} = T.MathUtils;
const size = 16;
const key = (i,j) => i + 1024*j;
const blocks = ['SplitGranite','CleavedSlab','TumbledBlock'];
const wood = ['Snag','Windfall'];
const leaves = ['Pondweed0','Pondweed1','Rosette','Ribbon','Sedge','Grass'];

// Let the authored formations take over gradually, including the two
// perpendicular gravel runs off the jetty. This affects density, not depth.
function space(x,z) {
 const clearing = Math.max(Math.abs(x-basin.x)-33,Math.abs(z-basin.z)-9);
 return Math.min(smoothstep(clearing,2,14),1-rockyWeight(x,z),1-reedbankWeight(x,z),1-bayWeight(x,z));
}

export function buildLochBed(libraries,ground,bed,water) {
 const relief = createRelief(bed);
 const field = water.bedField;
 const group = new T.Group();
 group.name = 'Loch bed';
 const models = {};
 for (const library of libraries) {
  for (const name of [...blocks,...wood,...leaves,'Cobble','Pebble','Shale']) {
   const mesh = library.getObjectByName(name);
   if (mesh) models[name] = mesh.geometry;
  }
 }
 const pose = new T.Object3D();
 const mix = {};
 const formations = new Map();
 const fine = new Map();
 function piece(name,x,z,r,h,rng) {
  const y = ground(x,z);
  if (y > -.32 || h<=0) return;
  pose.position.set(x,y,z);
  pose.rotation.y = rng()*Math.PI*2;
  pose.scale.set(r,Math.min(h,(-y-.17)*.75),r*(.63+.36*rng()));
  pose.updateMatrix();
  return {name,matrix:pose.matrix.clone(),shade:.64+.49*rng(),radius:r};
 }

 // Index the large solids once. Sonar, bait and fish never depend on the
 // current camera tile or quality. Fragments trail away down the gradient.
 function outcrops(i,j) {
  const rng = random(Math.imul(key(i,j),2654435761)^0x48ac2);
  const stones = [];
  for (let n=0;n<7;n++) {
   const x = (i+rng())*size, z = (j+rng())*size;
   const depth = -ground(x,z);
   if (depth<1.2) continue;
   field.sample(x,z,mix);
   if (rng()>=space(x,z)*(.72*mix.rock+.26*mix.deep+.19*mix.sand)) continue;
   const dx = ground(x-2,z)-ground(x+2,z), dz = ground(x,z-2)-ground(x,z+2);
   const downhill = Math.atan2(dz,dx);
   const radius = (.48+1.95*rng()**2)*(.37+.69*mix.rock+1.05*mix.deep);
   const count = 2+Math.floor(rng()*4);
   for(let k=0;k<count;k++) {
    const angle = downhill+(rng()-.5)*3.7;
    const off = k ? radius*(.8+rng()*1.6) : 0;
    const px = x+off*Math.cos(angle), pz = z+off*Math.sin(angle);
    const r = k ? radius*(.16+.47*rng()) : radius;
    if (ground(px,pz)>-.65 || space(px,pz)<.1) continue;
    const h = r*(.41+.45*rng()+.31*mix.rock);
    const part = piece(blocks[Math.floor(rng()*3)],px,pz,r,h,rng);
    stones.push(part);
    if (part.matrix.elements[5]>.12) relief.index(models[part.name],part.matrix);
   }
  }
  // Occasional fallen limbs lie along contours near land, separate from
  // the rock seed so adjusting their density never moves the outcrops.
  const timber = random(Math.imul(key(i,j),2246822519)^0x731bf);
  const x = (i+timber())*size, z = (j+timber())*size;
  const depth = -ground(x,z);
  field.sample(x,z,mix);
  if (depth>2 && depth<10 && mix.shore<35 && timber()<.32*space(x,z)*mix.rock) {
   const name = timber()<.32 ? 'Windfall' : 'Snag';
   const scale = .5+timber()*.45;
   const branch = piece(name,x,z,scale,scale,timber);
   const angle = Math.atan2(ground(x,z+2)-ground(x,z-2),ground(x+2,z)-ground(x-2,z));
   pose.rotation.y = Math.PI/2-angle+(timber()<.5 ? Math.PI : 0);
   pose.updateMatrix();
   branch.matrix.copy(pose.matrix);
   stones.push(branch);
   relief.index(models[name],branch.matrix);
  }
  if (stones.length) formations.set(key(i,j),stones);
 }
 const {minX,maxX,minZ,maxZ} = water.bounds;
 for(let j=Math.floor(minZ/size);j<maxZ/size;j++) {
  for(let i=Math.floor(minX/size);i<maxX/size;i++) outcrops(i,j);
 }

 // Regenerate the same world-space clusters on revisiting a tile. Shoots
 // grow in patches, with intervening stretches of open sand and mud.
 function detail(i,j) {
  const rng = random(Math.imul(key(i,j),1597334677)^0x573a9);
  const items = [];
  function add(name,x,z,r,h) {
   const part = piece(name,x,z,r,h,rng);
   if (part) items.push(part);
  }
  for(let n=0;n<72;n++) {
   const x = (i+rng())*size, z = (j+rng())*size;
   const depth = -ground(x,z);
   if (depth<.32 || rng()>=space(x,z)) continue;
   field.sample(x,z,mix);
   const patch = .5+.28*Math.sin(x*.53+z*.22)+.22*Math.cos(z*.87-x*.33);
   if (n<16 && depth<9 && patch>.37 && rng()<mix.mud+.69*mix.sand) {
    const tall = rng()<mix.mud;
    const height = Math.min(depth*.77,(tall?3.8:1.25)*(.41+.64*rng()));
    for(let k=0;k<7;k++) {
     const px=x+rng()*2.4-1.2, pz=z+rng()*2-1;
     const h = height*(.44+.56*rng());
     if (relief.bed(px,pz)>ground(px,pz)+.12) continue;
     if (tall && k<4) add('Pondweed'+(k%2),px,pz,.86+h*.46,h);
     else if (tall && k===4) add('Rosette',px,pz,1.12,Math.min(1.3,h));
     else add(tall?'Ribbon':k%2?'Grass':'Sedge',px,pz,.28+.43*rng(),Math.min(1.1,h));
    }
   }
   if (rng()>.32+.65*patch) continue;
   const radius = .044+(.21+.38*mix.rock+.34*mix.deep)*rng()**3;
   add(mix.mud>.4?'Shale':'Cobble',x,z,radius,Math.min(.115,radius*.49));
   for(let k=0;k<6;k++) {
    const r = .016+(.073+.10*mix.deep)*rng()**3;
    add('Pebble',x+rng()*1.9-.95,z+rng()-.5,r,r*.54);
   }
  }
  return items;
 }

 const rock = shelfMaterial(water), weed = weedMaterial(water);
 const stone = new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 stone.onBeforeCompile = shader => shadeReedbank(shader,water);
 const meshes = new Map();
 const color = new T.Color();
 const resolution = 512, span = 128;
 const pixels = new Uint8Array(resolution**2);
 const mask = new T.DataTexture(pixels,resolution,resolution,T.RedFormat);
 mask.minFilter = mask.magFilter = T.LinearFilter;
 water.uniforms.scatterMap.value = mask;
 const bounds = water.uniforms.scatterBounds.value;
 let lastX, lastZ, lastEco;
 function update(sample,eco=false) {
  group.visible = Boolean(sample);
  bounds.w = sample ? 1 : 0;
  if (!sample) return;
  const cx = Math.round(sample.x/8)*8, cz = Math.round(sample.z/8)*8;
  if(cx===lastX && cz===lastZ && eco===lastEco) return;
  lastX=cx; lastZ=cz; lastEco=eco;
  const batches = new Map();
  const nearby = new Set();
  bounds.set(cx,cz,1/span,1);
  pixels.fill(255);
  function include(part) {
   const {name,matrix,radius} = part;
   const x = matrix.elements[12]-cx, z = matrix.elements[14]-cz;
   const limit = blocks.includes(name) ? 74 : leaves.includes(name) ? 33 : name==='Pebble' ? 25 : 48;
   if (x*x+z*z>limit*limit || (eco && name==='Pebble')) return;
   if (!batches.has(name)) batches.set(name,[]);
   batches.get(name).push(part);
   if (radius<.1) return;
   const u = resolution*(.5+x/span), v = resolution*(.5+z/span);
   const r = radius*(leaves.includes(name) ? .31 : 1.36)*resolution/span;
   for(let j=Math.max(0,Math.floor(v-r));j<Math.min(resolution,v+r);j++) {
    for(let i=Math.max(0,Math.floor(u-r));i<Math.min(resolution,u+r);i++) {
     const d = ((i+.5-u)**2+(j+.5-v)**2)/(r*r);
     if (d<1) pixels[j*resolution+i] *= .27+.73*d;
    }
   }
  }
  for(let j=Math.floor((cz-82)/size);j<=(cz+82)/size;j++) {
   for(let i=Math.floor((cx-82)/size);i<=(cx+82)/size;i++) {
    const id = key(i,j);
    formations.get(id)?.forEach(include);
    if (Math.hypot((i+.5)*size-cx,(j+.5)*size-cz)>62) continue;
    nearby.add(id);
    if (!fine.has(id)) fine.set(id,detail(i,j));
    fine.get(id).forEach(include);
   }
  }
  for(const id of fine.keys()) if(!nearby.has(id)) fine.delete(id);
  mask.needsUpdate = true;
  for(const mesh of meshes.values()) mesh.count = 0;
  for(const [name,items] of batches) {
   let mesh = meshes.get(name);
   if (!mesh || mesh.instanceMatrix.count<items.length) {
    if (mesh) { group.remove(mesh); mesh.dispose(); }
    const material = blocks.includes(name)?rock:leaves.includes(name)?weed:stone;
    mesh = new T.InstancedMesh(models[name],material,T.MathUtils.ceilPowerOfTwo(items.length));
    mesh.name = name;
    meshes.set(name,mesh);
    group.add(mesh);
   }
   mesh.count = items.length;
   items.forEach(({matrix,shade},i)=>{
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,color.setScalar(shade));
   });
   mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
   mesh.computeBoundingSphere();
  }
 }
 return {group,update,bed:relief.bed};
}

export function loadLochBed(scene,ground,bed,water) {
 let scatter;
 Promise.all(['rocky-shelf','reedbank','sheltered-bay'].map(bedLibrary))
  .then(assets=>{
   scatter = buildLochBed(assets.map(asset=>asset.scene),ground,bed,water);
   scatter.update(null);
   scene.add(scatter.group);
  }).catch(error=>console.warn('Using the four local bed studies',error));
 return {
  bed:(x,z)=>scatter ? scatter.bed(x,z) : bed(x,z),
  update:(sample,eco)=>scatter?.update(sample,eco),
 };
}
