import * as T from '../assets/vendor/three.module.js';
export function random(seed=42){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const s=Math.sin,c=Math.cos;
export function shore(x,z){let angle=Math.atan2(z/520,x/240),r=Math.hypot(x/240,z/520);return r-(1+.075*s(angle*5)+.06*c(angle*3)+.025*s(angle*11))}
export function height(x,z){
 let d=shore(x,z);let island=(1-Math.hypot((x-38)/53,(z+120)/78))*19;
 if(d<0){return Math.max(-5+island,-1+Math.max(-34,d*43)+1.1*s(x*.036)*c(z*.027))}
 let rise=1-Math.exp(-d*3.3);let hills=44+24*s(x*.011+z*.005)+18*c(z*.012-x*.005)+31*s(x*.004-z*.003)**2;
 return d*6+rise*hills+Math.min(1,d*15)*(3*s(x*.052)*c(z*.047)+4*s(x*.021+z*.027));
}
export function createTerrain(scene){
 const geo=new T.PlaneGeometry(2000,2200,220,242);geo.rotateX(-Math.PI/2);
 const p=geo.attributes.position,colors=[], grass=new T.Color('#849862'),dark=new T.Color('#536b50'),sand=new T.Color('#b3a38a'),rock=new T.Color('#9d9c8b'),bed=new T.Color('#476e62');
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=height(x,z);p.setY(i,h);let color=h<0?bed.clone():grass.clone().lerp(dark,.3+.24*s(x*.031)*c(z*.026));if(h>=0&&h<3)color.lerp(sand,1-h/3);if(h>70)color.lerp(rock,Math.min(.5,(h-70)/65));colors.push(color.r,color.g,color.b)}
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));mesh.receiveShadow=true;scene.add(mesh);
}
