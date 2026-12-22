const walkSpeed = 3.2;
const maxGrade = .75;
const dryGround = .38;
const bodyRadius = .33;
const deckEdgeMargin = .18;
const startFacing = Math.PI / 2;

export function createWalker(world, groundHeight, onCue) {
 const { deck, spawn, fisherman, bothy, legs, arms } = world;
 const position = fisherman.position;
 let phase = 0, stride = 0, onWood = false;

 function setPose() {
  const swing = Math.sin(phase) * stride;
  legs[0].rotation.x = swing;
  legs[1].rotation.x = -swing;
  arms[0].rotation.x = -swing * .7;
  arms[1].rotation.x = swing * .7;
 }

 function stop() {
  phase = stride = 0;
  setPose();
 }

 function reset() {
  position.copy(spawn);
  fisherman.rotation.y = startFacing;
  stop();
 }

 function tryStep(x, z) {
  if (x > bothy.minX - bodyRadius && x < bothy.maxX + bodyRadius
      && z > bothy.minZ - bodyRadius && z < bothy.maxZ + bodyRadius) return false;
  for (const obstacles of [world.landingObstacles,world.headlandObstacles]) {
   if (!obstacles) continue;
   for (const obstacle of obstacles) {
    const dx = x - obstacle.x, dz = z - obstacle.z;
    if (dx*dx + dz*dz < (obstacle.radius + bodyRadius)**2) return false;
   }
  }
  const onDeck = x >= deck.minX + deckEdgeMargin && x <= deck.maxX - deckEdgeMargin
   && Math.abs(z - deck.z) <= deck.width / 2 - deckEdgeMargin;
  const ground = groundHeight(x, z);
  const y = onDeck ? Math.max(deck.y, ground) : ground;
  const distance = Math.hypot(x - position.x, z - position.z);
  if (y < dryGround || Math.abs(y - position.y) > maxGrade * distance) return false;
  onWood = onDeck && deck.y >= ground;
  position.set(x, y, z);
  return true;
 }

 function update(forward, right, yaw, dt) {
  const input = Math.hypot(forward, right);
  const startX = position.x, startZ = position.z;
  if (input > 0) {
   const scale = walkSpeed * dt / input;
   const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * right) * scale;
   const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * scale;
   // Slide along a boundary when only one component is blocked.
   if (!tryStep(startX + dx, startZ + dz)) {
    if (dx) tryStep(startX + dx, startZ);
    if (dz) tryStep(position.x, startZ + dz);
   }
  }
  const dx = position.x - startX, dz = position.z - startZ;
  const traveled = Math.hypot(dx, dz);
  if (traveled > 0) {
   const turn = Math.atan2(dx, dz) - fisherman.rotation.y;
   fisherman.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 16));
   const previousStep = Math.floor(phase / Math.PI + .5);
   phase += traveled * 4;
   if (Math.floor(phase / Math.PI + .5) > previousStep) onCue?.(onWood ? 'woodStep' : 'bankStep', position, .83);
  }
  stride += ((traveled > 0 ? .38 : 0) - stride) * (1 - Math.exp(-dt * 13));
  setPose();
 }

 reset();
 return { position, reset, stop, update };
}
