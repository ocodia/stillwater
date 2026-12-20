import * as T from '../assets/vendor/three.module.js';
import {createTerrain} from './terrain.js';
import {createWater} from './water.js';
import {populate} from './props.js';
import {createDinghy} from './dinghy.js';
import {createWalker} from './walking.js';
import {createLochCamera} from './camera.js';
import {createFishing} from './fishing.js';
import {connectFishingControls} from './fishing-controls.js';
import {connectCatchLog} from './catch-log.js';
import {createEnvironment} from './environment.js';
import {createAtmosphere} from './atmosphere.js';
import {connectLochAudio} from './audio.js';
import {createWildlife} from './wildlife.js';
const $=s=>document.querySelector(s);
const dinghyActionText = {
 ashore: 'Board dinghy',
 boarding: 'Boarding…',
 aboard: 'Step onto jetty',
 disembarking: 'Stepping onto jetty…',
};
try {
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$('#view').append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,innerWidth/innerHeight,.12,3500);
 const groundHeight = createTerrain(scene);
 const water = createWater(scene), world = populate(scene, groundHeight);
 const environment = createEnvironment();
 const atmosphere = createAtmosphere(scene, water);
 const wildlife = createWildlife(scene, groundHeight, water, world);
 const lochAudio = connectLochAudio($('#loch-sound'), groundHeight, camera);
 const walker = createWalker(world, groundHeight, lochAudio.playCue);
 const dinghy = createDinghy(world, water, groundHeight, lochAudio.playCue);
 const cameraRig = createLochCamera(camera, groundHeight, world.bothy, walker.position);
 const fishing = createFishing(scene, world, groundHeight, water, record => catchLog.recordCatch(record), dinghy, lochAudio.playCue);

 const keys = new Set(), touchMoves = new Map(), orbitPoints = new Map();
 const moveKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
 addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (!moveKeys.includes(key) || event.metaKey || event.ctrlKey || event.altKey) return;
  keys.add(key);
  event.preventDefault();
 });
 addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
 function clearMovement() {
  keys.clear();
  touchMoves.clear();
  orbitPoints.clear();
 }
 addEventListener('blur', clearMovement);
 function isMoving(key, arrowKey) {
  if (keys.has(key) || keys.has(arrowKey)) return true;
  for (const move of touchMoves.values()) if (move === key) return true;
  return false;
 }

 const canvas = renderer.domElement;
 const releaseEvents = ['pointerup', 'pointercancel', 'lostpointercapture'];
 function preventTouchMenu(event) {
  if (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents) event.preventDefault();
 }
 canvas.addEventListener('contextmenu', preventTouchMenu);
 canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || orbitPoints.size >= 2) return;
  canvas.setPointerCapture(event.pointerId);
  orbitPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
 });
 for (const type of releaseEvents) {
  canvas.addEventListener(type, event => orbitPoints.delete(event.pointerId));
 }
 canvas.addEventListener('pointermove', event => {
  const point = orbitPoints.get(event.pointerId);
  if (!point) return;
  const { clientX: x, clientY: y } = event;
  if (orbitPoints.size === 2) {
   const other = Array.from(orbitPoints.values()).find(value => value !== point);
   const before = Math.hypot(point.x - other.x, point.y - other.y);
   const after = Math.hypot(x - other.x, y - other.y);
   if (before > 3 && after > 3) cameraRig.scaleZoom(before / after);
  } else {
   cameraRig.orbit(x - point.x, y - point.y);
  }
  point.x = x;
  point.y = y;
 });
 canvas.addEventListener('wheel', event => {
  event.preventDefault();
  cameraRig.scaleZoom(Math.exp(event.deltaY * .0013));
 }, { passive: false });

 const movementButtons = document.querySelectorAll('[data-move]');
 for (const button of movementButtons) {
  button.addEventListener('contextmenu', event => event.preventDefault());
  button.addEventListener('pointerdown', event => {
   event.preventDefault();
   button.setPointerCapture(event.pointerId);
   touchMoves.set(event.pointerId, button.dataset.move);
  });
  for (const type of releaseEvents) {
   button.addEventListener(type, event => touchMoves.delete(event.pointerId));
  }
 }
 const overviewButton = $('#overview');
 function followPlayer() {
  cameraRig.follow();
  overviewButton.setAttribute('aria-pressed', 'false');
 }
 const fishingControls = connectFishingControls(fishing, cameraRig, () => {
  if (dinghy.state === 'aboard') cameraRig.row(dinghy.heading);
  else followPlayer();
 });
 const dinghyButton = $('#dinghy-action');
 const dinghyStatus = $('#dinghy-status');
 const anchorButton = $('#anchor-action');
 const walkingLabels = { w: 'Move forward', a: 'Move left', s: 'Move back', d: 'Move right' };
 const rowingLabels = { w: 'Row forward', a: 'Steer left', s: 'Row backward', d: 'Steer right' };
 let lastDinghyState, lastRowingControls;
 function updateDinghyControls() {
  const { state } = dinghy;
  const transferring = state === 'boarding' || state === 'disembarking';
  const rowing = state === 'aboard' && !cameraRig.isOverview;
  dinghyButton.hidden = fishing.active || cameraRig.isOverview
   || !(transferring || dinghy.canBoard() || dinghy.canDisembark());
  anchorButton.hidden = !rowing || fishing.active || dinghy.nearJetty;
  anchorButton.disabled = !dinghy.anchored && !dinghy.canAnchor();
  const anchorLabel = dinghy.anchored ? 'Raise anchor' : 'Drop anchor';
  if (anchorButton.textContent !== anchorLabel) {
   anchorButton.textContent = anchorLabel;
   anchorButton.setAttribute('aria-pressed', String(dinghy.anchored));
  }
  dinghyStatus.hidden = !rowing || fishing.active || !dinghyButton.hidden;
  if (!dinghyStatus.hidden) {
   const text = dinghy.anchored ? 'Anchored' : dinghy.nearJetty ? 'Ease off to step onto the jetty' : !dinghy.canAnchor() ? 'Slow in deeper water to anchor' : `Jetty · ${Math.ceil(dinghy.distanceToJetty)} m`;
   if (dinghyStatus.textContent !== text) dinghyStatus.textContent = text;
  }
  document.body.classList.toggle('dinghy-transfer', transferring && !cameraRig.isOverview);
  if (lastRowingControls !== rowing) {
   const labels = rowing ? rowingLabels : walkingLabels;
   for (const button of movementButtons) button.setAttribute('aria-label', labels[button.dataset.move]);
   lastRowingControls = rowing;
  }
  if (lastDinghyState === state) return;
  dinghyButton.textContent = dinghyActionText[state];
  dinghyButton.setAttribute('aria-disabled', String(transferring));
  lastDinghyState = state;
 }
 function useDinghy() {
  if (cameraRig.isOverview || fishing.active) return false;
  const stepping = dinghy.state === 'ashore' ? dinghy.board() : dinghy.disembark();
  if (!stepping) return false;
  clearMovement();
  if (dinghy.state === 'boarding') walker.stop();
  updateDinghyControls();
  dinghyButton.focus({ preventScroll: true });
  return true;
 }
 function useAnchor() {
  if (cameraRig.isOverview || fishing.active || catchLog.isOpen) return;
  if (dinghy.anchored ? dinghy.raiseAnchor() : dinghy.dropAnchor()) {
   clearMovement();
   fishingControls.update();
   updateDinghyControls();
  }
 }
 anchorButton.onclick = useAnchor;
 dinghyButton.onclick = useDinghy;
 addEventListener('keydown', event => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || catchLog.isOpen) return;
  if (event.key.toLowerCase() === 'q') {
   useAnchor();
   return;
  }
  if (event.key.toLowerCase() !== 'e') return;
  if (useDinghy()) event.preventDefault();
  else if (dinghy.state === 'ashore' || dinghy.anchored) {
   event.preventDefault();
   fishingControls.interact();
  }
 });
 const catchLog = connectCatchLog(() => {
  clearMovement();
  fishingControls.cancelHold();
 });
 $('#home').onclick = () => {
  fishingControls.leave();
  dinghy.reset();
  walker.reset();
  followPlayer();
  updateDinghyControls();
 };
 overviewButton.onclick = () => {
  if (dinghy.state !== 'ashore') clearMovement();
  if (cameraRig.isOverview) {
   if (dinghy.state === 'aboard') {
    cameraRig.row(dinghy.heading);
    overviewButton.setAttribute('aria-pressed', 'false');
   } else followPlayer();
  } else {
   fishingControls.leave();
   cameraRig.showOverview();
   overviewButton.setAttribute('aria-pressed', 'true');
  }
  updateDinghyControls();
 };
 $('#help').onclick=()=>$('#instructions').hidden=!$('#instructions').hidden;
 const weatherControl = $('#weather');
 weatherControl.addEventListener('change', () => environment.setWeatherOverride(weatherControl.value));
 weatherControl.addEventListener('focusin', clearMovement);
 weatherControl.addEventListener('keydown', event => event.stopPropagation());
 let displayedWeather;
 function updateWeatherLabel() {
  const condition = environment.automaticWeather;
  if (condition === displayedWeather) return;
  displayedWeather = condition;
  weatherControl.options[0].textContent = `Auto · ${condition}`;
 }
 const clock = $('#loch-time');
 const clockSlider = $('#time-slider');
 let displayedMinute;
 function updateClock() {
  const minute = environment.minute;
  if (minute === displayedMinute) return;
  displayedMinute = minute;
  const hours = String(Math.floor(minute / 60)).padStart(2, '0');
  const minutes = String(minute % 60).padStart(2, '0');
  clock.dateTime = clock.textContent = `${hours}:${minutes}`;
  clockSlider.value = minute;
  clockSlider.setAttribute('aria-valuetext', clock.dateTime);
 }
 clockSlider.addEventListener('input', () => {
  environment.setMinute(clockSlider.valueAsNumber);
  updateClock();
 });
 const clockSpeed = $('#clock-speed');
 clockSpeed.addEventListener('change', () => environment.setTimeRate(Number(clockSpeed.value)));
 const ambientSlider = $('#ambient-slider');
 const ambientLevel = $('#ambient-level');
 ambientSlider.addEventListener('input', () => {
  const volume = ambientSlider.valueAsNumber;
  lochAudio.setAmbientVolume(volume / 100);
  ambientLevel.textContent = `${volume}%`;
  ambientSlider.setAttribute('aria-valuetext', ambientLevel.textContent);
 });
 for (const panel of document.querySelectorAll('details[name="loch-settings"]')) {
  panel.addEventListener('focusin', clearMovement);
  panel.addEventListener('keydown', event => event.stopPropagation());
 }
 let qualityIndex = 0;
 const qualities = ['Auto', 'Eco', 'High'];
 $('#quality').onclick = () => {
  qualityIndex = (qualityIndex + 1) % qualities.length;
  const quality = qualities[qualityIndex];
  $('#quality span').textContent = quality;
  renderer.setPixelRatio(quality === 'Eco' ? .8 : Math.min(devicePixelRatio, quality === 'High' ? 2 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  atmosphere.setQuality(quality);
  wildlife.setQuality(quality);
 };
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 let last=performance.now(),frames=0,report=last,t=0;
 renderer.setAnimationLoop(now => {
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(.05, elapsed);
  last = now;
  t += dt;
  const conditions = environment.update(elapsed);
  updateClock();
  updateWeatherLabel();
  const forward = Number(isMoving('w', 'arrowup')) - Number(isMoving('s', 'arrowdown'));
  const right = Number(isMoving('d', 'arrowright')) - Number(isMoving('a', 'arrowleft'));
  const dinghyState = dinghy.state;
  const atPlay = !cameraRig.isOverview && !catchLog.isOpen;
  if (atPlay && !fishing.active && dinghyState === 'ashore') walker.update(forward, right, cameraRig.yaw, dt);
  water.uniforms.time.value=t;
  water.uniforms.wind.value = conditions.weather.wind;
  const rowing = atPlay && dinghyState === 'aboard' && !fishing.active;
  dinghy.update(t, dt, rowing ? forward : 0, rowing ? right : 0, fishing.active);
  if (!cameraRig.isOverview && dinghy.state !== dinghyState) {
   if (dinghy.state === 'aboard') cameraRig.row(dinghy.heading);
   if (dinghy.state === 'ashore') followPlayer();
  }
  cameraRig.update(forward, right, dt, dinghy.heading);
  atmosphere.update(conditions, camera.position, dt);
  wildlife.update(conditions, walker.position, dt, cameraRig.isOverview);
  lochAudio.update(conditions, walker.position, cameraRig.isOverview, dinghy.state === 'aboard');
  if (!catchLog.isOpen) fishing.update(dt, cameraRig.yaw);
  fishingControls.update();
  updateDinghyControls();
 renderer.render(scene,camera);frames++;if(now-report>=1000){$('#stats').textContent=Math.round(frames*1000/(now-report))+' fps · '+renderer.info.render.calls+' draws';frames=0;report=now;}
 });$('#loading').remove();
} catch(e){console.error(e);$('#loading').textContent='Stillwater could not start: '+e.message}
