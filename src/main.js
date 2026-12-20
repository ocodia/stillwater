import * as T from '../assets/vendor/three.module.js';
import {createTerrain,height} from './terrain.js';
import {createWater} from './water.js';
import {populate} from './props.js';
const $=s=>document.querySelector(s);
try {
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$('#view').append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,innerWidth/innerHeight,.25,3500);
 scene.fog=new T.FogExp2('#b9d7d4',.0011);
 const skyUniforms={top:{value:new T.Color('#6d9fac')},bottom:{value:new T.Color('#e2ded0')},sun:{value:new T.Vector3(-.45,.5,.3).normalize()}};
 const sky=new T.Mesh(new T.SphereGeometry(2300,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 dir;uniform vec3 top,bottom,sun;void main(){vec3 d=normalize(dir);vec3 c=mix(bottom,top,pow(max(d.y,0.),.55));float glow=pow(max(dot(d,normalize(sun)),0.),16.);float disc=smoothstep(.9987,.9995,dot(d,normalize(sun)));c+=vec3(.45,.30,.12)*glow+vec3(1.,.78,.48)*disc;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
 scene.add(sky);
 let hemi=new T.HemisphereLight('#e0f0ee','#65715b',2.0),sun=new T.DirectionalLight('#fff0c8',2.35);sun.position.set(-160,240,140);scene.add(hemi,sun);
 createTerrain(scene);const water=createWater(scene),world=populate(scene);
 const target=new T.Vector3(),cameraTarget=new T.Vector3();let theta=1.26,phi=.24,distance=28,goalTheta=theta,goalPhi=phi,goalDistance=distance;
 function home(){cameraTarget.set(world.jetty.x-5,2.8,world.jetty.z);goalTheta=1.92;goalPhi=.28;goalDistance=29;}
 function overview(){cameraTarget.set(0,0,0);goalTheta=1.35;goalPhi=.79;goalDistance=920;}
 home();target.copy(cameraTarget);theta=goalTheta;phi=goalPhi;distance=goalDistance;
 const keys=new Set();addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);e.preventDefault()}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
 const canvas=renderer.domElement,pts=new Map();
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY})});
 canvas.addEventListener('pointerup',e=>pts.delete(e.pointerId));canvas.addEventListener('pointercancel',e=>pts.delete(e.pointerId));
 canvas.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const old=pts.get(e.pointerId),next={x:e.clientX,y:e.clientY};if(pts.size===2){const other=[...pts.entries()].find(([id])=>id!==e.pointerId)[1];let a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(next.x-other.x,next.y-other.y);if(a>3&&b>3)goalDistance=T.MathUtils.clamp(goalDistance*a/b,3,1300)}else{goalTheta-=(next.x-old.x)*.005;goalPhi=T.MathUtils.clamp(goalPhi+(next.y-old.y)*.004,.07,1.47)}pts.set(e.pointerId,next)});
 canvas.addEventListener('wheel',e=>{e.preventDefault();goalDistance=T.MathUtils.clamp(goalDistance*Math.exp(e.deltaY*.0013),3,1300)},{passive:false});
 for(const b of document.querySelectorAll('[data-move]')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.move)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.move))}
 $('#home').onclick=home;$('#overview').onclick=overview;$('#help').onclick=()=>$('#instructions').hidden=!$('#instructions').hidden;
 const moods=[{name:'Morning',top:'#6d9fac',bottom:'#e2ded0',fog:'#b9d7d4',water:'#b9d7d4',sun:'#fff0c8',strength:2.35,wind:.65},{name:'Overcast',top:'#8a9ba5',bottom:'#c4cdcb',fog:'#abbcc0',water:'#acbfc0',sun:'#dce7ed',strength:.8,wind:1.9},{name:'Evening',top:'#8a9bba',bottom:'#e7bd92',fog:'#c0b7a7',water:'#d6bba4',sun:'#ffd19a',strength:1.9,wind:.5}];let mood=0;
 $('#weather').onclick=()=>{mood=(mood+1)%moods.length;const m=moods[mood];$('#weather span').textContent=m.name;skyUniforms.top.value.set(m.top);skyUniforms.bottom.value.set(m.bottom);scene.fog.color.set(m.fog);water.uniforms.sky.value.set(m.water);water.uniforms.fogColor.value.set(m.fog);sun.color.set(m.sun);sun.intensity=m.strength;water.uniforms.wind.value=m.wind};
 let q=0,qs=['Auto','Eco','High'];$('#quality').onclick=()=>{q=(q+1)%3;$('#quality span').textContent=qs[q];renderer.setPixelRatio(q===1?.8:q===2?Math.min(devicePixelRatio,2):Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)};
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 let last=performance.now(),frames=0,report=last,t=0;const v=new T.Vector3();
 renderer.setAnimationLoop(now=>{let dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),right=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);if(forward||right){let speed=Math.max(8,goalDistance*.13);cameraTarget.x+=(-Math.sin(theta)*forward+Math.cos(theta)*right)*speed*dt;cameraTarget.z+=(-Math.cos(theta)*forward-Math.sin(theta)*right)*speed*dt;cameraTarget.x=T.MathUtils.clamp(cameraTarget.x,-700,700);cameraTarget.z=T.MathUtils.clamp(cameraTarget.z,-800,800);cameraTarget.y=Math.max(2.8,height(cameraTarget.x,cameraTarget.z)+2.8)}
 let blend=1-Math.exp(-dt*8);target.lerp(cameraTarget,blend);theta=T.MathUtils.lerp(theta,goalTheta,blend);phi=T.MathUtils.lerp(phi,goalPhi,blend);distance=T.MathUtils.lerp(distance,goalDistance,blend);v.set(Math.sin(theta)*Math.cos(phi),Math.sin(phi),Math.cos(theta)*Math.cos(phi)).multiplyScalar(distance);camera.position.copy(target).add(v);camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+1.5,.9);camera.lookAt(target);sky.position.copy(camera.position);
 water.uniforms.time.value=t;world.boat.position.y=.05+Math.sin(t*.85)*.065;world.boat.rotation.x=Math.sin(t*.7)*.035;world.boat.rotation.z=Math.sin(t*.92)*.025;
 renderer.render(scene,camera);frames++;if(now-report>=1000){$('#stats').textContent=Math.round(frames*1000/(now-report))+' fps · '+renderer.info.render.calls+' draws';frames=0;report=now;}
 });$('#loading').remove();
} catch(e){console.error(e);$('#loading').textContent='Stillwater could not start: '+e.message}
