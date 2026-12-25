/* The building itself: facade, windows, bodega front, roof, sign, fire escape. */
import { scene } from '../../engine/core.js';
import { box, textPlane, DISPLAY, B, std, cyl } from '../../engine/helpers.js';
import { FZ, RT } from './plan.js';
import { WORLD } from './world.js';
import { M } from './materials.js';

/* ---------- building ---------- */
const SIGN=WORLD.signals.signs;
const pick=[];
const floorMat={};
/* ground floor with the front-right corner cut on a diagonal for the bodega's corner door */
{ const s=new THREE.Shape(); s.moveTo(2.6,0.6); s.lineTo(12.6,0.6); s.lineTo(14,2.0); s.lineTo(14,24); s.lineTo(2.6,24); s.lineTo(2.6,0.6);
  const g=new THREE.ExtrudeGeometry(s,{depth:FZ[1][1]-FZ[1][0],bevelEnabled:false}); g.rotateX(-Math.PI/2); g.translate(0,FZ[1][0],0);
  scene.add(new THREE.Mesh(g,M.store)); }
for(let f=2;f<=8;f++){ box(0,14,0,24,FZ[f][0],FZ[f][1], f===2?M.iron:M.brick); box(0,14.15,-0.15,24,FZ[f][0]-.15,FZ[f][0]+.15,M.stone); }
box(13.3,14.2,-0.2,0.7,5.15,33.45,M.stone); box(0,0.7,-0.2,0.5,5.15,33.45,M.stone); box(13.3,14.2,23.3,24,5.15,33.45,M.stone);
box(-4,0,-0.4,10,0.15,35.65,M.brick);

box(0,2.6,3.4,24,0.15,5.15,M.nook); box(0,2.6,0,3.4,4.6,5.15,M.nook);
pick.push(box(0.5,2.1,3.33,3.4,0.15,2.95,M.door,{kind:'gallery-door'}));
textPlane((g,w,h)=>{ g.fillStyle='#16101a'; g.fillRect(0,0,w,h); g.fillStyle='#f3e9da'; g.font=`500 ${h*.62}px ${DISPLAY}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(SIGN.sideDoor,w/2,h*.54); }, 1.6, .5, 320, 1.3, 3.29, 3.4);
const nookLight=new THREE.PointLight(0xff2850,1.6,9,1.5); nookLight.position.set(1.3,4.2,-2.2); scene.add(nookLight);

box(2.6,3.0,0,0.6,0.15,5.15,M.iron); box(13.65,14,-0.15,0.2,0.15,5.15,M.iron);   /* slim column holding the corner above the door */
[[3.2,5.6],[5.8,8.2],[8.4,10.8],[11,12.35]].forEach(([a,b])=>pick.push(box(a,b,0.55,0.6,0.55,3.75,M.bodega,{kind:'bodega'})));
for(let i=0;i<7;i++){ const y=2.3+i*3.05; pick.push(box(14,14.05,y,y+2.5,0.55,3.75,M.bodega,{kind:'bodega'})); }
/* corner door on the diagonal face */
{ const dg=new THREE.Group(); dg.position.copy(B(13.3,1.3,0.15)); dg.rotation.y=Math.PI/4; scene.add(dg);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(1.7,3.2,.06),M.iron); frame.position.set(0,1.6,.04); dg.add(frame);
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.5,.04),M.bodega); door.position.set(0,1.27,.09); door.userData={kind:'bodega'}; dg.add(door); pick.push(door);
  const transom=new THREE.Mesh(new THREE.BoxGeometry(1.3,.45,.04),M.bodega); transom.position.set(0,2.85,.09); transom.userData={kind:'bodega'}; dg.add(transom); pick.push(transom); }
box(2.6,15.6,-1.6,0.6,4.05,4.85,M.awning); box(14,15.6,0.6,23.5,4.05,4.85,M.awning);
textPlane((g,w,h)=>{ g.fillStyle='#0d0b0c'; g.fillRect(0,0,w,h); g.fillStyle='#ffd9a3'; g.textBaseline='middle';
  g.font=`800 ${h*.6}px ${DISPLAY}`; g.textAlign='left'; g.fillText(SIGN.awning.name,w*.04,h*.55);
  g.font=`500 ${h*.3}px ${DISPLAY}`; g.textAlign='right'; g.fillStyle='#c9b9a2'; g.fillText(SIGN.awning.lines,w*.97,h*.55);
}, 12.6, .7, 1600, 9.1, -1.62, 4.45);
const bodegaLight=new THREE.PointLight(0xff9040,1.1,14,1.5); bodegaLight.position.set(8,2.2,3.5); scene.add(bodegaLight);

for(let f=2;f<=8;f++){
  const mat=std('#1a0f06',{r:.1,e:'#ffa04d',ei:1}); floorMat[f]=mat;
  const lo = f===2?FZ[2][0]+.7 : f===8?FZ[8][0]+.7 : FZ[f][0]+.6;
  const hi = f===2?FZ[2][1]-.5 : f===8?FZ[8][1]-.6 : FZ[f][1]-.5;
  const data={kind:'floor',floor:f};
  for(let b=0;b<3;b++){ const x0=0.7+b*4.2;
    if(f===2){ pick.push(box(x0+.35,x0+1.95,-.06,-.01,lo,hi,mat,data)); pick.push(box(x0+2.25,x0+3.85,-.06,-.01,lo,hi,mat,data)); }
    else pick.push(box(x0+.4,x0+3.8,-.06,-.01,lo,hi,mat,data));
  }
  for(let b=0;b<8;b++){ const y0=0.7+b*2.825; pick.push(box(14.01,14.06,y0+.4,y0+2.4,lo,hi,mat,data)); }
}

const floorWins={};   /* window glass per floor, hidden while you're inside that floor */
pick.forEach(m=>{ const d=m.userData; if(d.kind==='floor') (floorWins[d.floor]=floorWins[d.floor]||[]).push(m); });
box(-0.3,14.5,-0.7,24,33.45,34.45,M.stone); box(-0.4,14.65,-0.85,24,34.45,RT,M.stone);
box(0.6,13.7,0.3,1.7,RT,RT+.5,M.wood); box(12.3,13.7,1.7,23,RT,RT+.5,M.wood);
let k=0;
[1.5,4,6.5,9,11.5,13].forEach(x=>{ const d=2.6+(k%3)*.6; cyl(.9,0,d,8,x,1,RT+1.3+(k%3)*.3,M.plant); k++; });
[4,7.5,11,14.5,18,21.5].forEach(y=>{ const d=2.4+(k%3)*.7; cyl(.9,0,d,8,13,y,RT+1.2+(k%3)*.35,M.plant); k++; });
[[4,9],[6.6,9],[4,11.6],[6.6,11.6]].forEach(([x,y])=>box(x-.12,x+.12,y-.12,y+.12,RT,RT+3.2,M.iron));
cyl(1.9,1.9,3.4,16,5.3,10.3,RT+4.9,M.wood); cyl(2.1,0,1.4,16,5.3,10.3,RT+7.3,M.iron);

box(5.85,6.15,3.35,3.65,RT,RT+3,M.iron); box(11.85,12.15,3.35,3.65,RT,RT+3,M.iron);
box(4.6,13.4,3.4,3.6,RT+3,RT+7.2,M.panel);
textPlane((g,w,h)=>{ g.fillStyle='#3a0712'; g.fillRect(0,0,w,h); g.strokeStyle='#ffcf9a'; g.lineWidth=h*.03; g.strokeRect(h*.05,h*.05,w-h*.1,h-h*.1);
  g.fillStyle='#ffe7c4'; g.textAlign='center'; g.textBaseline='middle';
  g.font=`800 ${h*.56}px ${DISPLAY}`; g.fillText(SIGN.billboard.big,w/2,h*.43);
  g.font=`500 ${h*.17}px ${DISPLAY}`; g.fillText(SIGN.billboard.small,w/2,h*.8);
}, 8.6, 4.0, 1024, 9, 3.39, RT+5.1);

for(let f=2;f<=8;f++){ const z=FZ[f][0]+.1; box(-5.4,-4,1,7,z,z+.08,M.store); box(-5.45,-5.38,1,7,z+.08,z+1.1,M.store);
  if(f<8){ const rise=FZ[f+1][0]-FZ[f][0], run=rise*1.15, L=Math.hypot(rise,run);
    const s=new THREE.Mesh(new THREE.BoxGeometry(.8,.06,L),M.store); s.position.set(-4.8, z+rise/2, -(2+run/2)); s.rotation.x=Math.atan2(rise,run); scene.add(s); } }

export { pick, floorMat, nookLight, bodegaLight, floorWins };
