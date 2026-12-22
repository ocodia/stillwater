import * as T from '../assets/vendor/three.module.js';

import { useFishAsset } from './fish-assets.js';
import { createTrout } from './trout.js';

function troutGeometry() {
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

function fishBatch(scene, water, name, species, geometry, count, finish) {
 const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .93, side: T.DoubleSide, ...finish });
 material.onBeforeCompile = shader => {
  shader.uniforms.fishTime = water.uniforms.time;
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nuniform float fishTime;')
   .replace('#include <begin_vertex>', `#include <begin_vertex>
    float flex = smoothstep(.22, .98, -position.x);
    transformed.z += sin(fishTime * 11. + position.x * 5. + float(gl_InstanceID) * 1.7) * flex * flex * .11;
   `);
 };
 const batch = new T.InstancedMesh(geometry, material, count);
 batch.name = name;
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 batch.frustumCulled = false;
 batch.visible = false;
 scene.add(batch);
 useFishAsset(batch, species);
 return batch;
}

export function createTroutView(scene, population, water) {
 const maxDrawn = 32;
 const batch = fishBatch(scene, water, 'Resident brown trout', 'BrownTrout', troutGeometry(), maxDrawn);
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

function perchGeometry() {
 const profile = [
  [0, -.82], [.035, -.75], [.064, -.65], [.117, -.51], [.157, -.38], [.166, -.27],
  [.139, -.15], [.076, -.06], [0, 0],
 ];
 // Extra rings let the bars follow both flanks without a separate texture.
 const points = [];
 for (let i = 1; i < profile.length; i++) {
  const [radius, x] = profile[i - 1], [nextRadius, nextX] = profile[i];
  for (let j = 0; j < 4; j++) {
   points.push(new T.Vector2(T.MathUtils.lerp(radius, nextRadius, j / 4), T.MathUtils.lerp(x, nextX, j / 4)));
  }
 }
 points.push(new T.Vector2(0, 0));
 const lathe = new T.LatheGeometry(points, 12).rotateZ(-Math.PI / 2).scale(1, 1, .54);
 const body = lathe.toNonIndexed();
 const positions = Array.from(body.attributes.position.array), colours = [];
 lathe.dispose();
 body.dispose();
 const gold = new T.Color('#b8ad65'), olive = new T.Color('#66744b'), belly = new T.Color('#d6c694');
 const bar = new T.Color('#394533'), colour = new T.Color();
 for (let i = 0; i < positions.length; i += 3) {
  const x = positions[i], y = positions[i + 1];
  const stripe = T.MathUtils.smoothstep(Math.cos((x - y * .22) * 54), .0, .82);
  colour.copy(gold).lerp(y > 0 ? olive : belly, Math.min(1, Math.abs(y) * 5));
  colour.lerp(bar, stripe * T.MathUtils.smoothstep(y, -.12, .06) * T.MathUtils.smoothstep(-x, .12, .24) * .89);
  colours.push(colour.r, colour.g, colour.b);
 }
 function fin(tint, ...vertices) {
  colour.set(tint);
  positions.push(...vertices);
  for (let i = 0; i < vertices.length; i += 3) colours.push(colour.r, colour.g, colour.b);
 }
 fin('#697855', -.21,.14,0, -.29,.28,0, -.50,.12,0, -.29,.28,0, -.46,.23,0, -.50,.12,0);
 fin('#697855', -.51,.12,0, -.57,.18,0, -.69,.05,0);
 fin('#ab754b', -.74,0,0, -.99,.13,0, -.91,0,0, -.74,0,0, -.91,0,0, -.99,-.11,0);
 fin('#ba7847', -.32,-.14,0, -.43,-.226,0, -.51,-.10,0);
 fin('#ba7847', -.54,-.095,0, -.63,-.17,0, -.70,-.056,0);

 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
 geometry.computeVertexNormals();
 return geometry;
}

function localFishView(scene, population, water, name, species, geometry, baseRange, clarityRange, displayScale, finish) {
 const batch = fishBatch(scene, water, name, species, geometry, population.fish.length, finish);
 if (finish?.transparent) {
  // Keep deep fish readable through the cut face while the bed still occludes them.
  batch.renderOrder = 5;
 }
 const pose = new T.Object3D();
 pose.rotation.order = 'YXZ';
 return function update(focus, hiddenFish, visibility, scaleMultiplier = 1) {
  const range = baseRange + clarityRange * visibility;
  let count = 0;
  if (focus) {
   for (const fish of population.fish) {
    if (fish === hiddenFish || fish.state === 'hooked') continue;
    if (fish.position.distanceToSquared(focus) > range * range) continue;
    pose.position.lerpVectors(fish.previous, fish.position, population.interpolation);
    pose.rotation.set(0, fish.yaw, fish.pitch);
    pose.scale.setScalar(fish.lengthCm / 100 * displayScale * scaleMultiplier);
    pose.updateMatrix();
    batch.setMatrixAt(count++, pose.matrix);
   }
  }
  batch.visible = count > 0;
  batch.count = count;
  if (count) batch.instanceMatrix.needsUpdate = true;
 };
}

export function createPerchView(scene, population, water) {
 return localFishView(scene, population, water, 'Resident European perch', 'EuropeanPerch', perchGeometry(), 9, 20, 1.7);
}

function charGeometry() {
 const profile = [
  [0, -.83], [.029, -.80], [.035, -.70], [.064, -.58], [.091, -.48], [.109, -.37],
  [.108, -.27], [.095, -.17], [.069, -.09], [.040, -.023], [0, 0],
 ];
 const body = new T.LatheGeometry(profile.map(([radius, x]) => new T.Vector2(radius, x)), 16);
 body.rotateZ(-Math.PI / 2).scale(1, 1, .63);
 const faces = body.toNonIndexed();
 const positions = Array.from(faces.attributes.position.array), colours = [];
 body.dispose();
 faces.dispose();
 const back = new T.Color('#38505b'), sides = new T.Color('#91a69c'), belly = new T.Color('#dd8769'), spot = new T.Color('#f5c1a5');
 const colour = new T.Color();
 for (let i = 0; i < positions.length; i += 3) {
  const x = positions[i], y = positions[i + 1], z = positions[i + 2];
  colour.copy(sides).lerp(y > 0 ? back : belly, Math.min(1, Math.abs(y) * 10));
  const fleck = Math.sin(x * 112 + y * 79 + z * 46);
  if (x < -.15 && x > -.66 && Math.abs(z) > .044 && fleck > .91) colour.lerp(spot, .85);
  colours.push(colour.r, colour.g, colour.b);
 }
 function fin(tint, ...vertices) {
  colour.set(tint);
  positions.push(...vertices);
  for (let i = 0; i < vertices.length; i += 3) colours.push(colour.r, colour.g, colour.b);
 }
 fin('#557271', -.74,0,0, -.99,.106,0, -.92,0,0, -.74,0,0, -.92,0,0, -.99,-.102,0);
 fin('#4d686d', -.25,.10,0, -.382,.207,0, -.481,.087,0);
 fin('#4d686d', -.60,.052,0, -.684,.108,0, -.723,.038,0);
 fin('#d4896b', -.58,-.06,0, -.663,-.139,0, -.694,-.045,0);
 for (const side of [-1, 1]) {
  fin('#c18569', -.211,-.047,.052 * side, -.374,-.122,.092 * side, -.307,-.064,.057 * side);
  fin('#e0aa8a', -.211,-.047,.052 * side, -.358,-.114,.086 * side, -.374,-.122,.092 * side);
 }
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
 geometry.computeVertexNormals();
 return geometry;
}

export function createCharView(scene, population, water) {
 return localFishView(scene, population, water, 'Resident Arctic char', 'ArcticChar', charGeometry(), 24, 32, 1.75, {
  transparent: true, forceSinglePass: true,
 });
}

function createFishModel(scene, name, species, geometry, finish = {}, onReady) {
 const phase = { value: 0 }, bend = { value: .07 };
 const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide, ...finish });
 material.onBeforeCompile = shader => {
  shader.uniforms.swimPhase = phase;
  shader.uniforms.tailBend = bend;
  shader.vertexShader = shader.vertexShader
   .replace('#include <common>', '#include <common>\nuniform float swimPhase, tailBend;')
   .replace('#include <begin_vertex>', `#include <begin_vertex>
    float flex = smoothstep(.22, .98, -position.x);
    transformed.z += sin(swimPhase + position.x * 5.) * flex * flex * tailBend;
   `);
 };
 const model = new T.Mesh(geometry, material);
 model.name = name;
 if (finish.transparent) model.renderOrder = 5;
 model.rotation.order = 'YXZ';
 model.visible = false;
 scene.add(model);
 useFishAsset(model, species, onReady);
 return {
  model,
  swim(time, effort) {
   phase.value = time;
   bend.value = T.MathUtils.lerp(.03, .14, effort);
  },
 };
}

export function createPerchModel(scene) {
 return createFishModel(scene, 'European perch', 'EuropeanPerch', perchGeometry());
}

export function createCharModel(scene) {
 return createFishModel(scene, 'Arctic char', 'ArcticChar', charGeometry(), { transparent: true, forceSinglePass: true });
}

// Preserve the line attachment and current pose even if loading finishes mid-fight.
export function createTroutModel(scene) {
 const fallback = createTrout(scene);
 const group = fallback.model;
 const parts = [...group.children];
 let swim = fallback.swim;
 const fish = createFishModel(group, 'Trout skin', 'BrownTrout', new T.BufferGeometry(), {}, () => {
  group.remove(...parts);
  for (const part of parts) {
   part.geometry.dispose();
   part.material.map?.dispose();
   part.material.dispose();
  }
  fish.model.visible = true;
  swim = fish.swim;
 });
 return { model: group, swim: (phase, effort) => swim(phase, effort) };
}
