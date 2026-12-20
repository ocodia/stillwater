import {
 BackSide, Color, DirectionalLight, FogExp2, HemisphereLight, Mesh, ShaderMaterial, SphereGeometry, Vector3,
} from '../assets/vendor/three.module.js';

export function createAtmosphere(scene, water) {
 const fog = new FogExp2(0, .0011);
 scene.fog = fog;
 const sun = new DirectionalLight();
 const hemisphere = new HemisphereLight(0xffffff, '#65715b');
 const uniforms = {
  top: { value: new Color() }, horizon: { value: new Color() },
  sunDirection: { value: new Vector3() }, sunColor: { value: new Color() },
  glowStrength: { value: 0 }, discStrength: { value: 0 },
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
   void main(){
    vec3 d = normalize(direction);
    vec3 color = mix(horizon, top, pow(max(d.y, 0.), .55));
    float sunAngle = dot(d, sunDirection);
    float glow = pow(max(sunAngle, 0.), 16.) * glowStrength;
    float disc = smoothstep(.9987, .9995, sunAngle) * discStrength;
    color += sunColor * (.45 * glow + disc);
    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
 }));
 scene.add(sky, sun, hemisphere);

 return {
  update(state, cameraPosition) {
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
  },
 };
}
