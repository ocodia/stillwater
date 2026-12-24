import {
 BackSide, Color, DirectionalLight, FogExp2, HemisphereLight, PointLight, MathUtils, Mesh, ShaderMaterial, SphereGeometry, Vector2, Vector3,
} from '../assets/vendor/three.module.js';
import { createRain } from './rain.js';

const prevailingWind = new Vector2(1.5, .46);

export function createAtmosphere(scene, water, hut) {
 const fog = new FogExp2(0, .0011);
 scene.fog = fog;
 const background = scene.background;
 const shallowWater = new Color('#376469'), deepWater = new Color('#204751');
 const weedWater = new Color('#465c39');
 const underwaterLight = new Color('#9fc8c5');
 const sun = new DirectionalLight();
 const hemisphere = new HemisphereLight(0xffffff, '#858272');
 const lantern = new PointLight('#ffb264',0,9,2);
 const lanternPeak=5.4;
 if (hut) {
  lantern.position.copy(hut).add(new Vector3(-4.1,1.85,-1.7));
  scene.add(lantern);
 }
 const shadow = sun.shadow;
 Object.assign(shadow.camera,{left:-39,right:39,bottom:-39,top:39,near:.5,far:220});
 shadow.camera.updateProjectionMatrix();
 shadow.mapSize.set(2048,2048);
 shadow.bias = -.00016;
 shadow.normalBias = .033;
 let eco = false;
 scene.add(sun.target);
 water.uniforms.sunProjection.value = shadow.matrix;
 water.mesh.onBeforeRender = () => {
  water.uniforms.sunDepth.value = shadow.map?.texture ?? null;
  water.uniforms.shadeStrength.value = sun.castShadow ? shadow.intensity : 0;
 };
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
    float haze = exp(-abs(d.y)*9.);
    color = mix(color,horizon,haze*.42);
    float sunAngle = dot(d, sunDirection);
    float glow = pow(max(sunAngle, 0.), 16.) * glowStrength;
    float disc = smoothstep(.9987, .9995, sunAngle) * discStrength;
    color += sunColor * (.45 * glow + disc);
    color += sunColor * glowStrength * haze * .32 * pow(max(0.,sunAngle),4.);
    if (d.y > .035){
     vec2 plane = d.xz / (d.y + .22);
     vec2 low = plane * 3.8 - cloudDrift;
     vec2 high = plane * 5.4 - cloudDrift * .55 + vec2(17., 29.);
     float density = .68 * cloudNoise(low) + .23 * cloudNoise(low * 2.15) + .09 * cloudNoise(low * 4.1);
     float veil = .72 * cloudNoise(high) + .28 * cloudNoise(high * 2.32);
     float threshold = mix(.64, .29, cloudCover);
     float lowMask = smoothstep(threshold - .07, threshold + .1, density);
     float highMask = smoothstep(threshold - .03, threshold + .16, veil);
     float cloudFade = smoothstep(.035, .23, d.y) * mix(.62,1.,smoothstep(0., .3, cloudCover));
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
  get lampGlow() { return lantern.intensity/lanternPeak; },
  get shadowsActive() { return sun.castShadow; },
  setQuality(quality) {
   eco = quality === 'Eco';
   rain.setQuality(quality);
   water.uniforms.fineRainRipples.value = quality !== 'Eco';
  },
  update(state, cameraPosition, dt = 0, cutaway = false, submerged = false, focus = cameraPosition, overview = false) {
   const { cloudCover, precipitation, wind: windStrength } = state.weather;
   wind.copy(prevailingWind).multiplyScalar(windStrength);
   uniforms.cloudCover.value = cloudCover;
   uniforms.precipitation.value = precipitation;
   uniforms.cloudDrift.value.addScaledVector(wind, dt * .014);
   rain.update(submerged ? 0 : precipitation, state.ambientStrength, wind, cameraPosition.y, water.uniforms.time.value, dt, cutaway);
   sky.position.copy(cameraPosition);
   uniforms.top.value.copy(state.skyTop);
   uniforms.horizon.value.copy(state.horizon);
   uniforms.sunDirection.value.copy(state.sunDirection);
   uniforms.sunColor.value.copy(state.sunColor);
   uniforms.glowStrength.value = state.sunGlow;
   uniforms.discStrength.value = state.sunDisc;
   fog.color.copy(state.fog);
   fog.density = state.fogDensity;
   const daylight = MathUtils.smoothstep(state.sunDirection.y, .015, .23);
   lantern.intensity = lanternPeak*(1-daylight);
   sun.target.position.copy(focus);
   sun.position.copy(focus).addScaledVector(state.sunDirection,110);
   shadow.radius = 2.1 + cloudCover*1.3;
   shadow.intensity = daylight * (.86 - .66*cloudCover);
   sun.castShadow = !eco && !overview && !submerged && !cutaway && shadow.intensity > .005;
   sun.color.copy(state.sunColor);
   sun.intensity = state.sunStrength;
   hemisphere.color.copy(state.ambient);
   hemisphere.groundColor.copy(state.ambient).multiplyScalar(.31+.08*daylight);
   hemisphere.intensity = state.ambientStrength;
   sky.visible = !submerged;
   scene.background = submerged ? fog.color : background;
   if (submerged) {
    const depth = MathUtils.smoothstep(-cameraPosition.y, 2, 26);
    const mud = water.bedField?.sample(cameraPosition.x,cameraPosition.z).mud ?? 0;
    fog.color.copy(shallowWater).lerp(weedWater,mud).lerp(deepWater, depth).multiplyScalar(.32 + .68 * state.waterLight);
    fog.density = .045 + .047 * (1 - state.weather.visibility) + .024 * depth;
    sun.intensity *= .46 - .25 * depth;
    hemisphere.color.lerp(underwaterLight, .43);
    hemisphere.intensity *= .94 - .19 * depth;
   }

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
