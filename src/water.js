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
  shoreMap: {value:null}, shoreBounds: {value:new T.Vector4()},
  wakePulses: {value:Array.from({length:8},()=>new T.Vector4(0,0,0,0))},
  hullFlow: {value:new T.Vector4(0,0,0,0)},
  wakeActive: {value:false},
  bedMap: {value:null}, bedSize: {value:new T.Vector2()},
  reflectionMap: {value:null}, reflectionMatrix: {value:new T.Matrix4()},
  reflectScene: {value:false},
  sunProjection: {value:new T.Matrix4()}, sunDepth: {value:null}, shadeStrength: {value:0},
  scatterMap: { value:null }, scatterBounds: { value:new T.Vector4(0,0,0,0) },
  bayMap: { value:null }, baySection: { value:0 },
  shelfMap: { value: null }, stoneContact: { value: null }, hasStoneContact: { value: false },
  cutaway: { value: false }, deepSection: { value: new T.Vector4(0,0,0,0) }, reedSection: { value: new T.Vector4() },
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
 #include <packing>
 uniform sampler2D sunDepth;
 uniform mat4 sunProjection;
 uniform float shadeStrength;
 float sunShade(vec3 surface){
  if (shadeStrength <= 0.) return 0.;
  vec3 q = (sunProjection * vec4(surface,1.)).xyz;
  float edge = max(abs(q.x-.5),abs(q.y-.5));
  if (edge >= .5 || q.z <= 0. || q.z >= 1.) return 0.;
  float sum = 0.;
  vec2 texel = 1./vec2(textureSize(sunDepth,0));
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
   float z = unpackRGBAToDepth(texture2D(sunDepth,q.xy+vec2(i,j)*texel));
   sum += step(z+.00024,q.z);
  }
  return shadeStrength * (1.-smoothstep(.41,.5,edge))*sum/9.;
 }
 #include <clipping_planes_pars_fragment>
 uniform float time, wind, sunStrength, ambientLight, precipitation, cutBoundary;
 uniform bool fineRainRipples, cutaway, reflectScene;
 uniform sampler2D bedMap, reflectionMap, shoreMap;
 uniform vec4 shoreBounds, wakePulses[8], hullFlow;
 uniform bool wakeActive;
 uniform vec2 bedSize;
 uniform mat4 reflectionMatrix;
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
 // Match the two triangles sampled by groundHeight, even at the graded bank.
 float bedHeight(vec2 p){
  vec2 grid = (p / bedSize + .5) * vec2(textureSize(bedMap,0) - 1);
  ivec2 cell = ivec2(floor(grid));
  vec2 f = fract(grid);
  float b = texelFetch(bedMap, cell + ivec2(1,0),0).r;
  float c = texelFetch(bedMap, cell + ivec2(0,1),0).r;
  if (f.x+f.y <= 1.) return texelFetch(bedMap,cell,0).r*(1.-f.x-f.y)+b*f.x+c*f.y;
  return texelFetch(bedMap,cell+ivec2(1),0).r*(f.x+f.y-1.)+b*(1.-f.y)+c*(1.-f.x);
 }
 vec3 surfaceColor(){
  vec2 p = world.xz;
  float depth = max(0.,world.y-bedHeight(p));
  float pixel = max(length(dFdx(p)),length(dFdy(p)));
  float detail = 1.-smoothstep(.09,.7,pixel);
  float swell = sin(p.x*.82+p.y*.41+time*1.2)*sin(p.x*.27-p.y*.67-time*.9);
  vec2 wave = vec2(sin(dot(p,vec2(3.1,1.7))+time*1.52+swell),
                   cos(dot(p,vec2(-1.6,4.8))-time*1.31+swell));
  wave += .54*sin(p.yx*vec2(9.2,7.1)+wave.yx*2.+time*1.65);
  float crest = sin(dot(p,vec2(6.2,1.7))+wave.x+time*1.7);
  float micro = (1.-smoothstep(.025,.21,pixel))*crest;
  wave += vec2(.82,-.5)*micro;
  vec2 slope = vNormal.xz + (.012+.018*wind) * detail * (wave + swell*.58);
  // Bend the reflection along the moving shoulders without changing buoyancy.
  vec2 relative = p-hullFlow.xy;
  if (abs(hullFlow.w)>.45 && dot(relative,relative)<12.) {
   vec2 forward = vec2(-cos(hullFlow.z),sin(hullFlow.z))*sign(hullFlow.w);
   vec2 across = vec2(-forward.y,forward.x);
   float along = (1.92-dot(relative,forward))/3.72;
   float side = dot(relative,across);
   float ridge = abs(side)-(.22+.80*sin(along*2.87)+.21*along);
   float envelope = smoothstep(-.04,.19,along)*(1.-smoothstep(.78,1.12,along));
   float force = smoothstep(.45,2.4,abs(hullFlow.w))*envelope*detail;
   slope += across*sign(side)*.14*force*sin(13.*ridge)*exp(-8.*ridge*ridge);
  }
  // Follow the bank (including the island) rather than a fixed wind axis.
  float wash = 0., trough = 0.;
  if (depth < 3.5 && detail > 0.) {
   vec2 uv = (p-shoreBounds.xy)/shoreBounds.zw;
   vec3 margin = texture2D(shoreMap,uv).rgb;
   float distanceIn = margin.r*16.;
   float near = (1.-smoothstep(2.,9.,distanceIn))*(1.-smoothstep(1.2,3.5,depth))*detail;
   vec2 texel = 1./vec2(textureSize(shoreMap,0));
   vec2 inland = vec2(texture2D(shoreMap,uv-vec2(texel.x,0.)).r-texture2D(shoreMap,uv+vec2(texel.x,0.)).r,
                      texture2D(shoreMap,uv-vec2(0.,texel.y)).r-texture2D(shoreMap,uv+vec2(0.,texel.y)).r);
   inland /= max(.04,length(inland));
   float energy = (.52+.36*wind)*(1.-.70*margin.b);
   float broken = sin(dot(p,vec2(1.3,.92))+.52*swell)*cos(p.y*1.8-.56*time);
   float phase = 3.1*distanceIn + 2.7*time + .75*sin(p.x*.92+p.y*.73) + .46*swell;
   float front = cos(phase + .42*broken);
   float ridge = pow(max(front,0.),10.);
   float flecks = smoothstep(-.76,.6,broken+.36*wave.y-.24*margin.g);
   float lap = 1.-smoothstep(.01,.09+.09*energy+.05*swell,depth);
   float arrival = 0.;
   if (wakeActive && near > 0.) {
    for (int i=0;i<8;i++) {
     vec4 pulse = wakePulses[i];
     float age = time-pulse.z;
     float delta = length(p-pulse.xy)-1.55*age;
     arrival = max(arrival,pulse.w*(1.-smoothstep(.06,.48,abs(delta)))*(1.-smoothstep(2.,5.,age)));
    }
   }
   slope += inland*near*(energy*(.065*sin(phase)+.035*ridge)+.11*arrival);
   wash = near*(energy*(ridge*(.24+.76*flecks)+lap*(.27+.55*front+.22*broken))+
                arrival*(.52+.64*lap)*(.45+.55*flecks));
   trough = near*energy*(1.-front)*.055;
  }
  vec3 normal = normalize(vec3(slope.x,1.,slope.y));
  vec3 view = normalize(cameraPosition-world);
  float fresnel = pow(1.-clamp(dot(normal,view),0.,1.),3.);
  vec3 shoal = mix(vec3(.26,.31,.17),vec3(.036,.18,.156),smoothstep(0.,1.65,depth));
  vec3 color = mix(shoal,vec3(.009,.057,.085),smoothstep(1.,10.,depth));
  color *= ambientLight * (1.+detail*(.07*wave.x+.055*swell));
  vec3 reflected = sky * vec3(.48,.67,.78);
  if (reflectScene){
   vec4 projected = reflectionMatrix * vec4(world.x,${waterLevel},world.z,1.);
   vec2 uv = .5 + .5*projected.xy/projected.w;
   vec2 shake = slope * vec2(.12,.36);
   vec3 mirror = texture2D(reflectionMap,clamp(uv+shake,.002,.998)).rgb;
   float edge = min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
   reflected = mix(reflected,mirror*vec3(.56,.74,.85),smoothstep(.0,.055,edge));
  }
  float strength = (.26+.54*fresnel)*smoothstep(0.,.45,depth);
  color = mix(color,reflected,cutaway ? .31*strength : strength);
  float shine = pow(max(dot(reflect(-sun,normal),view),0.),360.);
  color += sunColor * shine * sunStrength * .38;
  color += vec3(.027,.034,.031)*ambientLight*pow(max(0.,micro),5.)*(.55+.28*wave.y)*smoothstep(.06,.75,depth);
  // Sand and scattered pebbles fade beneath the ripples at wading depth.
  if (depth < 1.7 && detail > 0.) {
   vec2 edge = p + slope * depth * 1.5;
   vec2 gravel = edge * 3.6 + .16*wave;
   vec2 seed = rainHash(floor(gravel));
   vec2 offset = fract(gravel) - .3 - .4*seed;
   float stone = 1.-smoothstep(.08,.23,length(offset*vec2(.87,1.32)));
   float sand = rainHash(floor(edge*26.)).x;
   vec3 bed = mix(vec3(.29,.23,.135),vec3(.115,.116,.081),stone*seed.x);
   bed *= .87+.26*sand;
   color = mix(color,bed*ambientLight,(1.-smoothstep(0.,1.7,depth))*detail*.57);
  }
  color = color*(1.-trough) + vec3(.28,.35,.32)*ambientLight*max(0.,wash);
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
  return color * (1.-.46*sunShade(world));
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
