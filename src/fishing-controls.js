const statusText = {
 ready: 'Drag or use ← → to aim.',
 charging: 'Release to cast.',
 swing: 'Casting…',
 airborne: 'Casting…',
 floating: 'Float on the water.',
};

export function connectFishingControls(fishing, cameraRig, followPlayer) {
 const enterButton = document.querySelector('#fish-enter');
 const leaveButton = document.querySelector('#fish-leave');
 const action = document.querySelector('#fish-action');
 const status = document.querySelector('#fish-status');
 const power = document.querySelector('#cast-power');
 const controls = document.querySelector('#fishing-controls');
 let heldBy = null, lastState, lastReeling;

 function update() {
  const { state, active, reeling } = fishing;
  enterButton.hidden = active || cameraRig.isOverview || !fishing.canFish();
  if (state !== lastState || reeling !== lastReeling) {
   document.body.classList.toggle('fishing', active);
   controls.hidden = !active;
   status.textContent = reeling ? 'Reeling in…' : statusText[state] ?? '';
   action.textContent = state === 'floating' ? 'Hold to reel' : 'Hold to cast';
   action.setAttribute('aria-disabled', String(state === 'swing' || state === 'airborne'));
   power.hidden = state !== 'charging';
   lastState = state;
   lastReeling = reeling;
  }
  if (state === 'charging') power.value = fishing.charge;
 }

 function enter() {
  if (cameraRig.isOverview || !fishing.enter()) return;
  cameraRig.fish();
  update();
  action.focus({ preventScroll: true });
 }

 function leave() {
  heldBy = null;
  fishing.leave();
  update();
 }

 function returnToWalking() {
  leave();
  followPlayer();
  update();
  if (!enterButton.hidden) enterButton.focus({ preventScroll: true });
 }

 function startHold(input) {
  if (heldBy === null && fishing.press()) heldBy = input;
 }

 function finishHold(input, cancelled = false) {
  if (heldBy !== input) return;
  heldBy = null;
  if (cancelled) fishing.cancelPress();
  else fishing.release();
 }

 enterButton.onclick = enter;
 leaveButton.onclick = returnToWalking;
 addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key.toLowerCase() === 'e' && !event.repeat) {
   if (fishing.active) returnToWalking();
   else enter();
  }
  if (!fishing.active) return;
  if (event.key === 'Escape') {
   event.preventDefault();
   returnToWalking();
  } else if ((event.code === 'Space' && !event.target.closest?.('button')) ||
             (event.target === action && ['Space', 'Enter'].includes(event.code))) {
   event.preventDefault();
   if (!event.repeat) startHold(event.code);
  }
 });
 addEventListener('keyup', event => {
  if (heldBy !== event.code) return;
  event.preventDefault();
  finishHold(event.code);
 });
 addEventListener('blur', () => {
  heldBy = null;
  fishing.cancelPress();
 });
 action.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  event.preventDefault();
  action.setPointerCapture(event.pointerId);
  startHold(event.pointerId);
 });
 action.addEventListener('pointerup', event => finishHold(event.pointerId));
 for (const eventName of ['pointercancel', 'lostpointercapture']) {
  action.addEventListener(eventName, event => finishHold(event.pointerId, true));
 }
 action.addEventListener('contextmenu', event => event.preventDefault());
 action.addEventListener('click', event => {
  if (event.detail !== 0 || heldBy !== null) return;
  if (fishing.reeling) fishing.release();
  else if (fishing.press() && fishing.state === 'charging') fishing.release();
 });

 return { update, leave };
}
