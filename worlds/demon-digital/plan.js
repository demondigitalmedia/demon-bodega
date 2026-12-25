/* The numbers the building is laid out from. Floor heights live here; names, colours and frames come from the world file. */
import { WORLD } from './world.js';
import { mediaURL } from './pieces.js';

const F0=WORLD.track.keys[0].frame, TOTAL=WORLD.track.keys[WORLD.track.keys.length-1].frame;
const MY = -21.5;   /* manhole sits out in the street, just behind the street-level resting spot */
const FZ={1:[0.15,5.15],2:[5.15,10.65],3:[10.65,14.25],4:[14.25,17.85],5:[17.85,21.45],6:[21.45,25.05],7:[25.05,28.65],8:[28.65,33.45]};
const RT=34.65;
const FLOOR_Z={8:31.05,7:26.85,6:23.25,5:19.65,4:16.05,3:12.45,2:7.9};
/* each floor's space from the world file, and its colours and music in the shape the engine wants */
const SPACE={}, FLOOR_TH={};
for(const [id,sp] of Object.entries(WORLD.spaces)) if(sp.floor){ const bed=WORLD.sound.beds[id]||{};
  SPACE[sp.floor]={id,...sp}; FLOOR_TH[sp.floor]={acc:sp.accent,wall:sp.wall,flo:sp.flooring,...bed.synth,bed:mediaURL(bed.file)}; }
const RY_0=.3, RY_1=10;   /* standard room footprint behind the facade */

export { MY, FZ, RT, FLOOR_Z, SPACE, RY_0, RY_1, FLOOR_TH, F0, TOTAL };
