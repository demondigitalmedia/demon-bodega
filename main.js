/* Boots the site: fonts first (signs are painted with them), then the world, then the ride. */
try { await Promise.race([document.fonts.load('800 100px "Big Shoulders Display"'), new Promise(r=>setTimeout(r,1500))]); } catch(e){}
await import('./worlds/demon-digital/world.js');
const { start } = await import('./engine/loop.js');
start();
