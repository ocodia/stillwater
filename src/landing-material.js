import {Color,RepeatWrapping,TextureLoader} from '../assets/vendor/three.module.js';

// Both tiles are linear data. RG encode normal XY, B varies the vertex tint
// and A is roughness. Keep the full mip chain for distant views and the mirror.
export async function loadLandingMaps() {
 const loader=new TextureLoader();
 const maps=await Promise.all(['mineral','timber'].map(async name=>{
  const map=await loader.loadAsync(new URL('../assets/environment/landing-'+name+'.png',import.meta.url).href);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.flipY=false;
  map.anisotropy=4;
  return map;
 }));
 return {mineral:maps[0],timber:maps[1]};
}

// One state for all detail levels and both cameras. Sample the same triangles
// as the dinghy, once per pile rather than repeating wave maths per fragment.
export function createLandingWeather(water,jetty) {
 const heights=new Float32Array(10);
 const uniforms={
  pileHeight:{value:heights}, landingWet:{value:0}, lampGlow:{value:0},
  landingSky:water?.uniforms.sky ?? {value:new Color('#adbdc7')},
  meanLine:{value:(water?.mesh.position.y ?? .04)-jetty.y},
 };
 heights.fill(uniforms.meanLine.value);
 function update(dt,glow,nearWater) {
  uniforms.lampGlow.value=glow;
  const target=water.uniforms.precipitation.value;
  const wet=uniforms.landingWet;
  wet.value+=(target-wet.value)*(1-Math.exp(-dt/(target>wet.value ? 2.5 : 16)));
  if (!nearWater) return;
  for(let j=0;j<5;j++) for(let side=0;side<2;side++) {
   heights[2*j+side]=water.renderedHeight(jetty.x+.3+4.1*j,jetty.z+(side ? 1.25 : -1.25))-jetty.y;
  }
 }
 return {uniforms,update};
}

// Surface codes match landing_structures.py. Each board's UVs run along
// its own length. Door paint and cut ends use the same underlying timber.
export function landingMaterial(source,maps,weather,pier) {
 const material=source.clone();
 material.defines={...material.defines,USE_UV1:1};
 if (pier) material.defines.PIER=1;
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,weather.uniforms);
  shader.uniforms.mineralTile={value:maps.mineral};
  shader.uniforms.timberTile={value:maps.timber};
  shader.vertexShader='varying vec4 surfaceData; varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localPoint=position;
   surfaceData=vec4(uv,uv1);
  `);
  shader.fragmentShader=`
   varying vec4 surfaceData; varying vec3 localPoint;
   uniform float landingWet, lampGlow, meanLine;
   uniform float pileHeight[10];
   uniform vec3 landingSky;
   uniform sampler2D mineralTile,timberTile;

   // Reconstruct a frame from the projected face, including mirrored UVs.
   vec3 surfaceNormal(vec3 view,vec3 n,vec2 st,vec2 slope) {
    vec3 px=dFdx(-view), py=dFdy(-view);
    vec2 dx=dFdx(st), dy=dFdy(st);
    vec3 a=cross(py,n), b=cross(n,px);
    vec3 t=a*dx.x+b*dy.x, v=a*dx.y+b*dy.y;
    t*=inversesqrt(max(dot(t,t),1e-18));
    v*=inversesqrt(max(dot(v,v),1e-18));
    return normalize(n+t*slope.x+v*slope.y);
   }
  ` + shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=surfaceData.xy;
   int finishId=int(surfaceData.z+.5);
   float seed=surfaceData.w;
   float detail=1.-smoothstep(12.,62.,length(vViewPosition));
   bool wood=finishId==1 || finishId==2 || finishId==3 || finishId==7;
   vec2 st=p*(wood ? vec2(.278,1.05) : vec2(.86))*mix(.85,1.2,seed);
   st+=vec2(seed,fract(seed*17.1));
   vec4 tile=wood ? texture2D(timberTile,st) : texture2D(mineralTile,st);
   float value=tile.b-.5;
   vec2 relief=(tile.rg-.5)*(wood ? .92 : 1.25);
   float finishRoughness=tile.a;
   float grain=sin(length(p+vec2(.013,-.019))*346.+value*4.);
   float braid=(p.x*46.+p.y*82.)*6.283;
   float ropeTwist=sin(braid)*(1.-smoothstep(1.,4.,fwidth(braid)));
   if (finishId==1) {
    value*=1.23;
   } else if (finishId==2) {
    value=value*.38+grain*.13;
   } else if (finishId==3 || finishId==7) {
    float exposed=smoothstep(.23,.35,-value);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.17,.09),exposed*.64*detail);
    value*=.74;
    finishRoughness-=.11;
   } else if (finishId==4) {
    value*=.62;
    finishRoughness-=.14;
   } else if (finishId==5) {
    diffuseColor.rgb+=vec3(.082,.034,.009)*smoothstep(.03,.34,value)*detail;
    finishRoughness=.55+value*.32;
   } else if (finishId==6) {
    value=value*.56+ropeTwist*.14;
    relief+=vec2(.07,.11)*ropeTwist;
   } else if (finishId==8) {
    value*=.64;
    finishRoughness=.98;
   } else if (finishId>=9) {
    value=0.;
    relief=vec2(0.);
    finishRoughness=finishId==9 ? .29 : .9;
   }
   diffuseColor.rgb*=max(.32,1.+value*detail);
   vec3 q=localPoint;
   // Continuous across adjacent pieces, with smaller mottling in the pores.
   vec2 wallUV=vec2(q.x+q.z,q.y);
   float stain=texture2D(mineralTile,wallUV*.36).b;
   float broken=texture2D(mineralTile,wallUV*1.72).b;
   float patchiness=.55*stain+.32*broken+.13*tile.b;
   float exposure=1.;
   float polish=0.;
   float damp=0.;
   vec3 litGlass=vec3(0.);
   #ifdef PIER
    float along=abs(q.z+.085*sin(q.x*.72));
    float track=(1.-smoothstep(.26,.89,along+.28*(patchiness-.5)))*step(.085,q.y);
    if (finishId==1 || finishId==2) {
     // Worn walking line and dark iron bleed along the two rows of fixings.
     float bolt=length(vec2(abs(mod(q.x+.15,.3)-.15)-.088,abs(q.z)-1.065));
     float rust=(1.-smoothstep(.012,.043,bolt))*step(.09,q.y)*detail;
     diffuseColor.rgb*=1.+.19*track-.28*rust;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.288,.206),track*.25);
     polish=.145*track;
     relief*=1.-track*.34;
     float rub=(1.-smoothstep(.035,.18,abs(q.y+.18+.022*sin(q.x*11.))))*
       smoothstep(1.06,1.31,q.z)*(1.-smoothstep(3.,6.,q.x));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.297,.169),rub*smoothstep(.33,.68,broken)*.8);
    }
    int post=int(clamp(floor((q.x-.3)/4.1+.5),0.,4.))*2+(q.z>0. ? 1 : 0);
    float tide=q.y-meanLine+(patchiness-.5)*.4;
    float edge=q.y-pileHeight[post]+(broken-.5)*.042;
    float moss=(1.-smoothstep(.07,.37,abs(tide-.04)))*smoothstep(.27,.62,patchiness);
    float sheltered=1.-smoothstep(1.13,1.39,abs(q.z));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.084,.117,.043),moss*(.44+.48*sheltered));
    diffuseColor.rgb*=.44+.56*smoothstep(-.035,.47,tide);
    damp=max(1.-smoothstep(-.015,.075,edge),.62*(1.-smoothstep(.08,.36,tide)));
    exposure=mix(.23,1.,smoothstep(-.1,.07,q.y));
   #else
    bool masonry=finishId==0 || finishId==8;
    float face=1.-smoothstep(-3.1,-2.9,q.x);
    float base=1.-smoothstep(.04,.68,q.y+(patchiness-.5)*1.12);
    // Keep the worn centre of the threshold free of moss.
    base*=1.-face*(1.-smoothstep(.38,.84,abs(q.z+.65)));
    float eave=smoothstep(1.65,3.12,q.y)*(1.-smoothstep(3.15,3.55,q.y));
    exposure=finishId==4 ? 1. : .73-.61*eave;
    if (masonry || finishId==4) {
     float sill=abs(abs(q.z-1.09)-.58+.105*(stain-.5));
     float trail=(1.-smoothstep(.012,.15,sill))*face*(1.-step(1.,q.y))*smoothstep(.03,.84,q.y);
     float chimney=(1.-smoothstep(.27,.65,abs(q.x-2.+.22*(stain-.5))))*
       smoothstep(.72,1.44,q.z)*smoothstep(1.62,3.,q.y);
     float runoff=(trail+chimney)*(.44+.74*broken);
     float moss=base*smoothstep(.27,.59,patchiness)*(1.-smoothstep(.38,.78,q.y));
     diffuseColor.rgb*=1.-.27*base-.33*runoff-.14*eave;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.132,.044),.78*moss);
     damp=.26*base;
     exposure+=.21*runoff;
    } else if (finishId==3) {
     float hand=1.-smoothstep(.06,.37,length(q.yz-vec2(1.04,-.27)));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.244,.154,.079),
       smoothstep(.48,.69,patchiness)*(.65*hand+.57*base));
     polish=.14*hand;
     exposure*=.32;
    } else if (finishId==9) {
     vec3 sight=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
     vec2 pane=abs(mod(q.zy-vec2(1.09,1.66),vec2(.54,.594))-vec2(.27,.297));
     float rim=smoothstep(.19,.29,max(pane.x,pane.y));
     float sky=smoothstep(-.096,.14,-sight.y+.054*(stain-.5));
     // Parallax behind the glazing and a falloff from the warm side.
     vec2 inside=q.zy-vec2(.82,1.42)-sight.zy*.22;
     float warmth=.16+.84*exp(-dot(inside,inside)*2.35);
     float shade=.54+.46*smoothstep(0.,.15,pane.x+pane.y);
     diffuseColor.rgb*=.49;
     litGlass=(landingSky*(.012+.126*sky)+lampGlow*vec3(.132,.054,.015)*warmth)
       *(1.-.69*rim)*(.91+.09*shade);
     exposure=.1;
    } else if (finishId==11) {
     litGlass=vec3(1.,.49,.116)*(.035+1.64*lampGlow);
     exposure=.05;
    }
   #endif
   damp=max(damp,clamp(landingWet*exposure*(1.13-.5*patchiness),0.,1.));
   diffuseColor.rgb*=1.-.36*damp;
   finishRoughness=max(.31,finishRoughness-polish-.43*damp);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=litGlass;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(.91,finishRoughness,detail);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   normal=surfaceNormal(vViewPosition,normal,st,relief*detail);
  `);
 };
 return material;
}
