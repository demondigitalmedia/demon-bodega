/* Warp zoom: a piece flies up to fill the screen, with its info and controls beside it. Outside links always ask first. */
import { world } from './world.js';
import { camera, canvas, reduce } from './core.js';
import { B, UPV, smooth } from './helpers.js';
import { tip } from './hud.js';
import { ensureAudio, roomSnd, actx, AU, applyMix, playTrack, openMixer } from './audio.js';
import { mediaFailed, failMedia, reshape } from './media.js';
import { cur, IN, dir, lookV, inHint } from './visit.js';

/* ---------- warp zoom: a piece flies up to fill the screen, with its info and controls beside it ---------- */
const fPanel=document.getElementById('focus'), warpEl=document.getElementById('warp'), fCtrl=document.getElementById('fCtrl');
let focus=null, fT=1, fActive=false, holdUntil=0, fromFov=40, lsX=0, lsY=0, fromSX=0, fromSY=0;
const setHold=t=>{ holdUntil=t; };
const fromP=new THREE.Vector3(), fromT=new THREE.Vector3(), tmpLook=new THREE.Vector3(), tmpR=new THREE.Vector3(), FP={p:new THREE.Vector3(),t:new THREE.Vector3(),fov:40,sx:0,sy:0};
const fbA=new THREE.Box3(), fbB=new THREE.Box3(), qW=new THREE.Quaternion(), obRay=new THREE.Raycaster();
function focusInfo(r,d){
  if(d._fi) return d._fi;
  fbA.makeEmpty(); let n=null;
  r.picks.forEach(m=>{ if(m.userData!==d) return; fbB.setFromObject(m); fbA.union(fbB);
    if(!n&&m.geometry.type==='PlaneGeometry'){ m.getWorldQuaternion(qW); n=new THREE.Vector3(0,0,1).applyQuaternion(qW); } });
  if(d.face) n=B(d.face[0],d.face[1],d.face[2]);
  if(!n) n=new THREE.Vector3(0,0,1);
  if(!d.face) n.y=0;
  if(n.lengthSq()<1e-6) n.set(0,0,1); n.normalize();
  const c=fbA.getCenter(new THREE.Vector3()), sz=fbA.getSize(new THREE.Vector3());
  /* how far back the camera can sit before something else in the room gets in the way */
  /* five rays (centre and four points across the piece) so nothing stands between the camera and any part of it */
  let ob=1e9; const rt=new THREE.Vector3().crossVectors(n,UPV); if(rt.lengthSq()<1e-6) rt.set(1,0,0); rt.normalize();
  const ww=(Math.abs(rt.x)*sz.x+Math.abs(rt.z)*sz.z)*.35, hh=sz.y*.35, o0=new THREE.Vector3();
  [[0,0],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>{ o0.copy(c).addScaledVector(rt,a*ww).addScaledVector(UPV,b*hh); obRay.set(o0,n); obRay.far=60;
    for(const h of obRay.intersectObject(r.g,true)){ const o=h.object; if(!o.isMesh||o.userData===d||(o.material&&o.material.depthWrite===false)) continue; ob=Math.min(ob,h.distance); break; } });
  return d._fi={c,s:sz,n,ob};
}
function focusPose(d,out){
  const fi=focusInfo(cur,d), n=fi.n, s=fi.s;
  const vf=IN.fov*Math.PI/180, asp=camera.aspect; let tv=Math.tan(vf/2), th=tv*asp, fovOut=IN.fov;
  const hz=Math.max(Math.hypot(n.x,n.z),1e-3), nhx=Math.abs(n.x)/hz, nhz=Math.abs(n.z)/hz, nv=Math.abs(n.y);
  const w=nhz*s.x+nhx*s.z, dh=nhx*s.x+nhz*s.z, h=hz*s.y+nv*dh, dep=hz*dh+nv*s.y;
  const vw=Math.max(1,canvas.clientWidth), vh=Math.max(1,canvas.clientHeight);
  /* the piece fills 90% of the screen width (or 90% of its height, if it is tall enough that width would crop it) */
  let ax=1, ay=1, ox=0, oy=0;
  const FILL=.9;
  let D=Math.max((h/2)/(tv*ay*FILL),(w/2)/(th*ax*FILL),.45)+dep/2;
  /* never back the camera through a wall */
  const bd=cur.bounds, cx=fi.c.x, cy=-fi.c.z, nx=n.x, ny=-n.z; let lim=1e9;
  if(nx>1e-3) lim=Math.min(lim,(bd.x1-.25-cx)/nx); if(nx<-1e-3) lim=Math.min(lim,(bd.x0+.25-cx)/nx);
  if(ny>1e-3) lim=Math.min(lim,(bd.backY-.25-cy)/ny); if(ny<-1e-3) lim=Math.min(lim,(bd.y0+.2-cy)/ny);
  const Dfit=D; D=Math.min(D,Math.max(.4,lim),Math.max(.4,fi.ob-.3));
  /* boxed in: widen the lens instead, so the piece still fits */
  if(D<Dfit-.01){ const dd=Math.max(.2,D-dep/2), need=Math.max((h/2)/(ay*FILL*dd),(w/2)/(ax*FILL*dd)/asp);
    tv=Math.min(Math.tan(50*Math.PI/180),Math.max(tv,need)); th=tv*asp; fovOut=2*Math.atan(tv)*180/Math.PI; }
  /* the camera stays square-on; a lens shift slides the piece into the free part of the screen */
  out.t.copy(fi.c); out.p.copy(fi.c).addScaledVector(n,D); out.fov=fovOut; out.sx=ox; out.sy=oy;
}
function roomOrder(r){
  if(r.order) return r.order;
  const seen=[]; r.picks.forEach(m=>{ const d=m.userData; if(d.nav!==false&&!seen.includes(d)) seen.push(d); });
  return r.order=seen.map(d=>({d,c:focusInfo(r,d).c})).sort((a,b)=>(a.c.x-b.c.x)||(b.c.y-a.c.y)).map(o=>o.d);
}
function startFocus(d){
  if(!cur||dir!==0||d===focus) return;
  fromP.copy(camera.position); fromT.copy(lookV); fromFov=camera.fov; fromSX=lsX; fromSY=lsY;
  focus=d; fT=0; fActive=true;
  if(d.media&&d.media.video&&d.media.state!=='failed'&&d.screen&&!d._vid){ d.screen.paused=false;
    d._vid=playVideoOn(d.screen.mesh,d.media.src,d,{rest:()=>d.screen.rest,onStop:()=>{ d._vid=null; },onFail:()=>failMedia(d)}); }
  showPanel(d); inHint.hidden=true; tip.hidden=true;
}
function endFocus(){
  if(!focus) return;
  fromP.copy(camera.position); fromT.copy(lookV); fromFov=camera.fov; fromSX=lsX; fromSY=lsY;
  focus=null; fT=0; hidePanel(); holdUntil=performance.now()+650; inHint.hidden=false;
}
function clearFocus(){ focus=null; fActive=false; fT=1; lsX=lsY=0; hidePanel(); warpEl.style.opacity='0'; }
function stepFocus(k){ if(!focus) return; const o=roomOrder(cur); let i=o.indexOf(focus); if(i<0) i=0; startFocus(o[(i+k+o.length)%o.length]); }
function focusCamera(dt){
  fT=Math.min(1,fT+dt/(reduce?.25:.85)); const s=smooth(fT);
  if(focus) focusPose(focus,FP); else { FP.p.copy(camera.position); FP.t.copy(lookV); FP.fov=camera.fov; FP.sx=0; FP.sy=0; }
  camera.position.copy(fromP).lerp(FP.p,s); tmpLook.copy(fromT).lerp(FP.t,s);
  const pulse=reduce?0:Math.sin(Math.PI*s)*(focus?.32:.12);
  camera.fov=(fromFov+(FP.fov-fromFov)*s)*(1+pulse); camera.updateProjectionMatrix(); camera.lookAt(tmpLook); lookV.copy(tmpLook);
  lsX=fromSX+(FP.sx-fromSX)*s; lsY=fromSY+(FP.sy-fromSY)*s;
  if(lsX||lsY){ camera.projectionMatrix.elements[8]=-lsX; camera.projectionMatrix.elements[9]=-lsY; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
  warpEl.style.opacity=(focus&&!reduce?Math.sin(Math.PI*s)*.85:0).toFixed(3);
  if(!focus&&fT>=1){ fActive=false; lsX=lsY=0; warpEl.style.opacity='0'; }
}
function mkBtn(label,cls){ const b=document.createElement('button'); b.type='button'; b.textContent=label; if(cls) b.className=cls; fCtrl.appendChild(b); return b; }
let ctrlRefresh=null;
/* real video files play on any screen mesh, one at a time; the sound goes through the piece's own mixer channel, from its spot in the room.
   opts: rest() = the texture to go back to, onStop, onFail */
const activeVids=[];
function putOn(mesh,tex){ mesh.material.map=tex; mesh.material.needsUpdate=true; }
function playVideoOn(mesh,src,d,opts={}){
  activeVids.slice().forEach(stopVid);
  const v=document.createElement('video'); v.crossOrigin='anonymous'; v.loop=true; v.playsInline=true; v.src=src;
  const ent={v,mesh,orig:mesh.material.map,opts}; let tex=null;
  v.onloadeddata=()=>{ tex=ent.tex=new THREE.VideoTexture(v); tex.encoding=THREE.sRGBEncoding; reshape(mesh,v.videoWidth/v.videoHeight); putOn(mesh,tex); };
  v.onerror=()=>{ mediaFailed(src,'missing, blocked or not a playable video'); stopVid(ent); if(opts.onFail) opts.onFail(); refreshCard(); };
  const c=ensureAudio()&&roomSnd&&d&&roomSnd.ch[d._ch];
  if(c){ try{ actx.createMediaElementSource(v).connect(c.g); }catch(e){} }
  v.play().catch(e=>{ if(e.name==='NotAllowedError'){ v.muted=true; v.play().catch(()=>{}); } });   /* if the browser refuses sound, at least show the picture */
  activeVids.push(ent); return ent;
}
function showStillOn(mesh,pic,opts={}){ activeVids.slice().forEach(stopVid); const ent={v:null,mesh,orig:mesh.material.map,opts}; reshape(mesh,pic.aspect); putOn(mesh,pic.t); activeVids.push(ent); return ent; }
function stopVid(ent){
  const i=activeVids.indexOf(ent); if(i<0) return; activeVids.splice(i,1);
  if(ent.v){ ent.v.onloadeddata=ent.v.onerror=null; ent.v.pause(); ent.v.removeAttribute('src'); ent.v.load(); }
  const o=ent.opts, rest=o.rest&&o.rest(); putOn(ent.mesh,rest||ent.orig); if(!rest&&ent.mesh.slotBox) reshape(ent.mesh,ent.mesh.slotBox[0]/ent.mesh.slotBox[1]);
  if(ent.tex) ent.tex.dispose(); if(o.onStop) o.onStop();
}
function refreshCard(){ if(focus&&!fPanel.hidden) showPanel(focus); }
function refreshCtrl(){ if(ctrlRefresh) ctrlRefresh(); }
function showPanel(d){
  document.getElementById('fEyebrow').textContent=`${cur.name} · ${d.k}`;
  document.getElementById('fTitle').textContent=d.v;
  const fm=document.getElementById('fMeta'); fm.textContent=d.meta||''; fm.hidden=!d.meta;
  document.getElementById('fBody').textContent=d.body||''; cardPhoto(d);
  fCtrl.innerHTML=''; ctrlRefresh=null;
  if(d.ctrl==='video'&&d.screen){ const b=mkBtn(d.screen.paused?'Play':'Pause'); b.onclick=()=>{ d.screen.paused=!d.screen.paused; b.textContent=d.screen.paused?'Play':'Pause';
      if(d._vid){ if(d.screen.paused) d._vid.v.pause(); else d._vid.v.play().catch(()=>{}); return; }
      if(d._ch&&roomSnd&&roomSnd.r.mix[d._ch]){ roomSnd.r.mix[d._ch].m=d.screen.paused; applyMix(d._ch); } }; }
  const grid=(items,isOn,pick)=>{ const g=document.createElement('div'); g.className='mgrid'; fCtrl.appendChild(g);
    items.forEach((it,i)=>{ const b=document.createElement('button'); b.type='button'; b.textContent=it.title; b.setAttribute('aria-pressed',String(isOn(i))); b.onclick=()=>pick(i); g.appendChild(b); }); };
  if(d.ctrl==='tv'&&d.tv){ grid(d.tv.list,i=>d.tv.mode==='play'&&d.tv.item===i,i=>d.tv.play(i)); if(d.tv.mode==='play'){ const m=mkBtn('Menu'); m.onclick=()=>d.tv.menu(); } }
  if(d.ctrl==='tracks'&&cur.tracks){ grid(cur.tracks,i=>cur.nowPlaying===i,i=>{ playTrack(cur,i); refreshCard(); });
    const b=mkBtn('Room music'); b.setAttribute('aria-pressed',String(cur.nowPlaying<0)); b.onclick=()=>{ playTrack(cur,-1); refreshCard(); }; }
  if(d.sound){ const b=mkBtn('Mixer'); b.onclick=()=>openMixer(true); }
  if(d.link){ const b=mkBtn(d.linkLabel+' ↗','primary'); b.onclick=()=>askLeave(d.link,d.v); }
  const o=roomOrder(cur), i=o.indexOf(d); document.getElementById('fCount').textContent=i>=0?`${i+1} / ${o.length}`:'';
  fPanel.hidden=false; void fPanel.offsetWidth; fPanel.classList.add('on');
}
/* pieces with no picture surface in the room (products, sculpture, shelves) show their picture on the card */
function cardPhoto(d){
  let im=document.getElementById('fPhoto'); const m=d.media, on=m&&m.src&&!m.mounted&&!m.video&&m.state!=='failed';
  if(!on){ if(im) im.remove(); return; }
  if(im&&im.src===m.src) return; if(im) im.remove();
  im=document.createElement('img'); im.id='fPhoto'; im.alt=d.v; im.onload=()=>{ m.state='ok'; }; im.onerror=()=>{ mediaFailed(m.src,'missing, blocked or not a picture'); m.state='failed'; im.remove(); };
  im.src=m.src; document.getElementById('fEyebrow').before(im);
}
function hidePanel(){ fPanel.classList.remove('on'); fPanel.hidden=true; ctrlRefresh=null; }
document.getElementById('fBack').addEventListener('click',()=>endFocus());
document.getElementById('fPrev').addEventListener('click',()=>stepFocus(-1));
document.getElementById('fNext').addEventListener('click',()=>stepFocus(1));
fPanel.addEventListener('click',ev=>ev.stopPropagation());

/* outside links always ask first */
const confirmEl=document.getElementById('confirm'); let leaveURL=null, cBack=null;
function askLeave(url,title){
  leaveURL=url; let host=url; try{ host=new URL(url).host; }catch(e){}
  document.getElementById('cBody').textContent=`“${title}” links to ${host}. It opens in a new tab, and this page stays right where you left it.`+(url===world.LINK_DEMO?' (Stand-in address until the real link is added.)':'');
  cBack=document.activeElement; confirmEl.hidden=false; document.getElementById('cGo').focus();
}
function closeConfirm(){ confirmEl.hidden=true; leaveURL=null; if(cBack&&cBack.focus) cBack.focus(); }
document.getElementById('cStay').addEventListener('click',closeConfirm);
document.getElementById('cGo').addEventListener('click',()=>{ if(leaveURL) window.open(leaveURL,'_blank','noopener,noreferrer'); closeConfirm(); });
confirmEl.addEventListener('click',ev=>{ ev.stopPropagation(); if(ev.target===confirmEl) closeConfirm(); });

export {
  focusInfo, focus, endFocus, fActive, holdUntil, activeVids, stopVid, clearFocus, confirmEl, startFocus, closeConfirm,
  stepFocus, fPanel, setHold, focusCamera, playVideoOn, showStillOn, refreshCard
};
