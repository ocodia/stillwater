import * as T from '../assets/vendor/three.module.js';
import { bedLibrary } from './bed-library.js';
import { random } from './random.js';
import { sedimentMap } from './reed-shelf.js';
import { bay, shadeReedbank } from './reedbank-light.js';

export function buildBay(library, ground, water) {
 const rng = random(4829);
 const group = new T.Group();
 group.name = 'Sheltered bay';
 const pieces = {Pondweed0:[], Pondweed1:[], Rosette:[], Ribbon:[], Shale:[]};
 const contacts = [];
 const pose = new T.Object3D();
 // Across and behind the 5.2 m station, in metres.
 function place(name,u,v,width,height) {
  const x = bay.x + .988*v - .154*u, z = bay.z + .154*v + .988*u;
  const y = ground(x,z);
  const yaw = rng()*Math.PI*2;
  pose.position.set(x,y,z);
  pose.rotation.y = yaw;
  pose.scale.set(width, Math.min(height,(-y-.25)*.885),width*(.67+.32*rng()));
  pose.updateMatrix();
  pieces[name].push({matrix:pose.matrix.clone(), tint:.62+.49*rng()});
  const radius = name === 'Shale' ? width : width*.33;
  contacts.push({x,z,sx:radius,sz:radius*.85,yaw});
 }
 // Unequal clumps with scattered satellite shoots. Keep the centre clear.
 for (const [u,v,h,n] of [
  [-5.4,-1,4.55,9],[-4.1,.4,2.82,7],[-3.1,2,3.65,8],[-1.6,3,2.6,6],
  [-7.4,4,4.5,12],[.1,4.9,2.8,7],[3.8,5.5,2.1,7],
  [6,2.7,2.1,7],[7,.4,2.75,8],[9,1.2,3.85,10],[11,4,4,9],
 ]) {
  for (let i=0;i<n;i++) {
   const rise = h*(i ? .4+.61*rng() : 1);
   place('Pondweed'+(i%2),u+rng()*1.8-.9,v+rng()*1.7-.85,(i%2 ? .91 : 1.36)+rise*.33,rise);
  }
 }
 for (const [u,v,size] of [[-4,-1.7,1.65],[-2.4,-1.1,1.12],[-1.6,-1.6,.72],
    [-3.3,1,1.4],[6,-1,1.45],[7.7,-1.4,1.76],[4.8,-.7,.9],[9,1,1.5]]) {
  place('Rosette',u,v,size,size*.8);
  for(let i=0;i<9;i++) place('Ribbon',u+rng()*2-1,v+rng()*2-1,.27+.43*rng(),size*(.23+.73*rng()));
 }
 for (const [u,v] of [[-.9,-1.7],[.1,-1.2],[3.9,-1.3],[4.6,-1.8],[-2.8,-2.2],[6.1,-2.4]]) {
  place('Rosette',u,v,.62+rng()*.34,.48+rng()*.36);
 }
 // A few near stems grow above the canopy, with a lower stand behind.
 for (const [u,v,h] of [[-4.35,-1.3,4.15],[-4.7,-.5,4.6],[-2.6,.6,3.6],[6.1,1.3,3.5],
    [10.2,.3,3.9],[8.8,1.9,3.1],[4.8,3.7,2.65],[-1.3,3.4,2.8]]) {
  place('Pondweed1',u,v,3.2,h);
 }
 for (let i=0;i<470;i++) {
  const u = rng()*22-9,v = rng()*13-5;
  const r = .025+.23*rng()**4;
  place('Shale',u,v,r,r*(.23+.35*rng()));
  for (let j=0;j<4;j++) {
   const chip = .014+.052*rng()**2;
   place('Shale',u+rng()-.5,v+rng()-.5,chip,chip*.5);
  }
 }
 // The first short float cast reaches a second opening along the margin.
 for (let i=0;i<17;i++) {
  const side = i<11 ? 15 : -12;
  place('Pondweed'+(i%2),side+rng()*3,rng()*3,2.2,1+rng()*2.7);
  place('Rosette',side+rng()*3,rng()*3-1,.65+rng()*.6,.45+rng()*.56);
 }
 for (let i=0;i<360;i++) {
  const r = .025+.14*rng()**3;
  place('Shale',12+rng()*7,rng()*11-4,r,.44*r);
 }
 water.uniforms.bayMap.value = sedimentMap(contacts,rng,bay.x-bay.span/2,bay.z-bay.span/2,bay.span);
 const stone = new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 stone.onBeforeCompile = shader => shadeReedbank(shader,water);
 const leaves = weedMaterial(water);
 for(const [name,items] of Object.entries(pieces)) {
  const mesh = new T.InstancedMesh(library.getObjectByName(name).geometry,name==='Shale'?stone:leaves,items.length);
  mesh.name = name;
  items.forEach(({matrix,tint},i)=>{
   mesh.setMatrixAt(i,matrix);
   mesh.setColorAt(i,new T.Color().setScalar(tint));
  });
  group.add(mesh);
 }
 return group;
}

export function loadBay(scene,ground,water) {
 let group;
 bedLibrary('sheltered-bay')
  .then(({scene:library})=>{
   group = buildBay(library,ground,water);
   group.visible = false;
   scene.add(group);
  }).catch(error=>console.warn('Using plain bay bed',error));
 return sample=>{
  if (group) group.visible = Boolean(sample && Math.hypot(sample.x-bay.x,sample.z-bay.z)<55);
 };
}

export function weedMaterial(water) {
 const leaves = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
 leaves.onBeforeCompile = shader => {
  shadeReedbank(shader,water);
  // Thin submerged leaves transmit some light even on their shaded faces.
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
   #include <emissivemap_fragment>
   totalEmissiveRadiance += diffuseColor.rgb * vec3(.34,.42,.29) * reedDaylight
    * (.28+.72*smoothstep(-5.4,-1.2,reedWorld.y));
  `);
  shader.uniforms.bayTime = water.uniforms.time;
  shader.vertexShader = 'uniform float bayTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
   #include <begin_vertex>
   float bend = max(0.,position.y);
   transformed.x += .044*bend*bend*sin(bayTime*.74 + instanceMatrix[3].z*1.3 + bend);
  `);
 };
 return leaves;
}
