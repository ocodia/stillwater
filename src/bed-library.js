import { GLTFLoader } from '../assets/vendor/GLTFLoader.js';

// The hand-placed studies and the wider loch share immutable source meshes.
const libraries = new Map();
export function bedLibrary(name) {
 if (!libraries.has(name)) {
  const url = new URL(`../assets/environment/${name}.glb`,import.meta.url);
  libraries.set(name,new GLTFLoader().loadAsync(url.href));
 }
 return libraries.get(name);
}
