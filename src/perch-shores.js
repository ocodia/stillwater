import { MathUtils } from '../assets/vendor/three.module.js';
import { random } from './random.js';

const { lerp } = MathUtils;
export const reedbankArea = { id: 'reedbank', name: 'Reedbank shore', colour: '#68e1eb' };

// Traces along the waterline of the three marked stretches in Overview.
const shores = [
 {
  area: reedbankArea, side: 1, shoals: 4, adultStops: [.31, .76],
  edge: [[173, 329], [193, 307], [212, 275], [230, 242], [242, 205], [257, 166], [263, 125], [265, 90], [264, 79]],
 },
 {
  area: { id: 'northwest', name: 'Northwest reeds', colour: '#91e4a3' }, side: -1, shoals: 4, adultStops: [.30, .76],
  edge: [[-192, -347], [-186, -378], [-179, -424], [-169, -461], [-156, -493], [-136, -513], [-114, -516], [-89, -508], [-69, -504]],
 },
 {
  area: { id: 'northeast', name: 'Northeast reeds', colour: '#f2b885' }, side: 1, shoals: 3, adultStops: [.53],
  edge: [[172, -342], [166, -373], [158, -406], [148, -433], [137, -452], [121, -462], [100, -465], [78, -458], [60, -456]],
 },
];

function traceWaterline(edge, side, groundHeight) {
 const stations = [];
 for (let index = 1; index < edge.length; index++) {
  const [ax, az] = edge[index - 1], [bx, bz] = edge[index];
  const length = Math.hypot(bx - ax, bz - az);
  const dx = side * (bz - az) / length, dz = side * (ax - bx) / length;
  const steps = Math.ceil(length / 1.55);
  for (let i = 0; i < steps; i++) {
   const x = lerp(ax, bx, i / steps), z = lerp(az, bz, i / steps);
   const depthAt = offset => groundHeight(x + dx * offset, z + dz * offset);
   let crossing = null;
   for (let offset = -12; offset < 12; offset++) {
    if (depthAt(offset) < 0 || depthAt(offset + 1) >= 0) continue;
    if (crossing === null || Math.abs(offset) < Math.abs(crossing)) crossing = offset;
   }
   if (crossing === null) continue;
   let land = crossing, water = crossing + 1;
   for (let j = 0; j < 6; j++) {
    const middle = (land + water) / 2;
    if (depthAt(middle) < 0) water = middle;
    else land = middle;
   }
   stations.push({ x: x + dx * water, z: z + dz * water, dx, dz, offshore: Math.atan2(dz, dx) });
  }
 }
 return stations;
}

function pointOffshore(station, depth, groundHeight) {
 const { x, z, dx, dz, offshore } = station;
 let deepest = { x, z, offshore }, floor = 0;
 for (let distance = 1; distance <= 22; distance += .5) {
  const sx = x + dx * distance, sz = z + dz * distance;
  const y = groundHeight(sx, sz);
  if (y <= -depth) return { x: sx, z: sz, offshore };
  if (y < floor) {
   deepest = { x: sx, z: sz, offshore };
   floor = y;
  }
 }
 return deepest;
}

export function createPerchShoreCover(groundHeight) {
 const rng = random(857);
 return shores.map(({ area, side, edge, shoals, adultStops }) => {
  const stations = traceWaterline(edge, side, groundHeight);
  const at = portion => stations[Math.round(portion * (stations.length - 1))];
  const sites = Array.from({ length: shoals }, (_, i) => ({
   ...pointOffshore(at((i + .5) / shoals), 1.65, groundHeight),
   id: `${area.id}-${i + 1}`, name: `${area.name} shoal ${i + 1}`, area,
  }));
  const routes = adultStops.map(centre => [
   [-.09, 2.1], [-.045, 3.3], [.055, 3.6], [.10, 2.35], [.024, 1.8],
  ].map(([offset, depth]) => pointOffshore(at(centre + offset), depth, groundHeight)));

  const beds = [];
  for (let i = 0; i < stations.length; i += 24) {
   const reeds = [];
   for (const { x, z, dx, dz } of stations.slice(i, i + 24)) {
    if (rng() < .28) continue;
    const tuftOffset = .45 + rng() * 2.2;
    const count = 2 + Math.floor(rng() * 4);
    for (let j = 0; j < count; j++) {
     const across = tuftOffset + (rng() - .5) * 1.5, along = (rng() - .5) * 3.2;
     const rx = x + dx * across - dz * along, rz = z + dz * across + dx * along;
     const y = groundHeight(rx, rz);
     if (y < -1.55 || y > .24) continue;
     reeds.push({
      x: rx, y, z: rz, sx: .69 + rng() * .49, sy: (.72 + rng() * 1.06 - y) / 1.48,
      sz: .82, yaw: rng() * Math.PI * 2, tint: .72 + rng() * .28,
     });
    }
   }
   if (reeds.length) beds.push(reeds);
  }
  return { area, sites, routes, beds };
 });
}
