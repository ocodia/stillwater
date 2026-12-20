const statusText = {
 ready: 'Drag or use ← → to aim.',
 charging: 'Release to cast.',
 swing: 'Casting…',
 airborne: 'Casting…',
 floating: 'Wait for a trout or reel in.',
 investigating: 'Trout approaching. Keep the bait still.',
 bite: 'Bite! Set the hook now.',
 landed: 'Brown trout landed!',
 releasing: 'Returning trout to the water…',
 released: 'Brown trout released.',
};

const actionText = {
 charging: 'Release to cast',
 swing: 'Casting…',
 airborne: 'Casting…',
 floating: 'Hold to reel',
 investigating: 'Hold to reel',
 bite: 'Set hook',
 fighting: 'Hold to reel',
 releasing: 'Releasing…',
};

export function connectFishingControls(fishing, cameraRig, followPlayer) {
 const enterButton = document.querySelector('#fish-enter');
 const leaveButton = document.querySelector('#fish-leave');
 const releaseButton = document.querySelector('#fish-release');
 const action = document.querySelector('#fish-action');
 const status = document.querySelector('#fish-status');
 const power = document.querySelector('#cast-power');
 const hookWindow = document.querySelector('#hook-window');
 const fightMeters = document.querySelector('#fight-meters');
 const tension = document.querySelector('#line-tension');
 const stamina = document.querySelector('#trout-stamina');
 const summary = document.querySelector('#catch-summary');
 const controls = document.querySelector('#fishing-controls');
 const baitControls = document.querySelector('#bait-depth-controls');
 const shallower = document.querySelector('#bait-shallower');
 const deeper = document.querySelector('#bait-deeper');
 const baitDepth = document.querySelector('#bait-depth-value');
 let heldBy = null, lastState, lastStatus;

 function update() {
  const { state, active, reeling, pulling, escapeReason } = fishing;
  enterButton.hidden = active || cameraRig.isOverview || !fishing.canFish();
  let message = statusText[state] ?? '';
  if (state === 'ready' && fishing.castBlocked) message = 'Aim towards open water and cast again.';
  if (state === 'floating' && reeling) message = 'Reeling in…';
  if (state === 'escaped') message = escapeReason + ' Try another cast.';
  if (state === 'fighting') {
   if (fishing.stamina === 0) message = fishing.fromBoat ? 'Trout tired. Reel it to the boat.' : 'Trout tired. Reel it to the bank.';
   else if (pulling) message = 'Trout pulling. Let go to ease the line.';
   else message = 'Trout resting. Hold to reel.';
  }
  if (message !== lastStatus) {
   status.textContent = message;
   lastStatus = message;
  }
  if (state !== lastState) {
   document.body.classList.toggle('fishing', active);
   controls.hidden = !active;
   controls.dataset.state = state;
   action.textContent = actionText[state] ?? 'Hold to cast';
   action.setAttribute('aria-disabled', String(state === 'swing' || state === 'airborne' || state === 'releasing'));
   power.hidden = state !== 'charging';
   hookWindow.hidden = state !== 'bite';
   summary.hidden = state !== 'landed' && state !== 'releasing' && state !== 'released';
   releaseButton.hidden = state !== 'landed';
   lastState = state;
  }
  if (state === 'charging') power.value = fishing.charge;
  if (state === 'bite') hookWindow.value = fishing.hookTimeLeft;
  fightMeters.hidden = state !== 'fighting' || fishing.stamina === 0;
  if (!fightMeters.hidden) {
   tension.value = fishing.tension;
   tension.classList.toggle('danger', fishing.tension > .8 || fishing.tension < .2);
   stamina.value = fishing.stamina;
  }

  const showDepth = fishing.canAdjustBait;
  if (!showDepth && active && baitControls.contains(document.activeElement)) action.focus({ preventScroll: true });
  baitControls.hidden = !showDepth;
  if (showDepth) {
   const label = `${fishing.baitDepth.toFixed(2)} m`;
   if (baitDepth.value !== label) baitDepth.value = label;
   shallower.disabled = !fishing.canRaiseBait;
   deeper.disabled = !fishing.canLowerBait;
  }
 }

 function enter() {
  if (cameraRig.isOverview || !fishing.enter()) return;
  cameraRig.fish(fishing.aimYaw, fishing.fromBoat);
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

 function interact() {
  if (fishing.active) returnToWalking();
  else enter();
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

 function cancelHold() {
  heldBy = null;
  fishing.cancelPress();
 }

 function releaseTrout() {
  if (!fishing.releaseCatch()) return;
  heldBy = null;
  update();
  action.focus({ preventScroll: true });
 }

 function changeBaitDepth(direction) {
  if (!fishing.adjustBaitDepth(direction)) return;
  if (baitControls.contains(document.activeElement)) action.focus({ preventScroll: true });
  update();
 }

 enterButton.onclick = enter;
 leaveButton.onclick = returnToWalking;
 releaseButton.onclick = releaseTrout;
 shallower.onclick = () => changeBaitDepth(-1);
 deeper.onclick = () => changeBaitDepth(1);
 addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (!fishing.active) return;
  if ((event.key === '[' || event.key === ']') && fishing.canAdjustBait && !event.target.closest?.('dialog')) {
   event.preventDefault();
   if (!event.repeat) changeBaitDepth(event.key === '[' ? -1 : 1);
   return;
  }
  if (event.key.toLowerCase() === 'r' && !event.repeat && fishing.state === 'landed') {
   event.preventDefault();
   releaseTrout();
  }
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
 addEventListener('blur', cancelHold);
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

 return { update, leave, cancelHold, interact };
}
