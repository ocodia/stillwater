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

export function buildHeadlands(library,ground) {
 const group = new Group(), rng = random(3207);
 group.name = 'Rocky headlands';
 const dummy = new Object3D(), batches = new Map();
 const obstacles = [];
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
  dummy.position.set(x,stone ? .03 : y,z);
  dummy.rotation.y = angle;
  dummy.scale.setScalar(size);
  if (stone) dummy.scale.y += y/(name==='Spire'?14:name==='Granite'?10:4);
  dummy.updateMatrix();
  if (!batches.has(name)) batches.set(name,[]);
  batches.get(name).push([dummy.matrix.clone(),new Color().setScalar(.78+rng()*.37)]);
  obstacles.push({x,z,radius:size*radii[name]});
 }
 // Keep the bounding volumes local to each site for camera and shadow culling.
 function flush() {
  for (const [name,batch] of batches) {
   const {geometry,material} = library.getObjectByName(name);
   const mesh = new InstancedMesh(geometry,material,batch.length);
   mesh.name = name;
   mesh.castShadow = mesh.receiveShadow = true;
   batch.forEach(([matrix,color],i) => {
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,color);
   });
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
  for (let i=0;i<40;i++) {
   const z = centre+(rng()-.5)*100;
   const x = edge(side,z)-side*(16+34*rng());
   const size = .73+rng()*.93;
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
 group.userData.obstacles = obstacles;
 reflectObject(group);
 return group;
}

export function loadHeadlands(scene,world,ground) {
 return new GLTFLoader().loadAsync(new URL('../assets/environment/headlands.glb',import.meta.url).href)
  .then(({scene: library}) => {
   const hills = buildHeadlands(library,ground);
   scene.add(hills);
   world.headlandObstacles = hills.userData.obstacles;
  }).catch(error => console.warn('Using procedural hills',error));
}
