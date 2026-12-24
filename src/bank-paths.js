// Centre lines in metres, shared by terrain shading and plant clearance.
export const paths = [
 [[270.8,45],[272.3,45.5],[272.5,47.1],[271.9,50.3],[272.45,53.4],[274.2,54]],
 [[271.9,50.3],[271.15,52.4],[271.3,55.2],[270.4,57.9],[269.3,60.5]],
];

export function pathDistance(x,z) {
 let best=Infinity;
 for (const track of paths) for(let i=1;i<track.length;i++) {
  const [a,b]=track[i-1], dx=track[i][0]-a, dz=track[i][1]-b;
  const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
  best=Math.min(best,Math.hypot(x-a-t*dx,z-b-t*dz));
 }
 return best;
}

const line = p => 'vec2('+p.map(v=>v.toFixed(2)).join(',')+')';
export const pathShader = paths.map((track,k)=>track.slice(1).map((p,i)=>`
 {
  vec2 d=${line(p)}-${line(track[i])}, v=q-${line(track[i])};
  float dist=length(v-d*clamp(dot(v,d)/dot(d,d),0.,1.));
  worn[${k}]=min(worn[${k}],dist);
 }`).join('')).join('');
