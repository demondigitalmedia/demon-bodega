/* Sound: buses, placeholder synths, each floor's speaker array, and the mixer. */
import { world } from './world.js';
import { camera } from './core.js';
import { cur, dir } from './visit.js';
import { focusInfo } from './warp.js';
import { mediaFailed } from './media.js';

/* ================= SOUND =================
   One master volume feeds everything.
   INSIDE A FLOOR
   - The floor's music (its "bed") plays through a 7.1.4 speaker array plus a sub. Every speaker is a point source
     at its real position in the room, rendered binaurally (HRTF), so on headphones the music comes from the
     speakers you can see. The sub is non-directional, as in a real room.
   - Elements that make their own sound (screens, the radio, the turntable, the simulator...) are point sources
     at their own positions, so they get louder and move around you as you look and zoom.
   - Every source has its own channel in the floor mixer.
   OUTSIDE
   - City ambience (traffic below, wind higher up), previews of the floors as you pass them,
     and now and then a car cruising right to left past the building, bumping bass.
   PLUGGING IN REAL AUDIO
   - Fill the slot in the world file. An element's piece() then carries  sound:{src}  (placed at the element, rendered
     binaurally), and a floor's theme carries  bed  (played through that floor's speaker array).
   - sound:{src, type:'binaural'}  plays a pre-rendered binaural file straight to the ears.
   - With no file, or one that will not load, the generated placeholder plays instead.  */
let actx=null, master=null, musicBus=null, fxBus=null, previewCh=null, carCh=null, muted=false, vol=.8, noiseBuf=null, roomSnd=null, city=null, mxOpen=false;
/* the simple mixer: everything is either Music (each floor's music, the floor previews outside) or Sounds (everything else) */
const gmix={music:{v:1,m:false},fx:{v:1,m:false}};
const omix={previews:{v:1,m:false},traffic:{v:1,m:false},wind:{v:1,m:false},horns:{v:1,m:false},car:{v:1,m:false}};
const oG=id=>omix[id].m?0:omix[id].v;
const previews={}, files={}, ready={}, dead=new Set();
/* where the mixer starts, from the world */
function setMix(m){ vol=m.master; gmix.music.v=m.music; gmix.fx.v=m.sounds; for(const id in omix) omix[id].v=m[id]; }
const audioBtn=document.getElementById('audioBtn'), mixBtn=document.getElementById('mixBtn'), mixerEl=document.getElementById('mixer');
/* short files are decoded whole, so they loop without a gap; long ones stream, so a full mix does not fill the phone's memory */
const STREAM_OVER=1.5e6;
function openFile(url){
  if(!files[url]) files[url]=fetch(url).then(async r=>{ if(!r.ok) throw new Error('error '+r.status);
    if(+r.headers.get('content-length')>STREAM_OVER){ if(r.body) r.body.cancel(); return {stream:true}; }
    const buf=await actx.decodeAudioData(await r.arrayBuffer()); ready[url]=buf; return {buf}; }).catch(e=>{ delete files[url]; dead.add(url); mediaFailed(url,e.message); throw e; });
  return files[url];
}
/* play a file into dest until the function it returns is called; onFail starts the placeholder */
function playFile(url,dest,loop,onFail){
  let off=false, stop=()=>{};
  const fail=e=>{ if(off) return; mediaFailed(url,e&&e.message); stop(); stop=()=>{}; if(onFail) onFail(); };
  openFile(url).then(f=>{ if(off) return;
    if(f.buf){ const s=actx.createBufferSource(); s.buffer=f.buf; s.loop=loop; s.connect(dest); s.start(); stop=()=>{ try{ s.stop(); }catch(e){} }; return; }
    const a=new Audio(); a.crossOrigin='anonymous'; a.loop=loop; a.src=url; const n=actx.createMediaElementSource(a); n.connect(dest);
    stop=()=>{ a.onerror=null; a.pause(); a.removeAttribute('src'); a.load(); n.disconnect(); }; a.onerror=()=>fail(new Error('not playable')); a.play().catch(fail);
  }).catch(fail);
  return ()=>{ off=true; stop(); };
}
/* a one-shot. Returns its length in seconds, or 0 if there is no file or it is not here yet (the placeholder covers that) */
function playOnce(url,dest){
  if(!url) return 0; const b=ready[url]; if(!b){ warm(url); return 0; }
  const s=actx.createBufferSource(); s.buffer=b; s.connect(dest); s.start(); return b.duration;
}
function warm(url){ if(url&&!dead.has(url)) openFile(url).catch(()=>{}); }
function ensureAudio(){
  if(actx){ if(actx.state==='suspended') actx.resume(); return true; }
  try{ actx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return false; }
  master=actx.createGain(); master.gain.value=muted?0:vol; master.connect(actx.destination);
  musicBus=actx.createGain(); musicBus.connect(master); fxBus=actx.createGain(); fxBus.connect(master); applyG();
  previewCh=actx.createGain(); previewCh.gain.value=oG('previews'); previewCh.connect(musicBus);
  carCh=actx.createGain(); carCh.gain.value=oG('car'); carCh.connect(fxBus);
  noiseBuf=actx.createBuffer(1,actx.sampleRate*2,actx.sampleRate); const nd=noiseBuf.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
  city=world.startCity(); updateAudioBtn(); return true;
}
function applyG(){ if(!musicBus) return; const t=actx.currentTime; musicBus.gain.setTargetAtTime(gmix.music.m?0:gmix.music.v,t,.05); fxBus.gain.setTargetAtTime(gmix.fx.m?0:gmix.fx.v,t,.05); }
function applyO(id){ if(!actx) return; const g=id==='previews'?previewCh:id==='car'?carCh:city&&city.ch[id]; if(g) g.gain.setTargetAtTime(oG(id),actx.currentTime,.05); }
function setMaster(){ if(master){ const n=actx.currentTime; master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value,n); master.gain.linearRampToValueAtTime(muted?0:vol,n+.25); } updateAudioBtn(); }
function updateAudioBtn(){ audioBtn.textContent=!actx?'Turn sound on':muted?'Sound off':'Sound on'; audioBtn.setAttribute('aria-pressed',String(!!actx&&!muted)); }
const AU={
  gain(v){ const g=actx.createGain(); g.gain.value=v; return g; },
  filt(type,f,q=.7){ const b=actx.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=q; return b; },
  noise(){ const n=actx.createBufferSource(); n.buffer=noiseBuf; n.loop=true; n.loopStart=Math.random(); return n; },
  panner(pos,ref=1.6,roll=1.1){ const p=actx.createPanner(); p.panningModel='HRTF'; p.distanceModel='inverse'; p.refDistance=ref; p.rolloffFactor=roll; p.maxDistance=80; setPos(p,pos); return p; }
};
function setPos(p,v){ if(p.positionX){ p.positionX.value=v.x; p.positionY.value=v.y; p.positionZ.value=v.z; } else p.setPosition(v.x,v.y,v.z); }
const env=(g,t,v,dec)=>{ g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+dec); };
function oneNoise(dest,t,type,fr,q,v,dec){ const n=actx.createBufferSource(); n.buffer=noiseBuf; const f=AU.filt(type,fr,q), g=actx.createGain(); env(g,t,v,dec); n.connect(f); f.connect(g); g.connect(dest); n.start(t,Math.random()); n.stop(t+dec+.05); }
function oneTone(dest,t,type,f0,f1,v,dec){ const o=actx.createOscillator(); o.type=type; o.frequency.setValueAtTime(f0,t); if(f1) o.frequency.exponentialRampToValueAtTime(f1,t+dec*.4); const g=actx.createGain(); env(g,t,v,dec); o.connect(g); g.connect(dest); o.start(t); o.stop(t+dec+.05); }
const chainRattle=(dest,t,v=.12)=>{ for(let i=0;i<9;i++) oneNoise(dest,t+i*.03+Math.random()*.02,'bandpass',3200+Math.random()*3500,9,v,.09); };

/* placeholder groove: a deep, focused boom bap at the floor's tempo, with the odd rattle of chains */
function startBeat(bpm,root,out){
  const s16=60/bpm/4, swing=s16*.28; let step=0, next=actx.currentTime+.1;
  return setInterval(()=>{ while(next<actx.currentTime+.25){ const st=step%16, bar=Math.floor(step/16)%8, t=next+(st%4===2?swing:0);
      if(st===0||st===7||st===10) oneTone(out,t,'sine',115,42,1.1,.42); if(st===4||st===12){ oneNoise(out,t,'bandpass',1900,.8,.6,.2); oneTone(out,t,'triangle',185,0,.3,.11); }
      if(st%2===0) oneNoise(out,t,'highpass',7200,.7,st%4===0?.22:.13,.045); if(st===15&&bar%2) oneNoise(out,t,'highpass',7200,.7,.08,.045);
      if(st===0) oneTone(out,t,'triangle',root,0,.5,s16*5); if(st===10) oneTone(out,t,'triangle',root*1.19,0,.5,s16*3); if(bar===7&&st===12) chainRattle(out,t);
      next+=s16; step++; } },40);
}
/* a floor's music: its file if one is set, otherwise a slow filtered pad (plus the beat, if the floor has a tempo). Stereo out. */
function makeBed(th,dest){
  const oscs=[], ivs=[]; let stopFile=()=>{};
  const synth=()=>{
    const mono=AU.gain(1), mg=actx.createChannelMerger(2), dl=actx.createDelay(.05); dl.delayTime.value=.013;
    mono.connect(mg,0,0); mono.connect(dl); dl.connect(mg,0,1); mg.connect(dest);
    const padG=AU.gain(th.beat?.3:1); padG.connect(mono);
    const lp=AU.filt('lowpass',th.cut,3); lp.connect(padG);
    [[th.root,'sawtooth',-7,.16],[th.root*1.5,'sawtooth',6,.12],[th.root/2,'sine',0,.45],[th.root*2.01,'triangle',0,.08]].forEach(([fr,type,det,v])=>{
      const o=actx.createOscillator(); o.type=type; o.frequency.value=fr; o.detune.value=det; const gn=AU.gain(v); o.connect(gn); gn.connect(lp); o.start(); oscs.push(o); });
    const lfo=actx.createOscillator(); lfo.frequency.value=th.rate; const lg=AU.gain(th.cut*.45); lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); oscs.push(lfo);
    if(th.beat) ivs.push(startBeat(th.beat,th.root,mono));
  };
  if(th.bed) stopFile=playFile(th.bed,dest,true,synth); else synth();
  return ()=>{ stopFile(); ivs.forEach(clearInterval); oscs.forEach(o=>{ try{o.stop();}catch(e){} }); };
}
/* the sounds elements make on their own: placeholders until real files are plugged in */
function makeEmitter(snd,seed,dest){
  let stopped=false, stopFile=()=>{}; const nodes=[], ivs=[], every=(ms,fn)=>ivs.push(setInterval(()=>{ if(!stopped) fn(actx.currentTime+.05); },ms));
  const loopNoise=(type,f,q,v)=>{ const n=AU.noise(), fl=AU.filt(type,f,q), g=AU.gain(v); n.connect(fl); fl.connect(g); g.connect(dest); n.start(); nodes.push(n); return g; };
  const synth=()=>{ switch(snd.kind){
    case 'screen': { const base=[220,247,294,330,392][seed%5], sc=[1,1.5,2,2.25,3];   /* soft plucks off the loop on screen */
      every(380+(seed%4)*70,t=>{ if(Math.random()<.55) oneTone(dest,t,'sine',base*sc[Math.floor(Math.random()*5)],0,.18,.35); }); break; }
    case 'radio': { const g=loopNoise('bandpass',1800,.4,.025); every(110,t=>{ if(Math.random()<.25) oneNoise(dest,t,'highpass',2500,.7,.06,.01); });   /* crackle and a small tune */
      const notes=[196,247,294,370,330,247]; let k=0; every(520,t=>{ oneTone(dest,t,'triangle',notes[k++%notes.length],0,.14,.6); }); break; }
    case 'vinyl': { every(90,t=>{ if(Math.random()<.35) oneNoise(dest,t,'highpass',1800,.7,.08,.008); }); loopNoise('lowpass',500,.7,.03); break; }
    case 'sim': { loopNoise('lowpass',650,.7,.05);   /* the projector fan, then each throw: a whoosh, then chains */
      every(3400,t=>{ oneNoise(dest,t,'bandpass',900,1.2,.25,.7); chainRattle(dest,t+1.9,.16); }); break; }
    case 'clip': { const g=loopNoise('bandpass',900,.5,.06);   /* a crowd murmur on the course, now and then chains */
      every(6200,t=>{ chainRattle(dest,t,.1); oneNoise(dest,t+.3,'bandpass',1200,.6,.12,1.2); }); break; }
    case 'steam': { every(13000,t=>{ oneNoise(dest,t,'highpass',2800,.7,.18,2.2); }); loopNoise('lowpass',300,.7,.02); break; }
    case 'hum': { const o=actx.createOscillator(); o.type='sawtooth'; o.frequency.value=120; const f=AU.filt('lowpass',380,1), g=AU.gain(.02); o.connect(f); f.connect(g); g.connect(dest); o.start(); nodes.push(o); break; }
  } };
  if(snd.src) stopFile=playFile(snd.src,dest,snd.loop!==false,synth); else synth();
  return ()=>{ stopped=true; stopFile(); ivs.forEach(clearInterval); nodes.forEach(n=>{ try{n.stop();}catch(e){} }); };
}

/* ---- a floor's sound field ---- */
function soundData(r){ const seen=[]; r.picks.forEach(m=>{ const d=m.userData; if(d.sound&&!seen.includes(d)) seen.push(d); }); return seen; }
function roomAudioStart(r){
  if(!ensureAudio()) return; roomAudioStop(.2);
  const bus=AU.gain(0), fbus=AU.gain(0); bus.connect(musicBus); fbus.connect(fxBus); r.mix=r.mix||{};
  const ch={}, stops=[];
  const chan=(id,label,base)=>{ const st=r.mix[id]||(r.mix[id]={v:1,m:false}); const g=AU.gain(st.m?0:st.v*base); ch[id]={g,base,label}; return g; };
  /* the music through the 7.1.4 array: left content to the left speakers, right to the right, a blend to the centre,
     small delays on the surrounds and heights so the room opens up around you */
  const bedG=chan('bed','Music · speaker array',.32), split=actx.createChannelSplitter(2), Lg=AU.gain(1), Rg=AU.gain(1);
  bedG.connect(split); split.connect(Lg,0); split.connect(Rg,1);
  (r.spkPos||[]).forEach(s=>{ const p=AU.panner(s.pos,1.8,1), g=AU.gain(s.gain); let src=s.ch==='L'?Lg:Rg;
    if(s.ch==='C'){ src=AU.gain(.5); Lg.connect(src); Rg.connect(src); }
    if(s.delay){ const d=actx.createDelay(.1); d.delayTime.value=s.delay; src.connect(d); d.connect(g); } else src.connect(g);
    g.connect(p); p.connect(bus); });
  const subG=chan('sub','Sub',.9), lpS=AU.filt('lowpass',90,.8); Lg.connect(lpS); Rg.connect(lpS); lpS.connect(subG); subG.connect(bus);
  const bedStop=makeBed(r.nowPlaying>=0&&r.tracks?r.tracks[r.nowPlaying]:r.th,bedG);
  soundData(r).forEach((d,i)=>{ const id='e'+i; d._ch=id; const own=.4*(d.sound.gain??1), real=d.media&&d.media.state!=='failed', g=chan(id,d.v,real?.8:own);
    if(d.sound.type==='binaural') g.connect(fbus); else { const p=AU.panner(focusInfo(r,d).c,1.2); g.connect(p); p.connect(fbus); }
    const run=()=>stops.push(makeEmitter(d.sound,i,g));   /* a real video brings its own sound, so its placeholder only plays if the file fails */
    if(real) d.media.onFail=()=>{ if(!roomSnd||roomSnd.ch!==ch) return; ch[id].base=own; applyMix(id); run(); }; else run(); });
  if(r.baskets) Object.values(world.putting).forEach(warm);
  const n=actx.currentTime; [bus,fbus].forEach(b=>{ b.gain.setValueAtTime(0,n); b.gain.linearRampToValueAtTime(1,n+1.8); });
  roomSnd={r,bus,fbus,ch,stops,bedIn:bedG,bedStop};
  if(!mixerEl.hidden) buildMixer();
}
/* swap what the floor's speaker array is playing: a track from the audio system, or the floor's own music (i = -1) */
function playTrack(r,i){
  r.nowPlaying=i; if(!roomSnd||roomSnd.r!==r) return;
  roomSnd.bedStop(); roomSnd.bedStop=makeBed(i>=0?r.tracks[i]:r.th,roomSnd.bedIn);
}
function roomAudioStop(fade){
  if(!roomSnd) return; const s=roomSnd; roomSnd=null;
  try{ const n=actx.currentTime; [s.bus,s.fbus].forEach(b=>{ b.gain.cancelScheduledValues(n); b.gain.setValueAtTime(b.gain.value,n); b.gain.linearRampToValueAtTime(0,n+fade); }); }catch(e){}
  setTimeout(()=>{ s.stops.forEach(f=>f()); s.bedStop(); try{ s.bus.disconnect(); s.fbus.disconnect(); }catch(e){} }, fade*1000+150);
  if(!mixerEl.hidden) buildMixer();
}
function applyMix(id){ if(!roomSnd) return; const c=roomSnd.ch[id], st=roomSnd.r.mix[id]; if(c&&st) c.g.gain.setTargetAtTime(st.m?0:st.v*c.base,actx.currentTime,.05); }

/* ---- the mixer: Master, Music and Sounds first; every channel one click away. The same inside a floor and outside. ---- */
function openMixer(expand){ if(!ensureAudio()) return; if(cur&&!roomSnd&&dir===0) roomAudioStart(cur); if(expand) mxOpen=true; buildMixer(); mixerEl.hidden=false; }
function buildMixer(){
  const rows=document.getElementById('mxRows'); rows.innerHTML='';
  document.getElementById('mxTitle').textContent=(roomSnd?roomSnd.r.name:'Outside')+' · sound';
  const row=(label,st,apply,max=150)=>{ const el=document.createElement('div'); el.className='mx-row';
    const lb=document.createElement('span'); lb.textContent=label; lb.title=label;
    const sl=document.createElement('input'); sl.type='range'; sl.min='0'; sl.max=String(max); sl.value=String(Math.round(st.v*100)); sl.setAttribute('aria-label',label+' level');
    const mb=document.createElement('button'); mb.type='button'; mb.textContent='M'; mb.setAttribute('aria-label','Mute '+label); mb.setAttribute('aria-pressed',String(st.m));
    sl.oninput=()=>{ st.v=sl.value/100; if(st.v>0) st.m=false; apply(); mb.setAttribute('aria-pressed',String(st.m)); };
    mb.onclick=()=>{ st.m=!st.m; apply(); mb.setAttribute('aria-pressed',String(st.m)); };
    el.append(lb,sl,mb); rows.appendChild(el); return el; };
  row('Master',{get v(){return vol;},set v(x){vol=Math.min(1,x);},get m(){return muted;},set m(x){muted=x;}},setMaster,100).classList.add('main');
  row('Music',gmix.music,applyG).classList.add('main');
  row('Sounds',gmix.fx,applyG).classList.add('main');
  const more=document.createElement('button'); more.type='button'; more.className='mx-more'; more.setAttribute('aria-expanded',String(mxOpen));
  more.textContent=mxOpen?'Hide channels':'All channels'; more.onclick=()=>{ mxOpen=!mxOpen; buildMixer(); }; rows.appendChild(more);
  if(mxOpen){
    if(roomSnd) Object.entries(roomSnd.ch).forEach(([id,c])=>row(c.label,roomSnd.r.mix[id],()=>applyMix(id)));
    (roomSnd?[['traffic','City traffic'],['wind','Wind'],['horns','Horns'],['car','Passing car']]
             :[['previews','Floor previews'],['traffic','City traffic'],['wind','Wind'],['horns','Horns'],['car','Passing car']]).forEach(([id,l])=>row(l,omix[id],()=>applyO(id)));
  }
}
document.getElementById('mxClose').addEventListener('click',()=>{ mixerEl.hidden=true; });
mixerEl.addEventListener('click',ev=>ev.stopPropagation());
mixBtn.addEventListener('click',ev=>{ ev.stopPropagation(); if(mixerEl.hidden) openMixer(); else mixerEl.hidden=true; });
const fwdV=new THREE.Vector3(), upV=new THREE.Vector3();
function updateListener(){
  const L=actx.listener, p=camera.position; fwdV.set(0,0,-1).applyQuaternion(camera.quaternion); upV.set(0,1,0).applyQuaternion(camera.quaternion);
  if(L.positionX){ L.positionX.value=p.x; L.positionY.value=p.y; L.positionZ.value=p.z; L.forwardX.value=fwdV.x; L.forwardY.value=fwdV.y; L.forwardZ.value=fwdV.z; L.upX.value=upV.x; L.upY.value=upV.y; L.upZ.value=upV.z; }
  else { L.setPosition(p.x,p.y,p.z); L.setOrientation(fwdV.x,fwdV.y,fwdV.z,upV.x,upV.y,upV.z); }
}
audioBtn.addEventListener('click',ev=>{ ev.stopPropagation(); if(!actx){ muted=false; ensureAudio(); if(cur&&!roomSnd) roomAudioStart(cur); } else { muted=!muted; setMaster(); } });
updateAudioBtn();

export {
  actx, roomSnd, AU, chainRattle, oneTone, oneNoise, ensureAudio, roomAudioStart, roomAudioStop, applyMix, playTrack,
  playFile, playOnce, warm, setMix, openMixer, mixerEl, muted, vol, fxBus, oG, city, previews, previewCh, makeBed, carCh, setPos, updateListener
};
