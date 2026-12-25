/* What the pointer is over, hover labels, and the info card. */
import { world } from './world.js';
import { canvas, camera } from './core.js';
import { tip } from './hud.js';
import { cur, dir } from './visit.js';
import { confirmEl, focus } from './warp.js';
import { drag } from './input.js';

let hoverFloor=null, hoverKind=null;
/* ---------- picking ---------- */
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
const modal=document.getElementById('modal');
function rayHit(ev,list){
  const r=canvas.getBoundingClientRect(); ndc.set(((ev.clientX-r.left)/r.width)*2-1, -((ev.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera); const h=ray.intersectObjects(list,false)[0];
  return h && h.distance<160 ? h : null;
}
function hit(ev){ const h = cur ? rayHit(ev,cur.picks) : rayHit(ev,world.reachable()); return h ? h.object.userData : null; }
canvas.addEventListener('pointermove',ev=>{
  if(!modal.hidden || !confirmEl.hidden || (cur&&dir!==0)) return; const d=hit(ev);
  hoverFloor = !cur&&d&&d.kind==='floor'?d.floor:null; hoverKind = !cur&&d?d.kind:null;
  const l=d&&d!==focus&&world.labelOf(d);
  if(l && ev.pointerType==='mouse'){ tip.innerHTML=`<span class="t"><b>${l[0]}</b> · ${l[1]}</span>`; tip.style.left=ev.clientX+'px'; tip.style.top=ev.clientY+'px'; tip.hidden=false; canvas.style.cursor=drag?'grabbing':'pointer'; }
  else { tip.hidden=true; canvas.style.cursor=''; }
});
canvas.addEventListener('pointerleave',()=>{ hoverFloor=null; hoverKind=null; tip.hidden=true; });
let lastFocus=null;
function openModal(d){
  const c = world.copyOf(d); if(!c) return;
  document.getElementById('mClose').textContent = 'Back to the building';
  document.getElementById('mEyebrow').textContent=c[0]; document.getElementById('mTitle').textContent=c[1];
  document.getElementById('mTags').textContent=c[2]; document.getElementById('mBody').textContent=c[3];
  lastFocus=document.activeElement; modal.hidden=false; tip.hidden=true; document.getElementById('mClose').focus();
}
function closeModal(){ modal.hidden=true; if(lastFocus&&lastFocus.focus) lastFocus.focus(); }
document.getElementById('mClose').addEventListener('click',closeModal);
modal.addEventListener('click',ev=>{ ev.stopPropagation(); if(ev.target===modal) closeModal(); });

export { rayHit, modal, closeModal, hoverFloor, hoverKind, openModal };
