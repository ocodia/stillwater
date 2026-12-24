import {Color, InstancedMesh, Object3D} from '../assets/vendor/three.module.js';
import {random} from './random.js';
import {pathDistance} from './bank-paths.js';

// Rebuild only on tile crossings. Index the real canopy once so plants follow
// their parent trees independently of visibility, camera direction and LOD.
export function createBankCover(scene,library,ground,plants,roots=[]) {
 const tile=16, dummy=new Object3D(), tint=new Color(), canopy=new Map();
 const key=(i,j)=>i*4096+j;
 for (const root of roots) {
  const id=key(Math.floor(root.x/tile),Math.floor(root.z/tile));
  if (!canopy.has(id)) canopy.set(id,[]);
  canopy.get(id).push(root);
 }
 const groups=[];
 function batch(name,count,mirror=false) {
  const {geometry,material}=(plants?.getObjectByName(name) ?? library.getObjectByName(name));
  const mesh=new InstancedMesh(geometry,material,count);
  mesh.name='Bank '+name;
  mesh.count=0;
  mesh.receiveShadow=true;
  if (mirror) mesh.layers.enable(1);
  scene.add(mesh);
  groups.push(mesh);
  return mesh;
 }
 const grass=batch(plants?'Tussock':'Grass',1900), stone=batch('Boulder1',800);
 const heath=batch(plants?'Ling':'Heather',320);
 const fern=plants && batch('Bracken',500), litter=plants && batch('Litter',640);
 const sapling=plants && batch('Sapling',160,true), sedge=plants && batch('Sedge',560,true);
 function clear(x,z) {
  if (x<255 || x>292 || z<25 || z>76) return true;
  if (x>273 && x<283 && z>49 && z<59) return false;
  if (x<272.5 && (Math.abs(z-45)<3.8 || Math.abs(z-60.5)<3.4)) return false;
  return pathDistance(x,z)>1.45;
 }
 function place(mesh,x,y,z,size,angle,tone,wet) {
  if (mesh.count>=mesh.instanceMatrix.count || !clear(x,z)) return;
  dummy.position.set(x,y-(mesh===stone ? size*.24 : mesh===litter ? .012 : .025),z);
  dummy.rotation.set(0,angle,0);
  if (mesh===litter) {
   // Lay the twig and needles against the local bank instead of bridging it.
   dummy.rotation.order='YXZ';
   const dx=ground(x+.5,z)-ground(x-.5,z), dz=ground(x,z+.5)-ground(x,z-.5);
   dummy.rotation.x=-Math.atan(dx*Math.sin(angle)+dz*Math.cos(angle));
   dummy.rotation.z=Math.atan(dx*Math.cos(angle)-dz*Math.sin(angle));
  }
  dummy.scale.set(size,mesh===stone ? size*.73 : size,size);
  dummy.updateMatrix();
  if (mesh===grass && z>190) tint.setRGB(1.2,1,.76);
  else if (wet) tint.setRGB(.78,.91,.87);
  else tint.setRGB(.96,.94,.89);
  mesh.setColorAt(mesh.count,tint.multiplyScalar(tone));
  mesh.setMatrixAt(mesh.count++,dummy.matrix);
 }
 let lastX,lastZ,lastEco;
 function update(eye,eco) {
  const tx=Math.floor(eye.x/tile), tz=Math.floor(eye.z/tile);
  const distant=eye.y>95 || Math.abs(eye.x)>390 || Math.abs(eye.z)>660;
  for(const mesh of groups) mesh.visible=!distant && mesh.count>0;
  if (distant || tx===lastX && tz===lastZ && eco===lastEco) return;
  lastX=tx; lastZ=tz; lastEco=eco;
  for (const mesh of groups) mesh.count=0;
  const radius=eco ? 2 : 4;
  for(let i=tx-radius;i<=tx+radius;i++) for(let j=tz-radius;j<=tz+radius;j++) {
   if (Math.hypot(tx-i,tz-j)>radius+.5) continue;
   const seed=Math.imul(i,73856093)^Math.imul(j,19349663)^34517;
   const rng=random(seed);
   const sheltered=Math.hypot((i+.5)*tile+166,(j+.5)*tile+376)<78;
   for(let n=0;n<15;n++) {
    const cx=(i+rng())*tile, cz=(j+rng())*tile;
    const h=ground(cx,cz);
    if (h<-.18 || h>36 || Math.abs(cx-277)<19 && Math.abs(cz-49)<28) continue;
    const slope=Math.hypot(ground(cx+1,cz)-h,ground(cx,cz+1)-h);
    if (slope>.78) continue;
    const wet=sheltered || h<.7 && slope<.24;
    const rush=plants && h<.64 && slope<.34 && rng()<(sheltered ? .94 : .58);
    const rock=rng()<(wet ? .06 : .13+.54*slope+(h<1.3 ? .33 : 0));
    const count=2+Math.floor(5*rng());
    for(let k=0;k<count;k++) {
     const x=cx+(rng()-.5)*3.8,z=cz+(rng()-.5)*3,y=ground(x,z);
     const mesh=rush ? sedge : rock ? stone : k===0 && !wet && h>1.6 && rng()<.42 ? heath : grass;
     const size=mesh===stone ? .11+.53*rng()**2 : (.46+.83*rng())*(wet ? 1.13 : 1);
     const angle=rng()*6.28, tone=.72+.43*rng();
     if (mesh===sedge ? y<-.16 || y>.82 : y<.12+(rock ? size*.7 : .05)) continue;
     if (eco && (k>1 || mesh===stone && size<.3)) continue;
     place(mesh,x,y,z,size,angle,tone,wet);
    }
   }
   const under=random(seed^1785);
   for (const tree of canopy.get(key(i,j)) ?? []) {
    if (tree.y>64) continue;
    for (let k=0;k<10;k++) {
     const a=under()*6.28, r=(.6+under()*(k<4 ? 1.1 : 3.5))*tree.size;
     const x=tree.x+Math.cos(a)*r,z=tree.z+Math.sin(a)*r,y=ground(x,z);
     const roll=under(), size=.58+under()*.89;
     if (y<.32 || Math.abs(y-tree.y)>r*.64 || eco && k%3!==1) continue;
     const mesh=k<4 ? litter : roll<.1 && r>2 ? sapling : roll<.72 ? fern : heath;
     place(mesh,x,y,z,size,a,.72+.35*roll,sheltered);
    }
   }
  }
  for (const mesh of groups) {
   mesh.visible=mesh.count>0;
   mesh.instanceMatrix.needsUpdate=true;
   if (mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
   mesh.computeBoundingSphere();
  }
 }
 return {update,dispose(){for (const mesh of groups) {scene.remove(mesh);mesh.dispose();}}};
}
