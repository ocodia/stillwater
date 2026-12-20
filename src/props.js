import * as T from '../assets/vendor/three.module.js';
import {height,shore,random} from './terrain.js';
const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.95});
const wood=mat('#bba17a'),stone=mat('#b2ada1'),roof=mat('#52656a'),teal=mat('#286d72'),yellow=mat('#e7b842'),boots=mat('#76614b'),trouser=mat('#31595b'),skin=mat('#d4b196');
const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,9,6),cyl=new T.CylinderGeometry(.7,1,1,7);
function mesh(parent,g,m,x,y,z,sx,sy,sz){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);o.castShadow=true;o.receiveShadow=true;return o}
export function populate(scene){
 const rng=random(97),dummy=new T.Object3D(),forest=mat('#3e6653'),pine=mat('#547c60'),birch=mat('#9ca96e'),bark=mat('#76694e'),rock=mat('#aaa79c');
 const groups={trunk:[],pine:[],birch:[],rock:[],reeds:[],heather:[]};
 const add=(key,x,y,z,sx,sy,sz,ry=0)=>groups[key].push([x,y,z,sx,sy,sz,ry]);
 for(let i=0;i<1800;i++){let x=(rng()-.5)*1500,z=(rng()-.5)*1800,h=height(x,z),d=shore(x,z);if(h<2||h>120||d<.014||Math.hypot(x-245,z-45)<32)continue;let tall=5+rng()*9; if(rng()<.68){add('trunk',x,h+tall*.42,z,.35,tall*.84,.35);for(let j=0;j<3;j++)add('pine',x,h+tall*(.45+j*.21),z,tall*(.23-j*.05),tall*.52,tall*(.23-j*.05),rng()*6)}else{add('trunk',x,h+tall*.4,z,.2,tall*.8,.2);add('birch',x,h+tall*.85,z,tall*.3,tall*.35,tall*.3,rng()*6)}}
 for(let i=0;i<1300;i++){let a=rng()*Math.PI*2, r=1+.045*Math.sin(a*5)+.06*Math.cos(a*3)+.025*Math.sin(a*11)+(rng()-.4)*.14,x=240*r*Math.cos(a),z=520*r*Math.sin(a),h=height(x,z);if(Math.hypot(x-245,z-45)<20)continue;if(h>-1&&h<9){let k=rng();if(k<.25)add('rock',x,h+.3,z,.4+rng()*2,.3+rng()*1.4,.5+rng()*2,rng()*6);else if(k<.6&&h<2)for(let j=0;j<3;j++)add('reeds',x+rng(),Math.max(0,h)+.7,z+rng(),.05,.7+rng(),.05,rng()*6);else if(h>0)add('heather',x,h+.24,z,.65,.32,.55,rng()*6)}}
 const inst=(key,geo,material)=>{let m=new T.InstancedMesh(geo,material,groups[key].length);groups[key].forEach((v,i)=>{dummy.position.set(...v.slice(0,3));dummy.scale.set(...v.slice(3,6));dummy.rotation.set(0,v[6],0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.castShadow=key==='trunk'||key==='pine'||key==='birch';m.receiveShadow=true;scene.add(m)};
 inst('trunk',cyl,bark);inst('pine',new T.ConeGeometry(1,1,8),forest);inst('birch',sphere,birch);inst('rock',new T.IcosahedronGeometry(1,0),rock);inst('reeds',cyl,mat('#89975a'));inst('heather',sphere,mat('#92758f'));
 // A jetty and bothy placed on the eastern bank.
 let z=45,x=250;while(height(x,z)<2)x+=.5;
 const hut=new T.Group();hut.position.set(x+6,height(x+6,z),z+9);scene.add(hut);
 mesh(hut,box,stone,0,2,0,7,4,5);
 const r1=mesh(hut,box,roof,0,4.65,1.4,7.6,.25,3.25);r1.rotation.x=.50;
 const r2=mesh(hut,box,roof,0,4.65,-1.4,7.6,.25,3.25);r2.rotation.x=-.50;
 mesh(hut,box,teal,-3.52,1.2,0,.08,2.4,1.2);mesh(hut,box,teal,-3.52,2.15,1.55,.12,1,1.1);mesh(hut,box,stone,2,5.2,-1,.65,2,.65);
 let jetty=new T.Group();jetty.position.set(x-10,.89,z);scene.add(jetty);
 for(let j=0;j<22;j++)mesh(jetty,box,wood,10-j*.6,0,0,.57,.20,2.7);
 for(let j=0;j<4;j++)for(let side of [-1,1])mesh(jetty,cyl,wood,9-j*4.1,-.5,side*1.25,.17,2.7,.17);
 let man=new T.Group();man.position.set(-2.1,.15,0);man.rotation.y=-Math.PI/2;jetty.add(man);
 for(let side of [-1,1]){mesh(man,box,boots,side*.14,.17,.055,.19,.34,.27);mesh(man,cyl,trouser,side*.14,.62,0,.13,.74,.13);let arm=mesh(man,cyl,yellow,side*.34,1.26,0,.105,.57,.105);arm.rotation.z=side*.11;mesh(man,sphere,skin,side*.37,.96,0,.10,.10,.10)}
 mesh(man,cyl,yellow,0,1.23,0,.36,.70,.25);mesh(man,sphere,skin,0,1.77,0,.21,.25,.2);mesh(man,sphere,mat('#3e6653'),0,1.9,-.025,.23,.15,.22);
 const boat=new T.Group();scene.add(boat);boat.position.set(x-16,.1,z+3.8);
 // Curved open hull wall made of tapered sections, complete with seats.
 const shape=new T.Shape();shape.moveTo(-2,0);shape.bezierCurveTo(-1.1,-1.0,1.1,-1.0,2.2,0);shape.bezierCurveTo(1.1,1,-1.1,1,-2,0);
 const hullgeo=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false,curveSegments:10});hullgeo.rotateX(-Math.PI/2);
 mesh(boat,hullgeo,wood,0,-.24,0,1,1,1);
 for(let i=0;i<28;i++){let a=i/28*Math.PI*2,b=(i+1)/28*Math.PI*2;let p=new T.Vector3(2.05*Math.cos(a),0,.82*Math.sin(a)),q=new T.Vector3(2.05*Math.cos(b),0,.82*Math.sin(b));let mid=p.clone().lerp(q,.5);let wall=mesh(boat,box,wood,mid.x,.05,mid.z,p.distanceTo(q)+.045,.49,.09);wall.rotation.y=-Math.atan2(q.z-p.z,q.x-p.x)}
 for(let j of [-.85,.75])mesh(boat,box,wood,j,.24,0,.33,.12,1.35);
 return {boat,jetty:{x:x-10,z},hut};
}
