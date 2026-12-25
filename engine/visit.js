/* Going into a floor, looking around in it, and coming back out to the same spot on the track. */
import { world } from './world.js';
import { camera, reduce, scene } from './core.js';
import { clamp, smooth, ramp, B } from './helpers.js';
import { lastT } from './track.js';
import { tip } from './hud.js';
import { ensureAudio, roomAudioStart, roomAudioStop } from './audio.js';
import { focus, endFocus, fActive, holdUntil, activeVids, stopVid, clearFocus } from './warp.js';
import { resetWheel } from './input.js';

/* enter / leave */
let cur=null, trans=0, dir=0, panU=0;
const setPan=v=>{ panU=v; };
const winPt=new THREE.Vector3();
const inHint=document.getElementById('inHint');
function showWins(fl,v){ (world.floorWins[fl]||[]).forEach(m=>m.visible=v); }
function roomHint(){
  inHint.querySelector('.t').innerHTML = '<b>'+cur.name+'</b> · tap anything to look closer · drag or swipe sideways to look around · scroll up or down to step out';
}
function enterFloor(fl,point){
  if(cur) return;
  cur=world.getRoom(fl); winPt.copy(point); trans=0; dir=1; panU=0; resetWheel();
  tip.hidden=true; if(ensureAudio()) roomAudioStart(cur); roomHint(); inHint.hidden=false;
}
/* every pull-back goes up one level: from a piece to its room, from the room to the street */
function leaveFloor(){
  if(!cur||dir!==0) return;
  if(focus){ endFocus(); return; }
  if(fActive||performance.now()<holdUntil) return;
  dir=-1; activeVids.slice().forEach(stopVid); cur.onLeave.forEach(f=>f()); roomAudioStop(1.1); inHint.hidden=true; tip.hidden=true;
}
function forceOutside(){ if(!cur) return; clearFocus(); activeVids.slice().forEach(stopVid); cur.onLeave.forEach(f=>f()); roomAudioStop(.3); cur.g.visible=false; showWins(cur.fl,true); cur=null; trans=0; dir=0; inHint.hidden=true; }
/* inside a room, side to side is one control from -1 to 1: the first part slides along the back wall,
   the rest turns you to face the side wall, so the full sweep is a 180 degree look around the room */
function insidePose(out){
  const asp=camera.aspect, portrait=asp<1;
  let vf;
  if(portrait) vf=62*Math.PI/180;
  else { const h=2*Math.atan(18/24); vf=Math.min(asp>=16/9?2*Math.atan(Math.tan(h/2)/(16/9)):2*Math.atan(Math.tan(h/2)/asp),Math.PI*.5); }
  const hf=2*Math.atan(Math.tan(vf/2)*asp), th=Math.tan(hf/2);
  const bd=cur.bounds, mid=(bd.x0+bd.x1)/2, halfW=(bd.x1-bd.x0)/2, depth=bd.backY-bd.y0;
  const sideD=(depth*.5)/th, backHalf=(bd.backY-bd.camY)*th;
  const Xr=clamp(Math.max(halfW-sideD,halfW-backHalf),0,halfW-1.0);
  panU=clamp(panU,-1,1); const a=Math.abs(panU), sg=Math.sign(panU);
  const slide=smooth(clamp(a/.55,0,1)), turn=smooth(ramp(a,.35,1));
  const turnY=bd.turnY??(bd.y0+depth*.5);
  const x=mid+sg*slide*Xr, y=bd.camY+turn*(turnY-bd.camY), yaw=sg*turn*Math.PI/2;
  const slope=(bd.look-bd.eye)/(bd.backY-bd.camY), L=6, z=cur.zf+bd.eye;
  out.p.copy(B(x,y,z)); out.t.copy(B(x+Math.sin(yaw)*L, y+Math.cos(yaw)*L, z+slope*L*(1-turn))); out.fov=vf*180/Math.PI;
}
const IN={p:new THREE.Vector3(),t:new THREE.Vector3(),fov:40}, tmpP=new THREE.Vector3(), tmpA=new THREE.Vector3(), tmpL=new THREE.Vector3(), lookV=new THREE.Vector3();
function blendCamera(){
  /* camera already holds the outside pose for the current frame */
  if(trans<.5){
    const s=smooth(trans/.5);
    tmpA.copy(winPt).add(new THREE.Vector3(0,0,2.2));
    tmpP.copy(camera.position).lerp(tmpA,s); tmpL.copy(lastT).lerp(winPt,s);
    camera.fov=camera.fov*(1-.3*s);
  } else {
    const s=smooth((trans-.5)/.5); insidePose(IN);
    const back=Math.min(.45,cur.bounds.camY-cur.bounds.y0-.15);
    tmpP.copy(IN.p).add(new THREE.Vector3(0,0,(1-s)*back)); tmpL.copy(IN.t);
    camera.fov=IN.fov*(1.3-.3*s);
  }
  camera.position.copy(tmpP); camera.updateProjectionMatrix(); camera.lookAt(tmpL); lookV.copy(tmpL);
}
/* the floor transition runs on time, not scroll */
function stepVisit(dt){
  if(cur){
    trans=clamp(trans+dir*dt/(reduce?.4:1.3),0,1);
    if(trans>=1&&dir>0) dir=0;
    if(trans<=0&&dir<0){ cur.g.visible=false; showWins(cur.fl,true); cur=null; dir=0; }
  }
}
/* the wide rooms are bigger than the building, so the outside world is hidden while you're in them */
let extHidden=false, extList=[];
function setExterior(show){
  if(show && extHidden){ extList.forEach(o=>o.visible=true); extList=[]; extHidden=false; }
  else if(!show && !extHidden){ extList=scene.children.filter(o=>o.visible && o!==world.sky && !(cur&&o===cur.g) && !o.isLight); extList.forEach(o=>o.visible=false); extHidden=true; }
}

export {
  cur, forceOutside, dir, IN, lookV, inHint, leaveFloor, setPan, panU, roomHint, stepVisit, blendCamera, trans,
  showWins, setExterior, enterFloor
};
