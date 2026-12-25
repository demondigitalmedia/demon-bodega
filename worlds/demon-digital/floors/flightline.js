/* Floor 07: Flightline DG. */
import { std, ctex, B, rnd, DISPLAY } from '../../../engine/helpers.js';
import { rooms, newRoom, sideWindows, winBays, piece, neonSign, hang, atmos } from '../../../engine/rooms.js';
import { teeTex, paint } from '../../../engine/placeholders.js';
import { addScreen } from '../../../engine/screens.js';
import { addBasket } from '../../../engine/baskets.js';
import { RY_0, RY_1, FLOOR_TH, FZ, LINK_DEMO } from '../plan.js';

/* FLOOR 07: FLIGHTLINE DG. A pro shop and a lab; the simulator and its projector light the room */
function buildFlightline(){
  if(rooms[7]) return rooms[7];
  const X0=-3.4,X1=17.4,Y0=RY_0,Y1=RY_1;
  const r=newRoom(7,'Flightline DG',{x0:X0,x1:X1,y0:Y0,camY:.9,backY:Y1,eye:1.6,look:1.45},{wide:true,th:FLOOR_TH[7]});
  const K=r.K, zf=r.zf, zc=r.zc, Z=v=>zf+v;
  const wallM=std('#15181a',{r:.9,side:true}), floorM=std('#1c1e1d',{r:.4,m:.1}), ceilM=std('#0a0b0c',{r:.95,side:true});
  const darkM=std('#111214',{r:.45,m:.4}), wood=std('#2a1d15',{r:.6}), chrome=std('#b8b6b0',{r:.25,m:.9}), turfM=std('#1e4a2a',{r:.95}), couchM=std('#2b2f36',{r:.8});
  const FL=' · Flightline DG';
  K.box(X0,X1,Y0,Y1,zf-.05,zf,floorM); K.box(X0,X1,Y0,Y1,zc,zc+.05,ceilM);
  K.box(X0,X1,Y1,Y1+.1,zf,zc,wallM); K.box(X0-.1,X0,Y0,Y1,zf,zc,wallM); K.box(X0,X1,Y0-.1,Y0,zf,zc,wallM);
  sideWindows(r,X1,Y0,Y1,winBays(Y0,Y1,1.1,2.825,2.0),FZ[7][0]+.6,FZ[7][1]-.5,wallM);
  /* coloured LED along the ceiling line: brand teal on the back wall, magenta down the left */
  const ledA=std('#000000',{e:'#2ef2c8',ei:2.2}), ledB=std('#000000',{e:'#ff3cac',ei:2.2});
  K.box(X0,X1,Y1-.07,Y1,zc-.12,zc-.06,ledA); K.box(X0,X0+.07,Y0,Y1,zc-.12,zc-.06,ledB);
  K.light(0x2ef2c8,.7,12,1,Y1-.8,zc-.3); K.light(0xff3cac,.6,12,X0+.8,4,zc-.3);

  /* THE SIMULATOR: a big projected hole, a hitting net, a turf mat, the projector overhead */
  const dSim=piece('Simulator','Flightline sim',{meta:'Projector simulator · in development',body:'The disc golf simulator on the big screen: throw into the net and watch the flight play out on the hole. The development of the simulator lives on this floor.',ctrl:'video',link:LINK_DEMO,linkLabel:'About the simulator',sound:{kind:'sim'}});
  K.box(4.45,9.55,Y1-.06,Y1,Z(.15),Z(2.95),darkM,dSim);
  addScreen(r,4.8,2.6,7,Y1-.07,Z(1.55),0,dSim,'fairway',140,'FLIGHTLINE SIM · PLACEHOLDER',{li:1.5,ld:11,lo:1.4,px:480});
  const net=ctex(128,128,(g,w,h)=>{ g.clearRect(0,0,w,h); g.strokeStyle='rgba(220,232,236,.5)'; g.lineWidth=2; for(let i=0;i<=w;i+=12){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,h); g.moveTo(0,i); g.lineTo(w,i); g.stroke(); } });
  net.t.wrapS=net.t.wrapT=THREE.RepeatWrapping; net.t.repeat.set(5,3);
  K.plane(4.4,2.8,new THREE.MeshBasicMaterial({map:net.t,transparent:true,depthWrite:false,side:THREE.DoubleSide,opacity:.6}),7,Y1-1.1,Z(1.45),0);
  [4.8,9.2].forEach(x=>K.box(x-.03,x+.03,Y1-1.13,Y1-1.07,Z(0),Z(2.9),chrome)); K.box(4.8,9.2,Y1-1.13,Y1-1.07,Z(2.87),Z(2.93),chrome);
  K.box(5.2,8.8,3.4,7.0,Z(0),Z(.02),turfM); K.box(6.4,7.6,3.6,4.6,Z(.02),Z(.035),std('#3a3a3c',{r:.8}));
  K.box(6.7,7.3,4.6,5.2,zc-.38,zc-.16,darkM); K.box(6.95,7.05,4.7,5.1,zc-.16,zc,darkM); K.box(6.9,7.1,5.2,5.22,zc-.32,zc-.22,std('#000000',{e:'#e0f4ff',ei:3}));
  { const ap=B(7,5.22,zc-.27), sc=[B(4.6,Y1-.09,Z(.25)),B(9.4,Y1-.09,Z(.25)),B(9.4,Y1-.09,Z(2.85)),B(4.6,Y1-.09,Z(2.85))], pos=[];
    for(let i=0;i<4;i++){ const a=sc[i], b=sc[(i+1)%4]; pos.push(ap.x,ap.y,ap.z,a.x,a.y,a.z,b.x,b.y,b.z); }
    const bg=new THREE.BufferGeometry(); bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const beam=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:.06,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); r.g.add(beam);
    r.tickers.push(secs=>{ beam.material.opacity=.05+.015*Math.sin(secs*1.7); }); }

  /* DISC WALL: neon plastics that glow under the black light, a lit shelf strip, the sign */
  const dDisc=piece('Disc wall','Discs',{meta:'Discs'+FL,body:'Racks of discs: drivers, mids and putters, with the glow plastics lit up by the black light. Each opens its listing.',link:LINK_DEMO,linkLabel:'View in shop'});
  K.box(-3.2,1.0,Y1-.05,Y1,Z(.75),Z(2.6),std('#151516',{r:.8}),dDisc);
  const neonM=['#39ff14','#ff2bd6','#ffe600','#00e5ff','#ff6a00','#b04dff','#ff2a3a','#7dff9c'].map(c=>std(c,{r:.35,e:c,ei:.6}));
  for(let c=0;c<6;c++) for(let rr=0;rr<4;rr++) K.cyl(.105,.105,.022,22,-2.75+c*.68,Y1-.07,Z(1.0+rr*.45),neonM[(c*3+rr*5)%8],dDisc).rotation.x=Math.PI/2;
  K.box(-3.2,1.0,Y1-.3,Y1-.05,Z(2.6),Z(2.63),std('#000000',{e:'#e8fff8',ei:1.4}),dDisc); K.light(0xd8fff4,.6,3.5,-1.1,Y1-.8,Z(2.4));
  neonSign(r,'FLIGHTLINE DG','#2ef2c8',3.6,.42,-1.1,Y1-.03,Z(2.98));

  /* LOGO SHIRTS on a rail beside the simulator */
  const dShirts=piece('Rack','Logo shirts',{meta:'Apparel designs'+FL,body:'Shirts carrying the Flightline DG marks. Each design opens its listing.',link:LINK_DEMO,linkLabel:'View in shop'});
  K.box(1.35,4.15,Y1-.72,Y1-.68,Z(1.86),Z(1.9),chrome,dShirts); [1.35,4.15].forEach(x=>K.box(x-.02,x+.02,Y1-.72,Y1-.68,Z(0),Z(1.9),chrome,dShirts));
  [['#141216','#2ef2c8'],['#e8e0d2','#141216'],['#1f3a2e','#ffe600'],['#141216','#ff2bd6'],['#2a2a30','#39ff14'],['#3a1f5a','#e8e0d2']].forEach(([c,mk],i)=>{
    const x=1.6+i*.47, tm=new THREE.MeshStandardMaterial({map:teeTex(c,mk,'FL'),transparent:true,alphaTest:.5,roughness:.85,side:THREE.DoubleSide});
    K.plane(.56,.66,tm,x,Y1-.7-i*.012,Z(1.5),0,dShirts); K.cyl(.006,.006,.08,4,x,Y1-.7,Z(1.86),chrome); });

  /* THE BENCH: three project monitors, designs in the works pinned above */
  K.box(10.1,15.7,Y1-.85,Y1-.1,Z(.76),Z(.82),darkM); [10.15,15.65].forEach(x=>K.box(x-.04,x+.04,Y1-.8,Y1-.15,Z(0),Z(.76),darkM));
  [[11.2,'cad',190,'CART TOOLBOX · DESIGN','Cart toolbox','The disc golf toolbox for carts, being designed here. The current model turns on screen.'],
   [12.95,'flight',140,'SIM · FLIGHT MODEL','Simulator dev','The disc simulator in development: the flight model, the physics, the camera review.'],
   [14.7,'shoe',30,'SHOE LAB · PROTOTYPE','Shoe lab','Disc golf shoes being reworked on this floor, from sketch to prototype.']].forEach(([x,st,hue,tx,ttl,body],i)=>{
    const d=piece('Monitor',ttl,{meta:'Project'+FL,body,ctrl:'video',link:LINK_DEMO,linkLabel:'Follow the project'});
    K.box(x-.04,x+.04,Y1-.5,Y1-.44,Z(.82),Z(.92),darkM); K.box(x-.58,x+.58,Y1-.5,Y1-.44,Z(.88),Z(1.54),std('#060507',{r:.4,m:.4}),d);
    addScreen(r,1.1,.6,x,Y1-.505,Z(1.21),0,d,st,hue,tx,{li:.45,ld:3});
    hang(r,1.0,.7,paint('poster',700+i,300,210,'DESIGN 0'+(i+1),(hue+40)%360).t,x,Y1,Z(2.5),0,
      piece('Design',`Design 0${i+1}`,{meta:'Work in progress'+FL,body:'A design in the works. Swap in the current draft and its notes.'}),{frame:.03}); });

  /* SHOE LAB shelf: lit glass shelves with prototypes */
  const dShoe=piece('Shoe lab','Prototype shoes',{meta:'In development'+FL,body:'Shoes being innovated on this floor. Prototypes and test pairs on the lit shelf.',link:LINK_DEMO,linkLabel:'Follow the project'});
  const glassS=new THREE.MeshStandardMaterial({color:0xcfe8ff,transparent:true,opacity:.35,roughness:.1,metalness:.2});
  K.box(15.9,17.1,Y1-.4,Y1-.02,Z(0),Z(.04),darkM,dShoe);
  [1.0,1.65].forEach((h,j)=>{ K.box(15.9,17.1,Y1-.4,Y1-.02,Z(h-.02),Z(h),glassS,dShoe); K.box(15.9,17.1,Y1-.06,Y1-.02,Z(h),Z(h+.02),std('#000000',{e:'#ffffff',ei:1.2}));
    [16.2,16.8].forEach((x,k)=>{ const c=['#e8e0d2','#2ef2c8','#ff6a00','#141216'][j*2+k];
      K.box(x-.14,x+.14,Y1-.32,Y1-.1,Z(h),Z(h+.04),std('#1a1a1a',{r:.6}),dShoe); K.box(x-.13,x+.06,Y1-.3,Y1-.12,Z(h+.04),Z(h+.15),std(c,{r:.6}),dShoe); K.box(x-.13,x-.04,Y1-.3,Y1-.12,Z(h+.15),Z(h+.24),std(c,{r:.6}),dShoe); }); });
  K.light(0xffffff,.5,2.4,16.5,Y1-.7,Z(1.9));

  /* PRACTICE GREEN with two baskets, in front of the windows */
  K.box(11.4,16.6,3.2,7.6,Z(0),Z(.025),turfM);
  addBasket(r,13.0,6.4,'A','#2ef2c8'); addBasket(r,15.6,4.2,'B','#2ef2c8');

  /* THE LOUNGE: a sectional facing the clip TV on the left wall, lit collectables either side */
  const dClip=piece('TV','Disc golf clip',{meta:'Video · YouTube clip placeholder',body:'Plays a disc golf clip from YouTube. Its sound, chains and all, carries this corner of the room.',ctrl:'video',link:LINK_DEMO,linkLabel:'Watch on YouTube',face:[1,0,0],sound:{kind:'clip'}});
  K.box(X0,X0+.06,4.2,6.4,Z(.95),Z(2.25),darkM,dClip);
  addScreen(r,2.1,1.18,X0+.07,5.3,Z(1.6),Math.PI/2,dClip,'reel',120,'DG CLIP · YOUTUBE',{li:.8,ld:6});
  K.box(X0,X0+.45,4.3,6.3,Z(0),Z(.5),wood);
  K.box(.4,1.3,3.9,6.7,Z(.2),Z(.45),couchM); K.box(1.3,1.55,3.75,7.6,Z(.2),Z(.95),couchM); K.box(.4,1.55,3.75,3.9,Z(.2),Z(.65),couchM);
  K.box(.4,1.3,6.7,7.6,Z(.2),Z(.45),couchM); K.box(.4,1.55,7.6,7.75,Z(.2),Z(.65),couchM); K.box(.45,1.5,3.8,7.7,Z(0),Z(.2),darkM);
  const dCol=piece('Collectables','DG collectables',{meta:'Collection'+FL,body:'Minis, stamps, trophies and keepsakes from the disc golf world, on lit shelves.',face:[1,0,0]});
  [[1.2,3.4],[7.4,9.6]].forEach(([ya,yb])=>{ K.box(X0,X0+.35,ya,yb,Z(0),Z(.06),darkM,dCol);
    [.95,1.55,2.15].forEach(h=>{ K.box(X0,X0+.35,ya,yb,Z(h-.02),Z(h),glassS,dCol); K.box(X0,X0+.03,ya,yb,Z(h),Z(h+.02),std('#000000',{e:'#ffe8c0',ei:1.3}));
      for(let y=ya+.18;y<yb-.1;y+=.32){ const t=rnd();
        if(t<.4) K.cyl(.07,.07,.012,16,X0+.18,y,Z(h+.07),std(['#39ff14','#ff2bd6','#ffe600','#00e5ff'][Math.floor(rnd()*4)],{r:.4,e:'#222222',ei:.3}),dCol).rotation.z=Math.PI/2;
        else if(t<.7){ K.cyl(.04,.05,.12,10,X0+.18,y,Z(h+.06),std('#c9a24a',{r:.3,m:.9}),dCol); K.cyl(.06,.03,.08,10,X0+.18,y,Z(h+.16),std('#c9a24a',{r:.3,m:.9}),dCol); }
        else K.box(X0+.1,X0+.26,y-.06,y+.06,Z(h),Z(h+.18),std(`hsl(${Math.floor(rnd()*360)} 50% 45%)`,{r:.6}),dCol); } });
    K.light(0xffe8c0,.45,2.6,X0+.8,(ya+yb)/2,Z(1.9)); });

  /* THE DISC LAUNCHER under a tarp, a teaser in the front corner */
  const dLaunch=piece('Prototype','Disc launcher',{meta:'Under wraps · teaser'+FL,body:'Something is being built under the tarp: the Flightline disc launcher, still in development. The reveal goes here when it is ready.'});
  [[15.5,1.5],[16.5,1.5],[16.0,2.4]].forEach(([x,y])=>{ const l=K.cyl(.025,.025,.7,6,x,y,Z(.35),chrome,dLaunch); l.rotation.z=(x-16)*.4; });
  const tarp=K.mesh(new THREE.SphereGeometry(.62,18,10),std('#2b3a4a',{r:.92}),16.0,1.85,Z(.95),dLaunch); tarp.scale.set(1.15,.85,.9);
  K.box(15.25,16.75,1.2,2.5,Z(.55),Z(.62),std('#2b3a4a',{r:.92}),dLaunch);
  K.mesh(new THREE.TorusGeometry(.6,.012,6,28),std('#d8c08a',{r:.8}),16.0,1.85,Z(.9),dLaunch).rotation.x=Math.PI/2;
  const tag=ctex(256,96,(g,w,h)=>{ g.fillStyle='#ffd23a'; g.fillRect(0,0,w,h); g.fillStyle='#141216'; g.font=`800 40px ${DISPLAY}`; g.fillText('PROTOTYPE',14,46); g.font=`500 24px ${DISPLAY}`; g.fillText('DO NOT PEEK',14,80); });
  K.plane(.42,.16,new THREE.MeshStandardMaterial({map:tag.t,roughness:.8}),15.6,1.18,Z(.8),-.2,dLaunch);

  /* the other lines under Flightline DG, on the piers between the windows */
  [3.51,6.34,9.16].forEach((y,i)=>hang(r,.62,.9,paint('poster',720+i,248,360,'FLDG LINE 0'+(i+1),(i*100+150)%360).t,X1,y,Z(1.75),-Math.PI/2,
    piece('Line',`FLDG line 0${i+1}`,{meta:'Another line under Flightline DG',body:'Art for another line under the Flightline DG brand.',link:LINK_DEMO,linkLabel:'See the line',face:[-1,0,0]}),{frame:.03}));

  /* black light over the discs and the lounge, very little else */
  K.light(0x6b2bff,1.5,13,0,5,zc-.3); K.light(0x6b2bff,1.0,13,13,5,zc-.3);
  K.amb(0x1a2422,.14);
  atmos(r);
  return r;
}

export { buildFlightline };
