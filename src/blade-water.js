import {
 BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, Vector3, MathUtils,
} from '../assets/vendor/three.module.js';

// One bounded batch of surface rings and short ballistic sprays for both blades.
const capacity = 24, segments = 24, drops = 8;
const vertices = capacity*((segments+1)*6+drops*4);
export function createBladeWater(scene,water,ground,oars) {
 const geometry = new BufferGeometry();
 const position = new BufferAttribute(new Float32Array(vertices*3),3).setUsage(DynamicDrawUsage);
 const color = new BufferAttribute(new Float32Array(vertices*4),4).setUsage(DynamicDrawUsage);
 const index = new BufferAttribute(new Uint16Array(capacity*(segments*24+drops*6)),1).setUsage(DynamicDrawUsage);
 geometry.setAttribute('position',position);
 geometry.setAttribute('color',color);
 geometry.setIndex(index);
 const mesh = new Mesh(geometry,new MeshBasicMaterial({
  transparent:true,vertexColors:true,depthWrite:false,side:DoubleSide,toneMapped:false,
 }));
 mesh.name = 'Oar splashes';
 mesh.frustumCulled = false;
 scene.add(mesh);

 const events = Array.from({length:capacity},()=>({time:-Infinity,life:0}));
 const contacts = oars.map((oar,i)=>({oar,side:i ? 1 : -1,wet:false,last:0}));
 const tip = new Vector3();
 let next = 0, count = 0, vertex = 0;
 function clear() {
  for (const event of events) event.time = -Infinity;
  for (const blade of contacts) blade.wet = false;
  mesh.visible = false;
  geometry.setDrawRange(0,0);
 }

 function sample(blade,time,rowing) {
  const {oar,side,wet} = blade;
  if (!rowing) {
   blade.wet = false;
   return;
  }
  oar.localToWorld(tip.set(0,0,side*1.22));
  const {x,y,z} = tip;
  const level = water.renderedHeight(x,z);
  const immersed = y < level+(wet ? .025 : -.025) && Math.abs(oar.rotation.y)<.85;
  if (immersed!==wet || (wet && time-blade.last>.14)) {
   if (level-ground(x,z)>.08) {
    const event = events[next];
    next = (next+1)%capacity;
    event.x = x;
    event.z = z;
    event.time = time;
    event.side = side;
    event.exit = !immersed;
    event.spray = immersed!==wet;
    event.life = event.exit ? 2.45 : wet ? .56 : 1.32;
   }
   blade.last = time;
  }
  blade.wet = immersed;
 }

 function quad(a,b,c,d) {
  const data = index.array;
  data[count++] = a; data[count++] = b; data[count++] = c;
  data[count++] = b; data[count++] = d; data[count++] = c;
 }
 function point(x,y,z,alpha) {
  const light = water.uniforms.ambientLight.value;
  position.setXYZ(vertex,x,y,z);
  color.setXYZW(vertex++,.72*light,.91*light,.87*light,alpha);
 }
 function ripple(event,age,eddy=false) {
  const t = age/event.life;
  const radius = .07+(event.exit ? .86 : event.spray ? .57 : .21)*Math.sqrt(t);
  const width = .035+.052*t;
  const opacity = (event.spray ? .56 : .24)*(1-t)**1.65;
  for (let i=0;i<=segments;i++) {
   const u = i/segments;
   const a = eddy ? event.side*(age*3.4+u*5.6) : u*Math.PI*2;
   const curl = a*3-event.side*age*4;
   const r = eddy ? radius*(.16+.62*u) : radius*(1+.075*Math.sin(curl)+.045*Math.sin(5*a+age));
   const alpha = opacity*(eddy ? .6*Math.sin(u*Math.PI) : .61+.39*Math.cos(curl+a));
   const start = vertex;
   for (let j=-1;j<=1;j++) {
    const x = event.x+(r+j*width)*Math.cos(a), z = event.z+(r+j*width)*Math.sin(a);
    const y = water.renderedHeight(x,z);
    point(x,y+.014,z,j===0 ? alpha*MathUtils.smoothstep(y-ground(x,z),.01,.12) : 0);
   }
   if (i) {
    quad(start-3,start-2,start,start+1);
    quad(start-2,start-1,start+1,start+2);
   }
  }
 }
 function splash(event,age) {
  for (let i=0;i<drops;i++) {
   const a = i*2.4+event.time;
   const velocity = (event.exit ? 1.22 : 1.66)+.51*Math.sin(3.7*i);
   const height = age*(velocity-4.905*age);
   if (height<=0) continue;
   const radius = .046+age*(.52+.37*Math.sin(i));
   const x = event.x+Math.cos(a)*radius, z = event.z+Math.sin(a)*radius;
   const y = water.renderedHeight(x,z)+height;
   if (ground(x,z)>y) continue;
   const size = .019+.009*Math.cos(i*1.7);
   const start = vertex;
   point(x,y+size*1.8,z,.55);
   point(x+size*Math.cos(a),y,z+size*Math.sin(a),.87);
   point(x-size*Math.cos(a),y,z-size*Math.sin(a),.87);
   point(x,y-size*1.8,z,.45);
   quad(start,start+1,start+2,start+3);
  }
 }
 function update(time,rowing) {
  for (const blade of contacts) sample(blade,time,rowing);
  count = vertex = 0;
  for (const event of events) {
   const age = time-event.time;
   if (age>=event.life || age<0) continue;
   ripple(event,age);
   if (event.exit && age>.08) ripple(event,age,true);
   if (event.spray && age<.45) splash(event,age);
  }
  geometry.setDrawRange(0,count);
  mesh.visible = count>0;
  if (mesh.visible) position.needsUpdate = color.needsUpdate = index.needsUpdate = true;
 }
 clear();
 return {update,clear};
}
