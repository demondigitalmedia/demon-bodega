/* Playable baskets. A small mini-game of its own, separate from the Putt League physics. */
import { camera } from './core.js';
import { std, lin, clamp, smooth } from './helpers.js';
import { actx, roomSnd, AU, chainRattle, oneTone, oneNoise, playOnce } from './audio.js';
import { cur } from './visit.js';
import { world } from './world.js';

/* ---- PLAYABLE BASKETS: tap the chains and a disc flies from you to that spot.
   Dead centre mostly goes in; toward the edge of the chains it can chain out or spit out; the cage, band and tray kick it away.
   Discs on the floor, and made putts in the tray, fade out after about ten seconds. ---- */
const BASKET_M={pole:std('#b8b6b0',{r:.25,m:.9}),tray:std('#c8c4bc',{r:.4,m:.7,side:true}),hit:new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})};
function addBasket(r,bx,by,name,ringCol){
  const K=r.K, zf=r.zf, Z=v=>zf+v, d={kind:'basket',k:'Basket · '+name,v:'tap the chains to putt',nav:false};
  K.cyl(.025,.025,1.4,8,bx,by,Z(.7),BASKET_M.pole,d); K.cyl(.22,.22,.02,20,bx,by,Z(.035),BASKET_M.pole,d);
  K.mesh(new THREE.CylinderGeometry(.34,.3,.2,24,1,true),BASKET_M.tray,bx,by,Z(.62),d); K.cyl(.3,.3,.015,24,bx,by,Z(.53),BASKET_M.tray,d);   /* open tray, so made putts show */
  const chains=[]; for(let i=0;i<14;i++){ const a=i/14*Math.PI*2; chains.push(K.cyl(.006,.006,.55,4,bx+Math.cos(a)*.22,by+Math.sin(a)*.22,Z(1.03),BASKET_M.pole,d)); }
  K.mesh(new THREE.TorusGeometry(.3,.025,8,28),std(ringCol,{r:.4,m:.2,e:ringCol,ei:.25}),bx,by,Z(1.32),d).rotation.x=Math.PI/2;
  K.cyl(.33,.33,.62,16,bx,by,Z(1.03),BASKET_M.hit,d);   /* an invisible, easy-to-hit sleeve around the chains */
  const b={x:bx,y:by,zf,chains,base:chains.map(c=>c.position.clone()),shake:0}; d.basket=b;
  if(!r.baskets){ r.baskets=[]; r.onLeave.push(clearDiscs); } r.baskets.push(b); return b;
}
const discs=[], DISC_C=['#39ff14','#ff2bd6','#ffe600','#00e5ff','#ff6a00','#b04dff'];
const puttEl=document.getElementById('putt'); let puttTimer=null;
function callout(txt){ puttEl.textContent=txt; puttEl.hidden=false; puttEl.classList.remove('go'); void puttEl.offsetWidth; puttEl.classList.add('go'); clearTimeout(puttTimer); puttTimer=setTimeout(()=>{ puttEl.hidden=true; },1600); }
function sfx(kind,pos){
  if(!actx||!roomSnd) return; const p=AU.panner(pos,1.2), t=actx.currentTime+.01; p.connect(roomSnd.fbus);
  const own=playOnce(world.putting[kind],p); if(own){ setTimeout(()=>{ try{ p.disconnect(); }catch(e){} },own*1000+500); return; }
  if(kind==='chains') chainRattle(p,t,.3);
  else if(kind==='clank'){ oneTone(p,t,'triangle',1150,0,.16,.3); oneTone(p,t,'triangle',1720,0,.08,.22); }
  else if(kind==='thud'){ oneTone(p,t,'sine',170,80,.3,.16); oneNoise(p,t,'lowpass',600,.7,.12,.06); }
  else if(kind==='whoosh') oneNoise(p,t,'bandpass',900,1.2,.12,.35);
  setTimeout(()=>{ try{ p.disconnect(); }catch(e){} },2500);
}
function throwDisc(b,T){
  const fwd=new THREE.Vector3(), up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion); camera.getWorldDirection(fwd);
  const p0=camera.position.clone().addScaledVector(up,-.45).addScaledVector(fwd,.5);
  const col=lin(DISC_C[Math.floor(Math.random()*DISC_C.length)]);
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.105,.098,.022,24),new THREE.MeshStandardMaterial({color:col,roughness:.35,emissive:col,emissiveIntensity:.35,transparent:true}));
  m.position.copy(p0); cur.g.add(m);
  const dist=p0.distanceTo(T), ctrl=p0.clone().lerp(T,.5); ctrl.y+=Math.min(.6,dist*.08);
  discs.push({m,b,p0,T,ctrl,t:0,dur:clamp(dist/9,.3,1.6),phase:'fly',v:new THREE.Vector3(),age:0,tilt:(Math.random()-.5)*.3,tumble:0,from:null,to:null});
  if(discs.length>14) dropDisc(discs[0]);
  sfx('whoosh',p0);
}
function dropDisc(d){ d.m.parent&&d.m.parent.remove(d.m); d.m.geometry.dispose(); d.m.material.dispose(); const i=discs.indexOf(d); if(i>=0) discs.splice(i,1); }
function clearDiscs(){ discs.slice().forEach(dropDisc); }
function resolveDisc(d){
  const b=d.b, T=d.T, cx=b.x, cz=-b.y, h=T.y-b.zf;
  const dir=new THREE.Vector3(T.x-d.p0.x,0,T.z-d.p0.z).normalize(), side=new THREE.Vector3(-dir.z,0,dir.x);
  const lat=(T.x-cx)*side.x+(T.z-cz)*side.z, A=Math.abs(lat), sg=Math.sign(lat)||1;
  let out;
  if(h>=1.29) out='band'; else if(h<=.52) out='miss'; else if(h<=.75) out=A<.3?'tray':'miss';
  else if(A<.11) out=Math.random()<.9?'made':'spit';
  else if(A<.22){ const q=Math.random(); out=q<.42?'made':q<.85?'chainout':'spit'; }
  else out=Math.random()<.55?'chainout':'miss';
  const kick=(back,sideV,upV)=>{ d.v.copy(dir).multiplyScalar(back).addScaledVector(side,sideV).add(new THREE.Vector3(0,upV,0)); d.phase='fall'; d.tumble=4+Math.random()*4; };
  if(out==='made'){ d.phase='drop'; d.t=0; d.from=d.m.position.clone(); d.to=new THREE.Vector3(cx+(Math.random()-.5)*.12,b.zf+.56,cz+(Math.random()-.5)*.12); b.shake=1; sfx('chains',T); callout('IN THE CHAINS'); }
  else if(out==='chainout'){ kick(-1.5,sg*.9,.5); b.shake=.8; sfx('chains',T); callout('CHAIN OUT'); }
  else if(out==='spit'){ kick(1.3,sg*1.3,.25); b.shake=.8; sfx('chains',T); callout('SPIT OUT'); }
  else if(out==='band'||out==='tray'){ kick(-1.1,(Math.random()-.5)*1.4,out==='band'?1.1:.7); sfx('clank',T); callout(out==='band'?'OFF THE BAND':'OFF THE TRAY'); }
  else { kick(2.2,(Math.random()-.5)*.6,-.2); callout('MISSED'); }
}
function basketTick(dt,secs){
  (cur.baskets||[]).forEach(b=>{ if(b.shake<=0) return; b.shake=Math.max(0,b.shake-dt*1.4);
    b.chains.forEach((c,i)=>{ const a=b.shake*.03; c.position.set(b.base[i].x+Math.sin(secs*31+i*1.7)*a, b.base[i].y, b.base[i].z+Math.cos(secs*27+i*2.3)*a); }); });
  for(const d of discs.slice()){
    const m=d.m;
    if(d.phase==='fly'){ d.t=Math.min(1,d.t+dt/d.dur); const s=d.t, a=(1-s)*(1-s), bq=2*(1-s)*s, c=s*s;
      m.position.set(a*d.p0.x+bq*d.ctrl.x+c*d.T.x, a*d.p0.y+bq*d.ctrl.y+c*d.T.y, a*d.p0.z+bq*d.ctrl.z+c*d.T.z);
      m.rotation.set(d.tilt,m.rotation.y+dt*22,0); if(d.t>=1) resolveDisc(d); }
    else if(d.phase==='drop'){ d.t=Math.min(1,d.t+dt/.45); const s=smooth(d.t); m.position.lerpVectors(d.from,d.to,s); m.position.y+=Math.sin(s*Math.PI)*.08;
      m.rotation.x+=(.18-m.rotation.x)*Math.min(1,dt*6); if(d.t>=1){ d.phase='rest'; d.age=0; } }
    else if(d.phase==='fall'){ d.v.y-=9.8*dt; m.position.addScaledVector(d.v,dt); m.rotation.x+=d.tumble*dt; m.rotation.y+=dt*6;
      const fy=d.b.zf+.012;
      if(m.position.y<=fy){ m.position.y=fy;
        if(Math.abs(d.v.y)>1.2){ d.v.y=-d.v.y*.28; d.v.x*=.5; d.v.z*=.5; d.tumble*=.4; sfx('thud',m.position); }
        else { d.phase='slide'; d.v.y=0; sfx('thud',m.position); } } }
    else if(d.phase==='slide'){ m.position.addScaledVector(d.v,dt); d.v.multiplyScalar(Math.max(0,1-dt*3.5)); m.rotation.x+=(0-m.rotation.x)*Math.min(1,dt*8); m.rotation.z+=(0-m.rotation.z)*Math.min(1,dt*8);
      if(d.v.length()<.02){ d.phase='rest'; d.age=0; } }
    else if(d.phase==='rest'){ d.age+=dt; if(d.age>10){ m.material.opacity=Math.max(0,1-(d.age-10)/1.2); if(d.age>11.2) dropDisc(d); } }
  }
}

export { throwDisc, basketTick, addBasket };
