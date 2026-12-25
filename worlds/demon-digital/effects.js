/* What changes with the frame: window glow, the manhole cover, day to basement light, the dip to black. */
import { reduce } from '../../engine/core.js';
import { smooth, ramp } from '../../engine/helpers.js';
import { blackEl } from '../../engine/hud.js';
import { hoverFloor, hoverKind } from '../../engine/picking.js';
import { hemi, sun, fill, amb } from './sky.js';
import { M, P } from './materials.js';
import { floorMat, nookLight, bodegaLight } from './building.js';
import { cover, lampLight, lamp } from './basement.js';
import { rest, PAUSES, passing, CUES } from './track.js';

function effects(f, secs){
  const r=rest(f);
  for(let fl=2;fl<=8;fl++){
    let p;
    if(fl===2){ const [pa,ph]=PAUSES.gallery, g=CUES.galleryGlow; p=smooth(ramp(f,pa-g,pa))*(1-smooth(ramp(f,ph,ph+g))); }
    else p=smooth(passing(fl,f));
    floorMat[fl].emissiveIntensity = 1 + 1.9*p + (fl===2?1.3*r:0) + (hoverFloor===fl?1.4:0);
  }
  M.bodega.emissiveIntensity = 1.5 + (hoverKind==='bodega'?1.2:0) + 0.7*r;
  M.door.emissiveIntensity = 1.6 + (hoverKind==='gallery-door'?1.4:0);
  cover.position.x = 7 + 1.75*smooth(ramp(f,...CUES.manholeOpens));
  const under = ramp(f,...CUES.underground);   /* switches under the dip */
  hemi.intensity=.6*(1-under); sun.intensity=1.35*(1-under); fill.intensity=.35*(1-under); amb.intensity=.5*under;
  /* the hanging light stutters on as the room settles into frame */
  const [la,lb]=CUES.lamp, on=smooth(ramp(f,la,lb)); const flick=(f>la&&f<lb)?(Math.sin(f*17.3)>-.25?1:.15):1;
  lampLight.intensity=2.8*on*flick; M.bulb.emissiveIntensity=3*on*flick;
  lamp.rotation.z = reduce?0:Math.sin(secs*1.1)*0.035; lamp.rotation.x = reduce?0:Math.sin(secs*0.8+1)*0.02;
  for(const key in P){ P[key].emissiveIntensity = hoverKind===key ? 0.9 : 0; }
  const dip = smooth(ramp(f,...CUES.dip.dark))*(1-smooth(ramp(f,...CUES.dip.light)));
  blackEl.style.opacity = dip.toFixed(3);
}
/* the outdoor lights go dark while you are inside a floor, which lights itself */
function lightsInside(){
  hemi.intensity=0; sun.intensity=0; fill.intensity=0; amb.intensity=0; nookLight.intensity=0; bodegaLight.intensity=0;
}
function lightsOutside(){ nookLight.intensity=1.6; bodegaLight.intensity=1.1; }

export { effects, lightsInside, lightsOutside };
