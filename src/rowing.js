import {MathUtils, Vector3} from '../assets/vendor/three.module.js';

const {clamp, lerp, smoothstep} = MathUtils;
const catchTime = .32, driveEnd = 1.12, liftEnd = 1.32, period = 2.2;

// The boat travels along local -X. A forward drive sweeps both blades
// towards +X, bringing the inboard grips back towards the rower's chest.
export function createRowing(world, water, groundHeight, onCue) {
 const {boat, oars, deck, fishermanBody, legs, arms} = world;
 const tip = new Vector3(), centre = new Vector3();
 const blades = oars.map((oar,i) => ({
  oar, side:i ? 1 : -1, effort:0, loaded:false, force:0,
 }));
 const result = {drive:0, torque:0, lean:0};
 let phase = 0, active = false, firstPull = false, direction = 0, turning = 0;

 function lean(angle) {
  // Hinge about the hips, cancelling that rotation on the braced legs.
  const hips = .99;
  fishermanBody.rotation.x = angle;
  fishermanBody.position.z = -hips*Math.sin(angle);
  fishermanBody.position.y = -.94 + hips*(1-Math.cos(angle));
  for (const leg of legs) leg.rotation.x = -1.43-angle;
  result.lean = angle;
 }

 function reset() {
  active = false;
  phase = direction = turning = 0;
  result.drive = result.torque = result.lean = 0;
  fishermanBody.rotation.x = fishermanBody.position.z = 0;
  for (const blade of blades) {
   blade.effort = blade.force = 0;
   blade.loaded = false;
  }
 }

 function blocked(oar,side,sweep) {
  tip.set(oar.position.x + 1.34*Math.sin(sweep),0,side*(.72+1.34*Math.cos(sweep)));
  boat.localToWorld(tip);
  return (tip.x > deck.minX-.25 && tip.x < deck.maxX+.25 && Math.abs(tip.z-deck.z)<deck.width/2+.2)
   || groundHeight(tip.x,tip.z)>-.3;
 }

 function update(dt, throttle, steer, speed, deployed, seated) {
  const input = throttle || steer;
  // A tap commits to a short pull. Release during a drive unloads the
  // blades, while a reversal first lifts them clear for the new catch.
  const reverse = direction*throttle<0 || turning*steer<0;
  const newTurn = steer !== turning && phase >= driveEnd;
  if (active && (!deployed || (input && (reverse || newTurn)))) {
   active = false;
   phase = 0;
  }
  if (!active && input && deployed) {
   active = firstPull = true;
   direction = throttle;
   turning = steer;
  }
  if (active) {
   phase += dt;
   if (input) {
    direction = throttle;
    turning = steer;
   } else if (!firstPull || phase >= catchTime+.31) {
    active = false;
    phase = 0;
   }
   if (phase >= period) {
    phase -= period;
    firstPull = false;
    for (const blade of blades) blade.loaded = false;
   }
  }

  const pull = smoothstep(phase,catchTime,driveEnd);
  const recovery = smoothstep(phase,liftEnd,period);
  const reach = 1-pull+recovery;
  const dip = smoothstep(phase,.16,catchTime)-smoothstep(phase,driveEnd,liftEnd);
  const square = smoothstep(phase,.04,.24)-smoothstep(phase,driveEnd+.06,liftEnd+.12);
  const blend = 1-Math.exp(-dt*19);
  if (seated) {
   const rock = smoothstep(phase,.32,.95)-smoothstep(phase,1.52,period);
   lean(lerp(result.lean,active ? direction*(.31-.50*rock) : 0,1-Math.exp(-dt*10)));
  }
  let available = 0;
  for (const blade of blades) {
   const {side,oar} = blade;
   blade.free = deployed && !blocked(oar,side,0)
    && !blocked(oar,side,-.67) && !blocked(oar,side,.47);
   if (blade.free) available++;
  }
  for (const blade of blades) {
   const {side,oar,free} = blade;
   const command = available===1 ? direction || turning*side : clamp(direction+turning*side,-1,1);
   // Don't reverse a blade underwater when changing from a turn to a pull.
   if (!active || phase < .16 || phase >= liftEnd) blade.effort = active ? command : 0;
   const effort = blade.effort;
   const sweep = -.10 + (.52-1.09*reach)*effort;

   const working = free && effort !== 0 && effort===command;
   const oldSweep = side*oar.rotation.y;
   const rest = world.hasAngler ? -1.58 : 1.48;
   oar.position.z = lerp(oar.position.z,side*(free ? .72 : .48),blend);
   oar.position.y = lerp(oar.position.y,free ? (world.hasAngler ? .437 : .30) : .339,blend);
   // Yaw, lower, then feather around the shaft.
   const lifting = !working && side*oar.rotation.x > .28;
   const yaw = lerp(oldSweep,free ? sweep : rest,lifting ? 0 : blend);
   const depth = working ? dip : 0;
   const pivot = boat.localToWorld(centre.copy(oar.position));
   const height = pivot.y-water.renderedHeight(pivot.x,pivot.z);
   const angle = Math.asin(clamp((height+lerp(-.30,.085,depth))/1.08,0,.64));
   oar.rotation.set(
    lerp(oar.rotation.x,side*(free ? angle : -.04),blend),
    side*yaw, lerp(oar.rotation.z,side*1.48*(working ? square : 0),blend),'YXZ',
   );
   if (seated) arms[side<0 ? 1 : 0].rotation.x = lerp(arms[side<0 ? 1 : 0].rotation.x,free ? -.63+.32*yaw : -.33,blend);
   blade.force = 0;
   if (!working || phase<catchTime || phase>driveEnd) {
    if (phase<catchTime) blade.loaded = false;
    continue;
   }
   oar.localToWorld(centre.set(0,0,side*1.08));
   oar.localToWorld(tip.set(0,0,side*(world.hasAngler ? 1.338 : 1.27)));
   const wet = water.renderedHeight(centre.x,centre.z)-centre.y;
   const edge = water.renderedHeight(tip.x,tip.z)-tip.y;
   const immersion = smoothstep(wet,-.055,.045)*smoothstep(edge,0,.12);
   if (!immersion || groundHeight(tip.x,tip.z)>=tip.y) continue;
   const bladeSpeed = effort*1.18*(Math.sin(yaw)-Math.sin(oldSweep))/dt;
   const pressure = clamp((bladeSpeed-effort*speed*.34)/1.45,0,1);
   const load = smoothstep(phase,.32,.49)*(1-smoothstep(phase,.97,driveEnd));
   blade.force = effort*immersion*pressure*load;
   if (!blade.loaded && Math.abs(blade.force)>.035) {
    blade.loaded = true;
    onCue?.('row',centre,.76);
   }
  }
  const [left,right] = blades;
  // Scull with the free blade beside the deck. Keep making headway
  // while the stern is too close to the jetty to complete the turn.
  const sum = left.force + right.force;
  result.drive = sum*(available===1 && direction ? .78 : .5);
  result.torque = available===1 ? -turning*Math.abs(sum)*.5
   : turning ? (left.force-right.force)*.5 : 0;
  return result;
 }
 return {update,reset};
}
