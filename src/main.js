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
 scene.fog=new T.FogExp2('#b9d7d4',.0011);
 const skyUniforms={top:{value:new T.Color('#6d9fac')},bottom:{value:new T.Color('#e2ded0')},sun:{value:new T.Vector3(-.45,.5,.3).normalize()}};
 const sky=new T.Mesh(new T.SphereGeometry(2300,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 dir;uniform vec3 top,bottom,sun;void main(){vec3 d=normalize(dir);vec3 c=mix(bottom,top,pow(max(d.y,0.),.55));float glow=pow(max(dot(d,normalize(sun)),0.),16.);float disc=smoothstep(.9987,.9995,dot(d,normalize(sun)));c+=vec3(.45,.30,.12)*glow+vec3(1.,.78,.48)*disc;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
 scene.add(sky);
 let hemi=new T.HemisphereLight('#e0f0ee','#65715b',2.0),sun=new T.DirectionalLight('#fff0c8',2.35);sun.position.set(-160,240,140);scene.add(hemi,sun);
 const groundHeight = createTerrain(scene);
 const water = createWater(scene), world = populate(scene, groundHeight);
 const walker = createWalker(world, groundHeight);
 const dinghy = createDinghy(world, water, groundHeight);
 const cameraRig = createLochCamera(camera, groundHeight, world.bothy, walker.position);
 const fishing = createFishing(scene, world, groundHeight, water, record => catchLog.recordCatch(record), dinghy);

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
 const moods=[{name:'Morning',top:'#6d9fac',bottom:'#e2ded0',fog:'#b9d7d4',water:'#b9d7d4',sun:'#fff0c8',strength:2.35,wind:.65},{name:'Overcast',top:'#8a9ba5',bottom:'#c4cdcb',fog:'#abbcc0',water:'#acbfc0',sun:'#dce7ed',strength:.8,wind:1.9},{name:'Evening',top:'#8a9bba',bottom:'#e7bd92',fog:'#c0b7a7',water:'#d6bba4',sun:'#ffd19a',strength:1.9,wind:.5}];let mood=0;
 $('#weather').onclick=()=>{mood=(mood+1)%moods.length;const m=moods[mood];$('#weather span').textContent=m.name;skyUniforms.top.value.set(m.top);skyUniforms.bottom.value.set(m.bottom);scene.fog.color.set(m.fog);water.uniforms.sky.value.set(m.water);water.uniforms.fogColor.value.set(m.fog);sun.color.set(m.sun);sun.intensity=m.strength;water.uniforms.wind.value=m.wind};
 let q=0,qs=['Auto','Eco','High'];$('#quality').onclick=()=>{q=(q+1)%3;$('#quality span').textContent=qs[q];renderer.setPixelRatio(q===1?.8:q===2?Math.min(devicePixelRatio,2):Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)};
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 let last=performance.now(),frames=0,report=last,t=0;
 renderer.setAnimationLoop(now => {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
  last = now;
  t += dt;
  const forward = Number(isMoving('w', 'arrowup')) - Number(isMoving('s', 'arrowdown'));
  const right = Number(isMoving('d', 'arrowright')) - Number(isMoving('a', 'arrowleft'));
  const dinghyState = dinghy.state;
  const atPlay = !cameraRig.isOverview && !catchLog.isOpen;
  if (atPlay && !fishing.active && dinghyState === 'ashore') walker.update(forward, right, cameraRig.yaw, dt);
  water.uniforms.time.value=t;
  const rowing = atPlay && dinghyState === 'aboard' && !fishing.active;
  dinghy.update(t, dt, rowing ? forward : 0, rowing ? right : 0, fishing.active);
  if (!cameraRig.isOverview && dinghy.state !== dinghyState) {
   if (dinghy.state === 'aboard') cameraRig.row(dinghy.heading);
   if (dinghy.state === 'ashore') followPlayer();
  }
  cameraRig.update(forward, right, dt, dinghy.heading);
  sky.position.copy(camera.position);
  if (!catchLog.isOpen) fishing.update(dt, cameraRig.yaw);
  fishingControls.update();
  updateDinghyControls();
 renderer.render(scene,camera);frames++;if(now-report>=1000){$('#stats').textContent=Math.round(frames*1000/(now-report))+' fps · '+renderer.info.render.calls+' draws';frames=0;report=now;}
 });$('#loading').remove();
} catch(e){console.error(e);$('#loading').textContent='Stillwater could not start: '+e.message}
