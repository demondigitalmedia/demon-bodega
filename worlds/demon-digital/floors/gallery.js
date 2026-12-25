/* Floor 02: the Gallery. */
import { std, rnd, B, UPV, ctex } from '../../../engine/helpers.js';
import { rooms, newRoom, sideWindows, winBays, piece, hang, atmos } from '../../../engine/rooms.js';
import { paint } from '../../../engine/placeholders.js';
import { addScreen } from '../../../engine/screens.js';
import { FLOOR_TH, FZ, LINK_DEMO } from '../plan.js';

/* THE GALLERY: floor 02. An open floor: art on every wall, plinths and sculpture on the floor, benches and a lounge where the inner walls stood */
function buildGallery(){
  if(rooms[2]) return rooms[2];
  const X0=-6.2,X1=20.2,Y0=.3,Y1=12;
  const r=newRoom(2,'The Gallery',{x0:X0,x1:X1,y0:Y0,camY:.9,backY:Y1,eye:1.7,look:2.2},{wide:true,th:FLOOR_TH[2]});
  const K=r.K, zf=r.zf, zc=r.zc, Z=v=>zf+v;
  const wallM=std('#2c2a31',{r:.88,side:true}), floorM=std('#55524f',{r:.28,m:.05}), ceilM=std('#111014',{r:.95,side:true});
  const plinthM=std('#e6e1d8',{r:.75}), railM=std('#202024',{r:.4,m:.6}), leatherM=std('#3a2418',{r:.55}), oakM=std('#6a4a30',{r:.6});
  K.box(X0,X1,Y0,Y1,zf-.05,zf,floorM); K.box(X0,X1,Y0,Y1,zc,zc+.05,ceilM);
  K.box(X0,X1,Y1,Y1+.1,zf,zc,wallM); K.box(X0-.1,X0,Y0,Y1,zf,zc,wallM); K.box(X0,X1,Y0-.1,Y0,zf,zc,wallM);
  sideWindows(r,X1,Y0,Y1,winBays(Y0,Y1,1.1,2.825,2.0),FZ[2][0]+.7,FZ[2][1]-.5,wallM);
  const MED=['Canvas','Print','Mixed media','Photograph','Digital','Ink on paper'];
  let n=0;
  const work=(w,h,x,y,z,rotY,o={})=>{ n++; const t=o.title||('Work '+String(n).padStart(2,'0')), med=o.med||MED[n%MED.length];
    const kind=o.kind||(med==='Photograph'?'photo':'art'), cw=Math.round(Math.min(512,200*Math.max(w,h))), sc=cw/Math.max(w,h);
    const p=paint(kind,n*7+3,Math.max(32,Math.round(w*sc)),Math.max(32,Math.round(h*sc)),t,(n*47)%360);
    const d=piece(o.k||'Wall work',t,{meta:`${med} · Year TBD · Price TBD`,body:o.body||'Placeholder piece. Swap in the real work with its title, medium, year, price and a link.',link:LINK_DEMO,linkLabel:'View or buy',face:o.face});
    hang(r,w,h,p.t,x,y,Z(z),rotY,d,{frame:o.frame??.045}); return d; };

  /* BACK WALL: the mural in the middle, salon hangs two rows deep either side */
  work(7.2,3.4,7,Y1,2.5,0,{kind:'mural',title:'Mural 01',k:'Mural',med:'Paint on wall',frame:0,body:'A mural-scale piece painted straight onto the wall. Zoom in to read the detail.'});
  [[-5.0,3.75,1.6,1.1],[-2.9,3.85,1.2,1.4],[-0.9,3.7,1.8,1.2],[1.9,3.85,1.6,1.3],
   [-4.6,1.75,1.6,2.0],[-2.6,1.6,1.4,1.4],[-0.75,1.8,1.2,1.6],[1.65,1.7,1.9,1.4],
   [11.7,3.8,1.4,1.2],[13.75,3.9,1.6,1.0],[15.9,3.75,1.8,1.3],[18.6,3.9,1.6,1.1],
   [12.05,1.85,1.2,1.7],[15.75,1.85,2.0,1.5],[18.45,1.8,1.6,2.0]].forEach(([x,z,w,h])=>work(w,h,x,Y1,z,0));
  const dRel=piece('Wall sculpture','Relief 01',{meta:'Sculpture · wall mounted · Year TBD · Price TBD',body:'A sculpture that hangs on the wall and comes off it. Zoom in to see it from the front.',link:LINK_DEMO,linkLabel:'View or buy'});
  [[13.35,1.75,.34,.5,.18,'#c94a3a'],[13.8,1.55,.42,.3,.28,'#e6e1d8'],[14.15,1.85,.22,.42,.12,'#2a5a8a'],[13.65,2.0,.2,.2,.35,'#d8b04a']].forEach(([x,z,w,h,d,c])=>K.box(x-w/2,x+w/2,Y1-d,Y1,Z(z-h/2),Z(z+h/2),std(c,{r:.5,m:.2}),dRel));

  /* LEFT WALL: the projection in the middle, a pair hung either side, shards breaking out above */
  const L=[1,0,0];
  work(1.6,1.1,X0,2.2,3.7,Math.PI/2,{face:L}); work(1.2,1.5,X0,2.2,1.9,Math.PI/2,{face:L,kind:'text',med:'Writing',title:'Wall text',k:'Writing',body:'A written piece hung like a work. A statement, a poem, or the story behind the room.'});
  work(1.5,1.2,X0,10.0,3.7,Math.PI/2,{face:L}); work(1.6,1.4,X0,10.0,1.9,Math.PI/2,{face:L});
  const dProj=piece('Projection','Projected loop',{meta:'Video · projection',body:'A video projected straight onto the wall, looping. Click through for the full piece.',ctrl:'video',link:LINK_DEMO,linkLabel:'Watch full piece',face:L,sound:{kind:'screen',gain:.5}});
  addScreen(r,3.6,2.0,X0+.03,6.2,Z(2.4),Math.PI/2,dProj,'orbs',280,'PROJECTION · LOOP',{add:true,li:.5,ld:6});
  K.box(X0+3.4,X0+3.9,6.0,6.4,zc-.45,zc-.2,railM); K.box(X0+3.36,X0+3.4,6.12,6.28,zc-.38,zc-.28,std('#000000',{e:'#e0d0ff',ei:2}));
  const dShard=piece('Wall sculpture','Shards',{meta:'Sculpture · wall mounted · Year TBD · Price TBD',body:'Pieces breaking out of the wall above the projection. Wall-hung sculpture, lit from above.',link:LINK_DEMO,linkLabel:'View or buy',face:L});
  for(let i=0;i<9;i++){ const y=6.2+(rnd()-.5)*2.6, z=4.25+(rnd()-.5)*.7, s=.12+rnd()*.22;
    const m=K.mesh(new THREE.BoxGeometry(s*2.2,s,s*.6),std(`hsl(${190+rnd()*60} 30% ${55+rnd()*30}%)`,{r:.3,m:.6}),X0+s*.9,y,Z(z),dShard); m.rotation.set(rnd()*3,rnd()*3,rnd()*3); }

  /* RIGHT WALL: narrow pieces on the piers between the windows */
  [3.51,6.34,9.16].forEach(y=>work(.6,1.5,X1,y,2.5,-Math.PI/2,{face:[-1,0,0]}));

  /* THE FLOOR: plinths with small sculpture (one holds a small screen), two full-size floor pieces, a vertical screen */
  const goldM=std('#c9a24a',{r:.3,m:.9}), uvM=std('#d84dff',{r:.4,e:'#6a1a80',ei:.6}), glassM=std('#9fd8ff',{r:.05,m:.1,e:'#1a4060',ei:.5}), redM=std('#c8323a',{r:.4});
  [[-4.8,4.6,'knot'],[-0.4,9.9,'ico'],[5.1,6.4,'stack'],[8.9,6.4,'crt'],[14.6,9.9,'orb'],[19.0,4.8,'cone']].forEach(([x,y,kind],i)=>{
    const d=kind==='crt'?piece('Screen','Thumbnail loop',{meta:'Video · small monitor',body:'A small screen on a plinth playing a short loop. Click through for the full piece.',ctrl:'video',link:LINK_DEMO,linkLabel:'Watch full piece',sound:{kind:'screen',gain:.5}})
                       :piece('Sculpture','Small work 0'+(i+1),{meta:'Sculpture · Year TBD · Price TBD',body:'A small sculpture on a plinth, turning slowly so you can see it all the way round.',link:LINK_DEMO,linkLabel:'View or buy'});
    K.box(x-.28,x+.28,y-.28,y+.28,Z(0),Z(.95),plinthM,d);
    if(kind==='knot') r.spin.push({m:K.mesh(new THREE.TorusKnotGeometry(.15,.05,90,12),goldM,x,y,Z(1.25),d),s:.4});
    else if(kind==='ico') r.spin.push({m:K.mesh(new THREE.IcosahedronGeometry(.22,0),uvM,x,y,Z(1.2),d),s:.3,sx:.17});
    else if(kind==='stack'){ [[.36,.12,1.01],[.26,.14,1.14],[.16,.18,1.3]].forEach(([s,h,z],j)=>{ const m=K.mesh(new THREE.BoxGeometry(s,h,s),std(['#e6e1d8','#2a2a2e','#c8323a'][j],{r:.4}),x,y,Z(z),d); m.rotation.y=j*.5; }); }
    else if(kind==='crt'){ K.box(x-.25,x+.25,y-.22,y+.22,Z(.95),Z(1.37),std('#2a2724',{r:.6}),d); addScreen(r,.36,.27,x,y-.225,Z(1.16),0,d,'wave',40,null,{li:.4,ld:2.5,px:200}); }
    else if(kind==='orb') K.mesh(new THREE.SphereGeometry(.2,24,16),glassM,x,y,Z(1.16),d);
    else r.spin.push({m:K.mesh(new THREE.ConeGeometry(.16,.5,5),redM,x,y,Z(1.2),d),s:.25}); });
  const dTower=piece('Floor sculpture','Tower',{meta:'Sculpture · floor · Year TBD · Price TBD',body:'A full-size sculpture standing on the floor. Walk your eye up it.',link:LINK_DEMO,linkLabel:'View or buy'});
  for(let j=0;j<6;j++){ const m=K.mesh(new THREE.BoxGeometry(.6-j*.06,.36,.6-j*.06),std(j%2?'#1c1b20':'#e6e1d8',{r:.45,m:j%2?.6:0}),-1.6,9.4,Z(.18+j*.38),dTower); m.rotation.y=j*.32; }
  const dRing=piece('Floor sculpture','Ring',{meta:'Sculpture · floor · Year TBD · Price TBD',body:'A standing ring that frames whatever is behind it.',link:LINK_DEMO,linkLabel:'View or buy'});
  K.box(12.9,13.9,8.95,9.45,Z(0),Z(.12),std('#1c1b20',{r:.5}),dRing);
  K.mesh(new THREE.TorusGeometry(.9,.08,14,48),std('#d8b04a',{r:.25,m:.85,e:'#3a2a00',ei:.3}),13.4,9.2,Z(1.05),dRing);
  const dVert=piece('Screen','Vertical loop',{meta:'Video · portrait screen',body:'A tall screen playing a portrait video loop, made for phone-shaped work.',ctrl:'video',link:LINK_DEMO,linkLabel:'Watch full piece',sound:{kind:'screen',gain:.5}});
  K.box(-5.45,-5.35,9.35,9.45,Z(0),Z(1.0),railM); const vs=K.box(-5.82,-4.98,9.3,9.36,Z(.95),Z(2.45),std('#060507',{r:.4,m:.4}),dVert); vs.rotation.y=.5;
  const vsm=addScreen(r,.76,1.4,-5.4,9.29,Z(1.7),.5,dVert,'orbs',330,null,{li:.45,ld:3,px:200}); vsm.position.copy(B(-5.4,9.3,Z(1.7))).add(new THREE.Vector3(0,0,1).applyAxisAngle(UPV,.5).multiplyScalar(.04));

  /* FURNITURE where the inner walls stood: two long benches, and a lounge facing the projection */
  [2.0,12.0].forEach(x=>{ K.box(x-1.3,x+1.3,5.7,6.3,Z(.38),Z(.46),leatherM); [x-1.15,x+1.15].forEach(lx=>K.box(lx-.05,lx+.05,5.75,6.25,Z(0),Z(.38),railM)); });
  K.box(-4.5,-1.9,4.4,8.0,zf,zf+.012,std('#3a2a3a',{r:.95}));
  [5.15,7.25].forEach(y=>{ K.box(-3.8,-3.0,y-.4,y+.4,Z(.2),Z(.42),leatherM); K.box(-3.0,-2.85,y-.4,y+.4,Z(.2),Z(.9),leatherM);
    K.box(-3.8,-2.85,y-.48,y-.4,Z(.2),Z(.6),leatherM); K.box(-3.8,-2.85,y+.4,y+.48,Z(.2),Z(.6),leatherM); K.box(-3.75,-2.9,y-.4,y+.4,Z(0),Z(.2),railM); });
  K.cyl(.36,.36,.04,24,-3.35,6.2,Z(.42),oakM); K.cyl(.05,.08,.4,10,-3.35,6.2,Z(.2),railM);

  /* projection effects: slow colour drifting across the top of the back wall */
  const PJ=ctex(256,128), pjT=[];
  const pjMat=(rep,off)=>{ const t=PJ.t.clone(); t.needsUpdate=true; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep,1); t.offset.set(off,0); pjT.push(t);
    return new THREE.MeshBasicMaterial({map:t,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5,toneMapped:false}); };
  K.plane(X1-X0-.4,.5,pjMat(6,.2),(X0+X1)/2,Y1-.03,Z(4.85),0);
  let pjAcc=1;
  r.tickers.push((secs,dt)=>{ pjAcc+=dt; if(pjAcc<1/20) return; pjAcc=0; const x=PJ.x,w=256,h=128;
    x.globalCompositeOperation='source-over'; x.fillStyle='#000'; x.fillRect(0,0,w,h); x.globalCompositeOperation='lighter';
    for(let i=0;i<6;i++){ const cx=(w*i/6+secs*(8+i*3))%w, cy=h*(.5+.35*Math.sin(secs*.5+i)), rr=h*(.35+.15*Math.sin(secs*.7+i*2));
      const gr=x.createRadialGradient(cx,cy,0,cx,cy,rr); gr.addColorStop(0,`hsla(${(i*60+secs*12)%360},90%,55%,.8)`); gr.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=gr; x.fillRect(0,0,w,h); }
    x.globalCompositeOperation='destination-out'; x.fillStyle='rgba(0,0,0,.55)'; for(let k=0;k<10;k++){ const bx=((k*26+secs*14)%(w+30))-30; x.fillRect(bx,0,10,h); }
    x.globalCompositeOperation='source-over'; pjT.forEach(t=>t.needsUpdate=true); });

  /* light: track spots on every hang, colour washes, black light */
  K.box(X0+.8,X1-.8,9.2,9.3,zc-.12,zc,railM); K.box(X0+.8,X1-.8,4.4,4.5,zc-.12,zc,railM);
  [[-4.8,2.8],[-1.8,2.8],[1.8,2.8],[5.2,2.5],[8.8,2.5],[12.4,2.8],[15.9,2.8],[18.6,2.8]].forEach(([x,z])=>{
    K.spot(0xfff1dc,1.6,14,x,9.25,zc-.2,x,Y1,Z(z),.36);
    const head=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.22,10),railM); head.position.copy(B(x,9.25,zc-.24)); r.g.add(head); });
  [2.2,10.0].forEach(y=>K.spot(0xfff1dc,1.4,10,X0+3.2,y,zc-.2,X0,y,Z(2.8),.4));
  K.light(0xff2f9a,1.0,15,-1,3,zc-.6); K.light(0x2fd8ff,1.0,15,15,3,zc-.6); K.light(0xffa040,.5,10,7,6,Z(.4)); K.light(0x6b2bff,1.2,22,7,7,zc-.4);
  K.amb(0xf5ecff,.16);
  atmos(r);
  return r;
}

export { buildGallery };
