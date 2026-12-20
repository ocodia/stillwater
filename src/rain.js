import {
 BufferAttribute, BufferGeometry, Color, LineSegments, MathUtils, ShaderMaterial, Vector2,
} from '../assets/vendor/three.module.js';
import { random } from './random.js';

const streakLimits = { Auto: 1550, Eco: 750, High: 2250 };

export function createRain(scene) {
 const geometry = new BufferGeometry();
 const positions = new Float32Array(streakLimits.High * 2 * 3);
 const tips = new Float32Array(streakLimits.High * 2);
 const rng = random(713);
 for (let i = 0; i < streakLimits.High; i++) {
  const x = rng(), y = rng(), z = rng();
  positions.set([x, y, z, x, y, z], i * 6);
  tips[i * 2 + 1] = 1;
 }
 geometry.setAttribute('position', new BufferAttribute(positions, 3));
 geometry.setAttribute('tip', new BufferAttribute(tips, 1));
 geometry.setDrawRange(0, 0);
 const uniforms = {
  time: { value: 0 }, wind: { value: new Vector2() }, drift: { value: new Vector2() },
  opacity: { value: 0 }, tint: { value: new Color('#dcebf3') }, cutaway: { value: false },
 };
 const streaks = new LineSegments(geometry, new ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  vertexShader: `
   attribute float tip;
   uniform float time, opacity;
   uniform vec2 wind, drift;
   uniform bool cutaway;
   varying float alpha;
   void main(){
    vec3 volume = vec3(44., 22., 44.);
    float fallSpeed = mix(9., 15., position.z);
    vec3 motion = vec3(drift.x, -time * fallSpeed, drift.y);
    vec3 local = mod(position * volume + motion - cameraPosition, volume) - volume * .5;
    vec3 edge = abs(local) / (volume * .5);
    float fade = 1. - smoothstep(.66, 1., max(edge.x, max(edge.y, edge.z)));
    fade *= smoothstep(1.2, 3.3, length(local));
    vec3 velocity = vec3(wind.x, -fallSpeed, wind.y);
    vec3 point = cameraPosition + local - velocity * tip * mix(.034, .075, position.x);
    if (cutaway) fade *= step(.20, point.y);
    alpha = opacity * fade * mix(1., .14, tip);
    gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
   }
  `,
  fragmentShader: `
   uniform vec3 tint;
   varying float alpha;
   void main(){
    gl_FragColor = vec4(tint, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
 }));
 streaks.name = 'Rain streaks';
 streaks.frustumCulled = false;
 streaks.visible = false;
 scene.add(streaks);
 let streakLimit = streakLimits.Auto;

 return {
  setQuality(quality) { streakLimit = streakLimits[quality]; },
  update(precipitation, ambientStrength, wind, cameraHeight, time, dt, cutaway = false) {
   uniforms.cutaway.value = cutaway;
   uniforms.wind.value.copy(wind);
   uniforms.drift.value.addScaledVector(wind, dt);
   uniforms.time.value = time;
   const nearGround = 1 - MathUtils.smoothstep(cameraHeight, 28, 72);
   const light = MathUtils.clamp(ambientStrength / 1.6, .55, 1);
   const intensity = MathUtils.smoothstep(precipitation, 0, .22);
   uniforms.opacity.value = (.22 + .29 * precipitation) * light * nearGround * intensity;
   const count = Math.ceil(streakLimit * precipitation);
   streaks.visible = count > 0 && nearGround > 0;
   geometry.setDrawRange(0, streaks.visible ? count * 2 : 0);
  },
 };
}
