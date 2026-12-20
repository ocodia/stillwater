import { MathUtils } from '../assets/vendor/three.module.js';
import { random } from './random.js';

const { clamp, lerp } = MathUtils;
const tau = 2 * Math.PI;
const voiceLimit = 8;

function burst(time, attack, decay) {
 return time > 0 ? (1 - Math.exp(-time / attack)) * Math.exp(-time / decay) : 0;
}

function tone(cycles) {
 return Math.sin(tau * cycles);
}

function texture(context, rng, seconds, lowHz, highHz, shape) {
 const rate = context.sampleRate;
 const length = Math.ceil(rate * seconds);
 const buffer = context.createBuffer(1, length, rate);
 const samples = buffer.getChannelData(0);
 const lowRate = 1 - Math.exp(-tau * lowHz / rate);
 const highRate = 1 - Math.exp(-tau * highHz / rate);
 let low = 0, high = 0;
 for (let i = 0; i < length; i++) {
  const noise = 2 * rng() - 1;
  low += lowRate * (noise - low);
  high += highRate * (noise - high);
  const time = i / rate;
  samples[i] = shape(time, high - low) * Math.min(1, (seconds - time) / .018);
 }
 return buffer;
}

export function createGameplayAudio(context, destination, camera) {
 const rng = random(7291);
 const cues = {
  woodStep: texture(context, rng, .16, 150, 2600, (t, noise) =>
   .44 * tone(172 * t - 170 * t * t) * burst(t, .002, .033) +
   .22 * tone(409 * t) * burst(t, .001, .014) + .41 * noise * burst(t, .002, .029)),
  bankStep: texture(context, rng, .21, 190, 3600, (t, noise) =>
   .37 * tone(95 * t - 76 * t * t) * burst(t, .004, .031) +
   .68 * noise * (burst(t, .006, .033) + .45 * burst(t - .043, .009, .028))),
  row: texture(context, rng, .43, 225, 2700, (t, noise) =>
   .20 * tone(115 * t - 65 * t * t) * burst(t, .006, .057) +
   .84 * noise * (.63 * burst(t, .008, .039) + .61 * burst(t - .055, .046, .09))),
  cast: texture(context, rng, .27, 750, 4700, (t, noise) =>
   .88 * noise * (burst(t, .039, .046) + .50 * burst(t - .088, .002, .019)) +
   .10 * tone(360 * t + 760 * t * t) * burst(t, .028, .043)),
  splash: texture(context, rng, .32, 410, 3800, (t, noise) =>
   .41 * tone(285 * t - 530 * t * t) * burst(t, .002, .027) +
   .87 * noise * (.72 * burst(t, .003, .035) + .39 * burst(t - .041, .009, .051))),
 };
 const bus = context.createGain();
 bus.gain.value = .86;
 bus.connect(destination);
 const voices = new Set();

 return {
  play(cue, position, strength) {
   if (voices.size >= voiceLimit) return;
   const x = position.x - camera.position.x;
   const y = position.y - camera.position.y;
   const z = position.z - camera.position.z;
   const distance = Math.hypot(x, y, z);
   if (distance > 60) return;
   const attenuation = 1 / (1 + (distance / 16) ** 2);
   const source = context.createBufferSource();
   source.buffer = cues[cue];
   source.playbackRate.value = lerp(.91, 1.1, rng());
   const level = context.createGain();
   level.gain.value = strength * attenuation * lerp(.86, 1.02, rng());
   const panner = context.createStereoPanner?.();
   source.connect(level);
   if (panner) {
    const matrix = camera.matrixWorld.elements;
    panner.pan.value = clamp((x * matrix[0] + y * matrix[1] + z * matrix[2]) / Math.max(distance, 2), -.84, .84);
    level.connect(panner);
    panner.connect(bus);
   } else level.connect(bus);

   const voice = { source, level };
   voices.add(voice);
   source.onended = () => {
    voices.delete(voice);
    source.disconnect();
    level.disconnect();
    panner?.disconnect();
   };
   source.start();
  },
  fadeOut(now) {
   for (const { source, level } of voices) {
    level.gain.setTargetAtTime(0, now, .012);
    source.stop(now + .065);
   }
  },
 };
}
