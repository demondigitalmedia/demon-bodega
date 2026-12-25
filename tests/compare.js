/* Is the split version the same as the original single file?
   Runs both with a frozen clock and seeded randomness, takes the same ride, and compares every pixel,
   every label and every audio call. Run: npm run compare [desktop|tablet|phone] */
import { chromium } from '@playwright/test'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
const VIEW={desktop:{width:1280,height:720},tablet:{width:1200,height:750},phone:{width:412,height:915}};
const which=process.argv[2]||'desktop', port=(process.env.SELF?4300:4200)+Object.keys(VIEW).indexOf(which), base=`http://127.0.0.1:${port}/`;
const srv=spawn(process.execPath,['tests/serve.js'],{env:{...process.env,PORT:port}}); await new Promise(r=>srv.stdout.once('data',r));

function lab(){
  /* the signs are painted with two weights of one font but the page only waits for one of them; wait for both, so both sides paint the same letters */
  const fl=document.fonts.load.bind(document.fonts); document.fonts.load=()=>Promise.all(['500','800'].map(w=>fl(w+' 100px "Big Shoulders Display"')));
  let now=0, q=[], seed=1, timers=[], id=1; const log=[]; const L=window.__lab={ready:()=>q.length>0,log};
  Math.random=()=>((seed=(seed*48271)%2147483647)/2147483647);
  performance.now=()=>now; window.requestAnimationFrame=f=>{ q.push(f); return q.length; };
  const rt=setTimeout.bind(window); let virtual=false;
  window.setTimeout=(f,ms=0)=>virtual?(timers.push({id:id++,at:now+ms,f}),id-1):rt(f,ms===1500?15000:ms);   /* 1500 is the page giving up on slow fonts */
  window.setInterval=(f,ms)=>{ timers.push({id:id++,at:now+ms,f,ms}); return id-1; };
  const ct=clearTimeout.bind(window); window.clearInterval=i=>{ timers=timers.filter(t=>t.id!==i); };
  window.clearTimeout=i=>{ if(virtual) timers=timers.filter(t=>t.id!==i); else ct(i); };
  /* an audio context that plays nothing and writes down everything it is asked to do */
  let n=0; const show=v=>v&&v.__n?v.__n:typeof v==='number'?+v.toFixed(5):typeof v==='object'?'obj':String(v);
  const param=name=>new Proxy({value:0},{get:(t,k)=>k==='value'?t.value:(...a)=>{ log.push(`${name}.${String(k)}(${a.map(show)})`); if(typeof a[0]==='number') t.value=a[0]; },set:(t,k,v)=>{ t[k]=v; log.push(`${name}.${String(k)}=${show(v)}`); return true; }});
  const PARAMS='gain frequency Q detune delayTime pan positionX positionY positionZ forwardX forwardY forwardZ upX upY upZ'.split(' ');
  const node=kind=>{ const name=kind+(++n), own={__n:name}; PARAMS.forEach(p=>own[p]=param(name+'.'+p));
    return new Proxy(own,{get:(t,k)=>k in t?t[k]:(...a)=>{ log.push(`${name}.${String(k)}(${a.map(show)})`); },set:(t,k,v)=>{ t[k]=v; log.push(`${name}.${String(k)}=${show(v)}`); return true; }}); };
  window.AudioContext=function(){ const c={state:'running',sampleRate:8000,destination:node('out'),listener:node('listener'),resume(){},createBuffer:(a,len)=>{ const d=new Float32Array(len); return {__n:'noise',getChannelData:()=>d}; }};
    Object.defineProperty(c,'currentTime',{get:()=>now/1000}); return new Proxy(c,{get:(t,k)=>k in t?t[k]:(...a)=>{ const m=node(String(k).slice(6)); log.push(`${m.__n} new(${a.map(show)})`); return m; }}); };
  L.begin=()=>{ virtual=true; seed=12345; };
  L.step=(k,ms=33)=>{ for(let i=0;i<k;i++){ now+=ms; timers.filter(t=>t.at<=now).forEach(t=>{ if(!timers.includes(t)) return; if(t.ms) t.at=now+t.ms; else timers=timers.filter(x=>x!==t); t.f(); }); const r=q; q=[]; r.forEach(f=>f(now)); } };
  L.snap=()=>{ L.step(1); const c=document.getElementById('stage'); return {px:c.toDataURL('image/png'),
    dom:[...document.querySelectorAll('#hud,#tip,#putt,#focus,#mixer,#confirm,#modal,#black,#warp,#curtain')].map(e=>e.outerHTML).join('\n'),audio:log.length+':'+log.join('|')}; };
  const cv=()=>document.getElementById('stage');
  const pe=(t,x,y)=>cv().dispatchEvent(new PointerEvent(t,{bubbles:true,pointerType:'mouse',clientX:x,clientY:y}));
  L.seen=()=>{ const o={}; for(let y=14;y<innerHeight;y+=24) for(let x=14;x<innerWidth;x+=24){ pe('pointermove',x,y); const t=document.getElementById('tip'); if(!t.hidden&&t.textContent) (o[t.textContent]=o[t.textContent]||[]).push([x,y]); } pe('pointerleave',0,0); return o; };
  L.click=(x,y)=>{ pe('pointerdown',x,y); pe('pointerup',x,y); cv().dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:x,clientY:y})); };
  L.key=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
  L.ride=f=>{ scrollTo(0,(f-75)/337*(document.documentElement.scrollHeight-innerHeight)); L.step(70); };
}
const browser=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
/* both pages get the very same font files, fetched once */
const got={}; const cached=async r=>{ const u=r.request().url(); const g=await (got[u]=got[u]||r.fetch().then(async x=>({status:x.status(),headers:x.headers(),body:await x.body()}))); await r.fulfill(g); };
async function open(url){ const p=await browser.newPage({viewport:VIEW[which]}); await p.route(/fonts\.(googleapis|gstatic)\.com/,cached); p.errs=[]; p.on('pageerror',e=>p.errs.push(String(e))); p.on('console',m=>{ if(m.type()==='error'&&!/favicon/.test(m.location().url)) p.errs.push(m.text()); });
  await p.addInitScript(lab); await p.goto(base+url); await p.waitForFunction(()=>__lab.ready(),null,{polling:50}); p.fonts=await p.evaluate(()=>[...document.fonts].filter(f=>/Shoulders/.test(f.family)&&f.status==='loaded').map(f=>f.weight).sort().join());
  await p.evaluate(()=>__lab.begin()); return p; }
const A=await open('tests/original/index.html'), Bp=await open(process.env.SELF?'tests/original/index.html':'index.html');   /* SELF=1 compares the original with itself, to measure graphics noise */
console.log(which,'renderer:',await A.evaluate(()=>{ const g=document.createElement('canvas').getContext('webgl'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); }));
console.log('sign lettering loaded:',A.fonts,'|',Bp.fonts); if(A.fonts!==Bp.fonts||!A.fonts){ console.log('The fonts did not load the same on both sides, so the pictures cannot be compared. Run it again.'); await browser.close(); srv.kill(); process.exit(2); }
const both=(f,a)=>Promise.all([A.evaluate(f,a),Bp.evaluate(f,a)]);
/* the graphics card rounds a few pixels differently from run to run, even for the original against itself */
const NOISE={pixels:200,level:8}; let noisy=0, worst=0, most=0;
let checks=0, fails=0; const out='compare-results/'+which; fs.mkdirSync(out,{recursive:true});
async function same(name){
  const [a,b]=await both(()=>__lab.snap()); checks++; const bad=[];
  if(a.px!==b.px){ const d=await A.evaluate(async([u,v])=>{ const g=async s=>{ const i=new Image(); i.src=s; await i.decode(); const c=document.createElement('canvas'); c.width=i.width; c.height=i.height; const x=c.getContext('2d'); x.drawImage(i,0,0); return x.getImageData(0,0,c.width,c.height).data; };
      const p=await g(u), q=await g(v); let n=0,m=0; for(let i=0;i<p.length;i+=4){ const e=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2])); if(e){ n++; m=Math.max(m,e); } } return {n,m,of:p.length/4}; },[a.px,b.px]); noisy++; worst=Math.max(worst,d.m); most=Math.max(most,d.n);
    if(d.n>NOISE.pixels||d.m>NOISE.level) bad.push(`${d.n} of ${d.of} pixels differ, by up to ${d.m}/255`); }
  if(a.dom!==b.dom) bad.push('labels or panels differ');
  if(a.audio!==b.audio) bad.push('audio calls differ');
  const f=name.replace(/\W+/g,'-'); fs.writeFileSync(`${out}/${f}.png`,Buffer.from(b.px.split(',')[1],'base64'));
  if(bad.length){ fails++; fs.writeFileSync(`${out}/${f}-original.png`,Buffer.from(a.px.split(',')[1],'base64')); console.log('DIFFERENT',name,bad.join('; ')); }
}
await both(()=>__lab.step(5)); await same('opening');
await both(()=>document.getElementById('audioBtn').click());
for(const f of [84,92,120,150,190,230,257,290,328,345,358,372,381,386,395,404,412]){ await both(f=>__lab.ride(f),f); await same('track '+f); }
{ const [a,b]=await both(()=>__lab.seen()); checks++;
  /* the original lets you hover the building through the soil. That was fixed on purpose, so leave those labels out on its side */
  for(const k of Object.keys(a)) if(/^(Floor|Street|Side)/.test(k)) delete a[k];
  if(JSON.stringify(a)!==JSON.stringify(b)){ fails++; console.log('DIFFERENT basement hover'); }
  if(process.env.LIST) console.log('basement labels:',Object.entries(a).map(([k,v])=>k+' x'+v.length).join(', '));
  for(const k of Object.keys(a)){ await both(([x,y])=>{ __lab.click(x,y); __lab.step(2); },a[k][0]); await same('basement '+k); await both(()=>{ __lab.key('Escape'); }); } }
const ROOMS=[[8,'Penthouse',104],[7,'Flightline DG',127],[6,'Project 4',150],[5,'Project 3',175],[4,'Project 2',200],[3,'Project 1',224],[2,'The Gallery',257],[1,'Demon Bodega',328]];
for(const [fl,name,fr] of ROOMS){
  await both(f=>__lab.ride(f),fr);
  const [s]=await both(()=>__lab.seen()); const key=Object.keys(s).find(k=>k.endsWith(name)); if(!key){ fails++; console.log('NO WINDOW FOUND',name,Object.keys(s)); continue; }
  const pt=s[key][Math.floor(s[key].length/2)];
  await both(p=>{ __lab.click(...p); __lab.step(8); },pt); await same(name+' going in'); await both(()=>__lab.step(50)); await same(name+' inside');
  const [ia,ib]=await both(()=>__lab.seen()); checks++; if(JSON.stringify(ia)!==JSON.stringify(ib)){ fails++; console.log('DIFFERENT hover',name); }
  await both(()=>{ for(let i=0;i<9;i++) __lab.key('ArrowRight'); __lab.step(3); }); await same(name+' looking right');
  await both(()=>{ for(let i=0;i<18;i++) __lab.key('ArrowLeft'); __lab.step(3); }); await same(name+' looking left');
  await both(()=>{ for(let i=0;i<9;i++) __lab.key('ArrowRight'); __lab.step(3); });
  const pieces=Object.keys(ia).filter(k=>!/speaker|subwoofer|basket/i.test(k));
  const k0=pieces.find(k=>/TV|Simulator|Screen/.test(k))||pieces[0], p0=ia[k0][Math.floor(ia[k0].length/2)];
  await both(p=>{ __lab.click(...p); __lab.step(8); },p0); await same(name+' warping to '+k0); await both(()=>__lab.step(40)); await same(name+' at '+k0);
  await both(()=>{ document.querySelectorAll('#fCtrl button').forEach(b=>{ if(/Mixer|Pause|Video 02/.test(b.textContent)) b.click(); }); __lab.step(6); }); await same(name+' controls');
  await both(()=>{ document.getElementById('mxClose').click(); for(let i=0;i<3;i++){ __lab.key('ArrowRight'); __lab.step(30); } }); await same(name+' three pieces on');
  await both(()=>{ __lab.key('Escape'); __lab.step(40); });
  const bk=Object.keys(ia).find(k=>/^Basket/.test(k)); if(bk){ await both(p=>{ __lab.click(...p); __lab.step(14); },ia[bk][Math.floor(ia[bk].length/2)]); await same(name+' putt flying'); await both(()=>__lab.step(40)); await same(name+' putt landed'); }
  await both(()=>{ __lab.key('Escape'); __lab.step(60); }); await same(name+' back outside');
}
for(const p of [A,Bp]) if(p.errs.length){ fails++; console.log('ERRORS',p.url(),p.errs.slice(0,5)); }
console.log(`${which}: ${checks} checks, ${fails} different, ${await A.evaluate(()=>__lab.log.length)} audio calls compared. Graphics noise in ${noisy} pictures: at most ${most} pixels, ${worst}/255`);
await browser.close(); srv.kill(); process.exit(fails?1:0);
