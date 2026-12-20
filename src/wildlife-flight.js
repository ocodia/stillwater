import * as T from '../assets/vendor/three.module.js';

function flightGeometry(draw) {
 const positions = [], colors = [], wings = [];
 draw((a, b, c, tint, wing = 0) => {
  const { r, g, b: blue } = new T.Color(tint);
  for (const point of [a, b, c]) {
   positions.push(...point);
   colors.push(r, g, blue);
   wings.push(wing);
  }
 });
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 geometry.setAttribute('wing', new T.Float32BufferAttribute(wings, 1));
 return geometry;
}

export function createBirdGeometry() {
 return flightGeometry(triangle => {
  const head = [0, .04, .5], back = [0, .12, .14], belly = [0, -.09, .07], tail = [0, 0, -.47];
  for (const side of [-1, 1]) {
   const shoulder = [side * .13, .02, .16];
   triangle(head, back, shoulder, '#465149');
   triangle(head, shoulder, belly, '#778076');
   triangle(shoulder, back, tail, '#4b574e');
   triangle(shoulder, tail, belly, '#68736a');
   triangle(tail, shoulder, [side * .13, 0, -.49], '#49554a');
   const leading = [side * .43, .065, .15], tip = [side * 1.03, .03, -.18];
   const trailing = [side * .55, .01, -.31], root = [side * .07, .02, -.22];
   triangle(shoulder, leading, root, '#6c7769', 1);
   triangle(leading, tip, trailing, '#465348', 1);
   triangle(leading, trailing, root, '#59675c', 1);
  }
 });
}

export function createInsectGeometry() {
 return flightGeometry(triangle => {
  const head = [0, .05, .55], abdomen = [0, 0, -.64];
  for (const side of [-1, 1]) {
   const root = [side * .085, 0, .15];
   triangle(head, root, abdomen, '#3d4533');
   triangle(root, [side * .69, .015, .47], [side * .28, 0, -.09], '#d3cfac', 1);
   triangle(root, [side * .59, -.01, -.2], [side * .16, 0, -.42], '#a8ac87', 1);
  }
 });
}

export function createFlyingBatch(scene, name, geometry, capacity, wingTravel) {
 const uniforms = {
  ...T.UniformsUtils.clone(T.UniformsLib.fog),
  time: { value: 0 }, wingTravel: { value: wingTravel }, lighting: { value: 1 },
 };
 const motion = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
 motion.setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('motion', motion);
 const material = new T.ShaderMaterial({
  uniforms, fog: true, vertexColors: true,
  transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  vertexShader: `
   #include <fog_pars_vertex>
   attribute float wing;
   attribute vec3 motion;
   uniform float time, wingTravel;
   varying vec3 tint;
   varying float opacity;
   void main(){
    float glide = .22 + .78 * smoothstep(-.38, .57, sin(time * 1.52 + motion.x * .31));
    float angle = wing * wingTravel * glide * sin(time * motion.y + motion.x);
    vec3 p = position;
    p.y += abs(p.x) * sin(angle);
    p.x *= cos(angle);
    tint = color;
    opacity = motion.z;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
   }
  `,
  fragmentShader: `
   #include <fog_pars_fragment>
   uniform float lighting;
   varying vec3 tint;
   varying float opacity;
   void main(){
    gl_FragColor = vec4(tint * lighting, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }
  `,
 });
 const mesh = new T.InstancedMesh(geometry, material, capacity);
 mesh.name = name;
 mesh.count = 0;
 mesh.visible = false;
 mesh.frustumCulled = false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(mesh);
 return {
  set(index, matrix, phase, tempo, opacity) {
   mesh.setMatrixAt(index, matrix);
   motion.setXYZ(index, phase, tempo, opacity);
  },
  finish(count, time, lighting) {
   mesh.count = count;
   mesh.visible = count > 0;
   if (!count) return;
   mesh.instanceMatrix.needsUpdate = true;
   motion.needsUpdate = true;
   uniforms.time.value = time;
   uniforms.lighting.value = lighting;
  },
 };
}
