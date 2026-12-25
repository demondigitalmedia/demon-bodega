/* The frame readout, the shot rail and the scroll hint. */
import { world } from './world.js';
import { reduce } from './core.js';
import { ramp } from './helpers.js';
import { frameToY } from './track.js';
import { forceOutside } from './visit.js';

const frNum=document.getElementById('frNum'), shotName=document.getElementById('shotName');
const blackEl=document.getElementById('black'), introEl=document.getElementById('intro');
const tip=document.getElementById('tip'), rail=document.getElementById('rail');
let railBtns=[];
function buildRail(){
  railBtns=world.RAIL.map(([f,label])=>{ const b=document.createElement('button'); b.type='button'; b.innerHTML=`<span>${label}</span><i></i>`; b.setAttribute('aria-label',`Jump to ${label}, frame ${f}`);
  b.addEventListener('click',()=>{ forceOutside(); scrollTo({top:frameToY(f),behavior:reduce?'auto':'smooth'}); }); rail.appendChild(b); return b; });
}
/* the page's own words, from the world file */
function worldText(){
  const t=world.text; document.title=t.pageTitle; document.querySelector('.brand b').textContent=t.name; document.querySelector('.brand span').textContent=t.subtitle; introEl.textContent=t.scrollHint;
  frNum.nextSibling.data=' / '+world.TOTAL;
}
function updateHud(f){
  frNum.textContent = Math.round(f);
  let name=world.SHOTS[0][1]; for(const [sf,n] of world.SHOTS){ if(f>=sf) name=n; } shotName.textContent=name;
  introEl.style.opacity = (1-ramp(f,...world.INTRO_FADE)).toFixed(2);
  railBtns.forEach((b,i)=>{ const next=world.RAIL[i+1]?world.RAIL[i+1][0]:Infinity; b.classList.toggle('on', f>=world.RAIL[i][0]-3 && f<next-3); });
}

export { tip, updateHud, introEl, shotName, blackEl, rail, buildRail, worldText };
