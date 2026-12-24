import {Group, InstancedMesh, Object3D, Color} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {random} from './random.js';
import {reflectObject} from './reflections.js';

// Side facing the loch, centre along shore, profile, site scale and birch fraction.
// Leave the three reed margins and the graded landing open.
const sites = [
 [1, -209, ['Ledge','Spire','Granite','Spire','Ledge'], 1.25, .12],
 [1, 18, ['Ledge','Granite','Granite','Spire','Granite','Ledge','Ledge'], 1.58, .32],
 [1, 308, ['Ledge','Granite','Ledge','Ledge'], 1.02, .8],
 [-1, -104, ['Ledge','Spire','Spire','Granite','Ledge'], 1.18, .2],
 [-1, 377, ['Ledge','Granite','Ledge'], .86, .72],
];

const radii = {Granite:5.3,Spire:4,Ledge:5.8,ScotsPine:.29,SilverBirch:.26};

// Project a common set of tilted seams across neighbouring rock instances.
// The direction follows the cliff, including where two meshes overlap.
function graniteMaterial(source) {
 const material=source.clone();
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 outcrop;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   outcrop=(instanceMatrix*vec4(position,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 outcrop;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float nearby=1.-smoothstep(85.,280.,length(cameraPosition-outcrop));
   vec2 p=vec2(outcrop.z+.43*outcrop.x,outcrop.y);
   float fracture=sin(p.x*.64+p.y*.23)+.41*sin(2.3*p.x-p.y);
   float bedding=p.y+.19*p.x+.21*fracture+.13*sin(p.x*2.);
   float edge=abs(sin(1.31*bedding+.6*sin(.51*bedding)));
   float seams=(1.-smoothstep(.03,.21,edge))*smoothstep(-.3,.81,fracture);
   float cracks=(1.-smoothstep(.03,.2,abs(fracture)))*smoothstep(.3,.92,edge);
   float lichen=smoothstep(.45,1.,sin(2.7*p.x)*sin(4.1*bedding));
   float grain=sin(p.x*4.+3.*fracture)*cos(bedding*3.3);
   diffuseColor.rgb*=1.+nearby*(.055*grain+.085*lichen-.21*seams-.16*cracks);
   diffuseColor.rgb*=.59+.41*smoothstep(.07,2.1,outcrop.y+.21*fracture);
  `);
 };
 return material;
}

export function buildHeadlands(library,ground) {
 const group = new Group(), rng = random(3207);
 group.name = 'Rocky headlands';
 const dummy = new Object3D(), batches = new Map();
 const obstacles = [], materials = new Map();
 const detailBatches=[];
 const scatter = random(707);
 const chips=random(913);
 // Check each footprint against the rendered shore, including bends in the bank.
 // The dinghy can reach water deeper than 26 cm. Keep the cliff toes above it.
 function onBank(name,x,z,size,angle) {
  const p = library.getObjectByName(name).geometry.attributes.position;
  const c = size*Math.cos(angle), s = size*Math.sin(angle);
  for (let i=0;i<p.count;i++) {
   const px = x + c*p.getX(i) + s*p.getZ(i);
   const pz = z - s*p.getX(i) + c*p.getZ(i);
   if (ground(px,pz)<0) return false;
  }
  return true;
 }
 function place(name,x,z,size,angle) {
  const stone = radii[name]>1;
  if (stone) {
   const inland = Math.sign(x);
   let steps = 0;
   while (!onBank(name,x,z,size,angle)) {
    if (++steps>40) return;
    x += inland*.4;
   }
  }
  const y = ground(x,z);
  if (y < .45) return;
  // Let the broken faces meet the loch instead of perching on the hillside.
  dummy.position.set(x,stone ? -.6*size : y,z);
  dummy.rotation.y = angle;
  dummy.scale.setScalar(size);
  if (stone) {
   const tall=name==='Spire' || name==='Granite';
   dummy.scale.y= size*(tall ? .79+.21*Math.sin(z*.22) : .93)+y/(tall ? 11 : 4);

  }
  dummy.updateMatrix();
  if (stone) {
   // Give adjacent slabs a shared dip. Sink the lower corners into the
   // grade and darken the contact beyond the local shadow camera.
   const e=dummy.matrix.elements, dip=.16*Math.sin(z*.029+.6);
   e[1]+=dip*e[2];
   e[9]+=dip*e[10];
   ground.landShade?.stamp(x,z,size*radii[name]*1.43,angle,.79);
  } else ground.landShade?.stamp(x,z,size*3.2,0,1);
  if (!batches.has(name)) batches.set(name,[]);
  batches.get(name).push([dummy.matrix.clone(),new Color().setScalar(.78+rng()*.37),size*radii[name]]);
  obstacles.push({x,z,radius:size*radii[name]});
 }
 // Keep the bounding volumes local to each site for camera and shadow culling.
 function flush() {
  for (const [name,batch] of batches) {
   const {geometry,material} = library.getObjectByName(name);
   if (!materials.has(name)) materials.set(name,radii[name]>1 ? graniteMaterial(material) : material);
   const mesh = new InstancedMesh(geometry,materials.get(name),batch.length);
   mesh.name = name;
   mesh.castShadow = mesh.receiveShadow = true;
   const stone=radii[name]>1;
   if (stone) batch.sort((a,b)=>b[2]-a[2]);
   batch.forEach(([matrix,color],i) => {
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,color);
   });
   mesh.computeBoundingSphere();
   if (stone) detailBatches.push({mesh,sizes:batch.map(entry=>entry[2])});
   group.add(mesh);
  }
  batches.clear();
 }
 function edge(side,z) {
  let x = -310*side;
  while (ground(x,z)>.04 && x*side<0) x+=side*.5;
  return x;
 }
 for (const [side,centre,profile,scale,birch] of sites) {
  const facing = side*Math.PI/2;
  for (const [i,rock] of profile.entries()) {
   const z = centre+(i-(profile.length-1)/2)*8*scale;
   const size = scale*(.8+.35*rng());
   const x = edge(side,z)-side*(5.6*size+.65);
   place(rock,x,z,size,facing+rng()*.3-.15);
   // A second, lower broken course down to the wet margin.
   for (let j=0;j<3;j++) {
    const pz = z+(j-1)*3.5*scale;
    const small = scale*(.19+.28*rng());
    place('Ledge',edge(side,pz)-side*(4.8*small+.45),pz,small,facing+rng()*1.2-.6);
   }
  }
  // Fill the feet of the cliff in staggered groups of fallen stone.
  for (let k=0;k<profile.length;k++) {
   const z=centre+(k-(profile.length-1)/2)*8*scale+2.4*scale;
   for(let j=0;j<4;j++) {
    const pz=z+scale*(chips()-.5)*6;
    const r=scale*(.8+2.2*chips());
    const x=edge(side,pz)-side*(.85*r+.68);
    slab('Granite',x,pz,r,facing+.9*(chips()-.5),.49+chips()*.5);
   }
  }
  // Broken buttresses step down towards the same rocky shelves as the bed.
  for (let j=0;j<profile.length*10;j++) {
   const z=centre+(scatter()-.5)*(profile.length+1)*8*scale;
   const u=scatter();
   const size=(.24+u*u*2.25)*scale;
   const x=edge(side,z)-side*(.55+size*.8+scatter()*(2.8+size));
   slab(j%4 ? 'Ledge':'Granite',x,z,size,facing+.55*(scatter()-.5),.6+scatter()*.62);
  }
  for (let i=0;i<40;i++) {
   const cluster=(i%4-1.5)*23;
   const z = centre+cluster+(rng()-.5)*29;
   const x = edge(side,z)-side*(16+34*rng());
   const size = (.57+rng()*1.18)*(1-.21*Math.abs(cluster)/35);
   place(rng()<birch?'SilverBirch':'ScotsPine',x,z,size,rng()*6.28);
  }
  flush();
 }
 // Crown the island with a small grove and leave its low southern beach bare.
 for (let i=0;i<26;i++) {
  const x=38+(rng()-.5)*44, z=-132+(rng()-.5)*48;
  place(i%4?'ScotsPine':'SilverBirch',x,z,.7+rng()*.74,rng()*6.28);

 }
 flush();
 // Stagger the two east-facing shelves around an open gravel pocket.
 // Fit short courses to the local grade, then bury their lower edges.
 function slab(name,x,z,size,yaw,squash) {
  const scale = name==='Ledge' ? size/8.9 : size/7.3;
  const y=ground(x,z);
  if (y<.1 || !onBank(name,x,z,scale,yaw)) return;
  dummy.position.set(x,y-size*.18*squash,z);
  dummy.rotation.y=yaw;
  dummy.scale.set(scale,scale*squash,scale);
  dummy.updateMatrix();
  const m=dummy.matrix.clone(), e=m.elements;
  const dx=(ground(x+size,z)-ground(x-size,z))/(2*size);
  const dz=(ground(x,z+size)-ground(x,z-size))/(2*size);
  e[1]+=dx*e[0]+dz*e[2];
  e[9]+=dx*e[8]+dz*e[10];
  if (!batches.has(name)) batches.set(name,[]);
  batches.get(name).push([m,new Color().setScalar(.74+(x>0 && x<90 && z<0 ? rng() : scatter())*.46),size]);
  ground.landShade?.stamp(x,z,size*1.3+.23,yaw,.66);
  if (size>1) obstacles.push({x,z,radius:size*.7});
 }
 for (const [x,z,size,angle] of [
  [57,-140,8,.99],[63,-136,6,1.22],[68,-131,5,1.02],[70,-137,3,1.33],
  [61,-102,5.5,1.83],[66,-105,4,1.51],[70,-109,3.4,1.95],
  [44,-158,5,1.14],[53,-85,3.7,1.97],
 ]) {
  slab('Ledge',x,z,size,angle,.93);
  slab('Granite',x+size*.27,z-size*.29,size*.47,angle+.43,.65);
  for (let j=0;j<14;j++) {
   const r=size*(.1+.66*rng()**2), side=(rng()-.5)*size*2.5;
   slab(j%3 ? 'Ledge' : 'Granite',x+r+size*.39,z+side,
    (.15+.95*rng()**3)*size*.3,angle+rng()-.5,.56+rng()*.51);
  }
 }
 // Smaller fragments follow the contact line down to the gravel.
 for (let i=0;i<150;i++) {
  const z=-120+(rng()-.5)*78;
  const x=38+39*Math.sqrt(1-((z+120)/57)**2)-.6-5*rng()**2;
  const size=(.14+1.25*rng()**3)*(.38+.62*Math.min(1,Math.abs(z+120)/11));
  slab(i%2 ? 'Granite':'Ledge',x,z,size,rng()*Math.PI,.45+.54*rng());
 }
 flush();
 if (ground.landShade) ground.landShade.texture.needsUpdate=true;
 // The visible prefix includes the largest slabs first. Keep bounds and
 // walking obstacles independent of the camera and of the reflection pass.
 group.updateDetail=(eye,eco)=>{
  for (const {mesh,sizes} of detailBatches) {
   const {center,radius}=mesh.boundingSphere;
   const distance=Math.max(0,eye.distanceTo(center)-radius);
   const threshold=distance*(eco ? .014 : .007);
   let count=0;
   while (count<sizes.length && sizes[count]>=threshold) count++;
   mesh.count=count;
   mesh.visible=count>0;
   mesh.castShadow=!eco && distance<80;
  }
 };
 group.userData.obstacles = obstacles;
 reflectObject(group);
 return group;
}

export function loadHeadlands(scene,world,ground) {
 return new GLTFLoader().loadAsync(new URL('../assets/environment/headlands.glb',import.meta.url).href)
  .then(library=>{
   const hills = buildHeadlands(library.scene,ground);
   scene.add(hills);
   world.updateHeadlands = hills.updateDetail;
   world.headlandObstacles = hills.userData.obstacles;
   return hills;
  }).catch(error => console.warn('Using procedural hills',error));
}
