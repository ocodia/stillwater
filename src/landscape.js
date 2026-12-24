import { pathShader } from './bank-paths.js';
import { BufferAttribute, DataTexture, LinearFilter, RedFormat, MathUtils } from '../assets/vendor/three.module.js';

const {smoothstep,clamp} = MathUtils;
const {sin,cos,abs,exp} = Math;
const bell = t => exp(-t*t);

// Separate the island from the mainland. The graded landing and its
// approach keep their original height even where the bank rises inland.
export function islandAt(x,z) {
 return Math.hypot((x-38)/53,(z+120)/78)<1.1;
}
function relief(x,z) {
 if (islandAt(x,z)) {
  const u=x-38, v=z+120;
  return 6.6*bell((u-6)/14)*bell((v+17)/17)
   + 3.4*bell((u-14)/11)*bell((v-15)/9)
   - 3.1*bell((v-.26*u)/8) + 1.2*sin(.21*u+.14*v);
 }
 const west = smoothstep(-x,244,342)*(1-smoothstep(abs(z),435,655));
 // Rotate the folds with the shore. Broad open southern shoulders give
 // way to tighter ridges and deeper notches at the head of the loch.
 const south = smoothstep(z,155,535);
 const north = smoothstep(-z,210,575);
 const flank = smoothstep(abs(z),310,720);
 const along = x*(1-flank)+abs(z)*flank;
 const cross = z*(1-flank)+x*flank;
 const fold = cross+.35*along+14*sin(.024*along)+6*cos(.053*cross);
 const rib = 1-abs(sin(.024*fold+.35*sin(.051*along)));
 const cut = bell(sin(.017*fold+.4*cos(.017*along))/.21);
 const outer = smoothstep(Math.hypot(x/720,z/885),.38,1.);
 const hills = (.45+.55*outer)*(1-.47*south+.23*north)*
  (24*(rib*rib-.31)-17*cut+4*sin(.08*cross-.034*along)+2.8*cos(.139*fold));
 if (!west) return hills;
 // From the western summit, a spur and two branching burns run east.
 const run = x+870;
 const lower = smoothstep(run,-15,420);
 const axis = 133-.31*run+18*sin(run*.024);
 const warp = 5*sin(.064*x+.038*z)+3*cos(.12*z-.04*x);
 const across = z-axis+warp;
 const spur = 29*bell(across/(46+32*lower))*bell((run-100)/256);
 const width = 10+24*lower;
 const burn = bell((across-60)/width)+bell((across+53)/width)
  + .58*bell((across-60+.42*(run-135))/13)*bell((run-72)/69);
 const ribs = 1-abs(sin(.047*z+.018*x+.47*sin(.035*x)+.024*warp));
 const fracture = 1-abs(sin(.124*z+.07*x+.064*warp));
 return (1-west)*hills+west*(spur-31*burn*bell((run-144)/238)
  + 16*(ribs*ribs-.26)+7*(fracture-.5)+3*sin(.081*x-.033*z))
  * smoothstep(-x,344,730);
}

// Keep the regular grid used for depth sampling. No vertex within two
// cells of the original high-water margin may move.
export function shapeLand(geometry) {
 const p = geometry.attributes.position;
 const stride = geometry.parameters.widthSegments+1;
 const base = Float32Array.from({length:p.count},(_,i)=>p.getY(i));
 const distance = Float32Array.from(base,h=>h<=.6 ? 0 : Infinity);
 for (const dir of [1,-1]) {
  for (let i=dir>0 ? 0 : p.count-1;i>=0 && i<p.count;i+=dir) {
   const j=i-dir*stride;
   if (j<0 || j>=p.count || i%stride===0 || i%stride===stride-1) continue;
   distance[i]=Math.min(distance[i],1+distance[j],1+distance[i-dir],
    Math.SQRT2+Math.min(distance[j-1],distance[j+1]));
  }
 }
 const field = new Float32Array(p.count*4);
 const sites = [];
 for (let i=0;i<p.count;i++) {
  const x=p.getX(i),z=p.getZ(i);
  if (base[i]<-8) continue;
  const island=islandAt(x,z);
  // Channels: forest shade, runoff, exposure and distance from water.
  // Forest shade is filled in by plantGroves once the trees are placed.
  field[4*i+3]=Math.min(1,distance[i]/5);
  if (base[i]<=.6) continue;
  const landing=smoothstep(Math.hypot(x-278,z-49),52,105);
  const mix=landing*smoothstep(distance[i],2,island ? 3 : 8)*(island ? 1 : smoothstep(base[i],.6,12));
  if (mix>0) p.setY(i,Math.max(.61,base[i]+mix*relief(x,z)));
  sites.push(i);
 }
 geometry.computeVertexNormals();
 // Accumulate runoff downhill once. Interpolate wetness and exposed rock
 // with the same triangles as the height queries and the reflected view.
 const flow = new Float32Array(p.count).fill(1);
 const neighbours=[-stride,stride,-1,1,-stride-1,-stride+1,stride-1,stride+1];
 sites.sort((a,b)=>p.getY(b)-p.getY(a));
 for (const i of sites) {
  if (i<stride || i>=p.count-stride || i%stride===0 || i%stride===stride-1) continue;
  const normal=geometry.attributes.normal;
  let sink=i, drop=0, hollow=0;
  for (const offset of neighbours) {
   const delta=p.getY(i)-p.getY(i+offset);
   const grade=delta/(abs(offset)===1 || abs(offset)===stride ? 1 : Math.SQRT2);
   if (grade>drop) {drop=grade; sink=i+offset;}
   hollow-=delta/8;
  }
  if (sink!==i) flow[sink]+=flow[i];
  const shelter=clamp(hollow*.09,-.32,.36);
  field[4*i+1]=clamp(.13*Math.log(flow[i])+.13+shelter-.11*normal.getX(i),0,1);
  field[4*i+2]=clamp((1-normal.getY(i))*2.2+.36*smoothstep(p.getY(i),95,250)-shelter*.5,0,1);
 }
 geometry.setAttribute('landField',new BufferAttribute(field,4));
 return base;
}

// One atlas covers the island and the five headlands. The white borders
// keep a footprint on one bank from bleeding into a neighbouring tile.
const banks = [[38,-120],[-205,-209],[-230,18],[-202,308],[225,-104],[105,377]];
const contactShader = banks.map(([x,z],i)=>`
  {
   vec2 local = (q-vec2(${x}.,${z}.))/128.;
   if(max(abs(local.x),abs(local.y))<.49)
    cover *= texture2D(landContact,(local+.5+vec2(${i%3}.,${Math.floor(i/3)}.))/vec2(3.,2.)).r;
  }`).join('');

// The loaded headlands stamp their actual footprints once at placement.
export function landShade() {
 const size=512, span=128;
 const data=new Uint8Array(size*size*6).fill(255);
 const texture=new DataTexture(data,size*3,size*2,RedFormat);
 texture.minFilter=texture.magFilter=LinearFilter;
 texture.needsUpdate=true;
 function stamp(x,z,radius,angle,aspect) {
  const tile=banks.findIndex(([cx,cz])=>abs(x-cx)<63 && abs(z-cz)<63);
  if (tile<0) return;
  const [cx,cz]=banks[tile];
  const offset=(tile%3)*size+Math.floor(tile/3)*3*size*size;
  const u=(.5+(x-cx)/span)*size, v=(.5+(z-cz)/span)*size;
  const r=radius*size/span, c=cos(angle)/r, s=sin(angle)/r;
  for(let j=Math.max(0,Math.floor(v-r));j<=Math.min(size-1,v+r);j++)
   for(let i=Math.max(0,Math.floor(u-r));i<=Math.min(size-1,u+r);i++){
    const a=i+.5-u,b=j+.5-v;
    const d=(a*c-b*s)**2+((a*s+b*c)/aspect)**2;
    const pixel=offset+j*size*3+i;
    if (d<1) data[pixel]=Math.min(data[pixel],255*(.34+.66*smoothstep(d,0,1)));
   }
 }
 return {texture,stamp};
}

// World-space changes in scale keep the broad colours visible from the boat.
// The rock projection turns up steep faces instead of stretching over them.
export const landShader = `
 {
  vec2 q = lochGround.xz;
  float h = lochGround.y;
  float island = 1.-smoothstep(.8,1.1,length((q-vec2(38.,-120.))/vec2(53.,78.)));
  float bay = 1.-smoothstep(40.,128.,length(q-vec2(-166.,-376.)));
  float meadow = smoothstep(165.,430.,q.y);
  float landing = 1.-smoothstep(22.,36.,length(q-vec2(277.,49.)));
  // Keep both texture frequencies fixed in world space and blend their
  // values. Scaling absolute coordinates would stretch rings around the hut.
  float local = max(island,landing);
  float scale = .024;
  float range = length(cameraPosition-lochGround);
  float detail = 1.-smoothstep(115.,750.,range);
  float broad = deposits(q*scale);
  float folds = deposits(q*scale*3.6+vec2(broad,.4*broad));
  if (local>0.) {
   float clump=deposits(q*.13);
   broad=mix(broad,clump,local);
   folds=mix(folds,deposits(q*.468+vec2(clump,.4*clump)),local);
  }
  float fine = mix(deposits(q*.264+.5*folds),deposits(q*1.43+.5*folds),local)*(.25+.75*detail);
  float flecks=deposits(q*1.15+vec2(broad,folds))*(1.-smoothstep(105.,320.,range));
  float variation = .43*broad+.34*folds+.21*fine+.13*flecks;
  float damp = clamp(land.y+.33*bay-.24*variation+.13*(1.-land.w),0.,1.);
  float high = smoothstep(75.,230.,h);
  float face = smoothstep(.23,.85,land.z);
  vec2 wall = vec2(q.y+.24*q.x,h+.28*q.y);
  vec2 slab = wall*scale;
  float beds = mix(deposits(q*scale*3.2),deposits(slab*vec2(1.8,4.)+.45*folds),face);
  float cracks = abs(deposits(slab*vec2(4.,2.)+.36*beds));
  float rock = smoothstep(.32,.69,land.z+.27*variation+.14*beds+.12*high);
  float scree = smoothstep(.19,.5,land.z+.23*folds+.14*broad)*(1.-rock);
  vec3 turf = mix(vec3(.115,.171,.061),vec3(.47,.418,.164),
                  smoothstep(-.46,.58,variation+.12-.52*damp));
  float heath = smoothstep(.23,.58,folds*.41-broad*.43+.16*fine);
  turf = mix(turf,vec3(.247,.112,.147),heath*.74*smoothstep(1.,5.,h));
  turf = mix(turf,vec3(.085,.092,.044),smoothstep(.32,.92,damp)*.85);
  turf = mix(turf,vec3(.45,.377,.148),meadow*(.24+.11*broad));
  turf = mix(turf,vec3(.068,.093,.042),land.x*.85);
  float grove = length((q-vec2(38.,-132.))/vec2(25.,29.));
  turf = mix(turf,vec3(.091,.072,.035),island*(1.-smoothstep(.54,1.12,grove+.17*variation))*.82);
  vec3 stone = mix(vec3(.118,.131,.147),vec3(.377,.339,.274),
                   clamp(.49+.34*beds+.29*broad-.38*damp,0.,1.));
  stone *= 1.+(.4+.6*detail)*(.26*smoothstep(.015,.16,cracks)-.22)+.11*fine;
  stone *= 1.+.13*high*deposits(slab*vec2(4.,1.6)+.33*beds);
  vec3 cover = mix(turf,vec3(.29,.253,.196),scree*.68);
  cover = mix(cover,stone,rock);
  float pocket = island*smoothstep(56.,70.,q.x)*(1.-smoothstep(2.,10.,abs(q.y+119.+2.*broad)));
  float shoreH = h+.59*folds+.27*fine-1.32*pocket;
  float shingle = 1.-smoothstep(.4,1.78,shoreH+landing*1.05);
  vec3 gravel = mix(vec3(.164,.144,.102),vec3(.467,.39,.259),.52+.36*folds);
  cover = mix(cover,gravel,shingle);
  if (landing>0.) {
   vec2 worn=vec2(100.);
   ${pathShader}
   float rim = .23*folds+.11*fine+.09*deposits(q*4.6);
   float path = max(1.-smoothstep(.33,1.09,worn.x+rim),
                    .79*(1.-smoothstep(.13,.8,worn.y+rim)));
   float grit=deposits(q*3.7+.5*folds);
   vec3 peat=mix(vec3(.205,.112,.054),vec3(.515,.37,.196),.56+.31*grit+.22*folds);
   cover=mix(cover,peat,path);
  }
  ${contactShader}
  #ifdef USE_MAP
   if (landing>0.) {
    // The landing's painted contact map uses the same UVs as the terrain.
    cover *= mix(vec3(1.),sampledDiffuseColor.rgb,landing*.5);
   }
  #endif
  float grainFade = 1.-smoothstep(30.,136.,range);
  if (grainFade>0.) {
   float grit = deposits(q*7.+folds);
   float grains = siltNoise(floor(q*29.))-.5;
   cover *= 1.+grainFade*(.17*grit+.26*grains);
  }
  cover *= (1.+.17*fine+.12*beds+.14*flecks)*(1.-.34*damp);
  cover *= 1.-.18*rainWetness*(.55+damp);
  diffuseColor.rgb = mix(diffuseColor.rgb,cover,.94);
 }
`;
