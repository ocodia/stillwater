import { depthTicks } from './underwater.js';

export function connectDepthScale(scale, surveyLine, cutaway) {
 const spine = scale.firstElementChild;
 const ticks = Array.from({ length: 10 }, () => {
  const tick = document.createElement('span');
  tick.className = 'depth-tick';
  scale.append(tick);
  return tick;
 });

 return visible => {
  if (scale.hidden === visible) scale.hidden = !visible;
  surveyLine.hidden = !visible || !cutaway.isSurvey;
  if (!visible) return;
  const height = window.innerHeight;
  const visibleHeight = scale.clientHeight;
  const top = cutaway.scaleTop * height;
  const bottom = cutaway.scaleBottom * height;
  const pixelsPerMetre = (bottom - top) / cutaway.depth;
  const values = depthTicks(cutaway.depth, pixelsPerMetre);
  const start = Math.max(0, top);
  const end = Math.min(visibleHeight, bottom);
  if (!surveyLine.hidden) {
   surveyLine.style.left = `${cutaway.scaleX * 100}%`;
   surveyLine.style.top = `${start}px`;
   surveyLine.style.height = `${Math.max(0, end - start)}px`;
  }
  spine.style.transform = `translateY(${start}px)`;
  spine.style.height = `${Math.max(0, end - start)}px`;
  for (const [i, tick] of ticks.entries()) {
   const value = values[i];
   const y = top + value * pixelsPerMetre;
   tick.hidden = value === undefined || y < 12 || y > visibleHeight - 12;
   if (tick.hidden) continue;
   tick.style.transform = `translateY(${y}px)`;
   const label = (i === values.length - 1 ? value.toFixed(1) : Number(value.toFixed(2))) + ' m';
   if (tick.textContent !== label) tick.textContent = label;
  }
 };
}
