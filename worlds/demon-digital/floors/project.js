/* Floors 03 to 06: placeholder rooms until their content is decided. */
import { std } from '../../../engine/helpers.js';
import { rooms, hueOf, newRoom, sideWindows, winBays, hang, atmos } from '../../../engine/rooms.js';
import { paint } from '../../../engine/placeholders.js';
import { addScreen } from '../../../engine/screens.js';
import { FLOOR_TH, SPACE, RY_0, RY_1, FZ } from '../plan.js';
import { pieces } from '../pieces.js';

/* FLOORS 03 to 06: open floors, as wide as the penthouse, same layout until their content is decided */
function buildRoom(fl){
  if(rooms[fl]) return rooms[fl];
  const th=FLOOR_TH[fl], P=pieces(SPACE[fl].id), hue=hueOf(th.acc);
  const X0=-3.4, X1=17.4, Y0=RY_0, Y1=RY_1;
  const r=newRoom(fl,SPACE[fl].name,{x0:X0,x1:X1,y0:Y0,camY:.9,backY:Y1,eye:1.6,look:1.5},{th,wide:true});
  const K=r.K, zf=r.zf, zc=r.zc;
  const lo=FZ[fl][0]+.6, hi=FZ[fl][1]-.5;
  const wallM=std(th.wall,{r:.9,side:true}), floorM=std(th.flo,{r:.6}), ceilM=std('#141217',{r:.95,side:true});
  const accM=std(th.acc,{r:.4,e:th.acc,ei:1.2}), darkM=std('#0c0b0e',{r:.5,m:.3}), pedM=std('#d9d2c6',{r:.7});
  K.box(X0,X1,Y0,Y1,zf-.05,zf,floorM); K.box(X0,X1,Y0,Y1,zc,zc+.05,ceilM);
  K.box(X0,X1,Y1,Y1+.1,zf,zc,wallM); K.box(X0-.1,X0,Y0,Y1,zf,zc,wallM); K.box(X0,X1,Y0-.1,Y0,zf,zc,wallM);
  sideWindows(r,X1,Y0,Y1,winBays(Y0,Y1,1.1,2.825,2.0),lo,hi,wallM);
  K.box(X0,X1,Y1-.03,Y1,zf,zf+.07,accM); K.box(0,14,4.9,5.1,zc-.04,zc,accM);
  [[-1.0,'frame-01'],[2.6,'frame-02'],[11.4,'frame-03'],[15.0,'frame-04']].forEach(([x,id],i)=>{ const d=P(id), p=paint('poster',fl*10+i,480,324,d.v.toUpperCase(),hue);
    hang(r,1.6,1.08,p.t,x,Y1,zf+1.62,0,d); });
  const dTV=P('reel',{ctrl:'video'});
  K.box(5.55,8.45,Y1-.1,Y1,zf+.98,zf+2.66,darkM,dTV);
  addScreen(r,2.7,1.52,7,Y1-.11,zf+1.82,0,dTV,'reel',hue,`FLOOR 0${fl} · REEL`);
  [[2.2,'frame-05'],[5.15,'frame-06'],[8.1,'frame-07']].forEach(([y,id],i)=>{ const d=P(id,{face:[1,0,0]}); hang(r,1.4,1.0,paint('poster',fl*10+5+i,420,300,d.v.toUpperCase(),hue).t,X0,y,zf+1.6,Math.PI/2,d); });
  [3.51,6.34,9.37].forEach((y,i)=>hang(r,.55,.9,paint('poster',fl*10+8+i,220,360,'PIER 0'+(i+1),hue).t,X1,y,zf+1.7,-Math.PI/2,P('pier-0'+(i+1),{face:[-1,0,0]}),{frame:.03}));
  { const sofaM=std('#2a2a30',{r:.75}), legM=std('#111114',{r:.5,m:.4});   /* a lounge by the windows */
    K.box(12.4,13.2,4.6,7.4,zf+.2,zf+.44,sofaM); K.box(12.2,12.4,4.6,7.4,zf+.2,zf+.88,sofaM); K.box(12.2,13.2,4.45,4.6,zf+.2,zf+.6,sofaM); K.box(12.2,13.2,7.4,7.55,zf+.2,zf+.6,sofaM);
    K.box(12.25,13.15,4.5,7.5,zf,zf+.2,legM); K.box(14.0,15.2,5.4,6.6,zf+.36,zf+.4,std('#6a4a30',{r:.6})); K.box(14.55,14.65,5.95,6.05,zf,zf+.36,legM); }
  const dObj=P('object');
  K.box(6.45,7.55,5.45,6.55,zf,zf+1.0,pedM,dObj);
  r.spin.push({m:K.mesh(new THREE.IcosahedronGeometry(.34,0),std(th.acc,{r:.35,m:.4,e:th.acc,ei:.35}),7,6,zf+1.45,dObj),s:.5,sx:.23});
  K.light(new THREE.Color(th.acc),1.3,16,7,3,zc-.3); K.light(new THREE.Color(th.acc),1.0,14,-.5,4,zc-.3); K.light(new THREE.Color(th.acc),1.0,14,14.5,4,zc-.3);
  K.light(0xffe2c0,.9,13,7,8.6,zc-.4); K.light(0xffffff,.7,3.2,7,5.2,zf+2.3);
  K.amb(new THREE.Color(th.acc),.12);
  atmos(r);
  return r;
}

export { buildRoom };
