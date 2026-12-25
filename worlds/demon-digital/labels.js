/* Hover labels, info card text, and what a click on the outside of the building does. */
import { enterFloor } from '../../engine/visit.js';
import { openModal } from '../../engine/picking.js';
import { camera } from '../../engine/core.js';
import { SPACE } from './plan.js';
import { pick } from './building.js';
import './basement.js';   /* adds its pieces to pick */
import { WORLD } from './world.js';

const door=WORLD.signals.sideDoor, props=WORLD.signals.basement;
function labelOf(d){
  if(d.kind==='floor') return [SPACE[d.floor].label,SPACE[d.floor].name];
  if(d.kind==='disp'||d.kind==='speaker'||d.kind==='basket') return [d.k,d.v];
  if(d.kind==='bodega') return [SPACE[1].label,SPACE[1].name];
  if(d.kind==='gallery-door') return [door.label,door.title];
  const w=props[d.kind]; return w&&[w.label,w.title];
}
/* the card a basement prop opens: small line, title, tags, text */
const copyOf=d=>{ const w=props[d.kind]; return w&&[w.label,w.title,w.meta,w.text]; };
/* what can be hovered and clicked from where the camera is: under the street, only the basement */
const below=pick.filter(m=>props[m.userData.kind]);
const reachable=()=>camera.position.y<0?below:pick;
function onPick(d,point){
  if(d.kind==='floor') enterFloor(d.floor,point);          /* any row of windows */
  else if(d.kind==='gallery-door') enterFloor(2,point);     /* side door leads up into the gallery */
  else if(d.kind==='bodega') enterFloor(1,point);           /* storefront glass or the corner door */
  else openModal(d);
}

export { labelOf, copyOf, reachable, onPick };
