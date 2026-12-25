/* How each shot fits the screen. The keys, pauses and timing are in the world file. */
import { clamp, smooth, ramp } from '../../engine/helpers.js';
import { WORLD } from './world.js';
import { FLOOR_Z, MY } from './plan.js';

const {keys,pauses:PAUSES,cues:CUES,shots:SHOTS,rail:RAIL}=WORLD.track, INTRO_FADE=CUES.introFade;
const BX=4.6, BD=23;   /* the descent's own line: metres right, metres back. frameShot adjusts from it */
let camZb=keys[0].camera[2];   /* current camera height, used to light each floor as it slides past */
const passing=(fl,f)=> f<CUES.floors.from||f>CUES.floors.to ? 0 : clamp(1-Math.abs(camZb-FLOOR_Z[fl])/CUES.floors.reach,0,1);
const HALF_W=11.85;
/* called by the engine for every frame of the track. v = [camera x,y,z, target x,y,z, lens]; change it in place */
function frameShot(f,v,{asp,vf,hAct}){
  const w=smooth(ramp(f,...CUES.facade.squares))*(1-smooth(ramp(f,...CUES.facade.releases)));
  /* upright screens frame the whole frontage; wide screens ride closer so each floor runs nearly edge to edge */
  const lt=smooth(ramp(asp,0.9,1.4));
  /* wide screens: both sides of the building in frame, with extra room on the brick tower side */
  if(w>0){ const half=HALF_W+(12.0-HALF_W)*lt; const D=half/Math.tan(hAct/2); v[1]*=1+w*(D/BD-1);
    const dx=w*lt*(4.2-BX); v[0]+=dx; v[3]+=dx; }
  /* cutaway: the room (10.5 m by 5.8 m including walls, floor and ceiling) fills the screen on any shape */
  const wc=smooth(ramp(f,...CUES.basementFills));
  if(f>=UNDER){ const y90=(MY-5.5)-5.25/(0.9*Math.tan(hAct/2));   /* rising out of the dark at 90% of the screen width */
    const yFit=(MY-5.5)-Math.min(5.25/Math.tan(hAct/2), 2.9/Math.tan(vf/2)); v[1]=y90+wc*(yFit-y90); }
  camZb=v[2];
}
const rest=f=>smooth(ramp(f,CUES.streetGlow.from,PAUSES.street[0]))*(1-smooth(ramp(f,PAUSES.street[1],CUES.streetGlow.gone)));
const UNDER=(CUES.underground[0]+CUES.underground[1])/2;   /* the moment the ride is below the street */

export { passing, PAUSES, CUES, UNDER, rest, keys, frameShot, SHOTS, RAIL, INTRO_FADE };
