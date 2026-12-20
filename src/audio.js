import { MathUtils } from '../assets/vendor/three.module.js';
import { random } from './random.js';
import { createGameplayAudio } from './gameplay-audio.js';

const { clamp, lerp, smoothstep } = MathUtils;
const muteFade = .18;

function noiseTexture(context, rng, seconds, withDrops = false) {
 const rate = context.sampleRate;
 const length = Math.floor(seconds * rate);
 const buffer = context.createBuffer(2, length, rate);
 for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
  const samples = buffer.getChannelData(channel);
  for (let i = 0; i < length; i++) samples[i] = (2 * rng() - 1) * (withDrops ? .19 : .82);
  if (withDrops) {
   for (let drop = 0; drop < seconds * 65; drop++) {
    const start = Math.floor(rng() * length);
    const size = Math.floor(rate * lerp(.007, .035, rng()));
    const intensity = lerp(.15, .64, rng());
    for (let i = 0; i < size; i++) {
     const age = i / size;
     const envelope = Math.min(age * 13, 1) * (1 - age) ** 3;
     samples[(start + i) % length] += (2 * rng() - 1) * intensity * envelope;
    }
   }
  }
 }
 return buffer;
}

function noiseBed(context, buffer, destination, frequency, resonance, offset) {
 const source = context.createBufferSource();
 source.buffer = buffer;
 source.loop = true;
 const filter = context.createBiquadFilter();
 filter.type = 'bandpass';
 filter.frequency.value = frequency;
 filter.Q.value = resonance;
 const level = context.createGain();
 level.gain.value = 0;
 source.connect(filter);
 filter.connect(level);
 level.connect(destination);
 source.start(0, offset);
 return { level: level.gain, cutoff: filter.frequency };
}

function createMixer(context, groundHeight, camera, initialAmbientVolume) {
 const rng = random(629);
 const limiter = context.createDynamicsCompressor();
 limiter.threshold.value = -14;
 limiter.ratio.value = 5;
 const master = context.createGain();
 master.gain.value = 0;
 limiter.connect(master);
 master.connect(context.destination);
 const ambience = context.createGain();
 let ambientVolume = initialAmbientVolume;
 ambience.gain.value = ambientVolume;
 ambience.connect(limiter);

 const texture = noiseTexture(context, rng, 6);
 const windBed = noiseBed(context, texture, ambience, 330, .56, 0);
 const waterBed = noiseBed(context, texture, ambience, 710, .72, 2.17);
 const rainBed = noiseBed(context, noiseTexture(context, rng, 9, true), ambience, 2480, .65, 0);
 const gameplay = createGameplayAudio(context, limiter, camera);
 const birdPan = context.createStereoPanner?.();
 const birds = context.createGain();
 birds.gain.value = 0;
 if (birdPan) {
  birds.connect(birdPan);
  birdPan.connect(ambience);
 } else birds.connect(ambience);
 let voice, nextBird = context.currentTime + 1.4, nextMix = 0;

 function nearWater(x, z, distance) {
  return Math.min(groundHeight(x - distance, z), groundHeight(x + distance, z),
   groundHeight(x, z - distance), groundHeight(x, z + distance)) < 0;
 }

 function chirp(now) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  envelope.gain.value = 0;
  oscillator.connect(envelope);
  envelope.connect(birds);
  if (birdPan) birdPan.pan.setValueAtTime(lerp(-.72, .72, rng()), now);
  const notes = 2 + Math.floor(rng() * 3);
  const pitch = lerp(1780, 2650, rng());
  let start = now + .025;
  for (let i = 0; i < notes; i++) {
   const length = lerp(.056, .114, rng());
   const frequency = pitch * lerp(.86, 1.36, rng());
   const end = start + length;
   oscillator.frequency.setValueAtTime(frequency, start);
   oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.28, start + length * .38);
   oscillator.frequency.exponentialRampToValueAtTime(frequency * .86, end);
   envelope.gain.setValueAtTime(0, start);
   envelope.gain.linearRampToValueAtTime(lerp(.11, .19, rng()), start + .014);
   envelope.gain.exponentialRampToValueAtTime(.0001, end);
   envelope.gain.setValueAtTime(0, end + .003);
   start = end + lerp(.035, .078, rng());
  }
  oscillator.onended = () => {
   oscillator.disconnect();
   envelope.disconnect();
   if (voice === oscillator) voice = undefined;
  };
  voice = oscillator;
  oscillator.start(now);
  oscillator.stop(start);
 }

 return {
  playCue: gameplay.play,
  setAmbientVolume(volume) {
   ambientVolume = volume;
   const now = context.currentTime;
   ambience.gain.cancelScheduledValues(now);
   if (context.state === 'running') ambience.gain.setTargetAtTime(volume, now, .045);
   else ambience.gain.setValueAtTime(volume, now);
  },
  setAudible(audible) {
   const now = context.currentTime;
   master.gain.cancelScheduledValues(now);
   master.gain.setTargetAtTime(audible ? .76 : 0, now, .026);
   if (!audible) {
    master.gain.setValueAtTime(0, now + muteFade);
    gameplay.fadeOut(now);
    voice?.stop(now + .14);
    nextBird = now + 1.4;
   }
  },
  update(state, position, overview, aboard) {
   const now = context.currentTime;
   if (now < nextMix) return;
   nextMix = now + .09;
   const { x, z } = position;
   const proximity = aboard || nearWater(x, z, 7) ? 1 : nearWater(x, z, 18) ? .52 : .18;
   const waterProximity = overview ? proximity * .22 : proximity;
   const { wind, precipitation } = state.weather;
   const windiness = smoothstep(wind, .35, 2.6);
   const gust = .8 + .14 * Math.sin(now * .66) + .06 * Math.sin(now * 1.73);
   const lap = (.5 + .5 * Math.sin(now * 1.85 + .6 * Math.sin(now * .43))) ** 2;
   windBed.level.setTargetAtTime(lerp(.13, .36, windiness) * gust, now, .24);
   windBed.cutoff.setTargetAtTime(lerp(290, 740, windiness) * gust, now, .35);
   waterBed.level.setTargetAtTime((.055 + .18 * lap + .1 * windiness) * waterProximity, now, .2);
   waterBed.cutoff.setTargetAtTime(lerp(530, 1130, lap), now, .24);
   rainBed.level.setTargetAtTime(.63 * precipitation * (overview ? .35 : 1), now, .33);
   rainBed.cutoff.setTargetAtTime(lerp(2070, 3010, precipitation), now, .35);
   const elevation = state.sunDirection.y;
   const daylight = smoothstep(elevation, -.07, .21) * (1 - .44 * smoothstep(elevation, .33, .76));
   const activity = clamp(daylight * (1 - precipitation) ** 2 * (1 - .44 * windiness), 0, 1);
   const listeningDistance = overview ? .27 : aboard ? .52 : 1;
   birds.gain.setTargetAtTime(activity * listeningDistance, now, .4);
   if (ambientVolume > 0 && !voice && now >= nextBird && activity > .09) {
    chirp(now);
    nextBird = now + lerp(17, 4, activity) + rng() * 5;
   }
  },
 };
}

export function connectLochAudio(button, groundHeight, camera) {
 const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
 let context, mixer, enabled = false, request = 0, suspendTimer;
 let ambientVolume = 1;
 const wantsSound = () => enabled && !document.hidden;
 const canPlay = () => wantsSound() && context?.state === 'running';

 function updateButton(value) {
  enabled = value;
  button.setAttribute('aria-pressed', String(value));
  button.textContent = value ? 'Sound on' : 'Sound off';
 }

 function unavailable() {
  updateButton(false);
  button.disabled = true;
  button.setAttribute('aria-label', 'Loch sound unavailable');
 }

 function syncPlayback() {
  clearTimeout(suspendTimer);
  suspendTimer = undefined;
  const currentRequest = ++request;
  if (!mixer) return;
  if (!wantsSound()) {
   mixer.setAudible(false);
   if (context.state === 'running') {
    const fadeEnd = context.currentTime + muteFade;
    const suspendAfterFade = () => {
     suspendTimer = undefined;
     if (wantsSound() || context.state !== 'running') return;
     const remaining = fadeEnd - context.currentTime;
     if (remaining > 0) {
      suspendTimer = setTimeout(suspendAfterFade, Math.max(25, remaining * 1000));
      return;
     }
     context.suspend().catch(() => {});
    };
    suspendTimer = setTimeout(suspendAfterFade, muteFade * 1000 + 30);
   }
   return;
  }
  context.resume().then(() => {
   if (currentRequest === request) mixer.setAudible(true);
   else if (!wantsSound() && context.state === 'running' && !suspendTimer) context.suspend().catch(() => {});
  }).catch(() => {
   if (currentRequest === request) updateButton(false);
  });
 }

 if (!AudioContext) unavailable();
 button.addEventListener('click', () => {
  if (!context) {
   try {
    context = new AudioContext();
    mixer = createMixer(context, groundHeight, camera, ambientVolume);
   } catch {
    context?.close().catch(() => {});
    unavailable();
    return;
   }
  }
  updateButton(!enabled);
  syncPlayback();
 });
 document.addEventListener('visibilitychange', syncPlayback);

 return {
  setAmbientVolume(volume) {
   if (!Number.isFinite(volume)) return;
   ambientVolume = clamp(volume, 0, 1);
   mixer?.setAmbientVolume(ambientVolume);
  },
  playCue(cue, position, strength = 1) {
   if (canPlay()) mixer.playCue(cue, position, strength);
  },
  update(state, position, overview, aboard) {
   if (canPlay()) mixer.update(state, position, overview, aboard);
  },
 };
}
