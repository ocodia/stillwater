import { GLTFLoader } from '../assets/vendor/GLTFLoader.js';

let library;

// Keep each existing material's swim shader and underwater draw settings.
// Both the shoal and the single fish on the line share immutable mesh data.
export function useFishAsset(target, species, onReady) {
 if (typeof document === 'undefined') return;
 library ??= new GLTFLoader().loadAsync(new URL('../assets/models/fish.glb', import.meta.url).href)
  .then(({ scene }) => {
   const models = new Map();
   for (const name of ['BrownTrout', 'EuropeanPerch', 'ArcticChar']) {
    const mesh = scene.getObjectByName(name);
    if (!mesh?.geometry?.attributes.uv || !mesh.material?.map) throw new Error('Missing fish mesh or skin ' + name);
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.boundingSphere.radius += .15; // allowance for the animated tail
    models.set(name, mesh);
   }
   return models;
  })
  .catch(error => console.warn('Using procedural fish', error));
 library.then(models => {
  if (!models) return;
  const source = models.get(species);
  target.geometry.dispose();
  target.geometry = source.geometry;
  target.material.vertexColors = false;
  target.material.map = source.material.map;
  target.material.roughness = source.material.roughness;
  target.material.needsUpdate = true;
  onReady?.();
 });
}
