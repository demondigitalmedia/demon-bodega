/* The track: scroll position to frame, frame to camera. The world supplies the keys and any extra framing. */
import { world } from './world.js';
import { camera } from './core.js';

let K=[], TAN=[];
/* keys: {frame, camera, look, lens, settle, pace}. pace stretches or squeezes the scrolling between two keys without moving any frame number */
let legs=null, span=1;   /* legs stays null while every pace is 1: scroll and frames run together */
function setTrack(keys,scrollPerFrame){
  K=keys.map(k=>({f:k.frame,v:[...k.camera,...k.look,k.lens],stop:!!k.settle}));
  legs=null; span=K[K.length-1].f-K[0].f;
  if(keys.some((k,i)=>i&&(k.pace??1)!==1)){ let a=0; legs=keys.slice(1).map((k,i)=>{ const f0=keys[i].frame, f1=k.frame, w=(f1-f0)*Math.max(.01,k.pace??1), leg={f0,f1,a,b:a+w}; a+=w; return leg; }); span=a; }
  document.getElementById('track').style.height=`calc(${span} * ${scrollPerFrame}px + 100vh)`;
  /* monotone tangents: moves flow through keys without overshooting, and stop only where marked */
  TAN=K.map((k,i)=>{ if(k.stop||i===0||i===K.length-1) return k.v.map(()=>0);
  return k.v.map((_,j)=>{ const dl=(k.v[j]-K[i-1].v[j])/(k.f-K[i-1].f), dr=(K[i+1].v[j]-k.v[j])/(K[i+1].f-k.f);
    if(dl*dr<=0) return 0; const m=(dl+dr)/2, lim=3*Math.min(Math.abs(dl),Math.abs(dr)); return Math.sign(m)*Math.min(Math.abs(m),lim); }); });
}
function sample(f){
  if(f<=K[0].f) return K[0].v; const n=K.length; if(f>=K[n-1].f) return K[n-1].v;
  let i=0; while(K[i+1].f<f) i++;
  const A=K[i],Bk=K[i+1],dt=Bk.f-A.f,s=(f-A.f)/dt,s2=s*s,s3=s2*s;
  const h00=2*s3-3*s2+1,h10=s3-2*s2+s,h01=-2*s3+3*s2,h11=s3-s2;
  return A.v.map((p,j)=>h00*p+h10*dt*TAN[i][j]+h01*Bk.v[j]+h11*dt*TAN[i+1][j]);
}
const tmpT=new THREE.Vector3();
const lastT=new THREE.Vector3();   /* where the track camera is looking */
function applyCamera(f){
  const v=sample(f).slice();
  const lens=v[6], hfov=2*Math.atan(18/lens), asp=camera.aspect;
  const vf=Math.min(asp>=16/9 ? 2*Math.atan(Math.tan(hfov/2)/(16/9)) : 2*Math.atan(Math.tan(hfov/2)/asp), Math.PI*0.5);
  camera.fov=vf*180/Math.PI; camera.updateProjectionMatrix();
  const hAct=2*Math.atan(Math.tan(vf/2)*asp);
  world.frameShot(f,v,{asp,vf,hAct});   /* the world adjusts the shot to fit this screen shape */
  camera.position.set(v[0],v[2],-v[1]); tmpT.set(v[3],v[5],-v[4]); lastT.copy(tmpT);
  camera.lookAt(tmpT);
}
const maxScroll=()=>Math.max(1, document.documentElement.scrollHeight - innerHeight);
const frameToY=f=>{ if(!legs) return (f-world.F0)/(world.TOTAL-world.F0)*maxScroll();
  const g=legs.find(g=>f<=g.f1)||legs[legs.length-1]; return (g.a+(f-g.f0)/(g.f1-g.f0)*(g.b-g.a))/span*maxScroll(); };
const target=()=>{ const s=scrollY/maxScroll(); if(!legs) return world.F0+s*(world.TOTAL-world.F0);
  const u=s*span, g=legs.find(g=>u<=g.b)||legs[legs.length-1]; return g.f0+(u-g.a)/(g.b-g.a)*(g.f1-g.f0); };

export { frameToY, lastT, target, applyCamera, setTrack };
