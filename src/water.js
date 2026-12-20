import * as T from '../assets/vendor/three.module.js';
const waterLevel = .04;
const width = 680, depth = 1250, columns = 100, rows = 150;
const cellWidth = width / columns, cellDepth = depth / rows;

export function createWater(scene){
 const uniforms = {
  ...T.UniformsUtils.clone(T.UniformsLib.fog),
  time: { value: 0 }, wind: { value: .8 }, sky: { value: new T.Color('#b9d7d4') },
  sun: { value: new T.Vector3(-.45, .5, .3).normalize() }, sunColor: { value: new T.Color('#fff0c8') },
  sunStrength: { value: 1 }, ambientLight: { value: 1 },
  precipitation: { value: 0 }, fineRainRipples: { value: true },
  cutaway: { value: false },
  cutDirection: { value: new T.Vector3() }, cutBoundary: { value: 0 },
 };
 const material=new T.ShaderMaterial({uniforms,fog:true,clipping:true,side:T.DoubleSide,vertexShader:`
 #include <fog_pars_vertex>
 #include <clipping_planes_pars_vertex>
 uniform float time, wind;
 varying vec3 world, vNormal;
 void main(){
  vec3 p = position;
  float a = p.x * .12 + p.z * .07 + time * .75;
  float b = p.x * .06 - p.z * .15 + time * .49;
  float d = p.x * .24 + p.z * .11 - time * .9;
  p.y += wind * (.085 * sin(a) + .055 * sin(b) + .016 * sin(d));
  vNormal = normalize(vec3(
   -wind * (.0102 * cos(a) + .0033 * cos(b) + .00384 * cos(d)), 1.,
   -wind * (.00595 * cos(a) - .00825 * cos(b) + .00176 * cos(d))
  ));
  vec4 worldPosition = modelMatrix * vec4(p, 1.);
  world = worldPosition.xyz;
  vec4 mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
  #include <clipping_planes_vertex>
 }`,
 fragmentShader:`
 #include <fog_pars_fragment>
 #include <clipping_planes_pars_fragment>
 uniform float time, sunStrength, ambientLight, precipitation, cutBoundary;
 uniform bool fineRainRipples, cutaway;
 uniform vec3 sky, sun, sunColor, cutDirection;
 varying vec3 world, vNormal;
 vec2 rainHash(vec2 p){
  vec3 h = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  h += dot(h, h.yzx + 33.33);
  return fract((h.xx + h.yz) * h.zy);
 }
 float rainRing(vec2 grid, float antialias){
  vec2 cell = floor(grid);
  vec2 seed = rainHash(cell);
  float clock = time * mix(.96, 1.55, seed.x) + seed.y;
  float age = fract(clock);
  vec2 drop = rainHash(cell + floor(clock) * vec2(19.1, 5.7));
  vec2 center = mix(vec2(.34), vec2(.66), drop);
  float radius = mix(.025, .23, age);
  float band = abs(length(fract(grid) - center) - radius);
  float ring = 1. - smoothstep(.009, .024 + antialias, band);
  float life = smoothstep(0., .1, age) * (1. - smoothstep(.28, 1., age));
  float dropOpacity = smoothstep(0., .19, precipitation - drop.y * .85);
  return ring * life * dropOpacity;
 }
 vec3 surfaceColor(){
  vec2 p = world.xz;
  float angle = atan(p.y / 520., p.x / 240.);
  float radius = length(p / vec2(240., 520.));
  float shore = radius - (1. + .075 * sin(angle * 5.) + .06 * cos(angle * 3.) + .025 * sin(angle * 11.));
  float island = length((p - vec2(38., -120.)) / vec2(53., 78.));
  float depth = max(0., min(-shore * 40., (island - .72) * 19.));
  float ripple = sin(p.x * .82 + p.y * .41 + time * 1.2) * sin(p.x * .27 - p.y * .67 - time * .9);
  vec3 normal = normalize(vNormal + vec3(.024 * ripple, 0., .018 * cos(p.x * .41 - p.y * .58 + time)));
  vec3 view = normalize(cameraPosition - world);
  float fresnel = pow(1. - max(dot(normal, view), 0.), 3.);
  vec3 color = mix(vec3(.22, .48, .43), vec3(.035, .19, .21), smoothstep(0., 12., depth));
  color = mix(color * ambientLight, sky, fresnel * (cutaway ? .34 : .76));
  float shine = pow(max(dot(reflect(-sun, normal), view), 0.), 80.);
  color += sunColor * shine * sunStrength * .19 + ripple * .014 * ambientLight;
  float border = exp(-depth * 2.) * (.5 + .5 * sin(p.x * .49 + p.y * .61 + time * .7));
  color = mix(color, vec3(.52, .65, .53) * ambientLight, border * .16);
  if (precipitation > 0.){
   float footprint = max(length(dFdx(p)), length(dFdy(p)));
   float fade = (1. - smoothstep(.038, .19, footprint)) *
     (1. - smoothstep(14., 38., length(cameraPosition - world)));
   if (fade > 0.){
    float antialias = min(.045, footprint * .7);
    float rings = rainRing(p * 1.55, antialias);
    if (fineRainRipples) rings += .58 * rainRing(p * 2.1 + vec2(7.3, 19.2), antialias);
    color += mix(vec3(.032, .057, .076), vec3(.21, .24, .25), ambientLight) * rings * fade * .51;
   }
  }
  return color;
 }
 vec3 undersideColor(){
  vec3 view = normalize(world - cameraPosition);
  float overhead = smoothstep(.1, 1., dot(vNormal, view));
  vec2 p = world.xz;
  float ripples = sin(p.x * 2.4 + p.y * 1.1 + time * 1.6) *
     sin(p.x * .9 - p.y * 2.5 - time * 1.25);
  float bands = pow(.5 + .5 * ripples, 4.);
  return mix(vec3(.025, .13, .14), vec3(.28, .53, .45), overhead) *
     ambientLight + vec3(.06, .12, .10) * bands * overhead * ambientLight;
 }
 void main(){
  #include <clipping_planes_fragment>
  if (cutaway && dot(cutDirection, world) < cutBoundary) discard;
  gl_FragColor = vec4(gl_FrontFacing ? surfaceColor() : undersideColor(), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`});
 const geo=new T.PlaneGeometry(width,depth,columns,rows);geo.rotateX(-Math.PI/2);const mesh=new T.Mesh(geo,material);mesh.position.y=waterLevel;scene.add(mesh);
 function surfaceHeight(x, z) {
  const time = uniforms.time.value;
  // Follow the same wave phases as the displaced water mesh.
  return waterLevel + uniforms.wind.value * (
   .085 * Math.sin(x * .12 + z * .07 + time * .75)
   + .055 * Math.sin(x * .06 - z * .15 + time * .49)
   + .016 * Math.sin(x * .24 + z * .11 - time * .9)
  );
 }

 function renderedHeight(x, z) {
  // Interpolate the displaced vertices of the same triangle drawn by the water mesh.
  const column = (x + width / 2) / cellWidth, row = (z + depth / 2) / cellDepth;
  const i = Math.min(columns - 1, Math.floor(column)), j = Math.min(rows - 1, Math.floor(row));
  const u = column - i, v = row - j;
  const left = i * cellWidth - width / 2, top = j * cellDepth - depth / 2;
  const right = left + cellWidth, bottom = top + cellDepth;
  const topRight = surfaceHeight(right, top), bottomLeft = surfaceHeight(left, bottom);
  if (u + v <= 1) return surfaceHeight(left, top) * (1 - u - v) + topRight * u + bottomLeft * v;
  return surfaceHeight(right, bottom) * (u + v - 1) + topRight * (1 - v) + bottomLeft * (1 - u);
 }

 return {uniforms,mesh,surfaceHeight,renderedHeight,bounds:{minX:-width/2,maxX:width/2,minZ:-depth/2,maxZ:depth/2}};
}
