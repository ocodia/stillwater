import {PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget} from '../assets/vendor/three.module.js';

// Only landscape, actors, lights and sky belong in the mirror. Exclude the
// water itself, HUD markers, underwater effects and screen-space rain.
const mirrorLayer = 1;
export function reflectObject(root) {
 root.traverse(object => object.layers.enable(mirrorLayer));
}

export function createReflections(scene, water) {
 const mirror = new PerspectiveCamera();
 mirror.layers.set(mirrorLayer);
 const forward = new Vector3(), clip = new Vector4(), corner = new Vector4();
 const level = water.mesh.position.y;
 const plane = new Plane(new Vector3(0,1,0),-level);
 const eyePlane = new Plane();
 const target = new WebGLRenderTarget(1,1);
 const {reflectionMap,reflectionMatrix,reflectScene} = water.uniforms;
 reflectionMap.value = target.texture;

 return function renderReflection(renderer, camera, quality, surfaceView) {
  reflectScene.value = surfaceView && quality !== 'Eco' && camera.position.y > level + .15;
  if (!reflectScene.value) return;
  const width = quality === 'High' ? 1024 : 640;
  const height = Math.min(1024, Math.round(width/camera.aspect));
  target.setSize(Math.max(1, Math.round(height*camera.aspect)), Math.max(1,height));
  mirror.position.copy(camera.position);
  mirror.position.y = 2*level - camera.position.y;
  camera.getWorldDirection(forward);
  forward.y *= -1;
  mirror.lookAt(forward.add(mirror.position));
  mirror.updateMatrixWorld();
  const projection = mirror.projectionMatrix.copy(camera.projectionMatrix);

  // Overscan keeps ripples from fetching outside the reflected image.
  projection.elements[0] *= .89;
  projection.elements[5] *= .89;
  mirror.projectionMatrixInverse.copy(projection).invert();

  // Oblique near plane in mirror space clips away the lakebed without
  // changing the shader variants or clipping state of the main camera.
  eyePlane.copy(plane).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(...eyePlane.normal,eyePlane.constant);
  corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(mirror.projectionMatrixInverse);
  clip.multiplyScalar(2/clip.dot(corner));
  const m = projection.elements;
  m[2] = clip.x;
  m[6] = clip.y;
  m[10] = clip.z + 1;
  m[14] = clip.w;
  mirror.projectionMatrixInverse.copy(projection).invert();
  reflectionMatrix.value.multiplyMatrices(projection,mirror.matrixWorldInverse);
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(scene,mirror);
  renderer.setRenderTarget(previous);
 };
}
