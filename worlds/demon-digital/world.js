/* The Demon Digital building: gathers its parts and hands them to the engine. */
import { defineWorld } from '../../engine/world.js';
import { F0, TOTAL, FZ, LINK_DEMO } from './plan.js';
import { sky, skyTick } from './sky.js';
import './materials.js';
import './neighborhood.js';
import { pick, floorWins } from './building.js';
import './basement.js';
import { keys, frameShot, SHOTS, RAIL, INTRO_FADE } from './track.js';
import { TAGS } from './tags.js';
import { effects, lightsInside, lightsOutside } from './effects.js';
import { getRoom } from './floors/index.js';
import { startCity, soundTick } from './outside.js';
import { labelOf, copyOf, onPick } from './labels.js';

defineWorld({
  F0, TOTAL, FZ, LINK_DEMO,
  /* track */ keys, frameShot, SHOTS, RAIL, INTRO_FADE, TAGS,
  /* look */ sky, skyTick, effects, lightsInside, lightsOutside,
  /* spaces */ pick, floorWins, getRoom, labelOf, copyOf, onPick,
  /* outside sound */ startCity, soundTick
});
