/* The Demon Digital building: gathers its parts and hands them to the engine. The words, timing and media are in world.js. */
/* Nothing in here needs editing to fill the world. */
import { defineWorld } from '../../engine/world.js';
import { WORLD } from './world.js';
import { F0, TOTAL, FZ } from './plan.js';
import { mediaURL } from './pieces.js';
import { sky, skyTick } from './sky.js';
import './materials.js';
import './neighborhood.js';
import { floorWins } from './building.js';
import './basement.js';
import { keys, frameShot, SHOTS, RAIL, INTRO_FADE } from './track.js';
import { TAGS } from './tags.js';
import { effects, lightsInside, lightsOutside } from './effects.js';
import { getRoom } from './floors/index.js';
import { startCity, soundTick } from './outside.js';
import { labelOf, copyOf, reachable, onPick } from './labels.js';

defineWorld({
  F0, TOTAL, FZ, LINK_DEMO:WORLD.world.standInLink, scrollPerFrame:WORLD.track.scrollPerFrame,
  text:{...WORLD.world, scrollHint:WORLD.signals.scrollHint, insideHint:WORLD.signals.insideHint},
  mixer:WORLD.sound.mixer, putting:Object.fromEntries(Object.entries(WORLD.sound.putting).map(([k,v])=>[k,mediaURL(v)])),
  /* track */ keys, frameShot, SHOTS, RAIL, INTRO_FADE, TAGS,
  /* look */ sky, skyTick, effects, lightsInside, lightsOutside,
  /* spaces */ reachable, floorWins, getRoom, labelOf, copyOf, onPick,
  /* outside sound */ startCity, soundTick
});
