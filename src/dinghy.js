import { BufferGeometry, BufferAttribute, Line, LineBasicMaterial, MathUtils, Quaternion, Vector3 } from '../assets/vendor/three.module.js';
import { createDinghyWake } from './dinghy-wake.js';

const { clamp, lerp, smoothstep } = MathUtils;
const stepTime = .64;
const reach = 1.45;
const stepOffReach = 2.35;
const stepOffSpeed = .9;
const hullLength = 2.10;
const hullWidth = .88;
const floatLength = 1.55;
const floatWidth = .68;
const hullSamples = [
 [-hullLength, -hullWidth], [-hullLength, hullWidth], [hullLength, -hullWidth], [hullLength, hullWidth],
 [-hullLength, 0], [hullLength, 0], [0, -hullWidth], [0, hullWidth], [0, 0],
];

export function createDinghy(world, water, groundHeight, onCue) {
 const { boat, boatSeat, oars, deck, fisherman, fishermanBody, legs, arms } = world;
 const wake = createDinghyWake(boat.parent, water);
 const anchorGeometry = new BufferGeometry();
 const anchorPoints = new BufferAttribute(new Float32Array(6), 3);
 anchorGeometry.setAttribute('position', anchorPoints);
 const anchorLine = new Line(anchorGeometry, new LineBasicMaterial({ color: '#6c6452' }));
 anchorLine.name = 'Anchor rope';
 anchorLine.frustumCulled = false;
 anchorLine.visible = false;
 boat.parent.add(anchorLine);
 const anchor = new Vector3(), cleat = new Vector3();
 const mooring = boat.position.clone();
 const dock = new Vector3(), seat = new Vector3(), start = new Vector3(), oarTip = new Vector3();
 const startFacing = new Quaternion(), seatFacing = new Quaternion();
 const up = new Vector3(0, 1, 0);
 const rowerFacing = new Quaternion().setFromAxisAngle(up, Math.PI / 2);
 const dockFacing = new Quaternion();
 let state = 'ashore', age = 0, heading = 0, speed = 0, stroke = 0, dockYaw = 0;
 let distanceToJetty, afloat = false, anchored = false;
 const oarDipping = [false, false];

 function findDock() {
  const x = boat.position.x + boatSeat.x * Math.cos(heading);
  const z = boat.position.z - boatSeat.x * Math.sin(heading);
  const halfWalkable = deck.width / 2 - .36;
  dock.set(
   clamp(x, deck.minX + .43, deck.maxX - .43),
   deck.y,
   clamp(z, deck.z - halfWalkable, deck.z + halfWalkable),
  );
  distanceToJetty = Math.hypot(x - dock.x, z - dock.z);
 }

 function canBoard() {
  const { position } = fisherman;
  return state === 'ashore' && Math.abs(position.y - dock.y) < .08
   && position.x >= deck.minX && position.x <= deck.maxX
   && Math.abs(position.z - deck.z) <= deck.width / 2
   && position.distanceToSquared(dock) <= reach * reach;
 }

 function canDisembark() {
  return state === 'aboard' && !anchored && distanceToJetty <= stepOffReach && Math.abs(speed) <= stepOffSpeed;
 }

 function canAnchor() {
  return state === 'aboard' && !anchored && distanceToJetty > stepOffReach
   && Math.abs(speed) <= stepOffSpeed
   && groundHeight(boat.position.x, boat.position.z) < -.5;
 }

 function dropAnchor() {
  if (!canAnchor()) return false;
  boat.localToWorld(cleat.set(1.8, .24, 0));
  anchor.set(cleat.x, groundHeight(cleat.x, cleat.z), cleat.z);
  anchored = anchorLine.visible = true;
  speed = 0;
  return true;
 }

 function raiseAnchor() {
  if (!anchored) return false;
  anchored = anchorLine.visible = false;
  return true;
 }

 function beginStep(next) {
  start.copy(fisherman.position);
  startFacing.copy(fisherman.quaternion);
  age = 0;
  state = next;
 }

 function board() {
  if (!canBoard()) return false;
  beginStep('boarding');
  return true;
 }

 function disembark() {
  if (!canDisembark()) return false;
  dockYaw = Math.atan2(dock.x - fisherman.position.x, dock.z - fisherman.position.z);
  dockFacing.setFromAxisAngle(up, dockYaw);
  speed = 0;
  beginStep('disembarking');
  return true;
 }

 function pose(seated, step) {
  fishermanBody.position.y = -.94 * seated;
  legs[0].rotation.x = -1.43 * seated - .29 * step;
  legs[1].rotation.x = -1.43 * seated + .23 * step;
  arms[0].rotation.x = -.33 * seated + .15 * step;
  arms[1].rotation.x = -.33 * seated - .15 * step;
 }

 function standOnJetty() {
  state = 'ashore';
  fisherman.rotation.set(0, dockYaw, 0);
  pose(0, 0);
 }

 function reset() {
  if (state !== 'ashore') standOnJetty();
  raiseAnchor();
  speed = heading = stroke = 0;
  oarDipping.fill(false);
  boat.position.copy(mooring);
  boat.rotation.set(0, 0, 0, 'YXZ');
  afloat = false;
  wake.clear();
  findDock();
 }

 function hasClearWater(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const across = Math.abs(c), along = Math.abs(s);
  const dockHalfLength = (deck.maxX - deck.minX) / 2 + .09;
  const dockHalfWidth = deck.width / 2 + .09;
  const dx = x - (deck.minX + deck.maxX) / 2, dz = z - deck.z;
  // Test the two deck axes and the two axes of the rotated hull for separation.
  const clearsJetty = Math.abs(dx) > dockHalfLength + hullLength * across + hullWidth * along
   || Math.abs(dz) > dockHalfWidth + hullLength * along + hullWidth * across
   || Math.abs(dx * c - dz * s) > hullLength + dockHalfLength * across + dockHalfWidth * along
   || Math.abs(dx * s + dz * c) > hullWidth + dockHalfLength * along + dockHalfWidth * across;
  if (!clearsJetty) return false;
  // Leave clearance below the entire hull rather than letting the bow climb the bank.
  return hullSamples.every(([px, pz]) => groundHeight(x + px * c + pz * s, z - px * s + pz * c) < -.26);
 }

 function row(dt, throttle, steer) {
  const { position } = boat;
  const turn = heading - steer * 1.42 * dt;
  if (steer && hasClearWater(position.x, position.z, turn)) heading = turn;
  speed = lerp(speed, throttle * (throttle < 0 ? 3.3 : 5.8), 1 - Math.exp(-dt * (throttle ? 1.7 : 1.5)));
  if (Math.abs(speed) < .025) speed = 0;
  if (!speed) return;
  const x = position.x - Math.cos(heading) * speed * dt;
  const z = position.z + Math.sin(heading) * speed * dt;
  if (hasClearWater(x, z, heading)) {
   position.x = x;
   position.z = z;
  } else {
   speed = 0;
  }
 }

 function moveOars(dt, throttle, steer, fishing) {
  if (throttle || steer) stroke += dt * (4.5 + Math.abs(speed) * .55);
  const blend = 1 - Math.exp(-dt * 10);
  for (let i = 0; i < oars.length; i++) {
   const side = i === 0 ? -1 : 1;
   const oar = oars[i];
   boat.localToWorld(oarTip.set(oar.position.x, 0, side * 1.95));
   const overDeck = oarTip.x > deck.minX - .85 && oarTip.x < deck.maxX + .85
    && Math.abs(oarTip.z - deck.z) < deck.width / 2 + .45;
   const deployed = state === 'aboard' && !anchored && !overDeck;
   const effort = clamp(throttle - steer * side, -1, 1);
   const sweep = Math.sin(stroke) * effort;
   const pull = Math.cos(stroke) * effort;
   // Stow the long blades toward the bow. The grip stays inside the stern.
   const rest = world.hasAngler ? -1.58 : 1.48;
   if (world.hasAngler) {
    oar.position.z = lerp(oar.position.z,side*(deployed ? .72 : .48),blend);
    oar.position.y = lerp(oar.position.y,deployed ? .437 : .339,blend);
   }
   oar.rotation.y = lerp(oar.rotation.y, side * (deployed ? -.12 + .57 * sweep : rest), blend);
   const dip = world.hasAngler ? .24 + .23*pull : -.08 + .19*pull;
   oar.rotation.x = lerp(oar.rotation.x, side * (deployed ? dip : -.04), blend);
   if (state === 'aboard' && !fishing) arms[1 - i].rotation.x = lerp(arms[1 - i].rotation.x, deployed ? -.63 - .26 * sweep : -.33, blend);
   const dipping = deployed && pull > .42;
   if (onCue && dipping && !oarDipping[i]) {
    oar.localToWorld(oarTip.set(0, 0, side * 1.04));
    if (groundHeight(oarTip.x, oarTip.z) < 0) onCue('row', oarTip, Math.abs(effort) * .76);
   }
   oarDipping[i] = dipping;
  }
 }

 function floatHull(dt) {
  const { x, z } = boat.position;
  const c = Math.cos(heading), s = Math.sin(heading);
  const bow = water.surfaceHeight(x - c * floatLength, z + s * floatLength);
  const stern = water.surfaceHeight(x + c * floatLength, z - s * floatLength);
  const port = water.surfaceHeight(x + s * floatWidth, z + c * floatWidth);
  const starboard = water.surfaceHeight(x - s * floatWidth, z - c * floatWidth);
  const targetHeight = (bow + stern + port + starboard) / 4 + .05;
  const pitch = Math.atan2(stern - bow, 2 * floatLength);
  const roll = Math.atan2(starboard - port, 2 * floatWidth);
  const blend = afloat ? 1 - Math.exp(-dt * 6) : 1;
  boat.position.y = lerp(boat.position.y, targetHeight, blend);
  boat.rotation.set(lerp(boat.rotation.x, roll, blend), heading, lerp(boat.rotation.z, pitch, blend), 'YXZ');
  afloat = true;
 }

 function update(time, dt, throttle = 0, steer = 0, fishing = false) {
  if (state === 'aboard') {
   if (!anchored) row(dt, throttle, steer);
   else throttle = steer = 0;
   findDock();
  }
  floatHull(dt);
  wake.update(time, boat.position, heading, speed);
  moveOars(dt, throttle, steer, fishing);
  if (anchored) {
   boat.localToWorld(cleat.set(1.8, .24, 0));
   anchorPoints.setXYZ(0, cleat.x, cleat.y, cleat.z);
   anchorPoints.setXYZ(1, anchor.x, anchor.y, anchor.z);
   anchorPoints.needsUpdate = true;
  }
  if (state === 'ashore') return;

  boat.localToWorld(seat.copy(boatSeat));
  seatFacing.copy(boat.quaternion).multiply(rowerFacing);
  if (state === 'aboard') {
   fisherman.position.copy(seat);
   fisherman.quaternion.copy(seatFacing);
   return;
  }

  age += dt;
  const boarding = state === 'boarding';
  const progress = smoothstep(age, 0, stepTime);
  const step = Math.sin(Math.PI * progress);
  fisherman.position.lerpVectors(start, boarding ? seat : dock, progress);
  fisherman.position.y += .37 * step;
  fisherman.quaternion.slerpQuaternions(startFacing, boarding ? seatFacing : dockFacing, progress);
  pose(boarding ? smoothstep(progress, .28, 1) : 1 - smoothstep(progress, 0, .65), step);
  if (progress === 1) {
   if (boarding) state = 'aboard';
   else {
    standOnJetty();
    onCue?.('woodStep', fisherman.position, .83);
   }
  }
 }

 findDock();
 return {
  get state() { return state; },
  get anchored() { return anchored; },
  get heading() { return heading; },
  get distanceToJetty() { return distanceToJetty; },
  get nearJetty() { return distanceToJetty <= stepOffReach; },
  canAnchor, dropAnchor, raiseAnchor, canBoard, canDisembark, board, disembark, reset, update,
 };
}
