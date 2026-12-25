/* Hover labels, info card text, and what a click on the outside of the building does. */
import { enterFloor } from '../../engine/visit.js';
import { openModal } from '../../engine/picking.js';
import { FLOOR_NAME } from './plan.js';

const LABEL={ bodega:['Street level','Demon Bodega'], 'gallery-door':['Side door','Gallery'], connections:['Plumbing','Connections'], making:['Boiler','Making of'], links:['Fuse box','Links'], thanks:['Gauges','Thanks'], stairs:['Stairs','Further down'] };
function labelOf(d){ if(d.kind==='floor') return d.floor===2?['Floor 02','The Gallery']:FLOOR_NAME[d.floor]?['Floor 0'+d.floor,FLOOR_NAME[d.floor]]:['Floor 0'+d.floor,'Project '+(d.floor-2)]; if(d.kind==='disp'||d.kind==='speaker'||d.kind==='basket') return [d.k,d.v]; return LABEL[d.kind]; }
const COPY={
  floor:fl=> fl===2
    ? ['Floor 02','The Gallery','Your own work, hung on the walls','This floor is the gallery.']
    : [`Floor 0${fl}`,`Project ${fl-2}`,'One theme or project per floor',`This row is reserved for one large theme or project.`],
  bodega:()=>['Street level','Demon Bodega','Merch · cafe · records','A store that seems to have it all, in a beatnik cafe atmosphere.'],
  'gallery-door':()=>['Side door','The Gallery','Upstairs to floor 02','A side entrance up to the second-floor gallery. Placeholder for now.'],
  connections:()=>['Plumbing','Connections','Socials · contact · collaborators','The pipes run everywhere for a reason. This becomes the connections hub: social channels, contact, and the people you work with.'],
  making:()=>['Boiler','Making of','Process · behind the scenes','The machine that keeps the building running. Process videos, sketches, and how the work gets made.'],
  links:()=>['Fuse box','Links','Shops · partners · elsewhere','Every circuit goes somewhere. Outbound links to stores, partners, and other sites.'],
  thanks:()=>['Gauges','Thanks','Credits · supporters','The readings that matter. Credits and thanks to the people who keep the lights on.'],
  stairs:()=>['Stairs','Further down','Not built yet','The stairs keep going. Room for a deeper level later.']
};
const copyOf=d=>d.kind==='floor' ? COPY.floor(d.floor) : COPY[d.kind]&&COPY[d.kind]();
function onPick(d,point){
  if(d.kind==='floor') enterFloor(d.floor,point);          /* project floors, the penthouse, the gallery windows */
  else if(d.kind==='gallery-door') enterFloor(2,point);     /* side door leads up into the gallery */
  else if(d.kind==='bodega') enterFloor(1,point);           /* storefront glass or the corner door */
  else openModal(d);
}

export { labelOf, copyOf, onPick };
