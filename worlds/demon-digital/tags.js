/* The labels pinned to each floor and basement prop. */
import { B } from '../../engine/helpers.js';
import { makeTag, win } from '../../engine/tags.js';
import { SPACE, FLOOR_Z, MY } from './plan.js';
import { WORLD } from './world.js';
import { B1, ZC, ZF } from './basement.js';
import { passing, PAUSES, CUES } from './track.js';

const TAGS=[];
[8,7,6,5,4,3].forEach(fl=>{ TAGS.push({el:makeTag(SPACE[fl].label,SPACE[fl].name), pos:B(-1,-0.6,FLOOR_Z[fl]), op:f=>passing(fl,f)}); });
{ const [pa,ph]=PAUSES.gallery; TAGS.push({el:makeTag(SPACE[2].label,SPACE[2].name), pos:B(-1,-0.6,FLOOR_Z[2]), op:f=>win(f,pa+1,ph-1)}); }
TAGS.push({el:makeTag(SPACE[1].label,SPACE[1].name,'','neon'), pos:B(9.1,-1.7,6.4), op:f=>win(f,...CUES.streetTag)});
/* the basement machinery */
const AT={connections:B(10.6,B1-.4,ZC-.25), making:B(3.6,MY+2.6,ZF+3.8), links:B(10.9,MY-0.7,ZF+3.45), thanks:B(6.0,B1-.2,ZF+.95), stairs:B(10.4,B1-1.6,ZF+.35)};
for(const id in AT){ const w=WORLD.signals.basement[id]; TAGS.push({el:makeTag(w.label,w.title), pos:AT[id], op:f=>win(f,CUES.basementTags[id],9999,4,0)}); }

export { TAGS };
