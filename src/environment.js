import { Color, MathUtils, Vector3 } from '../assets/vendor/three.module.js';
import { createWeather } from './weather.js';

const { euclideanModulo, lerp, smoothstep } = MathUtils;
const minutesPerDay = 24 * 60;
const secondsPerDay = 48 * 60;
const solarInclination = Math.PI * 50 / 180;

const palettes = {
 night: {
  skyTop: new Color('#1c3050'), horizon: new Color('#475c78'), fog: new Color('#354b61'),
  ambient: new Color('#b0c9f7'),
 },
 dawn: {
  skyTop: new Color('#646e9d'), horizon: new Color('#ffb272'), fog: new Color('#b4a8af'),
  ambient: new Color('#c5cbe2'),
 },
 dusk: {
  skyTop: new Color('#70718e'), horizon: new Color('#ff9756'), fog: new Color('#c4a88f'),
  ambient: new Color('#e2c8bb'),
 },
 day: {
  skyTop: new Color('#508bc0'), horizon: new Color('#c4dfea'), fog: new Color('#abc7dc'),
  ambient: new Color('#e0f0ee'),
 },
};
const warmSun = new Color('#ffab62');
const highSun = new Color('#ffeac0');
const cloudTint = new Color('#a6b5c9');
const nightCloudTint = new Color('#344359');
const colorChannels = ['skyTop', 'horizon', 'fog', 'ambient'];

export function createEnvironment() {
 let minute = 8 * 60;
 let timeRate = 1;
 const weather = createWeather();
 const state = {
  skyTop: new Color(), horizon: new Color(), fog: new Color(), ambient: new Color(),
  sunColor: new Color(), sunDirection: new Vector3(),
  ambientStrength: 0, sunStrength: 0, sunGlow: 0, sunDisc: 0, waterLight: 0, fogDensity: 0,
  weather: null,
 };
 const twilightColor = new Color();
 const overcastColor = new Color();

 function setMinute(value) {
  minute = euclideanModulo(value, minutesPerDay);
 }

 function update(seconds) {
  setMinute(minute + seconds * timeRate * minutesPerDay / secondsPerDay);
  state.weather = weather.update(seconds);
  const { cloudCover, precipitation, visibility } = state.weather;
  const dayAngle = (minute / minutesPerDay - .25) * Math.PI * 2;
  const arc = Math.sin(dayAngle);
  const elevation = arc * Math.sin(solarInclination);
  state.sunDirection.set(-Math.cos(dayAngle), elevation, arc * Math.cos(solarInclination));

  const twilight = smoothstep(elevation, -.33, -.04);
  const daylight = smoothstep(elevation, -.04, .5);
  const evening = .5 - .5 * Math.cos(dayAngle);
  overcastColor.copy(nightCloudTint).lerp(cloudTint, twilight).multiplyScalar(1 - .24 * precipitation);
  for (const channel of colorChannels) {
   const color = state[channel].copy(palettes.night[channel]);
   twilightColor.copy(palettes.dawn[channel]).lerp(palettes.dusk[channel], evening);
   color.lerp(twilightColor, twilight).lerp(palettes.day[channel], daylight);
   color.lerp(overcastColor, .56 * cloudCover);
  }
  const directLight = smoothstep(elevation, 0, .42);
  state.sunColor.copy(warmSun).lerp(highSun, daylight).lerp(overcastColor, .6 * cloudCover);
  state.sunStrength = directLight * lerp(2.65, .45, cloudCover);
  state.sunGlow = twilight * lerp(1, .12, cloudCover);
  state.sunDisc = smoothstep(elevation, -.035, .055) * (1 - cloudCover) ** 2;
  state.ambientStrength = (1.04 + .28 * twilight + lerp(.44, .47, cloudCover) * daylight) * (1 - .18 * precipitation);
  state.waterLight = (.13 + .34 * twilight + lerp(.53, .31, cloudCover) * daylight) * (1 - .18 * precipitation);
  state.fogDensity = lerp(.00096, .0027, 1 - visibility);
  return state;
 }

 return {
  get minute() { return Math.floor(minute); },
  get automaticWeather() { return weather.automaticCondition; },
  setMinute,
  setTimeRate(rate) {
   if (Number.isFinite(rate) && rate >= 0) timeRate = rate;
  },
  setWeatherOverride: weather.setOverride,
  update,
 };
}
