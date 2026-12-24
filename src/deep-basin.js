// World-space granite outcrops around the deep-water gravel runs.
// Local coordinates run across and away from each survey.
export const basin = { x: 126, z: 47, size: 112 };

export function scatterBasin(place, types, rng) {
 function stone(cx, across, back, radius, rise, type) {
  const x = cx + (cx === 143 ? back : -.993*across + .12*back);
  const z = cx === 143 ? across : .12*across + .993*back;
  // Keep the two runs distinct where the char shelf meets the contour.
  if (cx === 108 && x > 125) return;
  place(types[type], x-basin.x, z, radius, rise, radius*(.65+.3*rng()), rng()*Math.PI*2);
 }
 for (const [cx,sign] of [[143,1],[108,-1]]) {
  // The taller shoulder is set back behind a broken, lower apron.
  for (const [u,v,r,h,t] of [
   [-13,2,4.1,3.7,2],[-19,-3,4.6,1.7,1],[-15,-4,2.1,1.2,2],
   [-8,1,1.75,1.05,2],[-23,7,3.6,2.4,0],[-11,10,3.1,1.6,1],
   [20,-2,3.3,2.6,0],[25,-5,2.75,1.6,0],[30,4,3.4,2.1,1],
   [32,0,2,1.1,2],[12,-1,1.2,.63,1],[9,-5,.98,.48,0],
   [-3,-6,1.36,.74,2],[-7,-4,.84,.4,1],[6,-3,.68,.39,2],
  ]) stone(cx,u*sign,v,r,h,t);
  for (let i=0;i<42;i++) {
   const u = rng()*58-28, v = rng()*24-7;
   if (Math.abs(u)<9 || (v<7 && Math.abs(u)<14)) continue;
   const r = .65 + rng()**2*2.1;
   stone(cx,u*sign,v,r,r*(.32+.45*rng()),i%3);
  }
 }
 // Scatter once across both sites to avoid doubling the gravel in between.
 for (let i=0;i<2350;i++) {
  const x = rng()*90-45, z = rng()*73-35;
  const r = .055 + .49*rng()**5;
  if ((Math.abs(z)<2 || Math.abs(x-17)<2) && r>.14) continue;
  place(types[i%3],x,z,r,r*(.32+.39*rng()),r*.76,rng()*6.28);
 }
}
