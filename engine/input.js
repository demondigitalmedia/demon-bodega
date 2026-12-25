/* Clicks, keys, wheel, drag and touch. The same gestures in every world. */
import { world } from './world.js';
import { canvas } from './core.js';
import { throwDisc } from './baskets.js';
import { openMixer, mixerEl } from './audio.js';
import { cur, dir, leaveFloor, setPan, panU } from './visit.js';
import { focus, startFocus, endFocus, confirmEl, closeConfirm, stepFocus, fPanel, holdUntil, setHold, fActive } from './warp.js';
import { rayHit, modal, closeModal } from './picking.js';

let wheelAcc=0, wheelX=0, touchMoved=false, drag=null;
const resetWheel=()=>{ wheelAcc=0; };
canvas.addEventListener('click',ev=>{
  if(cur){
    if(dir!==0) return;
    if(touchMoved){ touchMoved=false; return; }
    const h=rayHit(ev,cur.picks);
    if(h&&h.object.userData.kind==='basket'){ throwDisc(h.object.userData.basket,h.point); return; }   /* a basket: putt */
    if(h&&h.object.userData.kind==='speaker'){ openMixer(); return; }   /* any speaker: the floor mixer */
    if(h&&focus&&h.object.userData===focus&&focus.onPoint){ focus.onPoint(h.uv,h.object); return; }   /* tap inside a device you are zoomed into */
    if(h) startFocus(h.object.userData);       /* tap a piece: warp in to it */
    else if(focus) endFocus();                 /* tap around it: back to the room */
    else leaveFloor();                         /* tap empty room: back to the street */
    return;
  }
  const h=rayHit(ev,world.reachable()); if(!h) return; world.onPick(h.object.userData,h.point);
});
document.addEventListener('click',ev=>{ if(cur&&dir===0&&modal.hidden&&confirmEl.hidden&&(ev.target===document.body||ev.target===document.documentElement)) leaveFloor(); });
addEventListener('keydown',ev=>{
  if(!confirmEl.hidden){ if(ev.key==='Escape') closeConfirm(); return; }
  if(ev.key==='Escape'){ if(!modal.hidden) closeModal(); else if(cur) leaveFloor(); return; }
  if(!cur) return;
  const tg=ev.target&&ev.target.tagName;
  if(tg==='INPUT') return;
  if(tg==='BUTTON'&&(ev.key===' '||ev.key==='Enter')) return;
  if(['ArrowLeft','ArrowRight'].includes(ev.key)){ ev.preventDefault(); if(focus) stepFocus(ev.key==='ArrowLeft'?-1:1); else setPan(panU+(ev.key==='ArrowLeft'?-.12:.12)); }
  else if([' ','PageDown','PageUp','ArrowDown','ArrowUp','Home','End'].includes(ev.key)){ ev.preventDefault(); if(modal.hidden) leaveFloor(); }
});
/* inside a floor: sideways gestures scan (or step piece to piece when zoomed in); vertical scroll or a pinch pulls back one level */
addEventListener('wheel',ev=>{
  if(!cur) return;
  if(fPanel.contains(ev.target)||mixerEl.contains(ev.target)) return;
  ev.preventDefault();
  if(dir!==0||!modal.hidden||!confirmEl.hidden) return;
  const now=performance.now();
  if(Math.abs(ev.deltaX)>Math.abs(ev.deltaY)){
    if(focus){ wheelX+=ev.deltaX; if(Math.abs(wheelX)>90&&now>holdUntil){ stepFocus(wheelX>0?1:-1); wheelX=0; setHold(now+500); } }
    else if(!fActive) setPan(panU+ev.deltaX*.0018);
  } else { wheelAcc+=ev.deltaY; if(Math.abs(wheelAcc)>40){ wheelAcc=0; leaveFloor(); } }
},{passive:false});
const panPerPx=()=>1.6/Math.max(1,canvas.clientWidth);   /* one full-width drag turns about 70 degrees */
canvas.addEventListener('pointerdown',ev=>{ if(ev.pointerType==='mouse') touchMoved=false; if(cur&&dir===0&&!focus&&!fActive&&ev.pointerType==='mouse') drag={x:ev.clientX,pu:panU}; });
addEventListener('pointermove',ev=>{ if(!drag) return; const dx=ev.clientX-drag.x; if(Math.abs(dx)>5){ touchMoved=true; setPan(drag.pu-dx*panPerPx()); canvas.style.cursor='grabbing'; } });
addEventListener('pointerup',()=>{ if(drag){ drag=null; canvas.style.cursor=''; } });
let ts=null;
addEventListener('touchstart',ev=>{
  touchMoved=false; if(!cur) return;
  if(fPanel.contains(ev.target)||mixerEl.contains(ev.target)||!confirmEl.hidden||!modal.hidden){ ts=null; return; }
  if(ev.touches.length>1){ ts=null; if(dir===0) leaveFloor(); return; }
  ts={x:ev.touches[0].clientX,y:ev.touches[0].clientY,pu:panU};
},{passive:true});
addEventListener('touchmove',ev=>{
  if(!cur) return;
  if(modal.hidden&&confirmEl.hidden&&!fPanel.contains(ev.target)&&!mixerEl.contains(ev.target)) ev.preventDefault();
  if(!ts||ev.touches.length>1||dir!==0||!modal.hidden) return;
  const dx=ev.touches[0].clientX-ts.x, dy=ev.touches[0].clientY-ts.y;
  if(Math.abs(dx)>8||Math.abs(dy)>8) touchMoved=true;
  if(Math.abs(dy)>40 && Math.abs(dy)>Math.abs(dx)*1.3){ ts=null; leaveFloor(); return; }
  if(focus){ if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){ ts=null; stepFocus(dx<0?1:-1); } return; }
  if(!fActive) setPan(ts.pu-dx*panPerPx());
},{passive:false});

export { resetWheel, drag };
