import { shapeLand, landShader, landShade } from './landscape.js';
import { createBedField } from './bed-field.js';
import { stoneMask, basinContact } from './rocky-shelf.js';
import { bay, shadeReedbank } from './reedbank-light.js';
import * as T from '../assets/vendor/three.module.js';
export { random } from './random.js';
const s=Math.sin,c=Math.cos;
export function shore(x,z){let angle=Math.atan2(z/520,x/240),r=Math.hypot(x/240,z/520);return r-(1+.075*s(angle*5)+.06*c(angle*3)+.025*s(angle*11))}
// Preserve the inner shore and shelf. Broad folds are broken by tilted
// outcrops on the uplands, with a second, higher crest behind them.
function upland(x,z,d) {
 const {smoothstep} = T.MathUtils;
 const edge = Math.hypot(x/950,z/1080);
 const ridge = .5 + .29*s(.014*x+.009*z) + .21*c(.019*z-.005*x);
 const crags = 1-Math.abs(s(.032*x+.018*z+.7*s(.024*z)));
 const shoulder = smoothstep(edge,.38,.72)*(21+ridge*64);
 const fold = Math.abs(s(.005*x+.009*z+.38*c(.012*x)));
 const crest = smoothstep(edge,.65,.96)*(52+85*ridge+66*(1-fold)+22*crags);
 const stone = (9*crags+2*s(.125*x-.07*z)+3*c(.046*z+.062*x))*smoothstep(d,.08,.52);
 return smoothstep(d,.09,.55)*(shoulder+crest+stone);
}

export function height(x,z){
 let d=shore(x,z);let island=(1-Math.hypot((x-38)/53,(z+120)/78))*19;
 if(d<0){return Math.max(-5+island,-1+Math.max(-34,d*43)+1.1*s(x*.036)*c(z*.027))}
 let rise=1-Math.exp(-d*3.3);let hills=44+24*s(x*.011+z*.005)+18*c(z*.012-x*.005)+31*s(x*.004-z*.003)**2;
 return upland(x,z,d)+d*6+rise*hills+Math.min(1,d*15)*(3*s(x*.052)*c(z*.047)+4*s(x*.021+z*.027));
}
export const jettyZ = 45;

function gradeBank(x, z, elevation) {
 const { smoothstep, lerp } = T.MathUtils;
 const blend = smoothstep(x, 254, 264) * (1 - smoothstep(x, 282, 303))
  * (1 - smoothstep(Math.abs(z - jettyZ - 3), 14, 36));
 const landing = Math.min(1.55, 1.15 + (x - 269) * .36);
 return lerp(elevation, landing, blend);
}

function shadeTerrain(material, water, contact) {
 material.onBeforeCompile = shader => {
  shadeReedbank(shader, water);
  shader.uniforms.landContact = {value:contact.texture};
  shader.uniforms.bedMixMap = {value:water.bedField.texture};
  shader.uniforms.bedBounds = {value:water.bedField.transform};
  shader.uniforms.scatterMap = water.uniforms.scatterMap;
  shader.uniforms.scatterBounds = water.uniforms.scatterBounds;
  shader.uniforms.hasStoneContact = water.uniforms.hasStoneContact;
  shader.uniforms.stoneContact = water.uniforms.stoneContact;
  shader.uniforms.bayMap = water.uniforms.bayMap;
  shader.uniforms.shelfMap = water.uniforms.shelfMap;
  shader.uniforms.rainWetness = water.uniforms.precipitation;
  shader.uniforms.lochTime = water.uniforms.time;
  shader.uniforms.lochSun = water.uniforms.sunStrength;
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 lochGround; attribute vec4 landField; varying vec4 land;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nlochGround = position; land = landField;');
  shader.fragmentShader = shader.fragmentShader
   .replace('#include <common>', `#include <common>
    varying vec3 lochGround;
    varying vec4 land;
    uniform sampler2D bedMixMap, scatterMap, landContact;
    uniform vec4 bedBounds, scatterBounds;
    uniform bool hasStoneContact;
    uniform sampler2D bayMap, shelfMap, stoneContact;
    uniform float lochTime, lochSun, rainWetness;
    float siltNoise(vec2 p) {
     vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
     q += dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
    }
    float deposits(vec2 p) {
     vec2 i = floor(p), f = fract(p);
     f = f*f*(3.-2.*f);
     return 2.*mix(mix(siltNoise(i),siltNoise(i+vec2(1.,0.)),f.x),
                   mix(siltNoise(i+vec2(0.,1.)),siltNoise(i+1.),f.x),f.y)-1.;
    }
   `)
   .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    if (lochGround.y >= 0.) {
     ${landShader}
     vec2 bank = lochGround.xz;
     float fleck = sin(dot(bank,vec2(2.4,.9)))*cos(dot(bank,vec2(.86,-2.7)));
     float grain = sin(bank.x*13.1+fleck)*sin(bank.y*11.3+fleck);
     float nearby = 1.-smoothstep(14.,80.,length(cameraPosition-lochGround));
     float wet = 1.-smoothstep(.045,.36+.09*fleck,lochGround.y);
     diffuseColor.rgb *= 1.+nearby*(.065*fleck+.046*grain);
     diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.14,.115,.076),wet*.82);
    } else {
     vec2 bed = lochGround.xz;
     float fade = 1. - smoothstep(.055, .26, max(length(dFdx(bed)), length(dFdy(bed))));
     float patches = deposits(bed*vec2(.39,.63));
     float silt = deposits(bed*vec2(1.8,3.4)+patches);
     vec4 weights = texture2D(bedMixMap,(bed-bedBounds.xy)/bedBounds.zw);
     weights /= max(.01,dot(weights,vec4(1.)));
     vec2 sandUV = (bed - vec2(242.,48.))/32.;
     float grit = texture2D(shelfMap, sandUV).r;
     float detail = 1. - smoothstep(.46,.5,max(abs(sandUV.x-.5),abs(sandUV.y-.5)));
     float grain = (siltNoise(floor(bed*32.))-.5)*fade;
     float sandTone = mix(.84+.28*grain,grit,detail) * (1. + .15*silt + .14*patches);
     vec3 sand = vec3(.65,.34,.112)*sandTone;
     float contact = 1.;
     ${stoneMask}
     vec3 shale = vec3(.173,.154,.102) * contact * (1. + .16*silt + .18*patches + .34*grain);
     ${basinContact}
     float gritBed = siltNoise(floor(bed*9.));
     float pebble = smoothstep(.77,.98,gritBed)*(1.-smoothstep(.15,.49,length(fract(bed*9.)-.5)));
     float sediment = 1.04+.07*silt+.09*patches+.3*(gritBed-.5)+.38*grain-.55*pebble*fade;
     vec3 slate = vec3(.17,.166,.135)*basinShade*sediment;
     vec2 bayDelta = bed - vec2(${bay.x.toFixed(1)},${bay.z.toFixed(1)});
     float contactGrain = .84;
     if (textureSize(bayMap,0).x > 1 && length(bayDelta)<23.) {
      contactGrain = texture2D(bayMap,.5+bayDelta/${bay.span}.).r;
     }
     vec3 mud = vec3(.181,.158,.121)*(1.02+.17*patches+.12*silt+.16*grain)*contactGrain;
     diffuseColor.rgb = sand*weights.r + shale*weights.g + mud*weights.b + slate*weights.a;
     if (scatterBounds.w > 0.) {
      vec2 uv = .5+(bed-scatterBounds.xy)*scatterBounds.z;
      float edge = smoothstep(.40,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
      diffuseColor.rgb *= mix(texture2D(scatterMap,uv).r,1.,edge);
     }
     float a = dot(bed, vec2(1.6, .5)) + lochTime * .7;
     float b = dot(bed, vec2(-.7, 1.4)) - lochTime * .54;
     float ripple = abs(sin(a + .55 * cos(b)) + .65 * sin(b + .4 * cos(a)));
     float caustics = (1. - smoothstep(.04, .33, ripple)) * fade * exp(lochGround.y * .20);
     totalEmissiveRadiance += vec3(.09, .13, .09) * caustics * lochSun * .45 * dot(weights,vec4(.14,.08,.03,0.));
    }
   `);
 };
}

export function createTerrain(scene, water){
 const width = 2000, depth = 2200, columns = 220, rows = 242;
 const geo=new T.PlaneGeometry(width,depth,columns,rows);geo.rotateX(-Math.PI/2);
 const p=geo.attributes.position,colors=[], grass=new T.Color('#a6a95f'),dark=new T.Color('#4d704c'),sand=new T.Color('#b3a38a'),rock=new T.Color('#847f77');
 const shelf = new T.Color('#8c9270'), bed = new T.Color('#385d56');
 const heather = new T.Color('#9a6382'), summit = new T.Color('#657181');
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
   const patches = .5+.29*s(x*.049+z*.021)+.21*c(z*.08-x*.012)+.13*s(z*.19+x*.14);
   const slope = Math.hypot(height(x+4,z)-height(x-4,z),height(x,z+4)-height(x,z-4))/8;
   const {smoothstep} = T.MathUtils;
   color.lerp(heather,smoothstep(h,7,25)*smoothstep(patches,.58,.94)*.82);
   color.lerp(rock,smoothstep(slope,.48,1.14)*smoothstep(h,8,28));
   color.lerp(summit,smoothstep(h,115,240)*.75);
   color.multiplyScalar(.79+.32*patches);
  }
  colors.push(color.r, color.g, color.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const original = shapeLand(geo);
 const contact = landShade();
 const material = new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:false});
 if (water) {
  shadeTerrain(material, water, contact);
  const heights = Float32Array.from({length:p.count}, (_,i) => p.getY(i));
  const map = new T.DataTexture(heights, columns+1, rows+1, T.RedFormat, T.FloatType);
  map.needsUpdate = true;
  water.uniforms.bedMap.value = map;
  water.uniforms.bedSize.value.set(width,depth);
 }
 const mesh=new T.Mesh(geo,material);mesh.name="Loch terrain";mesh.receiveShadow=true;scene.add(mesh);

 // Interpolate the same triangle the renderer draws within each grid cell.
 function sample(x, z, heights) {
  const column = (x / width + .5) * columns;
  const row = (z / depth + .5) * rows;
  if (column < 0 || column > columns || row < 0 || row > rows) return -Infinity;
  const i = Math.min(Math.floor(column), columns - 1);
  const j = Math.min(Math.floor(row), rows - 1);
  const u = column - i, v = row - j;
  const top = j * (columns + 1) + i, bottom = top + columns + 1;
  const read = i => heights ? heights[i] : p.getY(i);
  const topRight = read(top + 1), bottomLeft = read(bottom);
  if (u + v <= 1) return read(top) * (1 - u - v) + topRight * u + bottomLeft * v;
  return read(bottom + 1) * (u + v - 1) + topRight * (1 - v) + bottomLeft * (1 - u);
 }
 const groundHeight = (x,z) => sample(x,z);
 groundHeight.landShade = contact;
 groundHeight.original = (x,z) => sample(x,z,original);
 if (water) {
  water.bedField = createBedField(groundHeight,water.bounds);
  water.uniforms.shoreMap.value = water.bedField.shoreMap;
  water.uniforms.shoreBounds.value = water.bedField.transform;
 }
 return groundHeight;
}
