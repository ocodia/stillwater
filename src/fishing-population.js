export function createFishingPopulation(trout, perch, char) {
 const populations = [trout, perch, char].filter(Boolean);
 const species = { 'brown-trout': trout, 'european-perch': perch, 'arctic-char': char };
 const owner = fish => species[fish.species];
 const claim = () => trout.claim ?? perch?.claim ?? char?.claim ?? null;
 const canBite = () => !claim();
 let bait = null;

 return {
  update(dt, conditions) {
   for (const population of populations) population.update(dt, conditions, canBite);
  },
  setBait(position, moving, rig = 'float') {
   bait = position;
   trout.setBait(position, moving);
   perch?.setBait(position, moving);
   char?.setBait(rig === 'bottom' ? position : null, moving);
  },
  disturb(position, strength, radius) {
   for (const population of populations) population.disturb?.(position, strength, radius);
  },
  hook(fish) { return fish ? owner(fish).hook(fish) : false; },
  trackHooked(fish, position, yaw) { owner(fish).trackHooked(fish, position, yaw); },
  recover(fish, reason) { if (fish) owner(fish).recover(fish, reason); },
  interpolationFor(fish) { return owner(fish).interpolation; },
  get claim() { return claim(); },
  get visitor() {
   if (!bait) return null;
   let nearest = null, closest = Infinity;
   for (const population of populations) {
    const fish = population.visitor;
    if (!fish) continue;
    const distance = fish.position.distanceToSquared(bait);
    if (distance >= closest) continue;
    closest = distance;
    nearest = fish;
   }
   return nearest;
  },
 };
}
