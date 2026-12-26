/* The next version of the Demon Digital world: the ride's own rooms, words, basement and sound, inside the new building.
   Everything here is new and stands beside the published ride. Nothing in engine/ or worlds/ is changed. */
import { defineWorld } from '../../engine/world.js';
import { scene, camera, reduce } from '../../engine/core.js';
import { B } from '../../engine/helpers.js';
import { makeTag, win } from '../../engine/tags.js';
import { blackEl } from '../../engine/hud.js';
import { hoverFloor, hoverKind, openModal } from '../../engine/picking.js';
import { cur, trans, enterFloor } from '../../engine/visit.js';
import { WORLD } from '../../worlds/demon-digital/world.js';
import { F0, TOTAL, FZ, FLOOR_Z, SPACE, MY } from '../../worlds/demon-digital/plan.js';
import { mediaURL } from '../../worlds/demon-digital/pieces.js';
import { M, P } from '../../worlds/demon-digital/materials.js';
import { PAUSES, CUES, UNDER, SHOTS, RAIL, INTRO_FADE, rest } from '../../worlds/demon-digital/track.js';
import { getRoom } from '../../worlds/demon-digital/floors/index.js';
import { load, hour, drawMirror, S, clamp, smooth, ramp } from './shell.js';
import { roomsTick } from './rooms-in-windows.js';

await load();
/* the basement comes from the ride as it is. Its file also brings the blockout building, which is taken straight back out */
const before = new Set(scene.children), { pick } = await import('../../worlds/demon-digital/building.js'); for (const o of [...scene.children]) if (!before.has(o)) scene.remove(o);
const above = new Set(scene.children), { B1, ZC, ZF, cover, lampLight, lamp } = await import('../../worlds/demon-digital/basement.js'); S.under = scene.children.filter(o => !above.has(o));   /* what lies below the street must not show in the wet road */
const { startCity, soundTick } = await import('../../worlds/demon-digital/outside.js');
const amb = new THREE.AmbientLight(0x3a3046, 0); scene.add(amb);

/* ---------- the track. Same frame numbers as the ride, so its pauses, sounds and cues still line up. One heading all the way down: no turn, descend and push in ---------- */
const K = (head, frame, look, back, z, lens, settle) => ({ frame, camera: [look[0] + head[0] * back, look[1] + head[1] * back, z], look, lens, settle: !!settle, pace: 1 });
const AIR = [.57, -.82], FACE = [.24, -.97];   /* AIR: the opening, toward the sunset. FACE: nearly square to the front, a sliver of the side street face on the right */
const keys = [
  K(AIR, 75, [6, 2, 35], 62, 48, 24, true),               /* in the air, the sunset across the sky, the whole roof and sign */
  K(FACE, 92, [8, 1, 31.5], 30, 32.5, 28),                /* coming in on the top floor */
  K(FACE, 120, [8.3, 0, 31], 17.5, 31, 30),               /* the whole front face in view: the Penthouse */
  K(FACE, 205, [8.3, 0, 15.3], 17.5, 15.3, 30),           /* down past floors 7 to 3 */
  K(FACE, 250, [8.3, 0, FLOOR_Z[2]], 17.5, FLOOR_Z[2], 30, true), K(FACE, 264, [8.3, 0, FLOOR_Z[2]], 17.5, FLOOR_Z[2], 30, true),   /* the Gallery */
  K(FACE, 323, [8, .6, 2.7], 11.5, 1.7, 28, true), K(FACE, 333, [8, .6, 2.7], 11.5, 1.7, 28, true),   /* landing on the street for a beat: pressed in on the bodega, looking in through its windows */
  ...WORLD.track.keys.filter(k => k.frame >= 345)   /* the manhole and the basement, as in the ride */
];
let camZ = keys[0].camera[2]; const FIT = 9.6, FIT_STREET = 7.4;   /* half the width, in metres, that must fit across the screen on the way down */
const passing = (fl, f) => f < CUES.floors.from || f > CUES.floors.to ? 0 : clamp(1 - Math.abs(camZ - FLOOR_Z[fl]) / CUES.floors.reach, 0, 1);
function frameShot(f, v, { asp, vf, hAct }) {
  camZ = v[2];
  if (f < 345) { const tall = clamp((1.25 - asp) / .8, 0, 1), w = smooth(ramp(f, 80, 112)) * (1 - smooth(ramp(f, 334, 344))), fit = FIT + (FIT_STREET - FIT) * smooth(ramp(f, 268, 318));
    /* on the way down every screen shape keeps the whole front face in view: narrow screens stand further back */
    const d = Math.hypot(v[0] - v[3], v[1] - v[4]), k = 1 + .08 * tall * (1 - w) + w * Math.max(0, (fit / Math.tan(hAct / 2)) / d - 1); for (let i = 0; i < 3; i++) v[i] = v[3 + i] + (v[i] - v[3 + i]) * k; }
  const wc = smooth(ramp(f, ...CUES.basementFills));
  if (f >= UNDER) { const y90 = (MY - 5.5) - 5.25 / (.9 * Math.tan(hAct / 2)), yFit = (MY - 5.5) - Math.min(5.25 / Math.tan(hAct / 2), 2.9 / Math.tan(vf / 2)); v[1] = y90 + wc * (yFit - y90); }
}
const DAY = [[75, 1], [120, .85], [205, .45], [250, .28], [323, .1], [345, .07]], dayAt = f => { let i = 0; while (i < DAY.length - 2 && f > DAY[i + 1][0]) i++; const [a, x] = DAY[i], [b, y] = DAY[i + 1]; return x + (y - x) * ramp(f, a, b); };

/* ---------- labels pinned to the floors and the basement ---------- */
const TAGS = [], props = WORLD.signals.basement, door = WORLD.signals.sideDoor;
[8, 7, 6, 5, 4, 3].forEach(fl => TAGS.push({ el: makeTag(SPACE[fl].label, SPACE[fl].name), pos: B(1.2, -.4, FLOOR_Z[fl] + 1.3), op: f => passing(fl, f) }));
{ const [pa, ph] = PAUSES.gallery; TAGS.push({ el: makeTag(SPACE[2].label, SPACE[2].name), pos: B(1.2, -.4, FLOOR_Z[2] + 2), op: f => win(f, pa + 1, ph - 1) }); }
TAGS.push({ el: makeTag(SPACE[1].label, SPACE[1].name, '', 'neon'), pos: B(9.1, -1.7, 6.4), op: f => win(f, ...CUES.streetTag) });
const AT = { connections: B(10.6, B1 - .4, ZC - .25), making: B(3.6, MY + 2.6, ZF + 3.8), links: B(10.9, MY - .7, ZF + 3.45), thanks: B(6.0, B1 - .2, ZF + .95), stairs: B(10.4, B1 - 1.6, ZF + .35) };
for (const id in AT) { const w = props[id]; TAGS.push({ el: makeTag(w.label, w.title), pos: AT[id], op: f => win(f, CUES.basementTags[id], 9999, 4, 0) }); }

/* ---------- what changes with the frame ---------- */
function effects(f, secs) {
  const under = ramp(f, ...CUES.underground), inside = !!cur && trans >= .5; hour(dayAt(f) * (1 - under), inside || under > .5); amb.intensity = .5 * under;
  cover.position.x = 7 + 1.75 * smooth(ramp(f, ...CUES.manholeOpens));
  const [la, lb] = CUES.lamp, on = smooth(ramp(f, la, lb)), flick = (f > la && f < lb) ? (Math.sin(f * 17.3) > -.25 ? 1 : .15) : 1; lampLight.intensity = 2.8 * on * flick; M.bulb.emissiveIntensity = 3 * on * flick;
  lamp.rotation.z = reduce ? 0 : Math.sin(secs * 1.1) * .035; lamp.rotation.x = reduce ? 0 : Math.sin(secs * .8 + 1) * .02; for (const key in P) P[key].emissiveIntensity = hoverKind === key ? .9 : 0;
  blackEl.style.opacity = (smooth(ramp(f, ...CUES.dip.dark)) * (1 - smooth(ramp(f, ...CUES.dip.light)))).toFixed(3);
  if (!inside && under < .5) { const [pa, ph] = PAUSES.gallery, g = CUES.galleryGlow, r = rest(f);
    roomsTick(performance.now(), fl => Math.max(hoverFloor === fl ? 1 : 0, fl === 2 ? smooth(ramp(f, pa - g, pa)) * (1 - smooth(ramp(f, ph, ph + g))) : fl === 1 ? r : smooth(passing(fl, f)))); drawMirror(); }
}
const lightsInside = () => { S.sun.intensity = 0; }, lightsOutside = () => {};

/* ---------- hover labels and clicks ---------- */
function labelOf(d) { if (d.kind === 'floor') return [SPACE[d.floor].label, SPACE[d.floor].name]; if (d.kind === 'disp' || d.kind === 'speaker' || d.kind === 'basket') return [d.k, d.v]; const w = props[d.kind]; return w && [w.label, w.title]; }
const copyOf = d => { const w = props[d.kind]; return w && [w.label, w.title, w.meta, w.text]; }, below = pick.filter(m => props[m.userData.kind]), reachable = () => camera.position.y < 0 ? below : S.picks;
function onPick(d, point) { if (d.kind === 'floor') enterFloor(d.floor, point); else openModal(d); }

defineWorld({
  F0, TOTAL, FZ, LINK_DEMO: WORLD.world.standInLink, scrollPerFrame: WORLD.track.scrollPerFrame,
  text: { ...WORLD.world, scrollHint: WORLD.signals.scrollHint, insideHint: WORLD.signals.insideHint },
  mixer: WORLD.sound.mixer, putting: Object.fromEntries(Object.entries(WORLD.sound.putting).map(([k, v]) => [k, mediaURL(v)])),
  keys, frameShot, SHOTS, RAIL, INTRO_FADE, TAGS, sky: S.sky, skyTick: () => {}, effects, lightsInside, lightsOutside,
  reachable, floorWins: S.floorWins, getRoom, labelOf, copyOf, onPick, startCity, soundTick
});
