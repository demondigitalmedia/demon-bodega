/* Street level: the Demon Bodega store. */
import { ctex, std, rnd, DISPLAY } from '../../../engine/helpers.js';
import { rooms, newRoom, sideWindows, winBays, piece, neonSign, atmos } from '../../../engine/rooms.js';
import { brickTex, teeTex } from '../../../engine/placeholders.js';
import { addBasket } from '../../../engine/baskets.js';
import { FLOOR_TH, LINK_DEMO } from '../plan.js';

/* DEMON BODEGA: the store. Flightline, Sinfluential, Demon Digital, and the cafe at the right end */
function buildBodega(){
  if(rooms[1]) return rooms[1];
  const X0=-1.8,X1=17.4,Y0=1.0,Y1=11;
  const r=newRoom(1,'Demon Bodega',{x0:X0,x1:X1,y0:Y0,camY:1.5,backY:Y1,eye:1.6,look:1.7},{wide:true,th:FLOOR_TH[1]});
  const K=r.K, zf=r.zf, zc=r.zc, H=zc-zf, Z=v=>zf+v;
  const ck=ctex(128,128,(g)=>{ g.fillStyle='#3a332e'; g.fillRect(0,0,128,128); g.fillStyle='#0c0b0d'; g.fillRect(0,0,64,64); g.fillRect(64,64,64,64); });
  ck.t.wrapS=ck.t.wrapT=THREE.RepeatWrapping; ck.t.repeat.set(24,12);
  const floorM=new THREE.MeshStandardMaterial({map:ck.t,roughness:.35,metalness:.1});
  const brickM=new THREE.MeshStandardMaterial({map:brickTex('#55201a','#140908',6,2),roughness:.9,side:THREE.DoubleSide}), wainM=std('#121013',{r:.5,side:true}), tinM=std('#1a181c',{r:.45,m:.5,side:true});
  const wood=std('#3a2416',{r:.6}), chrome=std('#b8b6b0',{r:.25,m:.9}), darkM=std('#151217',{r:.5,m:.2}), topM=std('#d9cdb8',{r:.35});
  K.box(X0,X1,Y0,Y1,zf-.05,zf,floorM); K.box(X0,X1,Y0,Y1,zc,zc+.05,tinM);
  [[X0,X1,Y1,Y1+.1],[X0-.1,X0,Y0,Y1],[X0,X1,Y0-.1,Y0]].forEach(([a,b,c,d])=>{ K.box(a,b,c,d,Z(1.1),zc,brickM); K.box(a,b,c,d,zf,Z(1.1),wainM); });
  sideWindows(r,X1,Y0,Y1,winBays(Y0,Y1,2.3,3.05,2.5),.55,3.75,brickM);
  const CK=' · checkout not set yet';
  const S=(k,v,meta,body,o)=>piece(k,v,Object.assign({meta,body,link:LINK_DEMO,linkLabel:'View in shop'},o||{}));
  const table=(x,y,w,d,data)=>{ K.box(x-w/2,x+w/2,y-d/2,y+d/2,Z(.8),Z(.86),topM,data); K.box(x-.06,x+.06,y-.06,y+.06,Z(0),Z(.8),darkM,data); K.box(x-.3,x+.3,y-.3,y+.3,Z(0),Z(.04),darkM,data); };
  neonSign(r,'DEMON BODEGA','#ff4d6d',4.8,.78,7.6,Y1-.03,Z(4.2),0,S('Sign','The full shop','Every line in one place','Opens the complete store with all the lines together. The checkout platform is not chosen yet.',{linkLabel:'Open the shop',sound:{kind:'hum',gain:.8}}));
  K.light(0xff4d6d,.8,9,7.6,Y1-.9,Z(4.0));

  /* FLIGHTLINE: disc wall, hats, bags, a practice basket, a table of small gear */
  neonSign(r,'FLIGHTLINE','#2ef2c8',3.0,.5,1.1,Y1-.03,Z(3.45)); K.light(0x2ef2c8,1.0,8,1.1,Y1-1.3,Z(3.1));
  const dDisc=S('Disc wall','Discs','Flightline · disc golf'+CK,'Drivers, mids and putters, each with its own listing: flight numbers, plastic, weight, photos, and a buy button once checkout is chosen.');
  K.box(-1.45,3.65,Y1-.05,Y1,Z(1.0),Z(3.12),std('#1d1b1e',{r:.8}),dDisc);
  const discM=[...Array(9)].map((_,i)=>std(`hsl(${i*40} 85% ${50+(i%3)*8}%)`,{r:.35}));
  for(let c=0;c<7;c++) for(let rr=0;rr<5;rr++) K.cyl(.105,.105,.022,22,-1.0+c*.68,Y1-.07,Z(1.25+rr*.42),discM[(c*3+rr*2)%9],dDisc).rotation.x=Math.PI/2;
  const dHats=S('Hat wall','Hats','Flightline · headwear'+CK,'Caps and beanies. Each hat opens its listing with colours and sizes.',{face:[1,0,0]});
  const hatM=[std('#1b1b1f',{r:.7}),std('#2ef2c8',{r:.6}),std('#e8e0d2',{r:.7}),std('#7a1f2a',{r:.7})];
  for(let i=0;i<5;i++) for(let j=0;j<2;j++){ const y=2.5+i*.7, z=1.65+j*.62, mat=hatM[(i+j)%4];
    K.mesh(new THREE.SphereGeometry(.14,14,8,0,Math.PI*2,0,Math.PI/2),mat,X0+.02,y,Z(z),dHats).rotation.z=-Math.PI/2;
    K.box(X0+.02,X0+.27,y-.11,y+.11,Z(z-.13),Z(z-.11),mat,dHats); }
  const dBags=S('Bags','Disc bags','Flightline · bags'+CK,'Bags and carts for a day on the course. Each opens its listing.');
  [[-1.25,6.2,'#1f3a2e'],[-1.25,7.1,'#2a2a30'],[-1.25,8.0,'#6a1a22']].forEach(([x,y,col])=>{ K.box(x-.22,x+.22,y-.3,y+.3,Z(0),Z(.72),std(col,{r:.65}),dBags);
    K.box(x-.24,x+.24,y-.22,y+.22,Z(.72),Z(.78),darkM,dBags); K.box(x+.2,x+.25,y-.04,y+.04,Z(.3),Z(.95),darkM,dBags); });
  addBasket(r,2.5,6.0,'Flightline','#ffd23a');
  const dWidg=S('Table','Widgets & stickers','Flightline · small goods'+CK,'Mini markers, towels, patches, stickers and other small gear.');
  table(.7,4.2,1.5,.9,dWidg); for(let i=0;i<7;i++){ const x=.15+i*.17; K.box(x,x+.12,4.0,4.3,Z(.86),Z(.9+rnd()*.12),std(`hsl(${Math.floor(rnd()*360)} 70% 55%)`,{r:.5}),dWidg); }

  /* SINFLUENTIAL: a rail of shirts, a sticker wall, a merch table */
  neonSign(r,'SINFLUENTIAL','#ff2a3a',3.4,.5,5.95,Y1-.03,Z(3.45)); K.light(0xff2a3a,1.0,8,5.95,Y1-1.3,Z(3.1));
  const dShirts=S('Rack','Shirts','Sinfluential · apparel'+CK,'Tees and tops on the rail. Each shirt opens its listing with sizes and colours.');
  K.box(4.25,7.65,Y1-.72,Y1-.68,Z(1.86),Z(1.9),chrome,dShirts); [4.25,7.65].forEach(x=>K.box(x-.02,x+.02,Y1-.72,Y1-.68,Z(0),Z(1.9),chrome,dShirts));
  [['#141216','#ff2a3a'],['#5a1218','#f3e9da'],['#e8e0d2','#141216'],['#26242a','#ff2a3a'],['#141216','#f3e9da'],['#8a1a24','#141216'],['#2a2a2e','#ffb15c'],['#141216','#ff2a3a']].forEach(([c,mk],i)=>{
    const x=4.55+i*.4, tm=new THREE.MeshStandardMaterial({map:teeTex(c,mk),transparent:true,alphaTest:.5,roughness:.85,side:THREE.DoubleSide});
    K.plane(.56,.66,tm,x,Y1-.7-i*.012,Z(1.5),0,dShirts); K.cyl(.006,.006,.08,4,x,Y1-.7,Z(1.86),chrome); });
  const dStk=S('Sticker wall','Stickers','Sinfluential · stickers'+CK,'A wall of stickers. Each one opens its listing, sold single or in packs.');
  const stk=ctex(512,128,(g,w,h)=>{ g.fillStyle='#16131a'; g.fillRect(0,0,w,h); for(let i=0;i<60;i++){ const x=(i%15)*34+4+rnd()*4, y=Math.floor(i/15)*31+3+rnd()*3;
    g.fillStyle=`hsl(${Math.floor(rnd()*360)} ${60+rnd()*30}% ${45+rnd()*20}%)`; if(rnd()<.4){ g.beginPath(); g.arc(x+13,y+12,12,0,7); g.fill(); } else g.fillRect(x,y,26,24); } });
  K.plane(3.5,.88,new THREE.MeshStandardMaterial({map:stk.t,roughness:.7}),5.95,Y1-.02,Z(2.65),0,dStk);
  const dMerch=S('Table','Sinfluential merch','Sinfluential · merch'+CK,'Folded shirts, accessories and small runs.');
  table(6.2,5.6,1.6,1.0,dMerch); for(let i=0;i<4;i++){ const x=5.55+i*.36; for(let j=0;j<3;j++) K.box(x,x+.3,5.35,5.75,Z(.86+j*.05),Z(.9+j*.05),std(['#141216','#5a1218','#e8e0d2','#8a1a24'][(i+j)%4],{r:.8}),dMerch); }

  /* DEMON DIGITAL: a lit case and a shelf of editions */
  neonSign(r,'DEMON DIGITAL','#d84dff',3.2,.5,9.8,Y1-.03,Z(3.45)); K.light(0xd84dff,1.0,8,9.8,Y1-1.3,Z(3.1));
  const dCase=S('Display case','Demon Digital goods','Demon Digital · merch'+CK,'A lit case of Demon Digital Media goods: pins, prints, drives, objects. Each item opens its listing.');
  K.box(8.35,11.25,Y1-.85,Y1-.25,Z(0),Z(.95),std('#121014',{r:.4,m:.3}),dCase);
  K.box(8.35,11.25,Y1-.85,Y1-.25,Z(.95),Z(1.5),new THREE.MeshStandardMaterial({color:0x9fd8ff,transparent:true,opacity:.16,roughness:.05,metalness:.2,depthWrite:false}),dCase);
  for(let i=0;i<6;i++) K.box(8.6+i*.42,8.86+i*.42,Y1-.65,Y1-.45,Z(.95),Z(1.03+.06*(i%3)),std(`hsl(${280+i*14} 70% ${45+i%2*15}%)`,{r:.4,e:'#3a0a4a',ei:.6}),dCase);
  K.light(0xffffff,.5,1.8,9.8,Y1-.55,Z(1.45));
  const dDD=S('Shelf','Demon Digital editions','Demon Digital · merch'+CK,'Boxed goods and editions from Demon Digital Media.');
  [1.9,2.6].forEach(h=>{ K.box(8.4,11.2,Y1-.4,Y1-.02,Z(h-.04),Z(h),std('#1a161c',{r:.5}),dDD);
    for(let x=8.5;x<10.95;x+=.36) K.box(x,x+.26,Y1-.34,Y1-.08,Z(h),Z(h+.24+rnd()*.12),std(rnd()<.5?'#141216':'#2a0f30',{r:.5,e:'#d84dff',ei:.12}),dDD); });

  /* THE CAFE: counter, espresso, menu, pendants, the turntable for featured mixes, a crate of records */
  neonSign(r,'CAFE','#6aa8ff',1.6,.5,14.2,Y1-.03,Z(3.45));
  const cafeD=S('Cafe','Counter','The cafe · beatnik corner','Coffee, readings, records and music nights. Menu and events go here.',{link:null,sound:{kind:'steam'}});
  K.box(11.8,15.8,7.4,8.2,Z(0),Z(1.05),std('#2a1a12',{r:.4}),cafeD); K.box(11.7,15.9,7.3,8.3,Z(1.05),Z(1.12),topM,cafeD);
  K.box(14.6,15.25,7.6,8.0,Z(1.12),Z(1.6),chrome,cafeD);
  [12.2,13.0,13.8,14.6,15.4].forEach(x=>{ K.cyl(.18,.18,.06,14,x,6.9,Z(.75),std('#2a1a12',{r:.4})); K.cyl(.03,.03,.72,6,x,6.9,Z(.37),chrome); });
  const menu=ctex(512,256,(g,w,h)=>{ g.fillStyle='#141a16'; g.fillRect(0,0,w,h); g.fillStyle='#e8e4da'; g.font=`800 46px ${DISPLAY}`; g.fillText('CAFE',24,56);
    g.font=`500 26px ${DISPLAY}`; ['ESPRESSO','DRIP','TEA','SPECIALS TBD'].forEach((t,i)=>{ g.fillText(t,24,104+i*36); g.fillStyle='rgba(232,228,218,.4)'; g.fillRect(200,96+i*36,260,2); g.fillStyle='#e8e4da'; });
    g.fillStyle='rgba(232,228,218,.5)'; g.font=`500 18px ${DISPLAY}`; g.fillText('PLACEHOLDER MENU',24,h-16); });
  K.box(12.85,15.55,Y1-.05,Y1,Z(1.8),Z(3.2),wood,cafeD); K.plane(2.6,1.3,new THREE.MeshStandardMaterial({map:menu.t,roughness:.9}),14.2,Y1-.06,Z(2.5),0,cafeD);
  K.box(12.2,16.6,Y1-.32,Y1-.02,Z(1.5),Z(1.54),wood,cafeD); for(let x=12.4;x<16.4;x+=.32) K.cyl(.05,.045,.11,10,x,Y1-.17,Z(1.6),std(rnd()<.5?'#e8e0d2':'#2a1a12',{r:.4}),cafeD);
  const dTurn=piece('Turntable','Featured mix',{meta:'Store sound · now playing',body:'The store plays its own sound. Featured mixes spin here while people shop. Set the level, or open the mix.',ctrl:'audio',link:LINK_DEMO,linkLabel:'Open the mix',face:[0,-1,1.3],sound:{kind:'vinyl'}});
  K.box(12.05,12.65,7.55,8.05,Z(1.12),Z(1.22),std('#1a1418',{r:.5}),dTurn);
  const plat=K.cyl(.2,.2,.02,28,12.3,7.8,Z(1.235),std('#0b0b0d',{r:.3}),dTurn); r.spin.push({m:plat,s:3.5});
  const lab=new THREE.Mesh(new THREE.BoxGeometry(.1,.025,.04),std('#ff4d6d',{r:.5})); lab.position.set(.06,.002,0); lab.userData=dTurn; r.picks.push(lab); plat.add(lab);
  K.box(12.52,12.56,7.62,7.98,Z(1.24),Z(1.27),chrome,dTurn);
  const recD=S('Record crate','Mixes & vinyl','Records · music','Vinyl, tapes and downloads of featured mixes. Each sleeve opens to listen or buy.');
  K.box(16.5,17.3,3.3,4.5,Z(0),Z(.75),wood,recD); for(let i=0;i<8;i++){ const yy=3.4+i*.13; K.box(16.58,17.22,yy,yy+.02,Z(.5),Z(1.0),std(`hsl(${(i*47)%360} 50% 40%)`,{r:.6}),recD); }
  [[13.0,4.4],[15.3,4.8]].forEach(([x,y])=>{ K.cyl(.38,.38,.04,20,x,y,Z(.74),topM,cafeD); K.cyl(.03,.03,.72,6,x,y,Z(.37),chrome);
    [[-.55,0],[.55,0]].forEach(([dx,dy])=>{ K.cyl(.17,.17,.05,14,x+dx,y+dy,Z(.46),std('#2a1a12',{r:.4})); K.cyl(.025,.025,.44,6,x+dx,y+dy,Z(.22),chrome); }); });
  [12.6,14.2,15.8].forEach(x=>{ const y=7.8; K.cyl(.012,.012,1.4,6,x,y,zc-.7,chrome);
    K.cyl(.32,.1,.28,16,x,y,zc-1.5,std('#1f3a2e',{r:.4,m:.3,side:true})); K.mesh(new THREE.SphereGeometry(.07,10,8),std('#fff2d6',{e:'#ffcf8a',ei:2.4}),x,y,zc-1.62);
    K.light(0xffc070,.8,6,x,y,zc-1.75); });
  K.light(0x4a7dff,.8,9,14.6,4.5,zc-.3);
  K.spot(0xfff0dc,1.2,9,1.1,6.5,zc-.2,1.1,Y1,Z(2.0),.4); K.spot(0xfff0dc,1.1,9,5.95,6.5,zc-.2,5.95,Y1-.7,Z(1.6),.4); K.spot(0xfff0dc,1.0,9,9.8,6.5,zc-.2,9.8,Y1-.5,Z(1.2),.4);
  K.light(0xffc890,.8,8,X0+2.0,4.2,zc-.6); K.light(0xffc890,.7,8,X1-2.0,4.2,zc-.6);
  K.amb(0xffd9b0,.08);
  atmos(r,{cOff:-4.6});
  return r;
}

export { buildBodega };
