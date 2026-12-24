import { basin, scatterBasin } from './deep-basin.js';
import * as T from '../assets/vendor/three.module.js';
import { bedLibrary } from './bed-library.js';
import { random } from './random.js';
import { shadeReedbank } from './reedbank-light.js';

// Eight-metre contours on the island and below the five headlands.
// The sign points out into deep water. Local distances are in metres.
const sites = [
 [-25,-120,-1], [101,-120,1],
 [-164,-209,1], [-193,18,1], [-143.5,308,1], [184.6,-104,-1], [67,377,-1],
];

export function rockyWeight(x,z,outer = 28) {
 let nearest = Infinity;
 for (const [cx,cz] of sites) nearest = Math.min(nearest, (x-cx)**2 + (z-cz)**2);
 return 1 - T.MathUtils.smoothstep(Math.sqrt(nearest), 13, outer);
}

const patches = [...sites,[basin.x,basin.z,1]];

// Each patch has its own contact map in a single horizontal atlas.
const tile = 256;

function shadeFootprint(pixels, site, dx, dz, radius) {
 const deep = site === sites.length;
 if (deep && radius < .21) return;
 const pixelsPerMetre = tile / (deep ? basin.size : 40);
 const cx = tile/2 + dx*pixelsPerMetre, cy = tile/2 + dz*pixelsPerMetre;
 const r = Math.max(deep ? .5 : 1,radius*1.32*pixelsPerMetre);
 for (let j=Math.max(0,Math.floor(cy-r)); j<Math.min(tile,cy+r); j++) {
  for (let i=Math.max(0,Math.floor(cx-r)); i<Math.min(tile,cx+r); i++) {
   const d = ((i+.5-cx)**2 + (j+.5-cy)**2)/(r*r);
   if (d < 1) pixels[(j*patches.length+site)*tile+i] *= .23 + .77*d;
  }
 }
}

export const stoneMask = sites.map(([x,z],index) => `
 if (hasStoneContact && distance(bed,vec2(${x.toFixed(1)},${z.toFixed(1)})) < 28.) {
  vec2 delta = bed - vec2(${x.toFixed(1)},${z.toFixed(1)});
  vec2 uv = clamp(.5 + delta/40.,.01,.99);
  uv.x = (uv.x + ${index}.) / ${patches.length}.;
  contact = textureLod(stoneContact,uv,0.).r;
 }`).join('\n');

export const basinContact = `
 float basinShade = 1.;
 vec2 basinUV = .5 + (bed - vec2(${basin.x}.,${basin.z}.))/${basin.size}.;
 if (hasStoneContact && all(lessThan(abs(basinUV-.5),vec2(.49)))) {
  basinUV.x = (basinUV.x + ${sites.length}.) / ${patches.length}.;
  basinShade = textureLod(stoneContact,basinUV,0.).r;
 }`;

export function shelfMaterial(water) {
 const material = new T.MeshStandardMaterial({vertexColors:true, roughness:.98});
 material.onBeforeCompile = shader => {
  shadeReedbank(shader, water);
  shader.vertexShader = 'varying float crown;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
   #include <begin_vertex>
   crown = position.y;
  `);
  shader.fragmentShader = `
   varying float crown;
   float mineralHash(vec3 p) {
    p = fract(p * vec3(.1031,.1030,.0973));
    p += dot(p,p.yxz + 33.33);
    return fract((p.x+p.y)*p.z);
   }
   float fracture(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    vec3 d = vec3(1.,0.,0.);
    return mix(
     mix(mix(mineralHash(i),mineralHash(i+d.xyy),f.x),
         mix(mineralHash(i+d.yxy),mineralHash(i+d.xxy),f.x), f.y),
     mix(mix(mineralHash(i+d.yyx),mineralHash(i+d.xyx),f.x),
         mix(mineralHash(i+d.yxx),mineralHash(i+1.),f.x), f.y), f.z);
   }
  ` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
   #include <emissivemap_fragment>
   float vein = fracture(reedWorld*2.6);
   float fleck = fracture(reedWorld*12. + vein);
   float grain = mineralHash(floor(reedWorld*56.));
   float up = inverseTransformDirection(normal,viewMatrix).y;
   float moss = smoothstep(.62,.91, .38*up+.56*crown + .33*(vein-.5) + .19*(fleck-.5));
   diffuseColor.rgb *= .54 + .25*vein + .33*fleck + .18*grain;
   diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.57,.68,.27), moss*.94*smoothstep(-17.,-10.,reedWorld.y));
  `);
 };
 return material;
}

// Ray-test only nearby pieces. The renderer and depth queries use the same
// transforms, including the space between the forks of a fallen limb.
export function createRelief(ground) {
 const cells = new Map();
 const key = (x,z) => Math.floor(x/4) + 1024*Math.floor(z/4);
 const ray = new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const proxy = new T.Mesh();
 const hits = [];
 function index(geometry, matrix) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const bounds = geometry.boundingBox.clone().applyMatrix4(matrix);
  const part = {geometry,matrix,bounds};
  for (let x = Math.floor(bounds.min.x/4); x <= Math.floor(bounds.max.x/4); x++) {
   for (let z = Math.floor(bounds.min.z/4); z <= Math.floor(bounds.max.z/4); z++) {
    const id = key(x*4,z*4);
    if (!cells.has(id)) cells.set(id,[]);
    cells.get(id).push(part);
   }
  }
 }
 function bed(x,z) {
  let top = ground(x,z);
  const nearby = cells.get(key(x,z));
  if (!nearby) return top;
  ray.ray.origin.set(x,1,z);
  for (const {geometry,matrix,bounds} of nearby) {
   if (x < bounds.min.x || x > bounds.max.x || z < bounds.min.z || z > bounds.max.z || top >= bounds.max.y) continue;
   proxy.geometry = geometry;
   proxy.matrixWorld.copy(matrix);
   hits.length = 0;
   proxy.raycast(ray,hits);
   for (const hit of hits) top = Math.max(top,hit.point.y);
  }
  return top;
 }
 return {index,bed};
}

export function buildRockyShelves(library, ground, water) {
 const relief = createRelief(ground);
 const pixels = new Uint8Array(tile*tile*patches.length).fill(255);
 const group = new T.Group();
 group.name = 'Rocky shelves';
 const rock = shelfMaterial(water);
 const bark = new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 bark.onBeforeCompile = shader => {
  shadeReedbank(shader,water);
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
   #include <emissivemap_fragment>
   float ridge = reedWorld.y*49. + reedWorld.z*29. + 4.*sin(3.*reedWorld.x + reedWorld.z*11.);
   diffuseColor.rgb *= 1.56 + .14*sin(ridge) + .09*sin(2.6*ridge);
  `);
 };
 const pose = new T.Object3D();
 const stoneTypes = ['SplitGranite','CleavedSlab','TumbledBlock'];
 const models = {};
 for (const name of [...stoneTypes,'Windfall','Snag']) {
  const geometry = library.getObjectByName(name)?.geometry;
  if (!geometry?.attributes.color) throw new Error('Missing shelf model '+name);
  models[name] = geometry;
 }
 for (const [site,[cx,cz,sign]] of patches.entries()) {
  const rng = random(921+site*37);
  const batches = new Map();
  function place(name,u,v,w,h,d,yaw,offset = 0) {
   const x = cx + sign*u, z = cz + v;
   const base = ground(x,z);
   if (base > -.9) return;
   const wood = name === 'Windfall' || name === 'Snag';
   if (!wood) h = Math.min(h,(-base-.6)*.84);
   pose.position.set(x,base + offset,z);
   pose.rotation.set(0,yaw + (sign < 0 ? Math.PI : 0),0);
   pose.scale.set(w,h,d);
   pose.updateMatrix();
   if (!batches.has(name)) batches.set(name,[]);
   const matrix = pose.matrix.clone();
   batches.get(name).push({matrix, shade:.72 + rng()*.41});
   if (!wood) shadeFootprint(pixels,site,sign*u,v,w);
   if (wood || h > .14) relief.index(models[name],matrix);
  }
  if (site === sites.length) scatterBasin(place,stoneTypes,rng);
  else scatterShelf(place,stoneTypes,rng,site);
  const patch = new T.Group();
  if (site === sites.length) patch.name = 'Deep basin';
  patch.userData.centre = new T.Vector3(cx,0,cz);
  group.add(patch);
  for (const [name,items] of batches) {
   const mesh = new T.InstancedMesh(models[name],stoneTypes.includes(name) ? rock : bark,items.length);
   mesh.name = name;
   items.forEach(({matrix,shade},i) => {
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,new T.Color().setScalar(shade));
   });
   patch.add(mesh);
  }
 }
 const contact = new T.DataTexture(pixels,tile*patches.length,tile,T.RedFormat);
 contact.magFilter = contact.minFilter = T.LinearFilter;
 contact.needsUpdate = true;
 water.uniforms.stoneContact.value = contact;
 water.uniforms.hasStoneContact.value = true;
 return {group, bed:relief.bed};
}

export function loadRockyShelves(scene,ground,water) {
 let height = ground;
 const root = new T.Group();
 scene.add(root);
 bedLibrary('rocky-shelf')
  .then(({scene:library}) => {
   const {group,bed} = buildRockyShelves(library,ground,water);
   root.add(group);
   height = bed;
  }).catch(error => console.warn('Using plain slopes',error));
 return {
  bed: (x,z) => height(x,z),
  update(sample) {
   root.visible = Boolean(sample);
   if (!sample || !root.children.length) return;
   for (const patch of root.children[0].children) {
    patch.visible = patch.userData.centre.distanceToSquared(sample) < 85**2;
   }
  },
 };
}

function scatterShelf(place,stoneTypes,rng,site) {
  // Broken courses descend away from the bank, with openings between them.
  for (let row=0;row<3;row++) {
   for (let i=-3;i<=4;i++) {
    const u = -14 + row*3.2 + rng()*1.4;
    const v = i*4.5 + rng()*2;
    const r = 1.75 + rng()*1.48;
    place(stoneTypes[(i+row+3)%3],u,v,r, (5.7-row*1.7)*(.77+.38*rng()),r*.91,rng()*1.6);
   }
  }
  place('SplitGranite',-9.8,-1.7,2.95,4.1,2.1,.24);
  place('CleavedSlab',-6.9,-1.1,2.3,2.1,1.85,-.24);
  // The island's west shelf faces the long fork broadside. Vary the
  // direction, reach and burial of the other windfalls along the loch.
  const timber = random(1049 + site);
  if (site === 0) {
   place('Windfall',-6.3,-3.8,1.06,1.16,1,.06,-.71);
   place('Snag',-3.4,8.1,1.28,1.4,1,.53,-.16);
  } else {
   place('Windfall',-6.1,-4+timber()*6,.72+timber()*.46,1+timber()*.46,1,1.36*timber()-.68,-.32);
   place('Snag',-3.4,-6+timber()*2,1.15+timber()*.63,1.32,1,.8*timber()-.4,-.21);
  }
  place('CleavedSlab',-1.6,-5.4,3.1,1.1,1.65,.15);
  for (let i=0;i<85;i++) {
   const u = rng()*22-6, v = rng()*26-10;
   if (Math.abs(v) < 5 && u < 4) continue;
   const r = .49 + rng()**2*1.45;
   place(stoneTypes[i%3],u,v,r,r*(.58+rng()*.65),r*.9,rng()*6.28);
  }
  for (let i=0;i<1150;i++) {
   const u = rng()*28-12, v = rng()*31-14;
   const r = .046 + .52*rng()**4;
   place(stoneTypes[i%3],u,v,r,r*.57,r*.79,rng()*6.28);
  }
  // Taller outliers on the steep island slopes show through the haze.
  if (site < 2) {
   for (const [u,v,rise,radius] of [[5.7,1.8,2.15,1.7],[8.1,.4,2.65,1.9],
      [11.8,2.6,3.6,2.8],[14.3,1.2,4.1,2.5],[17.7,3.1,4.9,3.25],[9.6,-2,2.3,1.65]]) {
    place('TumbledBlock',u,v,radius,rise,radius*.92,rng()*6);
   }
   place('SplitGranite',-10.4,-4.1,2.35,4.4,1.85,.16);
   place('TumbledBlock',-7.85,-4.8,2.41,2.26,1.42,-.36);
  }
  place('SplitGranite',-7.8,-2.05,2.06,3.16,1.86,.18);
  place('CleavedSlab',-5.8,.82,1.92,2.35,1.68,-.31);
  place('TumbledBlock',-7.9,-5.75,2.37,2.1,1.8,.51);
  place('SplitGranite',-6.85,-5.55,1.83,1.38,1.62,-.42);
  place('CleavedSlab',-3.82,2.68,1.21,1.02,1.08,.6);
  for (let i=0; i<105; i++) {
   const r = .065 + rng()**2*.58;
   place(stoneTypes[i%3],rng()*11-7,rng()*6-5.8,r,.68*r,r*.85,rng()*6);
  }
}
