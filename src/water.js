import * as T from '../assets/vendor/three.module.js';
const waterLevel = .04;
const width = 680, depth = 1250, columns = 100, rows = 150;
const cellWidth = width / columns, cellDepth = depth / rows;

export function createWater(scene){
 const uniforms={time:{value:0},wind:{value:.8},sky:{value:new T.Color('#b9d7d4')},sun:{value:new T.Vector3(-.45,.5,.3).normalize()},fogColor:{value:new T.Color('#b9d7d4')}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:`
 uniform float time,wind;varying vec3 world;varying vec3 vNormal;
 void main(){vec3 p=position;float a=p.x*.12+p.z*.07+time*.75;float b=p.x*.06-p.z*.15+time*.49;float d=p.x*.24+p.z*.11-time*.9;p.y+=wind*(.085*sin(a)+.055*sin(b)+.016*sin(d));vNormal=normalize(vec3(-wind*(.0102*cos(a)+.0033*cos(b)+.00384*cos(d)),1.,-wind*(.00595*cos(a)-.00825*cos(b)+.00176*cos(d))));world=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`
 uniform float time,wind;uniform vec3 sky,sun,fogColor;varying vec3 world;varying vec3 vNormal;
 void main(){vec2 p=world.xz;float ang=atan(p.y/520.,p.x/240.);float r=length(p/vec2(240.,520.));float shore=r-(1.+.075*sin(ang*5.)+.06*cos(ang*3.)+.025*sin(ang*11.));float isl=length((p-vec2(38.,-120.))/vec2(53.,78.));float depth=max(0.,min(-shore*40.,(isl-.72)*19.));float rip=sin(p.x*.82+p.y*.41+time*1.2)*sin(p.x*.27-p.y*.67-time*.9);vec3 n=normalize(vNormal+vec3(.024*rip,0.,.018*cos(p.x*.41-p.y*.58+time)));vec3 view=normalize(cameraPosition-world);float fres=pow(1.-max(dot(n,view),0.),3.);vec3 col=mix(vec3(.22,.48,.43),vec3(.035,.19,.21),smoothstep(0.,12.,depth));col=mix(col,sky,fres*.76);float shine=pow(max(dot(reflect(-normalize(sun),n),view),0.),80.);col+=vec3(.8,.67,.42)*shine*.45;col+=rip*.014;float border=exp(-depth*2.0)*(.5+.5*sin(p.x*.49+p.y*.61+time*.7));col=mix(col,vec3(.52,.65,.53),border*.16);float dist=length(cameraPosition-world);col=mix(col,fogColor,1.-exp(-dist*.0011));gl_FragColor=vec4(col,1.);#include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`.replace(';#include',';\n#include')});
 const geo=new T.PlaneGeometry(width,depth,columns,rows);geo.rotateX(-Math.PI/2);const mesh=new T.Mesh(geo,material);mesh.position.y=waterLevel;scene.add(mesh);
 function surfaceHeight(x, z) {
  const time = uniforms.time.value;
  // Follow the same wave phases as the displaced water mesh.
  return waterLevel + uniforms.wind.value * (
   .085 * Math.sin(x * .12 + z * .07 + time * .75)
   + .055 * Math.sin(x * .06 - z * .15 + time * .49)
   + .016 * Math.sin(x * .24 + z * .11 - time * .9)
  );
 }

 function renderedHeight(x, z) {
  // Interpolate the displaced vertices of the same triangle drawn by the water mesh.
  const column = (x + width / 2) / cellWidth, row = (z + depth / 2) / cellDepth;
  const i = Math.min(columns - 1, Math.floor(column)), j = Math.min(rows - 1, Math.floor(row));
  const u = column - i, v = row - j;
  const left = i * cellWidth - width / 2, top = j * cellDepth - depth / 2;
  const right = left + cellWidth, bottom = top + cellDepth;
  const topRight = surfaceHeight(right, top), bottomLeft = surfaceHeight(left, bottom);
  if (u + v <= 1) return surfaceHeight(left, top) * (1 - u - v) + topRight * u + bottomLeft * v;
  return surfaceHeight(right, bottom) * (u + v - 1) + topRight * (1 - v) + bottomLeft * (1 - u);
 }

 return {uniforms,mesh,surfaceHeight,renderedHeight};
}
