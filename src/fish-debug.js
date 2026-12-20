import * as T from '../assets/vendor/three.module.js';

export function connectFishDebug(scene, population, water) {
 const panel = document.querySelector('#fish-debug');
 const positions = panel.querySelector('#fish-debug-positions');
 const routes = panel.querySelector('#fish-debug-routes');
 const decisions = panel.querySelector('#fish-debug-decisions');
 const selectedId = panel.querySelector('#fish-debug-id');
 const summary = panel.querySelector('#fish-debug-count');
 const inspector = panel.querySelector('#fish-debug-inspector');
 const latest = panel.querySelector('#fish-debug-events');
 const worldPositions = new T.BufferAttribute(new Float32Array(population.fish.length * 3), 3).setUsage(T.DynamicDrawUsage);
 const colours = new T.BufferAttribute(new Float32Array(population.fish.length * 3), 3).setUsage(T.DynamicDrawUsage);
 const routePositions = new T.BufferAttribute(new Float32Array(population.fish.length * 12), 3).setUsage(T.DynamicDrawUsage);
 const markerMaterial = new T.PointsMaterial({
  size: 5, sizeAttenuation: false, vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
 });
 markerMaterial.onBeforeCompile = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
   float radius = length(gl_PointCoord - vec2(.5));
   if (radius > .5) discard;
   diffuseColor.rgb *= mix(1., .12, smoothstep(.30, .44, radius));
  `);
 };
 const points = new T.Points(new T.BufferGeometry().setAttribute('position', worldPositions).setAttribute('color', colours), markerMaterial);
 const lines = new T.LineSegments(new T.BufferGeometry().setAttribute('position', routePositions),
  new T.LineBasicMaterial({ color: '#26515a', depthTest: false, depthWrite: false, fog: false, transparent: true, opacity: .58 }));
 points.name = 'Debug trout positions';
 lines.name = 'Debug trout routes';
 points.frustumCulled = lines.frustumCulled = false;
 points.renderOrder = lines.renderOrder = 12;
 scene.add(points, lines);
 panel.hidden = false;
 selectedId.max = population.fish.length;
 summary.textContent = `${population.fish.length} trout · ${population.habitatCount} connected water cells`;
 const moving = new T.Color('#68dac9'), interested = new T.Color('#ffbf69'), held = new T.Color('#ff8270');
 const dayRoute = new T.Color('#26515a'), nightRoute = new T.Color('#77e5d8');
 const point = new T.Vector3();
 let lastUpdate = -1;

 return function update(focus, bait) {
  points.visible = panel.open && positions.checked;
  lines.visible = panel.open && routes.checked;
  inspector.hidden = latest.hidden = !decisions.checked;
  if (!panel.open) return;
  const reference = bait ?? focus;
  let nearest = null, nearestDistance = Infinity;
  if (points.visible || lines.visible || decisions.checked) {
   for (const [index, fish] of population.fish.entries()) {
    point.lerpVectors(fish.previous, fish.position, population.interpolation);
    const { x, y, z } = point;
    if (points.visible) {
     worldPositions.setXYZ(index, x, y, z);
     const colour = fish.state === 'investigating' ? interested : fish.state === 'biting' || fish.state === 'hooked' ? held : moving;
     colours.setXYZ(index, colour.r, colour.g, colour.b);
    }
    if (lines.visible) {
     const start = index * 4;
     routePositions.setXYZ(start, x, y, z);
     routePositions.setXYZ(start + 1, x + Math.cos(fish.yaw) * (2 + fish.speed * 3), y, z - Math.sin(fish.yaw) * (2 + fish.speed * 3));
     routePositions.setXYZ(start + 2, x, y, z);
     const goal = fish.state === 'investigating' && bait ? bait : fish.goal;
     routePositions.setXYZ(start + 3, goal.x, goal.y ?? y, goal.z);
    }
    const distance = point.distanceToSquared(reference);
    if (distance < nearestDistance) {
     nearestDistance = distance;
     nearest = fish;
    }
   }
   if (points.visible) worldPositions.needsUpdate = colours.needsUpdate = true;
  if (lines.visible) {
   routePositions.needsUpdate = true;
   lines.material.color.copy(dayRoute).lerp(nightRoute, 1 - T.MathUtils.smoothstep(water.uniforms.ambientLight.value, .26, .60));
  }
  }

  if (!decisions.checked || population.time - lastUpdate < .25) return;
  lastUpdate = population.time;
  const fish = population.fish.find(item => item.id === selectedId.valueAsNumber) ?? population.visitor ?? nearest;
  if (!fish) return;
  const depth = Math.max(0, water.renderedHeight(fish.position.x, fish.position.z) - fish.position.y);
  const baitDistance = bait ? ` · ${fish.position.distanceTo(bait).toFixed(1)} m from bait` : '';
  const assessment = population.assessBait(fish);
  inspector.textContent = `#${fish.id} · ${fish.state} · ${depth.toFixed(1)} m deep · ${fish.speed.toFixed(1)} m/s\n`
   + `Feeding drive ${Math.round(fish.appetite * 100)}% · Alertness ${Math.round(fish.stress * 100)}%${baitDistance}\n${fish.reason}`
   + (assessment && assessment !== fish.reason ? `\nBait now · ${assessment}` : '')
   + (fish.explanation && fish.reason !== fish.explanation ? `\nLast decision · ${fish.explanation}` : '');
  const events = (selectedId.value ? population.events.filter(event => event.id === fish.id) : population.events).slice(-5).reverse();
  latest.textContent = events.map(event => `#${event.id} · ${event.reason}`).join('\n');
 }
}
