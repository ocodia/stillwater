import * as T from '../assets/vendor/three.module.js';

function residentGeometry() {
 const shape = [
  [0, -.80], [.031, -.72], [.062, -.58], [.104, -.35], [.079, -.16], [0, 0],
 ];
 const body = new T.LatheGeometry(shape.map(([radius, x]) => new T.Vector2(radius, x)), 8);
 body.rotateZ(-Math.PI / 2).scale(1, 1, .67);
 const geometry = body.toNonIndexed();
 const points = Array.from(geometry.attributes.position.array);
 body.dispose();
 geometry.dispose();
 points.push(-.72, 0, 0, -.99, -.123, 0, -.92, 0, 0, -.72, 0, 0, -.92, 0, 0, -.99, .117, 0);
 const colours = [];
 const flank = new T.Color('#b08e63'), back = new T.Color('#575843'), belly = new T.Color('#d0bc94');
 const colour = new T.Color();
 for (let i = 0; i < points.length; i += 3) {
  const y = points[i + 1];
  colour.copy(flank).lerp(y < 0 ? belly : back, Math.min(1, Math.abs(y) * 9));
  colours.push(colour.r, colour.g, colour.b);
 }
 const fish = new T.BufferGeometry();
 fish.setAttribute('position', new T.Float32BufferAttribute(points, 3));
 fish.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
 fish.computeVertexNormals();
 return fish;
}

export function createTroutView(scene, population, water) {
 const maxDrawn = 32;
 const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .93, side: T.DoubleSide });
 material.onBeforeCompile = shader => {
  shader.uniforms.fishTime = water.uniforms.time;
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nuniform float fishTime;')
   .replace('#include <begin_vertex>', `#include <begin_vertex>
    float flex = smoothstep(.22, .98, -position.x);
    transformed.z += sin(fishTime * 11. + position.x * 5. + float(gl_InstanceID) * 1.7) * flex * flex * .11;
   `);
 };
 const batch = new T.InstancedMesh(residentGeometry(), material, maxDrawn);
 batch.name = 'Resident brown trout';
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 batch.frustumCulled = false;
 batch.visible = false;
 scene.add(batch);

 const pose = new T.Object3D();
 return function update(focus, hiddenFish, visibility) {
  batch.visible = Boolean(focus);
  if (!focus) return;
  const range = 28 + 35 * visibility;
  const nearby = [];
  for (const fish of population.fish) {
   if (fish === hiddenFish || fish.state === 'hooked') continue;
   const distance = fish.position.distanceToSquared(focus);
   if (distance <= range * range) nearby.push({ fish, distance });
  }
  nearby.sort((a, b) => a.distance - b.distance);
  batch.count = Math.min(nearby.length, maxDrawn);
  for (let i = 0; i < batch.count; i++) {
   const { fish } = nearby[i];
   pose.position.lerpVectors(fish.previous, fish.position, population.interpolation);
   pose.rotation.y = fish.yaw;
   pose.scale.setScalar(fish.lengthCm / 100 * 1.6);
   pose.updateMatrix();
   batch.setMatrixAt(i, pose.matrix);
  }
  batch.instanceMatrix.needsUpdate = true;
 };
}
