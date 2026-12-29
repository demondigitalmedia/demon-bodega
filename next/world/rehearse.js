/* The whole ride is run once behind the front door, so every room is built and every material and picture is already on the graphics card.
   Without this, that work lands on the first scroll and shows as a stutter. One step per frame, so the words on the door keep moving. */
import { world } from '../../engine/world.js';
import { scene, camera, renderer } from '../../engine/core.js';
import { applyCamera } from '../../engine/track.js';
import { roomsLeft, buildNext, show } from './rooms-in-windows.js';
const STOPS = [75, 82, 90, 98, 107, 116, 124, 138, 155, 172, 188, 205, 230, 257, 275, 288, 294, 300, 306, 314, 328, 336, 340, 344, 350, 362, 375, 384, 396, 412];
export async function rehearse(progress) {
  const all = roomsLeft() + STOPS.length + 1; let n = 0; const next = () => { progress(++n / all); return new Promise(requestAnimationFrame); };
  while (roomsLeft()) { applyCamera(75); buildNext(); await next(); }
  for (const f of STOPS) { applyCamera(f); world.effects(f, 0); renderer.render(scene, camera); await next(); }
  /* the passing car brings its own headlights, which makes every material be prepared again */
  const rooms = Object.values(show).map(s => s.r), lamps = g => { let y = false; g.traverse(o => { if (o.isLight) y = true; }); return y; };
  applyCamera(314); world.effects(314, 0); const car = scene.children.filter(o => o.isGroup && !o.visible && !rooms.some(r => r.g === o) && lamps(o)); for (const o of car) o.visible = true; world.effects(314, 0); renderer.render(scene, camera); for (const o of car) o.visible = false; await next();
  applyCamera(75); world.effects(75, 0); renderer.render(scene, camera); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));   /* wait until the card has really finished */
}
