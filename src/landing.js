import {reflectObject} from './reflections.js';
import {CanvasTexture, Matrix4, Vector3, Group, InstancedMesh, Object3D} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {random} from './random.js';

export function buildLanding(library, world, groundHeight) {
 const landing = new Group();
 landing.name = 'Landing';
 const rng = random(514);
 const placements = new Map();
 landing.userData.obstacles = [];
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
 for (const [name, matrices] of placements) {
  const {geometry, material} = library.getObjectByName(name);
  const mesh = new InstancedMesh(geometry,material,matrices.length);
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
 for (let i=0;i<58;i++) {
  const t=i/57;
  patch(270+3.8*t,45+8.25*t,1.25+rng()*.6,1.3,'rgba(255,224,190,.65)');
 }
 const matrix = new Matrix4(), p = new Vector3(), scale = new Vector3();
 for (const mesh of landing.children) {
  for (let i=0;i<mesh.count;i++) {
   mesh.getMatrixAt(i,matrix);
   p.setFromMatrixPosition(matrix);
   scale.setFromMatrixScale(matrix);
   const r = ({Bothy:5,Jetty:0,Pine:4,Birch:3,Grass:.45,Heather:.65,Rush:.5}[mesh.name] ?? 1.35)*scale.x;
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

export function loadLanding(scene, world, groundHeight) {
 let landing;
 if (!new URLSearchParams(location.search).has('simpleLanding')) {
  new GLTFLoader().loadAsync(new URL('../assets/environment/landing.glb',import.meta.url).href)
   .then(({scene: library}) => {
    const model = buildLanding(library,world,groundHeight);
    tintBank(scene.getObjectByName('Loch terrain'),model);
    reflectObject(model);
    scene.add(model);
    world.landingObstacles = model.userData.obstacles;
    landing = model;
   }).catch(error => console.warn('Using procedural landing',error));
 }
 return {
  update(camera) {
   if (!landing) return;
   const close = camera.position.distanceTo(world.hut.position) < 160;
   landing.visible = close;
   world.hut.visible = world.jetty.visible = !close;
  },
 };
}
