/* The seam between the engine and a world. A world calls defineWorld() once with everything the engine
   needs to know about it: the track, the floors, what is clickable, its lights and its own sound.
   The engine only ever reads that through this object, so it never imports a world file. */

const world={};
function defineWorld(w){ Object.assign(world,w); }

export { world, defineWorld };
