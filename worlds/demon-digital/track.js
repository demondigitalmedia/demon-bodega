/* The ride: camera keys, pauses, shot names, and how each shot fits the screen. */
import { clamp, smooth, ramp } from '../../engine/helpers.js';
import { FLOOR_Z, MY } from './plan.js';

/* ---------- camera keys: [frame, camera, target, lens, stop] ---------- */
const BX=4.6, BD=23;
const PAUSES={};
const keys=[
  [75,[19.14,-18.35,40.75],[-4.86,13.5,43.89],28,1],   /* open: mostly sky, the rooftop sign sitting on the lower-right third */
  [92,[BX,-BD,36.5],[BX,0,36.5],35,0]      /* swings square to the facade and flows straight into the descent */
];
/* one smooth descent past the project floors: eases out of 75, steady through the middle, eases into the gallery */
keys.push([120,[BX,-BD,29.15],[BX,0,29.15],35,0],[205,[BX,-BD,15.25],[BX,0,15.25],35,0],
  [250,[BX,-BD,FLOOR_Z[2]],[BX,0,FLOOR_Z[2]],35,1],[264,[BX,-BD,FLOOR_Z[2]],[BX,0,FLOOR_Z[2]],35,1]);
PAUSES[2]=[250,264];
let camZb=36.5;   /* current camera height, used to light each floor as it slides past */
const passing=(fl,f)=> f<92||f>252 ? 0 : clamp(1-Math.abs(camZb-FLOOR_Z[fl])/2.0,0,1);
keys.push(
  [323,[7,MY+1.5,1.7],[7.2,0,5.4],28,1],    /* street-level rest */
  [333,[7,MY+1.5,1.7],[7.2,0,5.4],28,1],
  [345,[7,MY-1.5,1.65],[7.2,0,4.6],28,0],   /* reversing over the manhole */
  [358,[7,MY-9.5,1.6],[7.2,0,3.2],28,0],    /* backed off, cover sliding open; turns straight into the push */
  [372,[7,MY-4.5,1.8],[7,MY,0.2],30,0],     /* push back toward the hole */
  [383,[7,MY-1.9,1.5],[7,MY,-0.4],40,1],
  [384,[7,MY-19.5,-0.3],[7,MY,-0.3],35,1],  /* under a quick dip: cut to the section; the ceiling is already at the bottom edge */
  [396,[7,MY-19.5,-5.8],[7,MY,-5.8],35,0],  /* the room scrolls up into the centre of frame */
  [412,[7,MY-15.7,-5.8],[7,MY,-5.8],35,1]   /* push in until the room fills the frame */
);
const HALF_W=11.85;
/* called by the engine for every frame of the track. v = [camera x,y,z, target x,y,z, lens]; change it in place */
function frameShot(f,v,{asp,vf,hAct}){
  const w=smooth(ramp(f,75,92))*(1-smooth(ramp(f,264,280)));
  /* upright screens frame the whole frontage; wide screens ride closer so each floor runs nearly edge to edge */
  const lt=smooth(ramp(asp,0.9,1.4));
  /* wide screens: both sides of the building in frame, with extra room on the brick tower side */
  if(w>0){ const half=HALF_W+(12.0-HALF_W)*lt; const D=half/Math.tan(hAct/2); v[1]*=1+w*(D/BD-1);
    const dx=w*lt*(4.2-BX); v[0]+=dx; v[3]+=dx; }
  /* cutaway: the room (10.5 m by 5.8 m including walls, floor and ceiling) fills the screen on any shape */
  const wc=smooth(ramp(f,396,412));
  if(f>=383.5){ const y90=(MY-5.5)-5.25/(0.9*Math.tan(hAct/2));   /* rising out of the dark at 90% of the screen width */
    const yFit=(MY-5.5)-Math.min(5.25/Math.tan(hAct/2), 2.9/Math.tan(vf/2)); v[1]=y90+wc*(yFit-y90); }
  camZb=v[2];
}
const rest=f=>smooth(ramp(f,310,323))*(1-smooth(ramp(f,333,343)));
const SHOTS=[[75,'Sky and sign'],[92,'Past the project floors'],[244,'Gallery floor'],[266,'Down to the street'],[312,'Street level'],[334,'Back across the street'],[362,'Manhole'],[384,'Cutaway'],[394,'The basement']];
const RAIL=[[75,'Roof'],[98,'Projects'],[250,'Gallery'],[323,'Street'],[362,'Manhole'],[394,'Basement']];
const INTRO_FADE=[77,87];   /* frames over which "Scroll to descend" fades away */

export { passing, PAUSES, rest, keys, frameShot, SHOTS, RAIL, INTRO_FADE };
