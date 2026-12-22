import * as T from '../assets/vendor/three.module.js';

function shoalSummary(name, members) {
 const counts = { cover: 0, scattered: 0, returning: 0, away: 0 };
 for (const fish of members) {
  if (fish.state === 'shoaling' || fish.state === 'feeding') counts.cover++;
  else if (fish.state === 'fleeing' || fish.state === 'hiding') counts.scattered++;
  else if (fish.state === 'regrouping') counts.returning++;
  else counts.away++;
 }
 const parts = [`${counts.cover}/${members.length} at cover`];
 if (counts.scattered) parts.push(`${counts.scattered} scattered`);
 if (counts.returning) parts.push(`${counts.returning} regrouping`);
 if (counts.away) parts.push(`${counts.away} drawn to the line`);
 return `${name} · ${parts.join(' · ')}`;
}

export function connectFishDebug(scene, trout, perch, char, water, onFollow) {
 const panel = document.querySelector('#fish-debug');
 const selection = panel.querySelector('#fish-debug-population');
 const positions = panel.querySelector('#fish-debug-positions');
 const routes = panel.querySelector('#fish-debug-routes');
 const decisions = panel.querySelector('#fish-debug-decisions');
 const selectedId = panel.querySelector('#fish-debug-id');
 const stopFollowing = panel.querySelector('#fish-debug-stop');
 const summary = panel.querySelector('#fish-debug-count');
 const shoalDetails = panel.querySelector('#fish-debug-shoals');
 const inspector = panel.querySelector('#fish-debug-inspector');
 const latest = panel.querySelector('#fish-debug-events');
 const adults = perch.fish.filter(fish => fish.route);
 const members = new Map(perch.shoals.map(shoal => [shoal, perch.fish.filter(fish => fish.shoal === shoal)]));
 const habitats = perch.areas.map(area => ({
  area,
  shoals: perch.shoals.filter(shoal => shoal.area === area),
  fish: perch.fish.filter(fish => fish.area === area),
 }));
 const views = new Map([
  ['trout', { name: 'Brown trout', population: trout, fish: trout.fish, shoals: [] }],
  ['char', { name: 'Arctic char', population: char, fish: char.fish, shoals: [] }],
  ['perch', { name: 'All perch', population: perch, fish: perch.fish, shoals: perch.shoals }],
  ['adults', { name: 'Solitary perch', population: perch, fish: adults, shoals: [] }],
  ...habitats.map(({ area, fish, shoals }) => [area.id, { name: area.name, population: perch, fish, shoals }]),
  ...perch.shoals.map(shoal => [shoal.id, { name: shoal.name, population: perch, fish: members.get(shoal), shoals: [shoal] }]),
 ]);
 for (const id of ['trout', 'char', 'perch', 'adults']) selection.add(new Option(views.get(id).name, id));
 for (const { area, shoals } of habitats) {
  const options = document.createElement('optgroup');
  options.label = area.name;
  options.append(new Option('All at ' + area.name, area.id));
  for (const shoal of shoals) options.append(new Option(shoal.name, shoal.id));
  selection.append(options);
 }

 const pointLimit = Math.max(trout.fish.length, perch.fish.length, char.fish.length);
 const perchVertices = perch.fish.length * 6 + adults.reduce((sum, fish) => sum + fish.route.length * 2, 0);
 const charVertices = char.fish.reduce((sum, fish) => sum + 4 + fish.route.length * 2, 0);
 const lineLimit = Math.max(trout.fish.length * 4, perchVertices, charVertices);
 const buffer = count => new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
 const worldPositions = buffer(pointLimit), colours = buffer(pointLimit);
 const routePositions = buffer(lineLimit), routeColours = buffer(lineLimit);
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
 const path = new T.BufferGeometry().setAttribute('position', routePositions).setAttribute('color', routeColours);
 const lines = new T.LineSegments(path,
  new T.LineBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, fog: false, transparent: true, opacity: .64 }));
 points.name = 'Debug fish positions';
 lines.name = 'Debug fish routes';
 points.frustumCulled = lines.frustumCulled = false;
 points.renderOrder = lines.renderOrder = 12;
 scene.add(points, lines);

 const moving = new T.Color('#68dac9'), interested = new T.Color('#ffbf69'), held = new T.Color('#ff8270');
 const selected = new T.Color('#fff6df');
 const dayRoute = new T.Color('#26515a'), nightRoute = new T.Color('#77e5d8'), troutRoute = new T.Color();
 const shoalColours = new Map(perch.shoals.map(shoal => [shoal.id, new T.Color(shoal.colour ?? shoal.area.colour)]));
 const solitary = new T.Color('#d6b4f3');
 const deepFish = new T.Color('#f7a38e');
 const point = new T.Vector3(), head = new T.Vector3(), next = new T.Vector3(), previous = new T.Vector3();
 const centres = new Map(perch.shoals.map(shoal => [shoal, new T.Vector3()]));
 const rows = new Map([...habitats.map(({ area }) => area), ...perch.shoals].map(group => {
  const row = document.createElement('p');
  row.style.color = group.colour ?? group.area.colour;
  shoalDetails.append(row);
  return [group, row];
 }));
 let lastUpdate = -Infinity, routeCount = 0, followed = null;

 function appendLine(from, to, colour) {
  routePositions.setXYZ(routeCount, from.x, from.y, from.z);
  routeColours.setXYZ(routeCount++, colour.r, colour.g, colour.b);
  routePositions.setXYZ(routeCount, to.x, to.y, to.z);
  routeColours.setXYZ(routeCount++, colour.r, colour.g, colour.b);
 }

 function markCentres(shoals, interpolation) {
  for (const shoal of shoals) {
   const centre = centres.get(shoal).set(0, 0, 0);
   let count = 0;
   for (const fish of members.get(shoal)) {
    if (fish.state === 'hooked') continue;
    centre.add(point.lerpVectors(fish.previous, fish.position, interpolation));
    count++;
   }
   if (count) centre.divideScalar(count);
  }
 }

 function markRoute(fish, colour, bait, isTrout) {
  const reach = isTrout ? 2 + fish.speed * 3 : .38 + fish.speed * .48;
  head.set(point.x + Math.cos(fish.yaw) * reach, point.y, point.z - Math.sin(fish.yaw) * reach);
  appendLine(point, head, colour);
  if (fish.state === 'hooked' || fish.state === 'biting') return;
  const target = fish.state === 'investigating' && bait ? bait : fish.goal;
  next.set(target.x, target.y ?? point.y, target.z);
  appendLine(point, next, colour);
  if (fish.shoal) appendLine(point, centres.get(fish.shoal), colour);
  if (!fish.route) return;
  const route = fish.route;
  for (const [index, stop] of route.entries()) {
   const following = route[(index + 1) % route.length];
   previous.set(stop.x, Math.max(stop.floor, water.renderedHeight(stop.x, stop.z) - fish.depth - .23), stop.z);
   next.set(following.x, Math.max(following.floor, water.renderedHeight(following.x, following.z) - fish.depth - .23), following.z);
   appendLine(previous, next, colour);
  }
 }

 function setSelection() {
  const view = views.get(selection.value);
  clearFollow();
  selectedId.max = view.population.fish.length;
  if (view.population === trout) summary.textContent = `${trout.fish.length} trout · ${trout.habitatCount} connected water cells`;
  else if (view.population === char) summary.textContent = `${char.fish.length} Arctic char`;
  else summary.textContent = `${view.fish.length} perch${selection.value === 'perch' ? ` · ${adults.length} solitary` : ''}`;
 }

 function syncFollow() {
  const { fish, population } = views.get(selection.value);
  const resident = fish.find(item => item.id === selectedId.valueAsNumber) ?? null;
  if (resident !== followed) {
   followed = resident;
   onFollow(followed, population);
  }
  stopFollowing.hidden = !followed;
  lastUpdate = -Infinity;
 }

 function clearFollow() {
  selectedId.value = '';
  syncFollow();
 }

 selection.onchange = setSelection;
 selectedId.oninput = syncFollow;
 selectedId.onchange = syncFollow;
 stopFollowing.onclick = clearFollow;
 decisions.onchange = () => { lastUpdate = -Infinity; };
 panel.ontoggle = () => { lastUpdate = -Infinity; };
 setSelection();
 panel.hidden = false;

 function update(focus, bait, onLine) {
  const view = views.get(selection.value);
  const { population, fish, shoals } = view;
  const isTrout = population === trout;
  points.visible = panel.open && positions.checked;
  lines.visible = panel.open && routes.checked;
  inspector.hidden = latest.hidden = !decisions.checked;
  shoalDetails.hidden = !decisions.checked || !shoals.length;
  if (!panel.open) return;
  const reference = bait ?? focus;
  const inspect = decisions.checked && population.time - lastUpdate >= .25;
  const pinned = selectedId.valueAsNumber;
  let nearest = null, nearestDistance = Infinity;
  routeCount = 0;
  if (lines.visible) {
   markCentres(shoals, population.interpolation);
   troutRoute.copy(dayRoute).lerp(nightRoute, 1 - T.MathUtils.smoothstep(water.uniforms.ambientLight.value, .26, .60));
  }
  if (points.visible || lines.visible || inspect) {
   for (const [index, resident] of fish.entries()) {
    point.lerpVectors(resident.previous, resident.position, population.interpolation);
    const groupColour = resident.shoal ? shoalColours.get(resident.shoal.id) : population === char ? deepFish : solitary;
    const onHook = resident.state === 'biting' || resident.state === 'hooked';
    if (points.visible) {
     let colour = isTrout ? moving : groupColour;
     if (onHook) colour = held;
     else if (resident.id === pinned) colour = selected;
     else if (isTrout && resident.state === 'investigating') colour = interested;
     worldPositions.setXYZ(index, point.x, point.y, point.z);
     colours.setXYZ(index, colour.r, colour.g, colour.b);
    }
    if (lines.visible) markRoute(resident, isTrout ? troutRoute : groupColour, bait, isTrout);
    if (inspect) {
     const distance = point.distanceToSquared(reference);
     if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = resident;
     }
    }
   }
  }
  if (points.visible) {
   points.geometry.setDrawRange(0, fish.length);
   worldPositions.needsUpdate = colours.needsUpdate = true;
  }
  if (lines.visible) {
   path.setDrawRange(0, routeCount);
   routePositions.needsUpdate = routeColours.needsUpdate = true;
  }
  if (!inspect) return;
  lastUpdate = population.time;
  const showAreas = selection.value === 'perch';
  for (const { area, fish } of habitats) {
   const row = rows.get(area);
   row.hidden = !showAreas;
   if (showAreas) row.textContent = shoalSummary(area.name, fish.filter(resident => resident.shoal));
  }
  for (const shoal of perch.shoals) {
   const row = rows.get(shoal);
   row.hidden = showAreas || !shoals.includes(shoal);
   if (!row.hidden) {
    row.textContent = shoalSummary(shoal.name, members.get(shoal));
   }
  }
  const watched = onLine ?? population.visitor;
  const resident = fish.find(item => item.id === pinned) ?? (fish.includes(watched) ? watched : nearest);
  if (!resident) return;
  const depth = Math.max(0, water.renderedHeight(resident.position.x, resident.position.z) - resident.position.y);
  const baitDistance = bait ? ` · ${resident.position.distanceTo(bait).toFixed(1)} m from bait` : '';
  const assessment = population.assessBait?.(resident);
  let group = '';
  let waterProfile = '';
  if (resident.shoal) group = `\n${resident.shoal.name} · ${resident.lengthCm} cm`;
  if (resident.route) {
   const region = population === char ? resident.basin : `Solitary perch · ${resident.area.name}`;
   group = `\n${region} · ${resident.lengthCm} cm · waypoint ${resident.waypoint + 1}/${resident.route.length}`;
  }
  if (population === char) {
   const { temperature, oxygen, plankton } = population.profileAt(resident);
   waterProfile = `\n${temperature.toFixed(1)} °C · O₂ ${oxygen.toFixed(1)} mg/L · Plankton ${Math.round(plankton * 100)}%`;
  }
  inspector.textContent = `#${resident.id} · ${resident.state} · ${depth.toFixed(1)} m deep · ${resident.speed.toFixed(1)} m/s${group}\n`
   + `Feeding drive ${Math.round(resident.appetite * 100)}%${isTrout ? ` · Alertness ${Math.round(resident.stress * 100)}%` : ''}${baitDistance}\n${resident.reason}`
   + waterProfile
   + (assessment && assessment !== resident.reason ? `\nBait now · ${assessment}` : '')
   + (resident.explanation && resident.reason !== resident.explanation ? `\nLast decision · ${resident.explanation}` : '');
  const ids = new Set(fish.map(item => item.id));
  const events = population.events.filter(event => selectedId.value ? event.id === resident.id : ids.has(event.id)).slice(-5).reverse();
  latest.textContent = events.map(event => `#${event.id} · ${event.reason}`).join('\n');
 }

 return { update, clearFollow };
}
