/* The labels pinned to each floor and basement prop. */
import { B } from '../../engine/helpers.js';
import { makeTag, win } from '../../engine/tags.js';
import { FLOOR_NAME, FLOOR_Z, MY } from './plan.js';
import { B1, ZC, ZF } from './basement.js';
import { passing, PAUSES } from './track.js';

const TAGS=[];
[8,7,6,5,4,3].forEach(fl=>{ TAGS.push({el:makeTag('Floor 0'+fl,FLOOR_NAME[fl]||'Project '+(fl-2)), pos:B(-1,-0.6,FLOOR_Z[fl]), op:f=>passing(fl,f)}); });
{ const [pa,ph]=PAUSES[2]; TAGS.push({el:makeTag('Floor 02','The Gallery'), pos:B(-1,-0.6,FLOOR_Z[2]), op:f=>win(f,pa+1,ph-1)}); }
TAGS.push({el:makeTag('Street level','Demon Bodega','Merch · cafe · records','neon'), pos:B(9.1,-1.7,6.4), op:f=>win(f,315,336)});
TAGS.push({el:makeTag('Plumbing','Connections'), pos:B(10.6,B1-.4,ZC-.25), op:f=>win(f,400,999,4,0)});
TAGS.push({el:makeTag('Boiler','Making of'), pos:B(3.6,MY+2.6,ZF+3.8), op:f=>win(f,402,999,4,0)});
TAGS.push({el:makeTag('Fuse box','Links'), pos:B(10.9,MY-0.7,ZF+3.45), op:f=>win(f,404,999,4,0)});
TAGS.push({el:makeTag('Gauges','Thanks'), pos:B(6.0,B1-.2,ZF+.95), op:f=>win(f,406,999,4,0)});
TAGS.push({el:makeTag('Stairs','Further down'), pos:B(10.4,B1-1.6,ZF+.35), op:f=>win(f,408,999,4,0)});

export { TAGS };
