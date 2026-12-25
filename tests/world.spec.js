/* The world file: do filled slots show and play, does a missing file fall back, does one pace number change one stretch? */
import { test, expect } from '@playwright/test'; import { execFileSync } from 'node:child_process';
import { board, ride, clickOn } from './ride.js';
const FIX='../../../tests/fixtures/';   /* slots are read from the world's media folder */
/* the same world file with some slots filled in */
async function edit(page,lines){ await page.route('**/worlds/demon-digital/world.js',async r=>{ const g=await r.fetch(); await r.fulfill({response:g,body:await g.text()+'\n'+lines}); }); }
async function enter(page,f,label){ await ride(page,f); await clickOn(page,label); await expect(page.locator('#chevR')).toHaveCSS('opacity','1',{timeout:20000}); }
/* what is on a piece right now */
const look=(page,fl,title)=>page.evaluate(async([fl,title])=>{ const {rooms}=await import('/engine/rooms.js'); const m=rooms[fl].picks.find(m=>m.userData.v===title&&m.geometry.type==='PlaneGeometry'), d=m.userData, g=m.geometry.parameters, i=m.material.map&&m.material.map.image;
  return {state:d.media&&d.media.state,aspect:+(g.width/g.height).toFixed(3),image:i&&i.tagName,w:i&&(i.videoWidth||i.width),playing:!!d._vid&&!d._vid.v.paused&&d._vid.v.currentTime>0,ctrl:d.ctrl}; },[fl,title]);
const zoom=(page,fl,title)=>page.evaluate(async([fl,title])=>{ const {rooms}=await import('/engine/rooms.js'), {startFocus}=await import('/engine/warp.js'); startFocus(rooms[fl].picks.find(m=>m.userData.v===title).userData); },[fl,title]);
/* the loudest pitch on one mixer channel, or on the room's music */
const pitch=(page,title)=>page.evaluate(async title=>{ const a=await import('/engine/audio.js'), s=a.roomSnd; const node=title?Object.values(s.ch).find(c=>c.label===title).g:s.bedIn;
  const an=a.actx.createAnalyser(); an.fftSize=8192; an.smoothingTimeConstant=0; node.connect(an); await new Promise(r=>setTimeout(r,500)); const b=new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(b); node.disconnect(an);
  let m=0; b.forEach((v,i)=>{ if(v>b[m]) m=i; }); return b[m]<-90?0:Math.round(m*a.actx.sampleRate/an.fftSize); },title);
const near=(v,want)=>Math.abs(v-want)<60;

test('filled slots: picture, video with its own sound, music',async({page})=>{
  await edit(page,`Object.assign(WORLD.media.penthouse,{'poster-01':'${FIX}wide.png','camera-spot':'${FIX}tall.webm','video-02':'${FIX}tall.webm','the-library':'${FIX}wide.png'}); WORLD.sound.beds.penthouse.file='${FIX}tone.mp3';`);
  const errs=await board(page), warns=[]; page.on('console',m=>{ if(/Media file/.test(m.text())) warns.push(m.text()); });
  await enter(page,104,/Penthouse/);
  await expect.poll(()=>look(page,8,'Poster 01')).toMatchObject({state:'ok',aspect:2,w:240});          /* the frame took the picture's shape */
  await expect.poll(()=>look(page,8,'Camera spot')).toMatchObject({state:'ok',aspect:.667,image:'CANVAS',w:160,playing:false});   /* resting on its first frame */
  await expect.poll(async()=>near(await pitch(page),3000)).toBe(true);                                   /* the bed file, not the pad */
  expect(await pitch(page,'Camera spot')).toBe(0);
  await zoom(page,8,'Camera spot');
  await expect.poll(()=>look(page,8,'Camera spot')).toMatchObject({image:'VIDEO',playing:true});
  await expect.poll(async()=>near(await pitch(page,'Camera spot'),2000)).toBe(true);                     /* through its own channel */
  await page.locator('#fCtrl button',{hasText:'Pause'}).click(); await expect.poll(async()=>(await look(page,8,'Camera spot')).playing).toBe(false);
  await zoom(page,8,'My media'); await page.locator('#fCtrl button',{hasText:'Video 02'}).click();
  await expect.poll(()=>look(page,8,'My media')).toMatchObject({image:'VIDEO',aspect:.667});
  await expect.poll(async()=>near(await pitch(page,'My media'),2000)).toBe(true);
  expect(await look(page,8,'Camera spot')).toMatchObject({image:'CANVAS'});                               /* one video at a time */
  await page.locator('#fCtrl button',{hasText:'Menu'}).click(); await expect.poll(()=>look(page,8,'My media')).toMatchObject({image:'CANVAS',w:640,aspect:1.773});
  await zoom(page,8,'The library'); await expect(page.locator('#fPhoto')).toBeVisible();                 /* no picture surface in the room, so it shows on the card */
  await page.keyboard.press('Escape'); await page.waitForTimeout(900); await page.keyboard.press('Escape'); await expect(page.locator('#inHint')).toBeHidden();
  expect(warns).toEqual([]); expect(errs).toEqual([]);
});
test('missing files fall back to the placeholders with a warning',async({page})=>{
  await edit(page,`Object.assign(WORLD.media.penthouse,{'poster-01':'nope.jpg','camera-spot':'nope.mp4','video-01':'nope.webm','the-library':'nope.png'}); WORLD.sound.beds.penthouse.file='nope.mp3';`);
  const crashes=[], warns=new Set(); page.on('pageerror',e=>crashes.push(String(e))); page.on('console',m=>{ if(m.type()==='warning'&&/Media file/.test(m.text())) warns.add(m.text().match(/nope\.\w+/)[0]); });
  await board(page); await enter(page,104,/Penthouse/);
  await expect.poll(()=>look(page,8,'Poster 01')).toMatchObject({state:'failed',aspect:.706});
  await expect.poll(()=>look(page,8,'Camera spot')).toMatchObject({state:'failed',w:240,ctrl:'video'});
  await expect.poll(async()=>{ const p=await pitch(page); return p>20&&p<700; }).toBe(true);              /* the pad is back */
  await expect.poll(()=>pitch(page,'Camera spot'),{timeout:15000}).toBeGreaterThan(100);                  /* and the screen's plucks */
  await zoom(page,8,'The library'); await expect(page.locator('#fTitle')).toHaveText('The library'); await expect(page.locator('#fPhoto')).toHaveCount(0);
  await expect.poll(()=>[...warns].sort()).toEqual(['nope.jpg','nope.mp3','nope.mp4','nope.png','nope.webm']); expect(crashes).toEqual([]);
});
test('a long mix streams instead of loading whole',async({page})=>{
  const n=1.2e6, b=Buffer.alloc(44+n*2); b.write('RIFF',0); b.writeUInt32LE(36+n*2,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(24000,24); b.writeUInt32LE(48000,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36); b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++) b.writeInt16LE(Math.sin(i/24000*Math.PI*2*1500)*9000,44+i*2);
  await page.route('**/media/mix.wav',r=>r.fulfill({contentType:'audio/wav',headers:{'content-length':String(b.length)},body:b}));
  await edit(page,`WORLD.sound.beds.bodega.file='mix.wav';`); const errs=await board(page); await enter(page,328,/Demon Bodega/);
  await expect.poll(async()=>near(await pitch(page),1500),{timeout:15000}).toBe(true); expect(errs).toEqual([]);
});
test('one pace number changes one stretch of the ride',async({page})=>{
  const height=()=>page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
  await board(page); const was=await height(); await edit(page,`WORLD.track.keys[1].pace=0.5;`); await board(page); const now=await height();
  expect(was-now).toBe(17*20/2);                                                                          /* 17 frames of aerial at 20 px, halved */
  for(const [px,f] of [[0,75],[170,92],[170+(257-92)*20,257],[now,412]]){ await page.evaluate(y=>scrollTo(0,y),px); await expect.poll(async()=>+(await page.locator('#frNum').textContent())).toBe(f); }
  await page.locator('#rail button',{hasText:'Street'}).click({force:true}); await expect.poll(async()=>+(await page.locator('#frNum').textContent()),{timeout:15000}).toBe(323);
});
test('the slot list runs clean',()=>{ expect(execFileSync(process.execPath,['tests/slots.js'],{encoding:'utf8'})).toContain('No problems found'); });
