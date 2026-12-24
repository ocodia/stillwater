import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {reflectObject} from './reflections.js';
import {createBankCover} from './bank-cover.js';
import {Color, Matrix4, Vector2, Vector3, Group, InstancedMesh, MeshDepthMaterial,RGBADepthPacking,DoubleSide} from '../assets/vendor/three.module.js';

// Both passes deform the original vertices, including in the reflected camera.
// Blender exports UV.x as the leaf mask and UV.y as 0 for pine, 1 for birch.
export function woodlandMaterials(source,water) {
 const canopy=source.clone(), eye=new Vector2();
 const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide});
 function gust(shader) {
  shader.uniforms.groveEye={value:eye};
  shader.uniforms.groveTime=water.uniforms.time;
  shader.uniforms.groveWind=water.uniforms.wind;
  shader.vertexShader='uniform float groveTime, groveWind; uniform vec2 groveEye;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 root=instanceMatrix[3].xz;
   vec2 breeze=vec2(.956,.293);
   float phase=groveTime*1.37-dot(root,breeze)*.18;
   float sway=.48+.32*sin(phase)+.2*sin(phase*1.7+dot(root,vec2(.31,.57)));
   float bend=smoothstep(1.2,11.,position.y)*mix(.105,.18,uv.y);
   float ripple=sin(phase*mix(2.1,4.6,uv.y)+dot(position,vec3(2.1,1.4,1.5)));
   float flutter=uv.x*mix(.026,.075,uv.y)*ripple*(1.-smoothstep(65.,155.,length(root-groveEye)));
   // Rotate the prevailing wind into this tree's local frame.
   vec2 localWind=vec2(dot(breeze,instanceMatrix[0].xz),dot(breeze,instanceMatrix[2].xz));
   transformed.xz+=normalize(localWind)*groveWind*(bend*sway+flutter);
   transformed.y+=groveWind*flutter*.43;
  `);
 }
 depth.onBeforeCompile=gust;
 canopy.onBeforeCompile=shader=>{
  gust(shader);
  shader.vertexShader='varying vec2 foliage;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   foliage=uv;
  `);
  shader.fragmentShader='varying vec2 foliage;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   // Avoid sparkling highlights on the tiny distant facets. Blend their
   // direct light toward the average across foliage facing several ways.
   float soft=foliage.x*smoothstep(48.,230.,length(vViewPosition));
   reflectedLight.directSpecular*=1.-.94*foliage.x;
   // A thin leaf transmits a little sunlight from the reverse face.
   #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,
     diffuseColor.rgb*directionalLights[0].color*.083,soft*.76);
    float through=max(0.,-dot(normal,directionalLights[0].direction));
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*
     foliage.x*mix(.085,.16,foliage.y)*through*(1.-.72*soft);
   #endif
  `);
 };
 return {canopy,depth,eye};
}

// Keep placement, collision and ground shading owned by the original generators.
// Replace the render batches only when the entire library is available.
export function buildWoodland(library,water,ground,sources,hills,landing) {
 const {canopy,depth,eye:windEye}=woodlandMaterials(library.getObjectByName('ScotsPine0').material,water);
 const group=new Group(), families=new Map(), roots=[];
 group.name='Loch woodland';
 const originals=[sources.stands,sources.trunk,sources.pine,sources.birch];
 const species={Pine:'ScotsPine',Birch:'SilverBirch',ScotsPine:'ScotsPine',SilverBirch:'SilverBirch'};
 for (const site of [hills,landing]) {
  for (const mesh of site?.children ?? []) if (species[mesh.name]) originals.push(mesh);
 }
 for (const mesh of originals) {
  if (mesh===sources.pine || mesh===sources.birch) continue;
  for (let i=0;i<mesh.count;i++) {
   const matrix=new Matrix4(), tint=new Color();
   mesh.getMatrixAt(i,matrix);
   if (mesh.instanceColor) mesh.getColorAt(i,tint);
   const e=matrix.elements, x=e[12], z=e[14];
   let kind=species[mesh.name];
   if (mesh===sources.trunk) {
    // The fallback scatter has a single trunk and several crown instances.
    const source=mesh.userData.scatter[i], size=source.size;
    kind=source.kind;
    matrix.makeRotationY(x+z).scale(new Vector3(size,size,size)).setPosition(x,ground(x,z),z);
   } else if (mesh===sources.stands) {
    matrix.scale(new Vector3(.1,.1,.1));
    kind='ScotsPine';
   }
   const seed=Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663);
   const name=kind+((seed>>>0)%3);
   const tree={matrix,tint,x,y:e[13],z,size:e[5],name,level:-1};
   if (!families.has(name)) families.set(name,[]);
   families.get(name).push(tree);
   roots.push(tree);
  }
 }
 // Each variant shares only three batches across all sites. Never draw an
 // original crown underneath a replacement or switch a stand as one unit.
 const batches=[];
 for (const [name,trees] of families) {
  const levels=['','Mid','Far'].map((suffix,i)=>{
   const geometry=library.getObjectByName(name+suffix).geometry;
   const mesh=new InstancedMesh(geometry,canopy,trees.length);
   mesh.name=name+suffix;
   mesh.castShadow=i===0;
   mesh.receiveShadow=i<2;
   mesh.customDepthMaterial=depth;
   mesh.count=0;
   group.add(mesh);
   return mesh;
  });
  batches.push({trees,levels});
 }
 reflectObject(group);
 const last=new Vector3(Infinity,0,0), forward=new Vector3(), previous=new Vector3();
 let lastEco,lastCone;
 function update(eye,eco,camera) {
  windEye.set(eye.x,eye.z);
  if (camera) camera.getWorldDirection(forward);
  else forward.set(0,0,0);
  // A cone enclosing all four corners also works for ultrawide screens.
  // Include a margin for rotation between batch rebuilds and for tree extent.
  const cone=camera?.isPerspectiveCamera ?
   1/Math.hypot(1,Math.tan(camera.fov*Math.PI/360)*Math.hypot(1,camera.aspect)/camera.zoom) : -1;
  if (lastCone===cone && lastEco===eco && last.distanceToSquared(eye)<2.25 && previous.distanceToSquared(forward)<.01) return;
  last.copy(eye);
  previous.copy(forward);
  lastEco=eco;
  lastCone=cone;
  const near=eco ? 31 : 56, mid=eco ? 90 : 142;
  for (const {trees,levels} of batches) {
   let changed=false;
   for (const tree of trees) {
    const dx=tree.x-eye.x, dz=tree.z-eye.z, dy=tree.y+tree.size*5-eye.y;
    const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
    // The reflected eye reverses Y. Both views share XZ, so test the
    // horizontal dot product against the smallest possible cone distance.
    // Retain nearby casters even when the sun is behind the camera.
    const horizontal=Math.sqrt(dx*dx+dz*dz);
    const along=dx*forward.x+dz*forward.z;
    const outside=cone>0 && horizontal>(eco ? 20 : 85) &&
     along+Math.abs(forward.y)*(Math.abs(eye.y)+Math.abs(tree.y+tree.size*5))
       +.11*dist+16*tree.size < horizontal*cone;
    const d=dist/Math.max(.74,Math.min(1.32,tree.size));
    const level=outside ? 3 : d<near+(tree.level===0 ? 7 : 0) ? 0 :
     d<mid+(tree.level===1 ? 15 : 0) ? 1 : 2;
    if (tree.level!==level) changed=true;
    tree.level=level;
   }
   if (!changed) continue;
   for (const mesh of levels) mesh.count=0;
   for (const tree of trees) {
    const mesh=levels[tree.level];
    if (!mesh) continue;
    mesh.setMatrixAt(mesh.count,tree.matrix);
    mesh.setColorAt(mesh.count++,tree.tint);
   }
   for (const mesh of levels) {
    mesh.visible=mesh.count>0;
    if (!mesh.visible) continue;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=1;
   }
  }
 }
 for (const mesh of originals) mesh.visible=false;
 return {group,roots,update};
}

export async function loadWoodland(scene,world,ground,water,hills,landing) {
 try {
  const [asset,rocks,bank]=await Promise.all([
   new GLTFLoader().loadAsync(new URL('../assets/environment/woodland.glb',import.meta.url).href),
   hills,landing.ready,
  ]);
  const library=asset.scene;
  const woods=buildWoodland(library,water,ground,world.treeSources,rocks,bank?.model);
  scene.add(woods.group);
  world.woodland=woods;
  if (bank) {
   const cover=createBankCover(scene,bank.library,ground,library,woods.roots);
   landing.setCover(cover);
   world.treeSources.heather.visible=world.treeSources.reeds.visible=false;
   for (const [name,plant] of [['Heather','Ling'],['Grass','Tussock'],['Rush','Sedge']]) {
    const mesh=bank.model.getObjectByName(name);
    const source=library.getObjectByName(plant);
    mesh.geometry=source.geometry;
    mesh.material=source.material;
    mesh.computeBoundingSphere();
   }
  }
 } catch(error) { console.warn('Using original vegetation',error); }
}
