/* Room kit: everything a floor interior is built from. Rooms are built only when someone goes in. */
import { world } from './world.js';
import { scene } from './core.js';
import { std, B, setSeed, ctex, DISPLAY, UPV } from './helpers.js';
import { mountPicture } from './media.js';

const rooms={};
const FRAME_M=std('#0f0e11',{r:.5,m:.3});
const piece=(k,v,o={})=>Object.assign({kind:'disp',k,v,meta:'',body:'',link:null,linkLabel:'Visit link',ctrl:null,screen:null,face:null},o);

function kit(r){
  const g=r.g, picks=r.picks;
  const add=(m,data)=>{ if(data){ m.userData=data; picks.push(m); } g.add(m); return m; };
  return {
    add,
    box(x0,x1,y0,y1,z0,z1,mat,data){ const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,z1-z0,y1-y0),mat); m.position.set((x0+x1)/2,(z0+z1)/2,-(y0+y1)/2); return add(m,data); },
    plane(w,h,mat,x,y,z,rotY,data){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat.isMaterial?mat:new THREE.MeshBasicMaterial({map:mat})); m.position.copy(B(x,y,z)); m.rotation.y=rotY||0; return add(m,data); },
    cyl(rb,rt,h,seg,x,y,z,mat,data){ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat); m.position.copy(B(x,y,z)); return add(m,data); },
    mesh(geo,mat,x,y,z,data){ const m=new THREE.Mesh(geo,mat); m.position.copy(B(x,y,z)); return add(m,data); },
    light(color,int,dist,x,y,z,decay=1.4){ const l=new THREE.PointLight(color,int,dist,decay); l.position.copy(B(x,y,z)); g.add(l); return l; },
    spot(color,int,dist,x,y,z,tx,ty,tz,ang=.42){ const s=new THREE.SpotLight(color,int,dist,ang,.55,1.2); s.position.copy(B(x,y,z)); s.target.position.copy(B(tx,ty,tz)); g.add(s); g.add(s.target); return s; },
    amb(color,int){ g.add(new THREE.AmbientLight(color,int)); }
  };
}
function newRoom(fl,name,bounds,extra){
  const g=new THREE.Group(); g.visible=false; scene.add(g);
  const r=Object.assign({g,fl,name,picks:[],anim:[],spin:[],spk:[],tickers:[],onLeave:[],order:null,wide:false,
    th:{acc:'#f3e9da',root:110,cut:900,rate:.06},bounds,zf:world.FZ[fl][0]+.16,zc:world.FZ[fl][1]-.16},extra||{});
  r.K=kit(r); setSeed(fl*7919+3); return rooms[fl]=r;
}
function neonSign(r,txt,col,w,h,x,y,z,rotY,data){
  const S=ctex(1024,Math.round(1024*h/w),(g,W,Hh)=>{ g.clearRect(0,0,W,Hh); g.textAlign='center'; g.textBaseline='middle'; g.font=`800 ${Math.round(Hh*.62)}px ${DISPLAY}`;
    g.shadowColor=col; g.shadowBlur=30; g.fillStyle=col; g.fillText(txt,W/2,Hh*.54); g.shadowBlur=10; g.fillStyle='#fff6f0'; g.fillText(txt,W/2,Hh*.54); });
  return r.K.plane(w,h,new THREE.MeshBasicMaterial({map:S.t,transparent:true,toneMapped:false,depthWrite:false}),x,y,z,rotY||0,data);
}
function artMat(tex,glow){ const m=new THREE.MeshStandardMaterial({map:tex,roughness:.78}); if(glow){ m.emissiveMap=glow; m.emissive=new THREE.Color(0xffffff); m.emissiveIntensity=.55; } return m; }
/* a framed piece on a wall: rotY 0 = back wall, PI/2 = left wall, -PI/2 = right wall */
function hang(r,w,h,tex,x,y,z,rotY,data,o={}){
  const fr=o.frame??.05, n=new THREE.Vector3(0,0,1).applyAxisAngle(UPV,rotY||0); let f=null;
  if(fr>0){ f=new THREE.Mesh(new THREE.BoxGeometry(w+fr*2,h+fr*2,.05),o.frameMat||FRAME_M); f.position.copy(B(x,y,z)).addScaledVector(n,.025); f.rotation.y=rotY||0; r.K.add(f,data); }
  const m=r.K.plane(w,h,artMat(tex,o.glow),x,y,z,rotY,data); m.position.addScaledVector(n,fr>0?.052:.012);
  if(data.media) mountPicture(m,f,fr,data); return m;
}

/* ---- the right-hand wall of every floor copies the building's own side windows: same bays, same heights, the sky showing through ---- */
const WIN={frame:std('#1b1d22',{r:.45,m:.5}),sill:std('#b4a184',{r:.7}),
  glass:new THREE.MeshStandardMaterial({color:0xa8c0e0,transparent:true,opacity:.08,roughness:.05,metalness:.3,depthWrite:false})};
const winBays=(Y0,Y1,start,pitch,w)=>{ const o=[]; for(let y=start;y+w<=Y1-.05;y+=pitch) if(y>=Y0+.05) o.push([y,y+w]); return o; };
function sideWindows(r,X1,Y0,Y1,bays,z0,z1,wallM){
  const K=r.K, zf=r.zf, zc=r.zc, T=.12;
  K.box(X1,X1+T,Y0,Y1,zf,z0,wallM); K.box(X1,X1+T,Y0,Y1,z1,zc,wallM);
  let y=Y0;
  bays.forEach(([a,b])=>{ if(a>y) K.box(X1,X1+T,y,a,z0,z1,wallM); y=b;
    const f0=X1-.05, f1=X1+.05, m=(a+b)/2, tz=z0+(z1-z0)*.72;
    K.box(f0,f1,a,a+.08,z0,z1,WIN.frame); K.box(f0,f1,b-.08,b,z0,z1,WIN.frame); K.box(f0,f1,a,b,z1-.08,z1,WIN.frame);
    K.box(f0+.02,f1,m-.03,m+.03,z0,z1,WIN.frame); K.box(f0+.02,f1,a,b,tz-.03,tz+.03,WIN.frame);
    K.box(X1-.2,X1+.05,a-.05,b+.05,z0-.06,z0,WIN.sill);
    K.plane(b-a,z1-z0,WIN.glass,X1+.02,m,(z0+z1)/2,-Math.PI/2); });
  if(y<Y1) K.box(X1,X1+T,y,Y1,z0,z1,wallM);
  /* the evening sky spills in */
  K.light(0xff9a72,.7,11,X1-1.2,(Y0+Y1)/2,z0+(z1-z0)*.6);
}
/* every floor: a 7.1.4 speaker array hung from the ceiling, plus a sub on the floor.
   The floor's music plays through these, each a sound source at its own position. Click any of them for the floor mixer. */
const SPK={body:std('#121216',{r:.45,m:.5}),cone:std('#26262c',{r:.35}),grille:std('#1c1c20',{r:.6,m:.3}),ring:std('#8a8a90',{r:.3,m:.8}),rod:std('#2a2a30',{r:.4,m:.6})};
function atmos(r,o={}){
  const K=r.K, bd=r.bounds, zc=r.zc, zf=r.zf, x0=bd.x0, x1=bd.x1, y0=bd.y0, y1=bd.backY, mid=(x0+x1)/2, hw=(x1-x0)/2, dep=y1-y0;
  r.spkPos=[];
  const D=(k,v)=>({kind:'speaker',k,v,nav:false});
  const hangS=(name,x,y,face,ch,delay,gain)=>{ const d=D('Speaker',name), zT=zc-.14, zB=zc-.56, zm=(zT+zB)/2, fb=face==='f'||face==='b';
    K.box(x-.02,x+.02,y-.02,y+.02,zT,zc,SPK.rod);
    if(fb) K.box(x-.17,x+.17,y-.13,y+.13,zB,zT,SPK.body,d); else K.box(x-.13,x+.13,y-.17,y+.17,zB,zT,SPK.body,d);
    const c=K.cyl(.1,.1,.03,16,x+(face==='l'?.14:face==='r'?-.14:0),y+(face==='f'?-.14:face==='b'?.14:0),zm,SPK.cone,d);
    if(fb) c.rotation.x=Math.PI/2; else c.rotation.z=Math.PI/2;
    r.spk.push(c); r.spkPos.push({pos:B(x,y,zm),ch,delay,gain}); };
  const ceil=(name,x,y,ch,delay,gain)=>{ const d=D('Height speaker',name);
    K.cyl(.22,.22,.012,24,x,y,zc-.006,SPK.ring,d); r.spk.push(K.cyl(.19,.19,.02,24,x,y,zc-.016,SPK.grille,d));
    r.spkPos.push({pos:B(x,y,zc-.05),ch,delay,gain}); };
  const yf=y1-(o.frontOut??.35), cx=mid+(o.cOff||0);
  hangS('Front left · L',mid-hw*.55,yf,'f','L',0,1); hangS('Centre · C',cx,yf,'f','C',0,.9); hangS('Front right · R',mid+hw*.55,yf,'f','R',0,1);
  hangS('Side left · Ls',x0+.35,y0+dep*.5,'l','L',.015,.6); hangS('Side right · Rs',x1-.35,y0+dep*.5,'r','R',.015,.6);
  hangS('Rear left · Lrs',x0+.35,y0+.5,'b','L',.022,.5); hangS('Rear right · Rrs',x1-.35,y0+.5,'b','R',.022,.5);
  ceil('Top front left · Ltf',mid-hw*.35,y0+dep*.68,'L',.008,.4); ceil('Top front right · Rtf',mid+hw*.35,y0+dep*.68,'R',.008,.4);
  ceil('Top rear left · Ltr',mid-hw*.35,y0+dep*.3,'L',.026,.35); ceil('Top rear right · Rtr',mid+hw*.35,y0+dep*.3,'R',.026,.35);
  const ds=D('Subwoofer','Sub · LFE'); K.box(x0+.35,x0+.95,y0+.45,y0+1.05,zf,zf+.6,SPK.body,ds);
  const sc=K.cyl(.19,.19,.03,20,x0+.965,y0+.75,zf+.3,SPK.cone,ds); sc.rotation.z=Math.PI/2; r.spk.push(sc);
}
const hueOf=hex=>{ const o={}; new THREE.Color(hex).getHSL(o); return Math.round(o.h*360); };

export { rooms, hueOf, newRoom, sideWindows, winBays, piece, hang, atmos, neonSign, artMat, FRAME_M };
