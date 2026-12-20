import * as T from '../assets/vendor/three.module.js';
export { random } from './random.js';
const s=Math.sin,c=Math.cos;
export function shore(x,z){let angle=Math.atan2(z/520,x/240),r=Math.hypot(x/240,z/520);return r-(1+.075*s(angle*5)+.06*c(angle*3)+.025*s(angle*11))}
export function height(x,z){
 let d=shore(x,z);let island=(1-Math.hypot((x-38)/53,(z+120)/78))*19;
 if(d<0){return Math.max(-5+island,-1+Math.max(-34,d*43)+1.1*s(x*.036)*c(z*.027))}
 let rise=1-Math.exp(-d*3.3);let hills=44+24*s(x*.011+z*.005)+18*c(z*.012-x*.005)+31*s(x*.004-z*.003)**2;
 return d*6+rise*hills+Math.min(1,d*15)*(3*s(x*.052)*c(z*.047)+4*s(x*.021+z*.027));
}
export const jettyZ = 45;

function gradeBank(x, z, elevation) {
 const { smoothstep, lerp } = T.MathUtils;
 const blend = smoothstep(x, 254, 264) * (1 - smoothstep(x, 282, 303))
  * (1 - smoothstep(Math.abs(z - jettyZ - 3), 14, 36));
 const landing = Math.min(1.55, 1.15 + (x - 269) * .36);
 return lerp(elevation, landing, blend);
}

function shadeLakebed(material, water) {
 material.onBeforeCompile = shader => {
  shader.uniforms.lochTime = water.uniforms.time;
  shader.uniforms.lochSun = water.uniforms.sunStrength;
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 lochGround;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nlochGround = position;');
  shader.fragmentShader = shader.fragmentShader
   .replace('#include <common>', `#include <common>
    varying vec3 lochGround;
    uniform float lochTime, lochSun;
   `)
   .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    if (lochGround.y < 0.) {
     vec2 bed = lochGround.xz;
     float fade = 1. - smoothstep(.055, .26, max(length(dFdx(bed)), length(dFdy(bed))));
     float silt = sin(dot(bed, vec2(2.9, 1.7))) * sin(dot(bed, vec2(-2.1, 3.4)));
     float patches = sin(dot(bed, vec2(.7, .5))) * sin(dot(bed, vec2(-.4, .9)));
     diffuseColor.rgb *= 1. + .14 * silt * fade + .16 * patches;
     float a = dot(bed, vec2(1.6, .5)) + lochTime * .7;
     float b = dot(bed, vec2(-.7, 1.4)) - lochTime * .54;
     float ripple = abs(sin(a + .55 * cos(b)) + .65 * sin(b + .4 * cos(a)));
     float caustics = (1. - smoothstep(.04, .33, ripple)) * fade * exp(lochGround.y * .20);
     totalEmissiveRadiance += vec3(.09, .13, .09) * caustics * lochSun * .45;
    }
   `);
 };
}

export function createTerrain(scene, water){
 const width = 2000, depth = 2200, columns = 220, rows = 242;
 const geo=new T.PlaneGeometry(width,depth,columns,rows);geo.rotateX(-Math.PI/2);
 const p=geo.attributes.position,colors=[], grass=new T.Color('#849862'),dark=new T.Color('#536b50'),sand=new T.Color('#b3a38a'),rock=new T.Color('#9d9c8b');
 const shelf = new T.Color('#8c9270'), bed = new T.Color('#385d56');
 const color = new T.Color();
 for (let i = 0; i < p.count; i++) {
  const x = p.getX(i), z = p.getZ(i), h = gradeBank(x, z, height(x, z));
  p.setY(i, h);
  if (h < 0) {
   const sediment = .88 + .12 * s(x * .19 + z * .13) * c(z * .24 - x * .11);
   color.copy(shelf).lerp(bed, T.MathUtils.smoothstep(-h, 1, 27)).multiplyScalar(sediment);
  } else {
   color.copy(grass).lerp(dark,.3+.24*s(x*.031)*c(z*.026));
   if (h < 3) color.lerp(sand,1-h/3);
   if (h > 70) color.lerp(rock,Math.min(.5,(h-70)/65));
  }
  colors.push(color.r, color.g, color.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const material = new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true});
 if (water) shadeLakebed(material, water);
 const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;scene.add(mesh);

 // Interpolate the same triangle the renderer draws within each grid cell.
 return function groundHeight(x, z) {
  const column = (x / width + .5) * columns;
  const row = (z / depth + .5) * rows;
  if (column < 0 || column > columns || row < 0 || row > rows) return -Infinity;
  const i = Math.min(Math.floor(column), columns - 1);
  const j = Math.min(Math.floor(row), rows - 1);
  const u = column - i, v = row - j;
  const top = j * (columns + 1) + i, bottom = top + columns + 1;
  const topRight = p.getY(top + 1), bottomLeft = p.getY(bottom);
  if (u + v <= 1) return p.getY(top) * (1 - u - v) + topRight * u + bottomLeft * v;
  return p.getY(bottom + 1) * (u + v - 1) + topRight * (1 - v) + bottomLeft * (1 - u);
 };
}
