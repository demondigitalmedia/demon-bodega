/* Outside sound: the city, a preview of each floor as you pass it, and the car. */
import { camera, scene } from '../../engine/core.js';
import { clamp, smooth, ramp, B, std } from '../../engine/helpers.js';
import {
  AU, fxBus, oG, actx, oneTone, city, previews, previewCh, makeBed, carCh, oneNoise, setPos, updateListener, playFile, playOnce, warm
} from '../../engine/audio.js';
import { cur } from '../../engine/visit.js';
import { FLOOR_Z, FLOOR_TH } from './plan.js';
import { passing, PAUSES, rest, CUES, UNDER } from './track.js';
import { WORLD } from './world.js';
import { mediaURL } from './pieces.js';

const FILE=Object.fromEntries(Object.entries(WORLD.sound.outside).map(([k,v])=>[k,mediaURL(v)]));   /* Damion's own recordings, where the slot is filled */

/* ---- outside: the city, the floors as you pass them, the car ---- */
function startCity(){
  const bus=AU.gain(1), lp=AU.filt('lowpass',18000,.5); lp.connect(bus); bus.connect(fxBus);
  const ch={traffic:AU.gain(oG('traffic')),wind:AU.gain(oG('wind')),horns:AU.gain(oG('horns'))}; Object.values(ch).forEach(g=>g.connect(lp));
  const traf=AU.gain(0), wind=AU.gain(0);
  const hiss=()=>{ const n1=AU.noise(), f1=AU.filt('lowpass',240,.6); n1.connect(f1); f1.connect(traf); traf.connect(ch.traffic); n1.start(); };
  if(FILE.traffic){ traf.connect(ch.traffic); playFile(FILE.traffic,traf,true,hiss); } else hiss();
  const breeze=()=>{ const n2=AU.noise(), f2=AU.filt('bandpass',520,.5); n2.connect(f2); f2.connect(wind); wind.connect(ch.wind); n2.start();
    const lfo=actx.createOscillator(); lfo.frequency.value=.07; const lg=AU.gain(220); lfo.connect(lg); lg.connect(f2.frequency); lfo.start(); };
  if(FILE.wind){ wind.connect(ch.wind); playFile(FILE.wind,wind,true,breeze); } else breeze();
  warm(FILE.horns);
  /* a distant horn now and then, somewhere off to one side */
  const iv=setInterval(()=>{ if(Math.random()<.25){ const t=actx.currentTime+.05, sp=actx.createStereoPanner?actx.createStereoPanner():null, g=AU.gain(1), f=AU.filt('lowpass',1100,.7);
      if(sp){ sp.pan.value=Math.random()*1.6-.8; g.connect(sp); sp.connect(ch.horns); } else g.connect(ch.horns); if(FILE.horns){ const far=AU.gain(.12); far.connect(g); if(playOnce(FILE.horns,far)) return; } f.connect(g);
      oneTone(f,t,'sawtooth',330,0,.018,.5); oneTone(f,t,'sawtooth',392,0,.014,.5); } },14000);
  return {lp,traf,wind,iv,ch};
}
function updateCity(f){
  if(!city) return; const t=actx.currentTime, h=Math.max(0,camera.position.y);
  let tr, wi, cut;
  if(cur){ tr=.02; wi=.003; cut=500; }                     /* through the windows */
  else if(f>UNDER){ tr=.015; wi=0; cut=260; }              /* underground */
  else { const k=clamp(h/40,0,1); tr=.09*(1-.6*k); wi=.008+.035*k; cut=18000; }
  city.traf.gain.setTargetAtTime(tr,t,.4); city.wind.gain.setTargetAtTime(wi,t,.6); city.lp.frequency.setTargetAtTime(cut,t,.3);
}
function updatePreviews(f){
  for(let fl=1;fl<=8;fl++){
    let w=0;
    if(!cur&&f<CUES.underground[0]){ if(fl>=3) w=passing(fl,f); else if(fl===2){ const [pa,ph]=PAUSES.gallery, g=CUES.galleryMusic; w=smooth(ramp(f,pa-g,pa))*(1-smooth(ramp(f,ph,ph+g))); } else w=rest(f); }
    let p=previews[fl];
    if(w>.01&&!p){ const g=AU.gain(0), lp=AU.filt('lowpass',1300,.7), pan=AU.panner(B(fl===1?8:7,-0.3,fl===1?2.6:FLOOR_Z[fl]),5,1), bin=AU.gain(.22);
      bin.connect(lp); lp.connect(g); g.connect(pan); pan.connect(previewCh);
      p=previews[fl]={g,pan,stop:makeBed(FLOOR_TH[fl],bin),idle:0}; }
    if(p){ p.g.gain.setTargetAtTime(w*.6,actx.currentTime,.25);
      if(w<=.01){ if(++p.idle>150){ const q=p; delete previews[fl]; q.stop(); setTimeout(()=>{ try{q.pan.disconnect();}catch(e){} },300); } } else p.idle=0; }
  }
}
/* the car: low and dark, headlights on, bass rattling the trunk */
const CAR_Y=-8.6;
const car=(()=>{ const g=new THREE.Group(); g.visible=false; scene.add(g);
  const paint=std('#2a1238',{r:.3,m:.7}), glass=std('#0a0d14',{r:.1,m:.6}), tyre=std('#0b0b0c',{r:.8}), rim=std('#9a9aa0',{r:.3,m:.9});
  const bx=(w,h,d,x,y,z,m)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); g.add(o); return o; };
  bx(4.7,.62,1.9,0,.62,0,paint); bx(2.5,.5,1.72,.35,1.17,0,glass); bx(2.6,.06,1.76,.35,1.43,0,paint);
  [[-1.55,.86],[1.55,.86],[-1.55,-.86],[1.55,-.86]].forEach(([x,z])=>{ const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.24,16),tyre); w.rotation.x=Math.PI/2; w.position.set(x,.34,z); g.add(w);
    const hc=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.25,12),rim); hc.rotation.x=Math.PI/2; hc.position.set(x,.34,z); g.add(hc); });
  [-.6,.6].forEach(z=>{ bx(.05,.14,.34,-2.36,.72,z,std('#fff6e0',{e:'#fff1c8',ei:3})); bx(.05,.12,.4,2.36,.74,z,std('#3a0000',{e:'#ff1a1a',ei:2.4})); });
  bx(.04,.05,1.5,2.36,.5,0,std('#1a0030',{e:'#b04dff',ei:1.5}));
  const hl=new THREE.PointLight(0xfff1c8,1.2,16,1.5); hl.position.set(-4,.8,0); g.add(hl);
  return {g,active:false,x:0,next:10,streetDone:false,snd:null};
})();
function carSoundStart(){
  if(!actx||car.snd) return;
  const pan=AU.panner(car.g.position,4,1), lp=AU.filt('lowpass',170,1.2), g=AU.gain(.7); lp.connect(g); g.connect(pan); pan.connect(carCh);
  car.snd={pan,g,iv:0,stop(){}};
  const beat=()=>{ const s16=60/84/4; let step=0, next=actx.currentTime+.05;
  const iv=setInterval(()=>{ while(next<actx.currentTime+.25){ const st=step%16;
      if(st===0||st===6||st===10) oneTone(lp,next,'sine',70,34,1.2,.5);
      if(st===0) oneTone(lp,next,'sine',41.2,0,.7,s16*7); if(st===8) oneTone(lp,next,'sine',49,0,.7,s16*6);
      if(st===4||st===12) oneNoise(g,next,'bandpass',180,3,.25,.12);   /* the trunk rattle */
      next+=s16; step++; } },40);
    if(car.snd) car.snd.iv=iv; else clearInterval(iv); };
  if(FILE.car) car.snd.stop=playFile(FILE.car,g,true,beat); else beat();
}
function carSoundStop(){ if(!car.snd) return; const s=car.snd; car.snd=null; clearInterval(s.iv); s.stop(); setTimeout(()=>{ try{s.pan.disconnect();}catch(e){} },600); }
function updateCar(dt,f){
  if(!car.active){
    car.next-=dt; const atStreet=f>CUES.car.street[0]&&f<CUES.car.street[1];
    if((car.next<=0&&f<CUES.underground[0])||(atStreet&&!car.streetDone)){ if(atStreet) car.streetDone=true; car.active=true; car.x=95; car.g.visible=true; carSoundStart(); }
    if(f<CUES.car.again) car.streetDone=false; return;
  }
  car.x-=11.5*dt; car.g.position.copy(B(car.x,CAR_Y,.15)); car.g.position.y+=Math.abs(Math.sin(car.x*.9))*.015;
  if(car.snd){ setPos(car.snd.pan,car.g.position); car.snd.g.gain.setTargetAtTime(cur?0:.7,actx.currentTime,.3); }
  if(car.x<-95){ car.active=false; car.g.visible=false; car.next=28+Math.random()*24; carSoundStop(); }
}
function soundTick(dt,f){ updateCar(dt,f); if(!actx) return; updateListener(); updateCity(f); updatePreviews(f); }

export { startCity, soundTick };
