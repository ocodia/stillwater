import { MathUtils } from '../assets/vendor/three.module.js';

export const bay = {x:-165.8, z:-376, span:48};
export function bayWeight(x,z,outer = 24) {
 return 1 - MathUtils.smoothstep(Math.hypot(x-bay.x,z-bay.z),13,outer);
}

// The material and camera share the falloff around the bothy shelf.
export function reedbankWeight(x, z) {
 return 1 - MathUtils.smoothstep(Math.hypot(x - 258, z - 64), 10, 22);
}

// The cutaway camera is in air. Only the distance travelled beyond the
// section plane contributes to underwater haze.
export function shadeReedbank(shader, water) {
 shader.uniforms.baySection = water.uniforms.baySection;
 shader.uniforms.baySun = water.uniforms.sun;
 shader.uniforms.deepSection = water.uniforms.deepSection;
 shader.uniforms.reedSection = water.uniforms.reedSection;
 shader.uniforms.reedDaylight = water.uniforms.ambientLight;
 shader.vertexShader = 'varying vec3 reedWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', `
  #include <project_vertex>
  vec4 reedPoint = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
   reedPoint = instanceMatrix * reedPoint;
  #endif
  reedWorld = (modelMatrix * reedPoint).xyz;
 `);
 shader.fragmentShader = `
  varying vec3 reedWorld;
  uniform vec4 reedSection, deepSection;
  uniform float reedDaylight, baySection;
  uniform vec3 baySun;
 ` + shader.fragmentShader.replace('#include <fog_fragment>', `
  // Air fog on the distant bank must not draw its silhouette through
  // the water column. Fish follow still uses the normal submerged fog.
  if (reedSection.w <= 0. || reedWorld.y >= .04) {
   #include <fog_fragment>
  }
 `).replace('#include <opaque_fragment>', `
  // Blend two fully shaded columns. Partially applying each haze in
  // sequence would expose distant terrain in the transition zone.
  vec3 clearLight = outgoingLight;
  if (reedSection.w > 0. && deepSection.w < 1. && reedWorld.y < .04) {
   float travel = max(0., dot(reedWorld.xz, reedSection.xy) - reedSection.z);
   float haze = smoothstep(1.75, 13., travel);
   float pathLength = max(.01, dot(reedWorld.xz-cameraPosition.xz, reedSection.xy));
   float depth = (cameraPosition.y-reedWorld.y) * (1.-travel/pathLength) - cameraPosition.y;
   vec3 teal = mix(vec3(.022,.119,.11),vec3(.015,.069,.076),smoothstep(.2,5.,depth));
   if (baySection > 0.) {
    float evening = (1.-smoothstep(.0,.57,baySun.y))*smoothstep(-.15,.12,baySun.y);
    float upper = 1.-smoothstep(.0,5.4,depth);
    vec3 green = mix(vec3(.028,.044,.026),vec3(.051,.105,.066),upper);
    green += vec3(.018,.012,.002)*evening*upper;
    // Warm, broken shafts fade out above the silt.
    float side = dot(reedWorld.xz-cameraPosition.xz,vec2(-reedSection.y,reedSection.x))/pathLength;
    float shaft = sin(side*16.+.19*depth)+.48*sin(side*31.+depth*.44);
    green *= 1.+.041*shaft*upper;
    teal = mix(teal,green,baySection);
    haze = mix(haze,smoothstep(2.2,12.4,travel),baySection);
    outgoingLight *= mix(vec3(1.),vec3(1.,1.06,.88)*(.71+.6*upper),baySection);
   }
   outgoingLight = mix(outgoingLight, teal * (.22 + .85 * reedDaylight), haze * reedSection.w);
  }
  // Project the bed onto the vertical plane through the tackle. Far
  // slopes fade into the same water colour at the same apparent depth.
  if (deepSection.w > 0. && reedWorld.y < 0.) {
   float back = dot(reedWorld.xz, reedSection.xy) - deepSection.z;
   float across = length(reedWorld.xz - deepSection.xy);
   float path = max(.1,dot(reedWorld.xz-cameraPosition.xz,reedSection.xy));
   float depth = (cameraPosition.y-reedWorld.y)*(1.-back/path)-cameraPosition.y;
   vec3 column = mix(vec3(.045,.13,.144),vec3(.021,.054,.075),smoothstep(-3.,18.,depth));
   float pool = 1.-smoothstep(1.,29.,across);
   vec3 bedLight = clearLight*vec3(.57,.73,.84)*(.39+.83*pool);
   float haze = smoothstep(-3.,8.5,back);
   vec3 scatter = column*(.24+.80*reedDaylight);
   outgoingLight = mix(outgoingLight,mix(bedLight,scatter,.26+.74*haze),deepSection.w);
  }
  #include <opaque_fragment>
 `);
}
