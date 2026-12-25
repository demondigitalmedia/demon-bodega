/* Broadcast tags pinned to points in the scene. */
import { world } from './world.js';
import { canvas, camera } from './core.js';
import { ramp, smooth } from './helpers.js';
import { cur } from './visit.js';

/* ---------- broadcast tags pinned to the scene ---------- */
const tagLayer=document.getElementById('tags');
function makeTag(kTxt,vTxt,sTxt,cls){ const el=document.createElement('div'); el.className='tag'+(cls?' '+cls:'');
  el.innerHTML=`<span class="t"><b>${kTxt}</b> · ${vTxt}</span>`; tagLayer.appendChild(el); return el; }
const win=(f,a,b,inn=3,out=3)=>ramp(f,a-inn,a)*(1-ramp(f,b,b+out));
const pv=new THREE.Vector3();
function updateTags(f){
  const cr=canvas.getBoundingClientRect();
  for(const t of world.TAGS){
    const o=cur?0:t.op(f);
    if(o<=0.002){ t.el.style.visibility='hidden'; continue; }
    pv.copy(t.pos).project(camera);
    if(pv.z>1||pv.z<-1){ t.el.style.visibility='hidden'; continue; }
    const x=cr.left+(pv.x+1)/2*cr.width, y=cr.top+(1-pv.y)/2*cr.height;
    t.el.style.visibility='visible';
    t.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    const e=smooth(o); t.el.style.clipPath=`inset(0 ${((1-e)*100).toFixed(1)}% 0 0)`; t.el.style.opacity=Math.min(1,e*1.6).toFixed(2);
  }
}

export { updateTags, makeTag, win };
