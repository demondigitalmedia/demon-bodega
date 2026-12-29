/* The next building's own numbers: taller floors and ceilings. next/index.html points every "plan.js" import here (its import map),
   so the ride's rooms are built to these heights without touching the published ride. Same exports as worlds/demon-digital/plan.js.
   The display wall (y = 0) faces north east: +y is south west, toward the river, the hills and the winter sunset. +x is north west. */
import { WORLD } from '../../worlds/demon-digital/world.js';
import { mediaURL } from '../../worlds/demon-digital/pieces.js';

const F0 = WORLD.track.keys[0].frame, TOTAL = WORLD.track.keys[WORLD.track.keys.length - 1].frame, MY = -21.5, RY_0 = .3, RY_1 = 10;
const FH = 4.6, FZ = { 1: [.15, 5.95], 2: [5.95, 12.35] }; for (let f = 3; f < 8; f++) FZ[f] = [12.35 + FH * (f - 3), 12.35 + FH * (f - 2)]; FZ[8] = [35.35, 41.35];
const RT = 42.55, WIN = { 1: [.6, 4.55], 2: [6.55, 11.63], 8: [35.95, 40.8] }; for (let f = 3; f < 8; f++) WIN[f] = [FZ[f][0] + .5, FZ[f][1] - .42];   /* WIN: sill and head of each floor's windows */
const FLOOR_Z = {}; for (let f = 1; f <= 8; f++) FLOOR_Z[f] = (WIN[f][0] + WIN[f][1]) / 2;
const SPACE = {}, FLOOR_TH = {};
for (const [id, sp] of Object.entries(WORLD.spaces)) if (sp.floor) { const bed = WORLD.sound.beds[id] || {}; SPACE[sp.floor] = { id, ...sp }; FLOOR_TH[sp.floor] = { acc: sp.accent, wall: sp.wall, flo: sp.flooring, ...bed.synth, bed: mediaURL(bed.file) }; }
export { MY, FZ, WIN, RT, FH, FLOOR_Z, SPACE, RY_0, RY_1, FLOOR_TH, F0, TOTAL };
