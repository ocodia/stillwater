import { Color, MathUtils, Vector3 } from '../assets/vendor/three.module.js';

const { euclideanModulo, lerp, smoothstep } = MathUtils;
const minutesPerDay = 24 * 60;
const secondsPerDay = 48 * 60;
const solarInclination = Math.PI * 50 / 180;

const palettes = {
 night: {
  skyTop: new Color('#111d35'), horizon: new Color('#344961'), fog: new Color('#354b61'),
  ambient: new Color('#9db4dd'),
 },
 dawn: {
  skyTop: new Color('#646e9d'), horizon: new Color('#dfac9c'), fog: new Color('#b4a8af'),
  ambient: new Color('#c5cbe2'),
 },
 dusk: {
  skyTop: new Color('#70718e'), horizon: new Color('#edaa76'), fog: new Color('#c4a88f'),
  ambient: new Color('#e2c8bb'),
 },
 day: {
  skyTop: new Color('#679eb3'), horizon: new Color('#e0e5d9'), fog: new Color('#b9d7d4'),
  ambient: new Color('#e0f0ee'),
 },
};
const warmSun = new Color('#ffab62');
const highSun = new Color('#fff0c8');
const cloudTint = new Color('#a6b5c9');
const colorChannels = ['skyTop', 'horizon', 'fog', 'ambient'];

export function createEnvironment() {
 let minute = 8 * 60;
 let overcast = false;
 const state = {
  skyTop: new Color(), horizon: new Color(), fog: new Color(), ambient: new Color(),
  sunColor: new Color(), sunDirection: new Vector3(),
  ambientStrength: 0, sunStrength: 0, sunGlow: 0, sunDisc: 0, waterLight: 0, wind: 0,
 };
 const twilightColor = new Color();

 function setMinute(value) {
  minute = euclideanModulo(value, minutesPerDay);
 }

 function update(seconds) {
  setMinute(minute + seconds * minutesPerDay / secondsPerDay);
  const dayAngle = (minute / minutesPerDay - .25) * Math.PI * 2;
  const arc = Math.sin(dayAngle);
  const elevation = arc * Math.sin(solarInclination);
  state.sunDirection.set(-Math.cos(dayAngle), elevation, arc * Math.cos(solarInclination));

  const twilight = smoothstep(elevation, -.33, -.04);
  const daylight = smoothstep(elevation, -.04, .5);
  const evening = .5 - .5 * Math.cos(dayAngle);
  for (const channel of colorChannels) {
   const color = state[channel].copy(palettes.night[channel]);
   twilightColor.copy(palettes.dawn[channel]).lerp(palettes.dusk[channel], evening);
   color.lerp(twilightColor, twilight).lerp(palettes.day[channel], daylight);
   if (overcast) color.lerp(cloudTint, .34 * twilight);
  }
  const directLight = smoothstep(elevation, 0, .42);
  state.sunColor.copy(warmSun).lerp(highSun, daylight);
  if (overcast) state.sunColor.lerp(cloudTint, .6);
  state.sunStrength = directLight * (overcast ? .8 : 2.35);
  state.sunGlow = twilight * (overcast ? .2 : 1);
  state.sunDisc = smoothstep(elevation, -.035, .055) * (overcast ? .2 : 1);
  state.ambientStrength = .62 + .4 * twilight + (overcast ? .65 : .98) * daylight;
  state.waterLight = .13 + .34 * twilight + (overcast ? .34 : .53) * daylight;
  state.wind = overcast ? 1.9 : .65;
  return state;
 }

 return {
  get minute() { return Math.floor(minute); },
  setMinute,
  toggleOvercast() { overcast = !overcast; return overcast; },
  update,
 };
}
