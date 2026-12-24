import * as T from '../assets/vendor/three.module.js';
import {height,shore,random,jettyZ} from './terrain.js';
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.95});
const wood=mat('#bba17a'),stone=mat('#b2ada1'),roof=mat('#52656a'),teal=mat('#286d72'),yellow=mat('#e7b842'),boots=mat('#76614b'),trouser=mat('#31595b'),skin=mat('#d4b196');
const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,9,6),cyl=new T.CylinderGeometry(.7,1,1,7);
function mesh(parent,g,m,x,y,z,sx,sy,sz){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);o.castShadow=true;o.receiveShadow=true;return o}
// Tiered evergreen silhouettes in small stands, leaving open moor between them.
function plantGroves(scene, groundHeight) {
 const rng = random(827), age = random(1029);
 const points = [], shades = [];
 // Ragged branch skirts, short exposed trunks and lighter new tips.
 const green = new T.Color('#4f7451');
 const bark = new T.Color('#594a39');
 for (let tier=0;tier<4;tier++) {
  const base=.14+tier*.205, radius=.236-tier*.045;
  const tip=base+.37-tier*.024;
  for (let i=0;i<7;i++) {
   const a=(i+tier*.46)*Math.PI*2/7, b=a+Math.PI*2/7;
   const limb=angle=>radius*(1+.23*Math.cos(3*angle+tier));
   const x=tier*.022;
   points.push(x+limb(a)*Math.cos(a),base+.055*Math.sin(a*3),limb(a)*Math.sin(a),
    x+.028,tip,0,x+limb(b)*Math.cos(b),base+.055*Math.sin(b*3),limb(b)*Math.sin(b));
   const tint=green.clone().multiplyScalar(.72+tier*.13+.18*Math.sin(i*4));
   shades.push(...tint.toArray(),...tint.clone().multiplyScalar(1.28).toArray(),...tint.toArray());
   if (tier===0 && i<4) {
    const t=i*Math.PI/2;
    points.push(.03*Math.cos(t),-.15,.03*Math.sin(t),0,.48,0,
      -.03*Math.sin(t),-.15,.03*Math.cos(t));
    shades.push(...bark.toArray(),...bark.toArray(),...bark.toArray());
   }
  }
 }
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 geometry.computeVertexNormals();
 const trees = new T.InstancedMesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1}),120*24);
 const dummy = new T.Object3D();
 trees.name = 'Highland pine stands';
 trees.count = 0;
 for (let i=0;i<120;i++) {
  const a = rng()*Math.PI*2, r = 1.02+rng()*.53;
  const cx = 240*r*Math.cos(a), cz = 520*r*Math.sin(a);
  for (let j=0;j<24;j++) {
   const x = cx+(rng()-.5)*54, z = cz+(rng()-.5)*46;
   const y = groundHeight(x,z);
   // Draw candidates in a stable order, then use slope and shelter to thin stands.
   const baseline = groundHeight.original?.(x,z) ?? y;
   if (baseline<3 || baseline>113 || Math.hypot(x-272,z-45)<45) continue;
   const height=6+rng()*12, yaw=rng()*6;
   const slope=Math.hypot(groundHeight(x+4,z)-groundHeight(x-4,z),
    groundHeight(x,z+4)-groundHeight(x,z-4))/8;
   const edge=Math.hypot((x-cx)/27,(z-cz)/23);
   const exposure=T.MathUtils.smoothstep(slope,.28,1.05)+T.MathUtils.smoothstep(y,62,118)*.65;
   const southern=T.MathUtils.smoothstep(z,180,400);
   if (y<2 || age()<.46*exposure+.32*southern+.35*Math.max(0,edge-.69)) continue;
   const size=height*(1.08-.25*edge-.21*exposure);
   dummy.position.set(x,y,z);
   dummy.rotation.y = yaw;
   const width=size*(.83+.4*age());
   dummy.scale.set(width,size,width);
   trees.setColorAt(trees.count,new T.Color().setRGB(.78+.48*age(),.85+.32*age(),.85+.21*age()));
   dummy.updateMatrix();
   trees.setMatrixAt(trees.count++,dummy.matrix);
  }
 }
 // Broad contact shade stays visible beyond the local sun map.
 const terrain = scene.getObjectByName('Loch terrain')?.geometry;
 if (terrain) {
  const {width, height, widthSegments:cols, heightSegments:rows} = terrain.parameters;
  const {landField,position} = terrain.attributes;
  const shade = new Float32Array(position.count);
  const matrix = new T.Matrix4();
  for (let i=0;i<trees.count;i++) {
   trees.getMatrixAt(i,matrix);
   const x = matrix.elements[12], z = matrix.elements[14];
   const row = Math.round((.5+z/height)*rows), col = Math.round((.5+x/width)*cols);
   for (let j=row-1;j<=row+1;j++) for (let k=col-1;k<=col+1;k++) {
    const index = j*(cols+1)+k;
    if (position.getY(index)<1) continue;
    const r2 = (position.getX(index)-x)**2+(position.getZ(index)-z)**2;
    shade[index] += .26*Math.exp(-r2/78);
   }
  }
  for (let i=0;i<shade.length;i++) {
   landField.setX(i,Math.min(1,shade[i]));
  }
  landField.needsUpdate = true;
 }
 trees.castShadow = trees.receiveShadow = true;
 scene.add(trees);
 return trees;
}

export function populate(scene, groundHeight){
 const treeSources={stands:plantGroves(scene,groundHeight)};
 const rng=random(97),dummy=new T.Object3D(),forest=mat('#3e6653'),pine=mat('#547c60'),birch=mat('#9ca96e'),bark=mat('#76694e'),rock=mat('#aaa79c');
 // Place the jetty and bothy at the graded landing on the eastern bank.
 const z = jettyZ;
 let x = 250;
 while (height(x, z) < 2) x += .5;
 const groups={trunk:[],pine:[],birch:[],rock:[],reeds:[],heather:[]};
 const add = (key, px, y, pz, sx, sy, sz, ry = 0) => {
  if (px >= x - 3 && px <= x + 15 && Math.abs(pz - z - 4) < 10) return;
  if (px > 258 && px < 296 && pz > 26 && pz < 74) return;
  if (key !== 'reeds' || (px > 245 && px < 315 && Math.abs(pz - z) < 46)) {
   y += groundHeight(px, pz) - height(px, pz);
   if (key==='rock') y=groundHeight(px,pz)-.08*sy;
   if (key==='heather') y=groundHeight(px,pz)+.06;
  }
  groups[key].push([px, y, pz, sx, sy, sz, ry]);
 };
 // Keep the placement dimensions alongside the fallback trunk, so detail
 // switching never has to infer species or tree height from its geometry.
 const scatter=[];
 for(let i=0;i<1800;i++){
  const x=(rng()-.5)*1500,z=(rng()-.5)*1800,h=height(x,z),d=shore(x,z);
  if(h<2||h>120||d<.014||Math.hypot(x-245,z-45)<32) continue;
  const tall=5+rng()*9, conifer=rng()<.68;
  if(conifer) {
   add('trunk',x,h+tall*.42,z,.35,tall*.84,.35);
   for(let j=0;j<3;j++) add('pine',x,h+tall*(.45+j*.21),z,tall*(.23-j*.05),tall*.52,tall*(.23-j*.05),rng()*6);
  } else {
   add('trunk',x,h+tall*.4,z,.2,tall*.8,.2);
   add('birch',x,h+tall*.85,z,tall*.3,tall*.35,tall*.3,rng()*6);
  }
  if (groups.trunk.length>scatter.length) scatter.push({kind:conifer?'ScotsPine':'SilverBirch',size:tall/10});
 }
 for(let i=0;i<1300;i++){let a=rng()*Math.PI*2, r=1+.045*Math.sin(a*5)+.06*Math.cos(a*3)+.025*Math.sin(a*11)+(rng()-.4)*.14,x=240*r*Math.cos(a),z=520*r*Math.sin(a),h=height(x,z);if(Math.hypot(x-245,z-45)<20)continue;if(h>-1&&h<9){let k=rng();if(k<.25)add('rock',x,h+.3,z,.4+rng()*2,.3+rng()*1.4,.5+rng()*2,rng()*6);else if(k<.6&&h<2)for(let j=0;j<3;j++)add('reeds',x+rng(),Math.max(0,h)+.7,z+rng(),.05,.7+rng(),.05,rng()*6);else if(h>0)add('heather',x,h+.24,z,.65,.32,.55,rng()*6)}}
 const inst=(key,geo,material)=>{let m=new T.InstancedMesh(geo,material,groups[key].length);groups[key].forEach((v,i)=>{dummy.position.set(...v.slice(0,3));dummy.scale.set(...v.slice(3,6));dummy.rotation.set(0,v[6],0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.castShadow=key==='trunk'||key==='pine'||key==='birch';m.receiveShadow=true;scene.add(m);
  if (['trunk','pine','birch','heather','reeds'].includes(key)) treeSources[key]=m;
 };
 // The wide landscape batches are visible in both the main and mirror views.
 // Trunk ends are buried in the ground and canopy.
 inst('trunk',new T.CylinderGeometry(.7,1,1,5,1,true),bark);
 treeSources.trunk.userData.scatter=scatter;
 inst('pine',new T.ConeGeometry(1,1,6,1,true),forest);
 inst('birch',new T.DodecahedronGeometry(1),birch);
 const stoneShape = new T.IcosahedronGeometry(1);
 inst('rock',stoneShape,rock);
 inst('reeds',new T.CylinderGeometry(.7,1,1,4,1,true),mat('#89975a'));
 inst('heather',stoneShape,mat('#92758f'));
 const hut = new T.Group();
 hut.position.set(x + 11, groundHeight(x + 11, z + 9), z + 9);
 scene.add(hut);
 const hutWidth = 7, hutDepth = 5;
 mesh(hut,box,stone,0,2,0,hutWidth,4,hutDepth);
 const r1=mesh(hut,box,roof,0,4.65,1.4,7.6,.25,3.25);r1.rotation.x=.50;
 const r2=mesh(hut,box,roof,0,4.65,-1.4,7.6,.25,3.25);r2.rotation.x=-.50;
 mesh(hut,box,teal,-3.52,1.2,0,.08,2.4,1.2);mesh(hut,box,teal,-3.52,2.15,1.55,.12,1,1.1);mesh(hut,box,stone,2,5.2,-1,.65,2,.65);
 const jetty = new T.Group();
 jetty.position.set(x - 12.6, .89, z);
 scene.add(jetty);
 const plankCount = 31, plankSpacing = .6, plankWidth = .57, deckWidth = 2.7;
 for (let j = 0; j < plankCount; j++) {
  mesh(jetty, box, wood, j * plankSpacing, 0, 0, plankWidth, .20, deckWidth);
 }
 for (let j = 0; j < 4; j++) {
  for (const side of [-1, 1]) mesh(jetty,cyl,wood,.3+j*4.1,-.5,side*1.25,.17,2.7,.17);
 }
 const deck = {
  minX: jetty.position.x - plankWidth / 2,
  maxX: jetty.position.x + (plankCount - 1) * plankSpacing + plankWidth / 2,
  z, width: deckWidth, y: jetty.position.y + .10,
 };
 const spawn = new T.Vector3(jetty.position.x + .5, deck.y, z);
 const fisherman = new T.Group();
 fisherman.position.copy(spawn);
 scene.add(fisherman);
 const fishermanBody = new T.Group();
 fisherman.add(fishermanBody);
 const legs = [], arms = [];
 for (const side of [-1, 1]) {
  const leg = new T.Group();
  leg.position.set(side * .14, .99, 0);
  fishermanBody.add(leg);
  mesh(leg,box,boots,0,-.82,.055,.19,.34,.27);
  mesh(leg,cyl,trouser,0,-.37,0,.13,.74,.13);
  legs.push(leg);

  const arm = new T.Group();
  arm.position.set(side * .31, 1.54, 0);
  arm.rotation.z = side * .11;
  fishermanBody.add(arm);
  mesh(arm,cyl,yellow,0,-.28,0,.105,.57,.105);
  mesh(arm,sphere,skin,0,-.58,0,.10,.10,.10);
  arms.push(arm);
 }
 mesh(fishermanBody,cyl,yellow,0,1.23,0,.36,.70,.25);
 mesh(fishermanBody,sphere,skin,0,1.77,0,.21,.25,.2);
 mesh(fishermanBody,sphere,forest,0,1.9,-.025,.23,.15,.22);
 const boat = new T.Group();
 boat.name = 'Dinghy';
 boat.position.set(jetty.position.x + 2.25, .05, z + deckWidth / 2 + 1.12);
 scene.add(boat);
 // Curved open hull wall made of tapered sections, complete with seats.
 const shape=new T.Shape();shape.moveTo(-2,0);shape.bezierCurveTo(-1.1,-1.0,1.1,-1.0,2.2,0);shape.bezierCurveTo(1.1,1,-1.1,1,-2,0);
 const hullgeo=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false,curveSegments:10});hullgeo.rotateX(-Math.PI/2);
 mesh(boat,hullgeo,wood,0,-.24,0,1,1,1);
 const floor = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
 mesh(boat, floor, mat('#aa916d'), 0, .11, 0, 2.065, 1, .835);
 for(let i=0;i<28;i++){let a=i/28*Math.PI*2,b=(i+1)/28*Math.PI*2;let p=new T.Vector3(2.05*Math.cos(a),0,.82*Math.sin(a)),q=new T.Vector3(2.05*Math.cos(b),0,.82*Math.sin(b));let mid=p.clone().lerp(q,.5);let wall=mesh(boat,box,wood,mid.x,.05,mid.z,p.distanceTo(q)+.045,.49,.09);wall.rotation.y=-Math.atan2(q.z-p.z,q.x-p.x)}
 const seatHeight = .30, seatX = .75;
 for (const seat of [-.85, seatX]) mesh(boat, box, wood, seat, seatHeight - .06, 0, .33, .12, 1.35);
 const boatSeat = new T.Vector3(seatX, seatHeight, 0);
 const oars = [-1, 1].map(side => {
  const oar = new T.Group();
  oar.position.set(.96, .30, side * .72);
  oar.rotation.y = side * 1.48;
  mesh(oar, cyl, wood, 0, 0, side * .27, .055, 1.68, .055).rotation.x = Math.PI / 2;
  mesh(oar, box, wood, 0, 0, side * 1.04, .20, .038, .46);
  boat.add(oar);
  return oar;
 });
 const bothy = {
  minX: hut.position.x - hutWidth / 2, maxX: hut.position.x + hutWidth / 2,
  minZ: hut.position.z - hutDepth / 2, maxZ: hut.position.z + hutDepth / 2,
  roofY: hut.position.y + 6.2,
 };
 return {treeSources, hut, jetty, boat, boatSeat, oars, deck, spawn, fisherman, fishermanBody, legs, arms, bothy};
}
