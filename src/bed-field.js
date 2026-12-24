import * as T from '../assets/vendor/three.module.js';
import { rockyWeight } from './rocky-shelf.js';
import { bayWeight, reedbankWeight } from './reedbank-light.js';

const { smoothstep, lerp, clamp } = T.MathUtils;
const step = 2; // metres per texel

// Continuous noise in world coordinates. Unlike repeating bands, this
// can split a contour into several deposits of different lengths.
function patchNoise(x,z) {
 function corner(i,j) {
  let n = Math.imul(i,1597334677)^Math.imul(j,3812015801);
  n = Math.imul(n^(n>>>16),2246822519);
  return (n^(n>>>13))/2147483648;
 }
 const i = Math.floor(x), j = Math.floor(z);
 const u = smoothstep(x-i,0,1), v = smoothstep(z-j,0,1);
 return lerp(lerp(corner(i,j),corner(i+1,j),u),lerp(corner(i,j+1),corner(i+1,j+1),u),v);
}

// A two-pass distance transform follows every inlet and the island shoreline.
// The outermost samples are on land, beyond the actual waterline.
function shoreDistances(ground, cols, rows, west, north) {
 const d = new Float32Array(cols*rows);
 for (let i=0;i<d.length;i++) {
  d[i] = ground(west+(i%cols)*step,north+Math.floor(i/cols)*step) >= 0 ? 0 : Infinity;
 }
 for(const sign of [1,-1]) {
  const stride = sign*cols;
  for(let i=sign>0 ? 0 : d.length-1;i>=0 && i<d.length;i+=sign) {
   if (!d[i]) continue;
   d[i] = Math.min(d[i],d[i-sign]+step,d[i-stride]+step,
    Math.min(d[i-stride-sign],d[i-stride+sign])+Math.SQRT2*step);
  }
 }
 return d;
}

// Broad folds in the deposits break up the depth contours. Exposed rock
// persists deeper on steep faces. Only quiet, shallow margins support weeds.
export function bedMix(depth,slope,shore,shelter,patch) {
 const steep = smoothstep(slope+.045*patch,.135,.32);
 const deep = smoothstep(depth+patch*1.6-steep*4,12,21);
 const edge = 1-smoothstep(shore,16,66);
 const shallows = (1-smoothstep(depth+patch*.7,2,8))*(.36+.64*edge)*(1-.82*steep);
 const mud = edge*(1-steep)*smoothstep(depth,1.1,4)*(1-smoothstep(depth,6,11))
  *smoothstep(shelter+.23*patch+.26*(1-smoothstep(slope,.07,.23)),.28,.71);
 const gravel = smoothstep(depth,3,12)*(.82+.18*patch);
 const rock = (1-shallows)*Math.max(steep,gravel);
 return {sand:(1-deep)*(1-mud)*(1-rock),rock:(1-deep)*(1-mud)*rock,mud:(1-deep)*mud,deep};
}

export function createBedField(ground, bounds) {
 const {minX,minZ,maxX,maxZ} = bounds;
 const cols = (maxX-minX)/step+1, rows = (maxZ-minZ)/step+1;
 const shore = shoreDistances(ground,cols,rows,minX,minZ);
 const data = new Uint8Array(cols*rows*4);
 // Pack distance, steepness and shelter for the water shader at the same resolution.
 const margins = new Uint8Array(data.length);
 const ring = Array.from({length:12},(_,i)=>[Math.round(24*Math.cos(i*Math.PI/6)),Math.round(24*Math.sin(i*Math.PI/6))]);
 for (let i=0;i<shore.length;i++) {
  const col = i%cols, row = Math.floor(i/cols);
  const x = minX+col*step, z = minZ+row*step;
  const depth = -ground(x,z);
  if(depth < -2) {
   data[4*i] = 255;
   continue;
  }
  const slope = Math.hypot(ground(x+4,z)-ground(x-4,z),ground(x,z+4)-ground(x,z-4))/8;
  let shelter = 0;
  if (shore[i]>0 && shore[i]<66) {
   for (const [dx,dz] of ring) {
    const distance = shore[(row+dz)*cols+col+dx];
    shelter += (1-smoothstep(distance,0,12))/ring.length;
   }
  }
  margins[4*i] = Math.round(255*Math.min(1,shore[i]/16));
  margins[4*i+1] = Math.round(255*smoothstep(slope,.12,.6));
  margins[4*i+2] = Math.round(255*Math.max(smoothstep(shelter,.32,.72),bayWeight(x,z,42)));
  const drift = patchNoise(x/35,z/35);
  const fleck = patchNoise((x+z)/17,(z-x)/17);
  const patch = .62*drift+.38*fleck;
  const mix = bedMix(depth,slope,shore[i],shelter,patch);
  // Feather the original art direction into the surrounding deposits.
  const reed = reedbankWeight(x,z);
  const granite = rockyWeight(x+6*fleck,z+8*drift,56+16*patch) * (1-smoothstep(Math.abs(depth-8.6+patch),1,6));
  const bay = bayWeight(x+7*drift,z+6*fleck,46-13*patch) * (1-smoothstep(Math.abs(depth-5.2+patch),1.2,4));
  const keep = 1-Math.max(reed,granite,bay);
  data[4*i] = Math.round(255*(keep*mix.sand+reed));
  data[4*i+1] = Math.round(255*(keep*mix.rock+granite));
  data[4*i+2] = Math.round(255*(keep*mix.mud+bay));
  data[4*i+3] = Math.round(255*keep*mix.deep);
 }
 const texture = new T.DataTexture(data,cols,rows);
 texture.magFilter = texture.minFilter = T.LinearFilter;
 texture.needsUpdate = true;
 const transform = new T.Vector4(minX-step/2,minZ-step/2,cols*step,rows*step);
 function sample(x,z,out={}) {
  const u = clamp((x-minX)/step,0,cols-1), v = clamp((z-minZ)/step,0,rows-1);
  const a = Math.min(cols-2,Math.floor(u)), b = Math.min(rows-2,Math.floor(v));
  const i = b*cols+a;
  function read(array,stride,c) {
   const j = stride*i+c, k = j+stride*cols;
   return lerp(lerp(array[j],array[j+stride],u-a),lerp(array[k],array[k+stride],u-a),v-b);
  }
  const sand = read(data,4,0), rock = read(data,4,1);
  const mud = read(data,4,2), deep = read(data,4,3);
  const sum = sand+rock+mud+deep;
  out.sand = sand/sum;
  out.rock = rock/sum;
  out.mud = mud/sum;
  out.deep = deep/sum;
  out.shore = read(shore,1,0);
  return out;
 }
 const shoreMap = new T.DataTexture(margins,cols,rows);
 shoreMap.magFilter = shoreMap.minFilter = T.LinearFilter;
 shoreMap.needsUpdate = true;
 return {texture,transform,sample,shoreMap};
}
