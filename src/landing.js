import {createLandingWeather,landingMaterial,loadLandingMaps} from './landing-material.js';
import { paths, pathDistance } from './bank-paths.js';
import { createBankCover } from './bank-cover.js';
import {reflectObject} from './reflections.js';
import {CanvasTexture, Matrix4, Vector3, Group, InstancedMesh, Object3D} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {random} from './random.js';

export function buildLanding(library, world, groundHeight, maps, weather=createLandingWeather(null,world.jetty.position)) {
 const landing = new Group();
 landing.name = 'Landing';
 const rng = random(514);
 const placements = new Map();
 landing.userData.obstacles = [];
 // The lantern projects farther than the west wall at head height.
 landing.userData.obstacles.push({x:world.hut.position.x-3.74,z:world.hut.position.z-1.7,radius:.18});
 const dummy = new Object3D();
 function place(name, x, z, scale, angle = rng() * Math.PI * 2, y = groundHeight(x,z)) {
  if (name === 'Pine' || name === 'Birch' || (name.startsWith('Boulder') && scale > .6)) {
   const radius = scale * (name === 'Pine' ? .24 : name === 'Birch' ? .15 : .72);
   landing.userData.obstacles.push({x,z,radius});
  }
  dummy.position.set(x,y,z);
  dummy.rotation.y = angle;
  dummy.scale.setScalar(scale);
  dummy.updateMatrix();
  if (!placements.has(name)) placements.set(name, []);
  placements.get(name).push(dummy.matrix.clone());
 }
 for (const [name, proxy] of [['Bothy', world.hut], ['Jetty', world.jetty]]) {
  const {x,y,z} = proxy.position;
  place(name,x,z,1,0,y);
 }

 // Leave the pier, the entrance and the sightline from the bank marker open.
 for (const [x,z,size] of [[271,36,1],[276,39,.79],[286,47,.92],[286,60,1.1],[271,68,.86]]) {
  place('Birch',x,z,size);
 }
 for (const [x,z,size] of [[274,30,1.3],[278,33,1],[284,37,1.26],[287,41,1.55],
  [291,44,1.4],[289,51,1.12],[290,56,1.5],[284,65,1.2],[279,70,1.34],[275,73,.96]]) {
  place('Pine',x,z,size);
 }
 for (let i=0;i<105;i++) {
  const x = 283 + rng()*13, z = 26 + rng()*46;
  if (i%3 === 0) place('Boulder'+i%2,x,z,1+rng()*2.4);
  else place(i%4 ? 'Grass' : 'Heather',x,z,.65+rng()*1.1);
 }
 // Trace the rendered waterline, including the graded bank under the jetty.
 for (let z=27;z<74;z+=.42) {
  if ((z>42.7 && z<48.6) || (z>57 && z<64)) continue;
  let x=255;
  while (x<275 && groundHeight(x,z)<0) x+=.1;
  const patch = Math.sin(z*1.53);
  if (patch>.05) place('Boulder'+Math.floor(rng()*3),x+rng()*.65,z,.25+rng()*.86);
  else place('Rush',x-rng()*.8,z,.53+rng()*.52);
  place('Grass',x+.6+rng()*1.6,z,.7+rng()*.7);
  if (rng()<.45) place('Heather',x+1.1+rng()*1.2,z,.54+rng()*.55);
 }
 for (const [cx,cz] of [[273,52],[273.6,56],[276,50.9],[280,51],[278,57.3],[276,39],[274,40],[270,37]]) {
  for (let i=0;i<7;i++) place(i%3 ? 'Grass':'Heather',cx+rng()*1.4-.7,cz+rng()-.5,.54+rng()*.55);
 }
 // A worn centre with small stones and irregular grass along its shoulders.
 const scatter=random(415);
 for (const track of paths) for (let i=1;i<track.length;i++) {
  const [a,b]=track[i-1], dx=track[i][0]-a, dz=track[i][1]-b;
  const span=Math.hypot(dx,dz);
  for (let j=0;j<span*12;j++) {
   const t=scatter(), side=scatter()<.5 ? -1 : 1;
   const r=(.87+scatter()*1.65)*side;
   const x=a+dx*t-r*dz/span, z=b+dz*t+r*dx/span;
   if (x>273.55 && z>51 && z<57 || x<272.4 && Math.abs(z-45)<1.62 ||
       pathDistance(x,z)<.86 || Math.hypot(x-269.3,z-60.5)<1.45) continue;
   const y=groundHeight(x,z);
   if (y<.4) continue;
   if (scatter()<.78) place('Grass',x,z,.27+.45*scatter());
   else place('Boulder'+(j%3),x,z,.065+.13*scatter(),scatter()*6,y-.035);
  }
 }
 // Inset gravel flanks the sill and the last two piles. Keep the path,
 // walking surface and launch clear, independent of the planting stream.
 const gravel=random(1393);
 for (const side of [-1,1]) {
  for (let i=0;i<36;i++) {
   const sill=i<12;
   const x=sill ? world.hut.position.x-3.64-.63*gravel() :
    world.jetty.position.x+16.7-1.78*gravel();
   const z=sill ? world.hut.position.z-.65+side*(1.18+gravel()*.38) :
    world.deck.z+side*(1.4+gravel()*.56);
   const size=.04+gravel()**2*(sill ? .09 : .18);
   place('Boulder'+i%3,x,z,size,gravel()*6.28,groundHeight(x,z)-size*.14);
  }
 }
 for (const [name, matrices] of placements) {
  const {geometry, material} = library.getObjectByName(name);
  const surface=maps && geometry.attributes.uv1 ? landingMaterial(material,maps,weather,name==='Jetty') : material;
  const mesh = new InstancedMesh(geometry,surface,matrices.length);
  mesh.name = name;
  mesh.castShadow = name !== 'Grass';
  mesh.receiveShadow = true;
  matrices.forEach((matrix,i) => mesh.setMatrixAt(i,matrix));
  landing.add(mesh);
 }
 return landing;
}

// A local, top-down colour wash anchors the kit on the existing terrain triangles.
// The white border clamps to neutral outside the landing.
function tintBank(terrain, landing) {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 1024;
 const ctx = canvas.getContext('2d');
 ctx.fillStyle = 'white';
 ctx.fillRect(0,0,1024,1024);
 ctx.scale(16,16);
 ctx.translate(-246,-17);
 function patch(x,z,w,d,colour) {
  ctx.save();
  ctx.translate(x,z);
  ctx.scale(w,d);
  const fade = ctx.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,colour);
  fade.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
 }
 const rng = random(335);
 for (let i=0;i<750;i++) {
  const x=266+rng()*35, z=23+rng()*52;
  patch(x,z,2+rng()*4,1+rng()*4,'rgba(92,135,68,.56)');
 }
 // Scuffed earth continues from the rendered path to the threshold.
 patch(273.71,53.36,1.4,.95,'rgba(148,109,69,.52)');
 for (const z of [43.54,46.46]) patch(270.22,z,1.8,.83,'rgba(118,100,73,.58)');
 const matrix = new Matrix4(), p = new Vector3(), scale = new Vector3();
 for (const mesh of landing.children) {
  for (let i=0;i<mesh.count;i++) {
   mesh.getMatrixAt(i,matrix);
   p.setFromMatrixPosition(matrix);
   scale.setFromMatrixScale(matrix);
   const r = ({Bothy:5,Jetty:0,Pine:4,Birch:3,Grass:.45,Heather:.65,Rush:.5}[mesh.name] ?? 1.35)*scale.x;
   if (mesh.name.startsWith('Boulder') && r>.5)
    patch(p.x,p.z,1.64*r,1.48*r,'rgba(72,109,39,.78)');
   if (r) patch(p.x,p.z,r,r,'rgba(30,38,25,.85)');
  }
 }
 const map = new CanvasTexture(canvas);
 terrain.geometry.computeBoundingBox();
 const {min,max} = terrain.geometry.boundingBox;
 map.repeat.set((max.x-min.x)/64,(max.z-min.z)/64);
 map.offset.set((min.x-246)/64,1-(max.z-17)/64);
 terrain.material.map = map;
 terrain.material.needsUpdate = true;
}

// Retain a single mesh per structure. Geometry changes happen before either
// camera draws, never from an onBeforeRender callback in the reflection.
export function landingDetail(model,library,world) {
 const pieces=['Bothy','Jetty'].map(name=>({
  mesh:model.getObjectByName(name), level:0,
  shapes:['','Mid','Far'].map(suffix=>library.getObjectByName(name+suffix).geometry),
 }));
 const extras=model.children.filter(m=>!['Bothy','Jetty','Pine','Birch'].includes(m.name));
 function update(eye,eco) {
  const {deck,hut}=world;
  const dx=Math.max(deck.minX-eye.x,eye.x-deck.maxX,0);
  const pier=Math.hypot(dx,eye.y-deck.y,Math.max(0,Math.abs(eye.z-deck.z)-deck.width*.5));
  const house=eye.distanceTo(hut.position);
  for (const piece of pieces) {
   const {mesh,level,shapes}=piece;
   const d=mesh.name==='Jetty' ? pier : house;
   const close=(eco ? 16 : 22)+(level===0 ? 5 : 0);
   const middle=(eco ? 74 : 105)+(level<2 ? 16 : 0);
   const next=d<close ? 0 : d<middle ? 1 : 2;
   mesh.castShadow=!eco && next!==2;
   if (next===level) continue;
   piece.level=next;
   mesh.geometry=shapes[next];
   mesh.computeBoundingSphere();
  }
  for (const mesh of extras) {
   const rocks=mesh.name.startsWith('Boulder');
   const range=(rocks ? 174 : 86)*(eco ? .72 : 1);
   mesh.visible=house<range+(mesh.visible ? 12 : 0);
  }
  return pier<125;
 }
 return update;
}

export function loadLanding(scene, world, groundHeight, water) {
 const weather=createLandingWeather(water,world.jetty.position);
 let updateDetail,cover,ready;
 if (!new URLSearchParams(location.search).has('simpleLanding')) {
  ready=Promise.all([
   new GLTFLoader().loadAsync(new URL('../assets/environment/landing.glb',import.meta.url).href),
   loadLandingMaps().catch(error=>console.warn('Using vertex colours for the landing',error)),
  ]).then(([{scene:library},maps]) => {
    const model = buildLanding(library,world,groundHeight,maps,weather);
    updateDetail=landingDetail(model,library,world);
    tintBank(scene.getObjectByName('Loch terrain'),model);
    reflectObject(model);
    scene.add(model);
    world.landingObstacles = model.userData.obstacles;
    world.hut.visible=world.jetty.visible=false;
    cover = createBankCover(scene,library,groundHeight);
    return {model,library};
   }).catch(error => console.warn('Using procedural landing',error));
 }
 return {
  ready,
  setCover(value) { cover.dispose(); cover=value; },
  update(camera,eco=false,dt=0,glow=0) {
   if (!updateDetail) return;
   cover?.update(camera.position,eco);
   const nearWater=updateDetail(camera.position,eco);
   weather.update(dt,glow,nearWater);
  },
 };
}
