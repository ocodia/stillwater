import { BufferGeometry, BufferAttribute, Line, LineBasicMaterial, MathUtils, Quaternion, Vector3 } from '../assets/vendor/three.module.js';
import { createRowing } from './rowing.js';
import { createDinghyWake } from './dinghy-wake.js';

const { clamp, smoothstep } = MathUtils;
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
 const { boat, boatSeat, deck, fisherman, fishermanBody, legs, arms } = world;
 const wake = createDinghyWake(boat.parent, water, groundHeight, world.oars);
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
 const dock = new Vector3(), seat = new Vector3(), start = new Vector3();
 const startFacing = new Quaternion(), seatFacing = new Quaternion();
 const up = new Vector3(0, 1, 0);
 const rowerFacing = new Quaternion().setFromAxisAngle(up, Math.PI / 2);
 const dockFacing = new Quaternion();
 let state = 'ashore', age = 0, heading = 0, speed = 0, drift = 0, yawRate = 0, dockYaw = 0;
 let distanceToJetty, afloat = false, anchored = false;
 const rowing = createRowing(world,water,groundHeight,onCue);
 let heaveRate = 0, pitchRate = 0, rollRate = 0;
 function stop() {
  speed = drift = yawRate = 0;
  rowing.reset();
 }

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
  return state === 'aboard' && !anchored && distanceToJetty <= stepOffReach && Math.hypot(speed, drift) <= stepOffSpeed;
 }

 function canAnchor() {
  return state === 'aboard' && !anchored && distanceToJetty > stepOffReach
   && Math.hypot(speed, drift) <= stepOffSpeed
   && groundHeight(boat.position.x, boat.position.z) < -.5;
 }

 function dropAnchor() {
  if (!canAnchor()) return false;
  boat.localToWorld(cleat.set(1.8, .24, 0));
  anchor.set(cleat.x, groundHeight(cleat.x, cleat.z), cleat.z);
  anchored = anchorLine.visible = true;
  stop();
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
  stop();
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
  stop();
  heading = heaveRate = pitchRate = rollRate = 0;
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

 function row(dt, drive, torque) {
  const { position } = boat;
  const previous = speed;
  const thrust = drive * (drive*speed < 0 ? 6 : drive < 0 ? 3.8 : 5.4);
  speed += dt*(thrust - speed*(.35+.075*Math.abs(speed)));
  if (!drive && Math.abs(speed)<.025) speed = 0;
  yawRate += dt*(torque*9 - yawRate*(2.9+.45*Math.abs(yawRate)));
  const turn = yawRate*dt;
  if (turn && hasClearWater(position.x,position.z,heading+turn)) {
   heading += turn;
   // Project the old velocity into the new keel frame before resisting slip.
   const forward = speed*Math.cos(turn)+drift*Math.sin(turn);
   drift = drift*Math.cos(turn)-speed*Math.sin(turn);
   speed = forward;
  } else yawRate = 0;
  drift *= Math.exp(-dt*4);
  if (Math.abs(drift)<.001) drift = 0;
  if (speed || drift) {
   const c = Math.cos(heading), s = Math.sin(heading);
   const x = position.x + (drift*s-speed*c)*dt;
   const z = position.z + (speed*s+drift*c)*dt;
   if (hasClearWater(x,z,heading)) {
    position.x = x;
    position.z = z;
   } else speed = drift = 0;
  }
  return clamp((speed-previous)/dt,-4,4);
 }

 function floatHull(dt, acceleration, lean, torque) {
  const { x, z } = boat.position;
  const c = Math.cos(heading), s = Math.sin(heading);
  const bow = water.surfaceHeight(x - c * floatLength, z + s * floatLength);
  const stern = water.surfaceHeight(x + c * floatLength, z - s * floatLength);
  const port = water.surfaceHeight(x + s * floatWidth, z + c * floatWidth);
  const starboard = water.surfaceHeight(x - s * floatWidth, z - c * floatWidth);
  const targetHeight = (bow + stern + port + starboard) / 4 + .05;
  const pitch = Math.atan2(stern - bow, 2 * floatLength) - lean*.052 - acceleration*.004;
  const roll = Math.atan2(starboard - port, 2 * floatWidth) + torque*.027 + yawRate*speed*.012;
  if (!afloat) {
   boat.position.y = targetHeight;
   boat.rotation.set(roll,heading,pitch,'YXZ');
   afloat = true;
  }
  heaveRate += dt*(95*(targetHeight-boat.position.y)-15*heaveRate);
  pitchRate += dt*(58*(pitch-boat.rotation.z)-10*pitchRate);
  rollRate += dt*(43*(roll-boat.rotation.x)-8*rollRate);
  boat.position.y += heaveRate*dt;
  boat.rotation.set(boat.rotation.x+rollRate*dt,heading,boat.rotation.z+pitchRate*dt,'YXZ');
 }

 function update(time, dt, throttle = 0, steer = 0, fishing = false) {
  const seated = state === 'aboard' && !fishing;
  const free = seated && !anchored;
  const steps = Math.ceil(dt*120);
  for (let i=0; i<steps; i++) {
   const h = dt/steps;
   const {drive, torque, lean} = rowing.update(h, throttle, steer, speed, free, seated);
   const acceleration = free ? row(h,drive,torque) : 0;
   floatHull(h,acceleration,lean,torque);
  }
  if (state === 'aboard') findDock();
  wake.update(time, boat.position, heading, speed, free);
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
