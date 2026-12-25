/* Floor 08: the Penthouse. */
import { std, rnd, DISPLAY, ctex } from '../../../engine/helpers.js';
import { rooms, newRoom, sideWindows, winBays, piece, artMat, neonSign, hang, FRAME_M, atmos } from '../../../engine/rooms.js';
import { brickTex, paint } from '../../../engine/placeholders.js';
import { addScreen, SCREENS } from '../../../engine/screens.js';
import { stopVid, playVideoOn, refreshCard } from '../../../engine/warp.js';
import { FLOOR_TH, FZ, LINK_DEMO } from '../plan.js';

/* PENTHOUSE: floor 08. Low light, a lived-in collection, screens and lamps doing most of the lighting */
function buildPenthouse(){
  if(rooms[8]) return rooms[8];
  const X0=-3.4,X1=17.4,Y0=.3,Y1=10.5;
  const r=newRoom(8,'Penthouse',{x0:X0,x1:X1,y0:Y0,camY:.9,backY:Y1,eye:1.65,look:1.85},{wide:true,th:FLOOR_TH[8]});
  const K=r.K, zf=r.zf, zc=r.zc, Z=v=>zf+v;
  const brickM=new THREE.MeshStandardMaterial({map:brickTex('#4a2219','#120a09',6,2),roughness:.92});
  const wallM=std('#15141b',{r:.9,side:true}), floorM=std('#24232a',{r:.3,m:.15}), ceilM=std('#0a090d',{r:.95,side:true}), beamM=std('#1b1920',{r:.8});
  const wood=std('#2b1d15',{r:.6}), leather=std('#0d0d0f',{r:.42,m:.1}), blackM=std('#060507',{r:.4,m:.4}), darkM=std('#141216',{r:.4,m:.3});
  K.box(X0,X1,Y0,Y1,zf-.05,zf,floorM); K.box(X0,X1,Y0,Y1,zc,zc+.05,ceilM);
  K.box(X0,X1,Y1,Y1+.1,zf,zc,brickM); K.box(X0-.1,X0,Y0,Y1,zf,zc,wallM); K.box(X0,X1,Y0-.1,Y0,zf,zc,wallM);
  sideWindows(r,X1,Y0,Y1,winBays(Y0,Y1,1.1,2.825,2.0),FZ[8][0]+.7,FZ[8][1]-.6,wallM);
  for(let x=X0+1.6;x<X1-.5;x+=3.3) K.box(x-.12,x+.12,Y0,Y1,zc-.26,zc,beamM);
  /* indirect colour LED cove along the tops of the walls, hue drifting slowly */
  const ledA=std('#000000',{e:'#ff3cac',ei:2.4}), ledB=std('#000000',{e:'#3cf0ff',ei:2.4});
  K.box(X0,7,Y1-.07,Y1,zc-.42,zc-.36,ledA); K.box(7,X1,Y1-.07,Y1,zc-.42,zc-.36,ledB);
  K.box(X0,X0+.07,Y0,Y1,zc-.42,zc-.36,ledA); K.box(X1-.07,X1,Y0,Y1,zc-.42,zc-.36,ledB);
  const coveA=K.light(0xff3cac,1.0,13,1.0,Y1-.7,zc-.5), coveB=K.light(0x3cf0ff,1.0,13,13.0,Y1-.7,zc-.5);
  r.tickers.push(secs=>{ const h=(secs*.015)%1; coveA.color.setHSL(h,1,.55); ledA.emissive.setHSL(h,1,.55); coveB.color.setHSL((h+.45)%1,1,.55); ledB.emissive.setHSL((h+.45)%1,1,.55); });
  /* the lounge: black couches facing the big screen, a low table with the laptop, light under the couches and an arc lamp over them */
  K.box(1.2,12.6,3.0,8.4,zf,zf+.015,std('#2a1424',{r:.95}));
  const couchM=std('#0d0d0f',{r:.42,m:.1}), chromeM=std('#b8b6b0',{r:.25,m:.9});
  K.box(3.4,10.3,4.6,5.5,Z(.2),Z(.44),couchM); K.box(3.4,10.3,4.38,4.6,Z(.2),Z(.86),couchM); K.box(3.22,3.4,4.38,5.5,Z(.2),Z(.62),couchM); K.box(10.3,10.48,4.38,5.5,Z(.2),Z(.62),couchM); K.box(3.3,10.4,4.45,5.45,Z(.04),Z(.2),darkM);
  K.box(1.4,2.3,5.6,8.4,Z(.2),Z(.44),couchM); K.box(1.18,1.4,5.6,8.4,Z(.2),Z(.86),couchM); K.box(1.18,2.3,5.42,5.6,Z(.2),Z(.62),couchM); K.box(1.18,2.3,8.4,8.58,Z(.2),Z(.62),couchM); K.box(1.25,2.25,5.5,8.5,Z(.04),Z(.2),darkM);
  const glowM=std('#000000',{e:'#3cf0ff',ei:2});
  K.box(3.35,10.35,5.48,5.52,Z(.02),Z(.05),glowM); K.box(2.28,2.32,5.55,8.45,Z(.02),Z(.05),glowM); K.light(0x3cf0ff,.6,3.5,6.85,5.9,Z(.12));
  K.box(5.9,7.8,6.5,7.3,Z(.36),Z(.42),std('#151217',{r:.25,m:.5})); [[6.0,6.6],[7.7,6.6],[6.0,7.2],[7.7,7.2]].forEach(([x,y])=>K.box(x-.025,x+.025,y-.025,y+.025,Z(0),Z(.36),darkM));
  const dLap=piece('Laptop','Camera spot',{meta:'Video · my media',body:'A camera commercial from my reel, playing on the laptop. Swap in the real video file.',ctrl:'video',media:{src:null},face:[0,-1,.3]});
  K.box(6.67,7.03,6.78,7.02,Z(.42),Z(.44),std('#2a2a2e',{r:.3,m:.8}),dLap); K.box(6.67,7.03,7.04,7.06,Z(.44),Z(.67),std('#2a2a2e',{r:.3,m:.8}),dLap);
  addScreen(r,.34,.21,6.85,7.03,Z(.555),0,dLap,'reel',30,'CAMERA SPOT',{light:false,px:240}).rotation.x=-.12;
  K.cyl(.18,.18,.03,20,10.9,5.0,Z(.015),chromeM); K.cyl(.02,.02,2.0,8,10.9,5.0,Z(1.0),chromeM); K.box(9.6,10.9,4.99,5.01,Z(2.0),Z(2.03),chromeM);
  K.mesh(new THREE.SphereGeometry(.16,16,12,0,Math.PI*2,0,Math.PI*.55),std('#1d1d22',{r:.4,m:.6,side:true}),9.6,5.0,Z(1.95)); K.mesh(new THREE.SphereGeometry(.06,10,8),std('#fff2d6',{e:'#ffd29a',ei:3}),9.6,5.0,Z(1.86));
  K.light(0xffd29a,.8,5,9.6,5.0,Z(1.7));
  const tubeM=std('#000000',{e:'#ff3cac',ei:2.2}); K.cyl(.035,.035,2.4,10,-3.0,.8,Z(1.3),tubeM); K.cyl(.08,.08,.05,12,-3.0,.8,Z(.025),darkM);
  r.tickers.push(secs=>{ tubeM.emissive.setHSL((secs*.03+.5)%1,1,.55); });

  /* the library: a shelf, single books set apart, the radio, small lit things */
  const SY0=Y1-.44, SY1=Y1-.02;
  const dShelf=piece('Shelf','The library',{meta:'Books · keepsakes',body:'A wall of books and objects collected over the years. Each spine can open a note, a review, or where to find it.'});
  K.box(-3.12,-3.04,SY0,SY1,Z(0),Z(3.1),wood,dShelf); K.box(1.22,1.3,SY0,SY1,Z(0),Z(3.1),wood,dShelf);
  [.04,.5,1.15,1.8,2.45,3.1].forEach(h=>K.box(-3.12,1.3,SY0,SY1,Z(h-.04),Z(h),wood,dShelf));
  const spineM=[...Array(10)].map((_,i)=>std(`hsl(${(i*37+10)%360} ${30+i%3*15}% ${22+i%4*8}%)`,{r:.7}));
  const spines=(x0,x1,h)=>{ for(let x=x0;x<x1-.06;){ const t=.05+rnd()*.06, hh=.28+rnd()*.14; K.box(x,x+t,SY0+.05,SY1-.05,Z(h),Z(h+hh),spineM[Math.floor(rnd()*10)],dShelf); x+=t+.008; } };
  spines(-3.0,1.2,.04); spines(-3.0,1.2,.5); spines(-3.0,-.55,1.15); spines(.75,1.2,1.15); spines(-3.0,.3,2.45);
  const dRadio=piece('Radio','Room radio',{meta:'Plays the Penthouse sound',body:'The radio and the ceiling speakers carry this floor’s audio. Set the level here. Your own mix replaces this placeholder.',ctrl:'audio',sound:{kind:'radio'}});
  K.box(-.45,.6,SY0+.06,SY1-.08,Z(1.15),Z(1.55),std('#5a3a22',{r:.5}),dRadio);
  K.cyl(.13,.13,.02,20,-.15,SY0+.05,Z(1.35),std('#1a1512',{r:.8}),dRadio).rotation.x=Math.PI/2;
  K.box(.08,.5,SY0+.04,SY0+.06,Z(1.38),Z(1.46),std('#000000',{e:'#ffb15c',ei:1.8}),dRadio);
  K.cyl(.006,.006,.6,5,.45,SY0+.2,Z(1.83),std('#9a9aa0',{r:.3,m:.9}),dRadio).rotation.z=.35;
  [-2.35,-1.15,.05].forEach((x,i)=>{ const d=piece('Book',`Book 0${i+1}`,{meta:'Featured book · placeholder',body:'A single book set apart on the shelf. Add the cover, a line on why it matters, and a link.',link:LINK_DEMO,linkLabel:'More about it'});
    K.box(x-.22,x+.22,SY0+.18,SY0+.22,Z(1.8),Z(2.36),std('#e8e0d0',{r:.7}),d);
    K.plane(.42,.54,artMat(paint('poster',80+i,200,258,'VOL '+(i+1),(i*90+20)%360).t),x,SY0+.175,Z(2.08),0,d); });
  K.box(.55,.75,SY0+.15,SY0+.35,Z(2.45),Z(2.65),std('#000000',{e:'#7dfcff',ei:1.6}));
  neonSign(r,'PENTHOUSE','#7dfcff',3.4,.62,-.9,Y1-.03,Z(3.72)); K.light(0x7dfcff,.6,5,-.9,Y1-.7,Z(3.6));

  /* twelve posters: seven on the back wall, four on the left wall, and the social feed */
  let pn=0;
  const poster=(w,h,x,y,z,rot,face)=>{ pn++; const t='Poster '+String(pn).padStart(2,'0'), cw=w>=h?384:Math.round(384*w/h), ch=w>=h?Math.round(384*h/w):384;
    const p=paint('poster',pn*13,cw,ch,t.toUpperCase(),(pn*53+180)%360);
    hang(r,w,h,p.t,x,y,Z(z),rot,piece('Poster',t,{meta:'Wall art · placeholder',body:'A poster or print from the collection. Swap in the real piece, a line of story, and a link if it has one.',link:LINK_DEMO,linkLabel:'Visit link',face}),{frame:.03,glow:p.glow}); };
  [[2.55,2.25,1.2,1.7],[4.05,2.75,1.0,1.4],[4.05,1.25,1.0,.75],[6.85,3.4,2.6,1.1],[9.55,2.5,1.1,1.5]].forEach(([x,z,w,h])=>poster(w,h,x,Y1,z,0));
  poster(1.0,1.4,X0,1.6,2.3,Math.PI/2); poster(1.4,1.9,X0,4.3,2.3,Math.PI/2); poster(1.4,1.9,X0,7.5,2.3,Math.PI/2); poster(1.0,1.4,X0,9.4,2.3,Math.PI/2);
  poster(2.2,.85,13.15,Y1,3.55,0); poster(1.1,1.05,15.6,Y1,2.3,0);
  const dFeed=piece('Social feed','Latest posts',{meta:'Updating poster · social',body:'This poster refreshes with your newest posts. A live feed needs each platform’s embed or API, so the networks you pick decide how it gets wired.',link:LINK_DEMO,linkLabel:'Open profile'});
  K.box(10.3,11.7,Y1-.06,Y1,Z(1.4),Z(3.3),FRAME_M,dFeed);
  addScreen(r,1.3,1.8,11.0,Y1-.07,Z(2.35),0,dFeed,'feed',300,null,{li:.35,ld:3,px:300});

  /* MY MEDIA: a massive screen with six videos to pick from; a pick plays full screen. Set src on any video to use the real file. */
  const VIDS=[...Array(6)].map((_,i)=>({title:'Video 0'+(i+1),hue:(i*55+190)%360,src:null}));
  const TW=640, TH=360, tv={mode:'menu',item:0,t0:0,ent:null,mesh:null,list:VIDS};
  const cell=i=>{ const top=TH*.17, pad=TW*.025, cw=(TW-pad*4)/3, ch=(TH-top-pad*3)/2; return [pad+(i%3)*(cw+pad), top+pad+Math.floor(i/3)*(ch+pad), cw, ch]; };
  const tvDraw=(x,w,h,t)=>{
    if(tv.mode==='menu'){ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#0d0b14'); g.addColorStop(1,'#1a1024'); x.fillStyle=g; x.fillRect(0,0,w,h);
      x.fillStyle='#f3e9da'; x.font=`800 ${Math.round(h*.09)}px ${DISPLAY}`; x.fillText('MY MEDIA',w*.025,h*.12);
      x.fillStyle='#b9ab9b'; x.font=`500 ${Math.round(h*.045)}px ${DISPLAY}`; x.textAlign='right'; x.fillText('PICK A VIDEO',w*.975,h*.12); x.textAlign='left';
      VIDS.forEach((v,i)=>{ const [cx,cy,cw,ch]=cell(i); x.save(); x.beginPath(); x.rect(cx,cy,cw,ch); x.clip();
        x.fillStyle=`hsl(${v.hue},45%,18%)`; x.fillRect(cx,cy,cw,ch);
        for(let k=0;k<3;k++){ const ox=cx+cw*(.5+.35*Math.sin(t*.5+i+k*2)), oy=cy+ch*(.45+.3*Math.cos(t*.4+k+i)), rr=ch*.4;
          const gr=x.createRadialGradient(ox,oy,0,ox,oy,rr); gr.addColorStop(0,`hsla(${(v.hue+k*40)%360},85%,60%,.85)`); gr.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=gr; x.fillRect(cx,cy,cw,ch); }
        x.fillStyle='rgba(0,0,0,.5)'; x.fillRect(cx,cy+ch-26,cw,26); x.fillStyle='#f3e9da'; x.font=`500 16px ${DISPLAY}`; x.fillText(v.title.toUpperCase(),cx+10,cy+ch-8);
        x.fillStyle='rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(cx+cw/2-10,cy+ch/2-16); x.lineTo(cx+cw/2+14,cy+ch/2-2); x.lineTo(cx+cw/2-10,cy+ch/2+12); x.fill();
        x.restore(); });
      return [.75,.4,.35]; }
    const v=VIDS[tv.item], tt=t-tv.t0; SCREENS.reel(x,w,h,tt,v.hue);
    x.fillStyle='rgba(0,0,0,.55)'; x.fillRect(0,h-40,w,40); x.fillStyle='#f3e9da'; x.font=`800 20px ${DISPLAY}`; x.fillText(v.title.toUpperCase()+' · PLACEHOLDER',16,h-14);
    x.fillStyle='rgba(255,255,255,.25)'; x.fillRect(w*.5,h-22,w*.46,4); x.fillStyle=`hsl(${v.hue},90%,60%)`; x.fillRect(w*.5,h-22,w*.46*((tt%30)/30),4);
    x.fillStyle='rgba(0,0,0,.55)'; x.fillRect(w-90,10,80,26); x.fillStyle='#f3e9da'; x.font=`500 15px ${DISPLAY}`; x.fillText('MENU',w-70,29);
    return [v.hue/360,.8,.5]; };
  const dTV=piece('TV','My media',{meta:'Video hub · 6 videos',body:'The big screen. Tap a thumbnail on the screen, or a button here, and it plays full screen. Your videos go here.',ctrl:'tv',sound:{kind:'screen'}});
  K.box(4.98,8.72,Y1-.1,Y1-.02,Z(.68),Z(2.82),blackM,dTV);
  tv.mesh=addScreen(r,3.6,2.03,6.85,Y1-.11,Z(1.75),0,dTV,tvDraw,190,null,{li:1.0,ld:7,px:TW});
  tv.play=i=>{ stopVid(tv.ent); tv.ent=null; tv.mode='play'; tv.item=i; tv.t0=dTV.screen.t; if(VIDS[i].src) tv.ent=playVideoOn(tv.mesh,VIDS[i].src); refreshCard(); };
  tv.menu=()=>{ stopVid(tv.ent); tv.ent=null; tv.mode='menu'; refreshCard(); };
  dTV.tv=tv;
  dTV.onPoint=(uv,obj)=>{ if(obj!==tv.mesh||!uv) return; const px=uv.x*TW, py=(1-uv.y)*TH;
    if(tv.mode==='menu'){ for(let i=0;i<6;i++){ const [cx,cy,cw,ch]=cell(i); if(px>=cx&&px<=cx+cw&&py>=cy&&py<=cy+ch){ tv.play(i); return; } } } else tv.menu(); };
  r.onLeave.push(()=>{ tv.ent=null; tv.mode='menu'; });

  /* MY MUSIC: the audio system in the credenza. A track plays through the room's speaker array and sub. Set bed on a track to use the real file. */
  r.tracks=[96,0,88,104,0,92,0,118].map((bpm,i)=>({title:'Track 0'+(i+1),root:[55,61.7,65.4,73.4,49,58.3,82.4,46.2][i],cut:480+i*110,rate:.04+i*.01,beat:bpm,bed:null}));
  r.nowPlaying=-1;
  const dHifi=piece('Audio system','My music',{meta:'Hi-fi · 8 tracks',body:'Pick a track and it plays through the Penthouse speaker array and sub. Your own tracks go here.',ctrl:'tracks',face:[0,-1,.45]});
  K.box(4.7,9.0,Y1-.6,Y1-.05,Z(0),Z(.55),std('#17131a',{r:.5}),dHifi);
  addScreen(r,1.1,.26,6.1,Y1-.61,Z(.32),0,dHifi,(x,w,h,t)=>{ x.fillStyle='#050506'; x.fillRect(0,0,w,h); const np=r.nowPlaying;
      x.fillStyle='#ffb15c'; x.font=`500 ${Math.round(h*.3)}px ${DISPLAY}`; x.fillText(np>=0?'NOW PLAYING · '+r.tracks[np].title.toUpperCase():'ROOM MUSIC',10,h*.4);
      for(let i=0;i<2;i++){ const lvl=.3+.28*Math.abs(Math.sin(t*(3+i)+i))+(np>=0?.25:0); x.fillStyle='#132613'; x.fillRect(10,h*(.56+i*.2),w-20,h*.12);
        x.fillStyle=lvl>.82?'#ff4a3a':'#7dff9c'; x.fillRect(10,h*(.56+i*.2),(w-20)*Math.min(1,lvl),h*.12); }
      return null; },0,null,{light:false,px:300});
  [7.3,7.6,7.9].forEach(x=>K.cyl(.045,.045,.03,14,x,Y1-.62,Z(.32),std('#b8b6b0',{r:.25,m:.9}),dHifi).rotation.x=Math.PI/2);
  K.box(8.05,8.65,Y1-.5,Y1-.1,Z(.55),Z(.63),std('#1a1418',{r:.5}),dHifi);
  const plat=K.cyl(.17,.17,.02,28,8.35,Y1-.3,Z(.645),std('#0b0b0d',{r:.3}),dHifi); const lab=new THREE.Mesh(new THREE.BoxGeometry(.08,.022,.03),std('#7dfcff',{r:.5})); lab.position.set(.05,.002,0); plat.add(lab);
  r.tickers.push((s,dt)=>{ if(r.nowPlaying>=0) plat.rotation.y+=dt*3.5; });
  K.cyl(.07,.05,.36,14,4.85,Y1-.3,Z(.75),std('#ff6a2a',{r:.3,e:'#ff4a10',ei:1.6})); K.cyl(.08,.06,.12,14,4.85,Y1-.3,Z(.6),darkM);

  /* the desk: two monitors, two lamps, a corkboard of social notes */
  K.box(11.9,16.5,Y1-.95,Y1-.15,Z(.72),Z(.77),darkM); [11.95,16.45].forEach(x=>K.box(x-.04,x+.04,Y1-.9,Y1-.2,Z(0),Z(.72),darkM));
  [[13.2,'code',150,'MONITOR A'],[15.0,'wave',320,'MONITOR B']].forEach(([x,st,hue,tx],i)=>{
    const d=piece('Monitor',`Screen ${'AB'[i]}`,{meta:'Video · looping',body:'A working screen with its own loop. It can show a process, a game, a site, or anything live.',ctrl:'video',link:LINK_DEMO,linkLabel:'Open'});
    K.box(x-.04,x+.04,Y1-.5,Y1-.44,Z(.77),Z(.9),darkM); K.box(x-.52,x+.52,Y1-.5,Y1-.44,Z(.86),Z(1.46),blackM,d);
    addScreen(r,.98,.54,x,Y1-.505,Z(1.16),0,d,st,hue,tx,{li:.45,ld:3}); });
  const lampM=std('#1d1d22',{r:.4,m:.6,side:true});
  K.cyl(.1,.1,.03,16,16.2,Y1-.45,Z(.785),lampM); K.cyl(.012,.012,.6,6,16.25,Y1-.45,Z(1.08),lampM).rotation.z=.25;
  K.mesh(new THREE.ConeGeometry(.12,.18,16,1,true),lampM,16.08,Y1-.45,Z(1.36)).rotation.z=.6;
  K.mesh(new THREE.SphereGeometry(.04,10,8),std('#fff2d6',{e:'#ffd29a',ei:3}),16.04,Y1-.45,Z(1.31));
  K.light(0xffd29a,.9,4,15.9,Y1-.6,Z(1.1));
  K.cyl(.1,.1,.03,16,12.2,Y1-.45,Z(.785),lampM); K.cyl(.012,.012,.6,6,12.15,Y1-.45,Z(1.08),lampM).rotation.z=-.25;   /* a second desk lamp */
  K.mesh(new THREE.ConeGeometry(.12,.18,16,1,true),lampM,12.32,Y1-.45,Z(1.36)).rotation.z=-.6;
  K.mesh(new THREE.SphereGeometry(.04,10,8),std('#fff2d6',{e:'#ffd29a',ei:3}),12.36,Y1-.45,Z(1.31)); K.light(0xffd29a,.6,3.5,12.5,Y1-.6,Z(1.1));
  K.box(13.6,14.4,Y1-1.9,Y1-1.2,Z(.42),Z(.5),leather); K.box(13.6,14.4,Y1-1.95,Y1-1.85,Z(.5),Z(.95),leather); K.box(13.97,14.03,Y1-1.6,Y1-1.5,Z(0),Z(.42),darkM);
  K.box(12.0,14.3,Y1-.04,Y1,Z(1.62),Z(2.58),std('#7a5a3a',{r:.95}));
  const NOTE_C=['#ffe066','#7dfcff','#ff7ab8','#b6ff7a','#ffb15c'];
  [[12.35,2.28,-.08],[12.85,1.9,.06],[13.3,2.3,.1],[13.75,1.92,-.05],[14.05,2.3,.07]].forEach(([x,z,rz],i)=>{
    const d=piece('Social note',`Social 0${i+1}`,{meta:'Social link · placeholder',body:'A pinned note for one of your social channels. Real handles and icons go here, and tapping through opens the channel.',link:LINK_DEMO,linkLabel:'Open channel'});
    const tx=ctex(128,128,(g,w,h)=>{ g.fillStyle=NOTE_C[i]; g.fillRect(0,0,w,h); g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(0,0,w,14); g.strokeStyle='#1a1416'; g.lineWidth=6; glyph(g,i,w,h);
      g.fillStyle='#1a1416'; g.font=`800 20px ${DISPLAY}`; g.textAlign='center'; g.fillText('SOCIAL 0'+(i+1),w/2,h-14); }).t;
    K.plane(.3,.3,new THREE.MeshStandardMaterial({map:tx,roughness:.9}),x,Y1-.045,Z(z),0,d).rotation.z=rz;
    K.mesh(new THREE.SphereGeometry(.018,8,6),std('#ff3040',{r:.4}),x,Y1-.065,Z(z+.12)); });

  /* five picture frames on the piers between the right-hand windows */
  [[3.51,2.45,.55,.62],[3.51,1.6,.5,.5],[6.34,2.4,.5,.66],[6.34,1.55,.55,.45],[9.6,2.2,.62,.8]].forEach(([y,z,w,h],i)=>{
    const s=Math.min(1.4,w/h), p=paint('photo',200+i,Math.round(240*s),Math.round(240*s*h/w),'',(i*70+20)%360);
    hang(r,w,h,p.t,X1,y,Z(z),-Math.PI/2,piece('Picture frame',`Frame 0${i+1}`,{meta:'Photo · placeholder',body:'A framed photo: a person, a place, a moment. Add a caption and the story behind it.',face:[-1,0,0]}),{frame:.04,frameMat:wood}); });

  /* track light, black light, ambient */
  K.box(X0+.5,X1-.5,7.75,7.85,zc-.3,zc-.26,std('#1d1d22',{r:.4,m:.6}));
  [[2.55,Y1,2.25],[4.05,Y1,2.0],[6.85,Y1,3.4],[9.55,Y1,2.5],[13.15,Y1,2.9],[-.9,Y1-.3,1.8]].forEach(([x,y,z])=>K.spot(0xfff0dc,1.3,9,x,7.8,zc-.35,x,y,Z(z),.3));
  K.spot(0xfff0dc,1.1,9,X1-3.5,6.3,zc-.35,X1,6.3,Z(2.0),.45);
  K.light(0x6b2bff,1.2,14,4.5,5.2,zc-.5);
  K.light(0xffd8b0,.9,9,X0+2.4,5.4,zc-.7);
  K.amb(0x2a2038,.22);
  atmos(r);
  return r;
}
function glyph(g,i,w,h){ const cx=w/2, cy=h*.42; g.beginPath();
  if(i===0){ g.rect(cx-28,cy-22,56,44); g.moveTo(cx+12,cy); g.arc(cx,cy,12,0,7); }
  else if(i===1){ g.rect(cx-30,cy-20,60,40); g.moveTo(cx-8,cy-11); g.lineTo(cx+12,cy); g.lineTo(cx-8,cy+11); g.closePath(); }
  else if(i===2){ g.moveTo(cx-28,cy-20); g.lineTo(cx+28,cy-20); g.lineTo(cx+28,cy+12); g.lineTo(cx-6,cy+12); g.lineTo(cx-18,cy+24); g.lineTo(cx-16,cy+12); g.lineTo(cx-28,cy+12); g.closePath(); }
  else if(i===3){ g.moveTo(cx+10,cy+14); g.arc(cx,cy+14,10,0,7); g.moveTo(cx+10,cy+14); g.lineTo(cx+10,cy-24); g.lineTo(cx+26,cy-16); }
  else { g.rect(cx-28,cy-18,56,36); g.moveTo(cx-28,cy-18); g.lineTo(cx,cy+4); g.lineTo(cx+28,cy-18); }
  g.stroke(); }

export { buildPenthouse };
