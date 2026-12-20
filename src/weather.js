import { MathUtils } from '../assets/vendor/three.module.js';
import { random } from './random.js';

const { lerp, smoothstep } = MathUtils;
const presets = {
 Clear:    { cloudCover: 0,   wind: .65, precipitation: 0,   visibility: 1 },
 Cloudy:   { cloudCover: .5,  wind: 1.1, precipitation: 0,   visibility: .94 },
 Overcast: { cloudCover: .9,  wind: 1.9, precipitation: 0,   visibility: .82 },
 Mist:     { cloudCover: .55, wind: .4,  precipitation: 0,   visibility: .28 },
 Drizzle:  { cloudCover: .93, wind: 1.4, precipitation: .3,  visibility: .65 },
 Rain:     { cloudCover: 1,   wind: 2.6, precipitation: .85, visibility: .46 },
};

const nextConditions = {
 Clear: ['Cloudy', 'Mist'],
 Cloudy: ['Clear', 'Overcast', 'Mist'],
 Overcast: ['Cloudy', 'Drizzle', 'Rain'],
 Mist: ['Clear', 'Cloudy', 'Drizzle'],
 Drizzle: ['Overcast', 'Rain', 'Mist'],
 Rain: ['Drizzle', 'Overcast'],
};
const overrideDuration = 8;

function blend(from, to, amount, result) {
 result.cloudCover = lerp(from.cloudCover, to.cloudCover, amount);
 result.wind = lerp(from.wind, to.wind, amount);
 result.precipitation = lerp(from.precipitation, to.precipitation, amount);
 result.visibility = lerp(from.visibility, to.visibility, amount);
}

export function createWeather(seed = 42) {
 const rng = random(seed);
 let from, to = 'Clear', hold, duration;
 let age = 0, automaticCondition = 'Clear';
 let override = 'Auto', overrideAge = overrideDuration;
 const automatic = { ...presets.Clear };
 const current = { ...automatic };
 const overrideStart = { ...current };

 function planTransition() {
  from = to;
  const options = nextConditions[from];
  to = options[Math.floor(rng() * options.length)];
  hold = lerp(20, 40, rng());
  duration = lerp(20, 30, rng());
 }
 planTransition();

 function setOverride(condition) {
  if (condition === override || (condition !== 'Auto' && !Object.hasOwn(presets, condition))) return;
  Object.assign(overrideStart, current);
  override = condition;
  overrideAge = 0;
 }

 function update(seconds) {
  age += seconds;
  while (age >= hold + duration) {
   age -= hold + duration;
   planTransition();
  }
  const progress = smoothstep(age, hold, hold + duration);
  blend(presets[from], presets[to], progress, automatic);
  automaticCondition = progress < .5 ? from : to;

  // The automatic forecast keeps advancing underneath the manual setting.
  // Always rebase an override on the conditions the player has already seen.
  overrideAge += seconds;
  const target = override === 'Auto' ? automatic : presets[override];
  blend(overrideStart, target, smoothstep(overrideAge, 0, overrideDuration), current);
  return current;
 }

 return {
  get automaticCondition() { return automaticCondition; },
  setOverride,
  update,
 };
}
