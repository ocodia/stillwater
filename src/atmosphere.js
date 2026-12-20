import {
 BackSide, Color, DirectionalLight, FogExp2, HemisphereLight, Mesh, ShaderMaterial, SphereGeometry, Vector2, Vector3,
} from '../assets/vendor/three.module.js';
import { createRain } from './rain.js';

const prevailingWind = new Vector2(1.5, .46);

export function createAtmosphere(scene, water) {
 const fog = new FogExp2(0, .0011);
 scene.fog = fog;
 const sun = new DirectionalLight();
 const hemisphere = new HemisphereLight(0xffffff, '#65715b');
 const wind = new Vector2();
 const uniforms = {
  top: { value: new Color() }, horizon: { value: new Color() },
  sunDirection: { value: new Vector3() }, sunColor: { value: new Color() },
  glowStrength: { value: 0 }, discStrength: { value: 0 },
  cloudCover: { value: 0 }, precipitation: { value: 0 }, cloudDrift: { value: new Vector2() },
 };
 const sky = new Mesh(new SphereGeometry(2300, 32, 16), new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms,
  vertexShader: `
   varying vec3 direction;
   void main(){
    direction = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
   }
  `,
  fragmentShader: `
   varying vec3 direction;
   uniform vec3 top, horizon, sunDirection, sunColor;
   uniform float glowStrength, discStrength;
   uniform float cloudCover, precipitation;
   uniform vec2 cloudDrift;
   float cloudHash(vec2 p){
    vec2 h = fract(p * vec2(.1031, .1030));
    h += dot(h, h.yx + 33.33);
    return fract(h.x * h.y);
   }
   float cloudNoise(vec2 p){
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(cloudHash(cell), cloudHash(cell + vec2(1., 0.)), f.x),
      mix(cloudHash(cell + vec2(0., 1.)), cloudHash(cell + vec2(1., 1.)), f.x), f.y);
   }
   void main(){
    vec3 d = normalize(direction);
    vec3 color = mix(horizon, top, pow(max(d.y, 0.), .55));
    float sunAngle = dot(d, sunDirection);
    float glow = pow(max(sunAngle, 0.), 16.) * glowStrength;
    float disc = smoothstep(.9987, .9995, sunAngle) * discStrength;
    color += sunColor * (.45 * glow + disc);
    if (cloudCover > 0. && d.y > .08){
     vec2 plane = d.xz / (d.y + .22);
     vec2 low = plane * 3.8 - cloudDrift;
     vec2 high = plane * 5.4 - cloudDrift * .55 + vec2(17., 29.);
     float density = .68 * cloudNoise(low) + .23 * cloudNoise(low * 2.15) + .09 * cloudNoise(low * 4.1);
     float veil = .72 * cloudNoise(high) + .28 * cloudNoise(high * 2.32);
     float threshold = mix(.85, .29, cloudCover);
     float lowMask = smoothstep(threshold - .07, threshold + .1, density);
     float highMask = smoothstep(threshold - .03, threshold + .16, veil);
     float cloudFade = smoothstep(.08, .33, d.y) * smoothstep(0., .14, cloudCover);
     vec3 cloudLight = mix(top, horizon, .88) * mix(1.24, .87, precipitation);
     vec3 cloudShade = mix(top, horizon, .53) * mix(.95, .61, precipitation);
     color = mix(color, cloudLight, highMask * cloudFade * .32);
     color = mix(color, mix(cloudLight, cloudShade, density), lowMask * cloudFade * .88);
    }
    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
 }));
 sky.name = 'Loch sky';
 scene.add(sky, sun, hemisphere);
 const rain = createRain(scene);

 return {
  setQuality(quality) {
   rain.setQuality(quality);
   water.uniforms.fineRainRipples.value = quality !== 'Eco';
  },
  update(state, cameraPosition, dt = 0, cutaway = false) {
   const { cloudCover, precipitation, wind: windStrength } = state.weather;
   wind.copy(prevailingWind).multiplyScalar(windStrength);
   uniforms.cloudCover.value = cloudCover;
   uniforms.precipitation.value = precipitation;
   uniforms.cloudDrift.value.addScaledVector(wind, dt * .014);
   rain.update(precipitation, state.ambientStrength, wind, cameraPosition.y, water.uniforms.time.value, dt, cutaway);
   sky.position.copy(cameraPosition);
   uniforms.top.value.copy(state.skyTop);
   uniforms.horizon.value.copy(state.horizon);
   uniforms.sunDirection.value.copy(state.sunDirection);
   uniforms.sunColor.value.copy(state.sunColor);
   uniforms.glowStrength.value = state.sunGlow;
   uniforms.discStrength.value = state.sunDisc;
   fog.color.copy(state.fog);
   fog.density = state.fogDensity;
   sun.position.copy(state.sunDirection);
   sun.color.copy(state.sunColor);
   sun.intensity = state.sunStrength;
   hemisphere.color.copy(state.ambient);
   hemisphere.intensity = state.ambientStrength;

   water.uniforms.sky.value.copy(state.horizon).lerp(state.skyTop, .2);
   water.uniforms.sun.value.copy(state.sunDirection);
   water.uniforms.sunColor.value.copy(state.sunColor);
   water.uniforms.sunStrength.value = state.sunStrength;
   water.uniforms.ambientLight.value = state.waterLight;
   water.uniforms.precipitation.value = precipitation;
   water.uniforms.cutaway.value = cutaway;
  },
 };
}
