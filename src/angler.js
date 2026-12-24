import {Mesh, Vector3, MathUtils} from '../assets/vendor/three.module.js';
import {GLTFLoader} from '../assets/vendor/GLTFLoader.js';
import {reflectObject} from './reflections.js';

// Keep the game pivots (including the rod on the right arm) independent of
// the display arrangement in Blender. Validate the entire kit before swapping.
export function fitAngler(library,world) {
 const {fishermanBody,arms,legs,boat,oars} = world;
 const parts = {};
 for (const name of ['Oilskin','AnglerHead','Thigh','Wellies','Sleeve','Cuff','ClinkerHull','AshOar']) {
  const source = library.getObjectByName(name);
  if (!source?.geometry?.attributes.color) throw new Error('Missing angler mesh '+name);
  parts[name] = source;
 }
 for (const pivot of [fishermanBody,boat,...arms,...legs,...oars]) {
  for (const child of pivot.children) if (child.isMesh) child.visible = false;
 }
 function fit(parent,name) {
  const {geometry,material} = parts[name];
  const mesh = new Mesh(geometry,material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  reflectObject(mesh);
  parent.add(mesh);
  return mesh;
 }
 fit(fishermanBody,'Oilskin');
 fit(fishermanBody,'AnglerHead');
 fit(boat,'ClinkerHull');
 const limbs = arms.map((arm,i) => {
  const side = i===0 ? -1 : 1;
  const sleeve = fit(arm,'Sleeve'), cuff = fit(arm,'Cuff');
  sleeve.position.set(-.066*side,-.036,0);
  cuff.scale.x = side;
  legs[i].position.x = .104*side;
  const thigh = fit(legs[i],'Thigh'), boot = fit(thigh,'Wellies');
  boot.position.y = -.46;
  fit(oars[i],'AshOar').scale.z = side;
  oars[i].position.y = .437;
  oars[i].rotation.y = -side*1.48;
  return {arm,sleeve,cuff,thigh,boot,side};
 });
 world.hasAngler = true;
 const down = new Vector3(0,-1,0), reach = new Vector3(), bend = new Vector3();
 const hand = new Vector3(), segment = new Vector3();
 const palm = new Vector3(0,-.289,.029).normalize();
 const grip = new Vector3();
 // Equal-length upper and lower arm. Find the elbow on the circle between
 // the shoulder and grip, bending down and slightly away from the coat.
 function reachFor({arm,sleeve,cuff,side},oar,weight) {
  hand.set(0,-.57,.06);
  if (weight>0) {
   grip.set(0,0,side*.46);
   oar.localToWorld(grip);
   arm.worldToLocal(grip);
   hand.lerp(grip,weight);
  }
  reach.subVectors(hand,sleeve.position);
  const span = reach.length();
  reach.normalize();
  bend.set(.35*side,-1,-.6);
  bend.addScaledVector(reach,-bend.dot(reach)).normalize();
  cuff.position.lerpVectors(sleeve.position,hand,.5)
   .addScaledVector(bend,Math.sqrt(Math.max(0,.294**2-span**2/4)));
  segment.subVectors(cuff.position,sleeve.position);
  sleeve.scale.y = segment.length()/.294;
  sleeve.quaternion.setFromUnitVectors(down,segment.normalize());
  segment.subVectors(hand,cuff.position);
  cuff.scale.y = segment.length()/.289;
  cuff.quaternion.setFromUnitVectors(palm,segment.normalize());
 }
 return function poseAngler(dinghy,fishing) {
  // The torso moves vertically around the hips during a pull. Keep both feet planted.
  const seated = dinghy.state === 'aboard' ? 1 : MathUtils.clamp(-fishermanBody.position.y/.94,0,1);
  for (const [i,limb] of limbs.entries()) {
   const {thigh,boot} = limb;
   // Local Y points aft when the hip folds toward the bench.
   thigh.position.set(0,-.024*seated,.061*seated);
   thigh.rotation.x = -.66*seated;
   boot.rotation.x = 2.09*seated;
   const oar = oars[1-i];
   const weight = dinghy.state === 'aboard' && !fishing.active
     ? 1-MathUtils.smoothstep(Math.abs(oar.rotation.y),.7,1.32) : 0;
   reachFor(limb,oar,weight);
  }
 };
}

export function loadAngler(world) {
 let update;
 new GLTFLoader().loadAsync(new URL('../assets/models/angler.glb',import.meta.url).href)
  .then(({scene}) => { update = fitAngler(scene,world); })
  .catch(error => console.warn('Using procedural fisherman and dinghy',error));
 return (dinghy,fishing) => update?.(dinghy,fishing);
}
