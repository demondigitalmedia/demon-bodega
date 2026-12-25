/* The frame loop, the window size, and start(). */
import { world } from './world.js';
import { canvas, renderer, camera, reduce, scene } from './core.js';
import { clamp, smooth, ramp } from './helpers.js';
import { target, applyCamera, lastT, setTrack } from './track.js';
import { updateTags } from './tags.js';
import { updateHud, introEl, worldText, shotName, blackEl, rail, buildRail } from './hud.js';
import { basketTick } from './baskets.js';
import { roomSnd, muted, vol, mixerEl, setMix } from './audio.js';
import { cur, roomHint, stepVisit, blendCamera, lookV, trans, showWins, setExterior, dir, panU } from './visit.js';
import { fActive, focusCamera, fPanel } from './warp.js';

const chevL=document.getElementById('chevL'), chevR=document.getElementById('chevR');
/* ---------- loop ---------- */
/* Landscape 16:9 preview: letterboxes the scene on upright screens */
let wide=false;
const wideBtn=document.getElementById('wideBtn');
function resize(){
  let w=innerWidth, h=innerHeight;
  if(wide && w/h<16/9){ h=Math.round(w*9/16); canvas.style.height=h+'px'; canvas.style.top=Math.round((innerHeight-h)/2)+'px'; canvas.style.bottom='auto'; }
  else { canvas.style.height=''; canvas.style.top=''; canvas.style.bottom=''; }
  renderer.setSize(w,h,false); camera.aspect=w/h;
  if(cur) roomHint();
}
wideBtn.addEventListener('click',()=>{ wide=!wide; wideBtn.setAttribute('aria-pressed',String(wide)); resize(); });
let shown=0, t0=0, opened=false, lastNow=0;
function tick(now){
  const dt=Math.min(.05,(now-lastNow)/1000); lastNow=now;
  const t=clamp(target(),world.F0,world.TOTAL);
  shown = reduce ? t : shown + (t-shown)*0.14;
  if(Math.abs(t-shown)<0.01) shown=t;
  const secs=(now-t0)/1000;
  stepVisit(dt);
  applyCamera(shown);
  if(cur){ blendCamera(); if(fActive) focusCamera(dt); } else lookV.copy(lastT);
  world.skyTick(reduce ? 0 : secs); world.effects(shown, secs); updateHud(shown); if(cur) introEl.style.opacity='0';
  if(cur){
    const inside=trans>=.5;
    cur.g.visible=inside; showWins(cur.fl,!inside);
    if(inside){
      world.lightsInside();
      setExterior(!cur.wide);
      const free=!fActive&&dir===0;
      chevL.style.opacity = free&&panU>-.99 ? '1':'0'; chevR.style.opacity = free&&panU<.99 ? '1':'0';
      cur.anim.forEach(a=>a.step(dt)); if(cur.baskets) basketTick(dt,secs);
      if(!reduce){ cur.spin.forEach(o=>{ o.m.rotation.y+=dt*o.s; if(o.sx) o.m.rotation.x+=dt*o.sx; }); cur.tickers.forEach(f=>f(secs,dt)); }
      const pulse=roomSnd&&!muted&&!reduce ? 1+.08*vol*Math.max(0,Math.sin(secs*6.8))*(.6+.4*Math.sin(secs*1.3)) : 1;
      cur.spk.forEach(c=>{ c.scale.x=c.scale.z=pulse; });
      shotName.textContent='Inside · '+cur.name;
    } else { world.lightsOutside(); setExterior(true); chevL.style.opacity=chevR.style.opacity='0'; }
    const tb = trans<.5 ? smooth(ramp(trans,.28,.5)) : 1-smooth(ramp(trans,.5,.72));
    blackEl.style.opacity=Math.max(parseFloat(blackEl.style.opacity)||0, tb).toFixed(3);
  } else { world.lightsOutside(); setExterior(true); chevL.style.opacity=chevR.style.opacity='0'; }
  world.soundTick(dt,shown);
  rail.style.visibility=(!fPanel.hidden||!mixerEl.hidden)?'hidden':'';   /* keep the shot rail out from under the card and the mixer */
  renderer.render(scene,camera);
  updateTags(shown);
  if(!opened){ opened=true; requestAnimationFrame(()=>{ document.getElementById('curtain').classList.add('up'); document.getElementById('hud').classList.add('on'); }); }
  requestAnimationFrame(tick);
}
function start(){
  setTrack(world.keys,world.scrollPerFrame); setMix(world.mixer); worldText(); buildRail();
  addEventListener('resize',resize); resize();
  shown=clamp(target(),world.F0,world.TOTAL); t0=lastNow=performance.now();
  requestAnimationFrame(tick);
}

export { start };
