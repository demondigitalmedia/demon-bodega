/* The next version of the Demon Digital world: the ride's own rooms, words and sound, inside the new building.
   Everything here is new and stands beside the published ride. Nothing in engine/ or worlds/ is changed. */
import { defineWorld } from '../../engine/world.js';
import { scene, camera, reduce } from '../../engine/core.js';
import { frameToY } from '../../engine/track.js';
import { blackEl } from '../../engine/hud.js';
import { hoverKind, openModal } from '../../engine/picking.js';
import { cur, trans, enterFloor } from '../../engine/visit.js';
import { WORLD } from '../../worlds/demon-digital/world.js';
import { F0, TOTAL, FZ, FLOOR_Z, SPACE, MY } from './plan.js';
import { mediaURL } from '../../worlds/demon-digital/pieces.js';
import { M } from '../../worlds/demon-digital/materials.js';
import { PAUSES, CUES, UNDER, SHOTS, RAIL, INTRO_FADE, rest, frameShot as rideShot } from '../../worlds/demon-digital/track.js';
import { load, hour, drawMirror, S, B, clamp, smooth, ramp } from './shell.js';
import { roomsTick, roomFor } from './rooms-in-windows.js';
import { peep, zoom, ptr, lockTo, basementPan, whenBelow } from './windows.js';
import { backTick } from './back.js';
import { keepQuiet } from './sound.js';
import { buildBoiler, WORDS } from './boiler.js';

await load();
/* the shaft and the bare basement come from the ride. Its file also brings the blockout building and the old basement pieces, which are taken straight back out */
const before = new Set(scene.children), { pick } = await import('../../worlds/demon-digital/building.js'); for (const o of [...scene.children]) if (!before.has(o)) scene.remove(o);
const above = new Set(scene.children), { B1, ZC, ZF, cover, lampLight, lamp } = await import('../../worlds/demon-digital/basement.js');
for (const o of [...scene.children]) if (!above.has(o) && o.userData && o.userData.kind && o.userData.kind !== 'stairs') scene.remove(o);
lamp.position.copy(B(7, MY - 1.2, ZC)); const boiler = buildBoiler(B1, ZF, ZC); S.under = scene.children.filter(o => !above.has(o));   /* what lies below the street must not show in the wet road */
const street = new Set(scene.children), { startCity, soundTick } = await import('../../worlds/demon-digital/outside.js'), { secretsTick } = await import('./secrets.js');
/* real brick on the boiler room walls: drawn here, no picture to load */
{ const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#3c3430'; g.fillRect(0, 0, 1024, 1024); const w = 1024 / 36, h = 1024 / 64; for (let j = 0; j < 64; j++) for (let i = -1; i < 37; i++) { const v = 150 + Math.random() * 95 | 0, s = Math.random() < .07 ? .55 : 1; g.fillStyle = `rgb(${v * s | 0},${v * s * .93 | 0},${v * s * .88 | 0})`; g.fillRect((i + (j % 2) / 2) * w + 1, j * h + 1, w - 2, h - 2); }
  const d = g.createLinearGradient(0, 0, 0, 1024); d.addColorStop(0, 'rgba(0,0,0,.55)'); d.addColorStop(.35, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = d; g.fillRect(0, 0, 1024, 1024); M.bbrick.map = new THREE.CanvasTexture(c); M.bbrick.map.encoding = THREE.sRGBEncoding; M.bbrick.map.anisotropy = 8; M.bbrick.needsUpdate = true; }
const amb = new THREE.AmbientLight(0x3a3046, 0); scene.add(amb);

/* ---------- the track. Same frame numbers as the ride, so its pauses, sounds and cues still line up.
   We open high on the left, looking down on the roof with the sun going down behind it, swing round to the display wall, push in and drop.
   The lens is wide and the camera leans, looks down, then looks up, floor by floor: drawn like comic panels. tilt is that lean, in degrees ---------- */
const K = (frame, head, look, back, z, lens, settle) => { const n = Math.hypot(...head); return { frame, camera: [look[0] + head[0] / n * back, look[1] + head[1] / n * back, z], look, lens, settle: !!settle, pace: 1 }; };
const Z = FLOOR_Z, zAt = f => Z[8] + (Z[3] - Z[8]) * (f - 124) / 81;
const keys = [
  K(75, [-.66, -.75], [6.5, 5, 41.5], 40, 53, 20, true),                 /* high on the left, looking down on the roof into the sunset */
  K(90, [-.34, -.94], [8, 3, 41], 32, 48, 19),                           /* round to the front, the sign coming into the open */
  K(107, [.5, -.87], [9.6, 3, 40], 31, 45, 20),                          /* and past it: DEMON across, DIGITAL falling down the dark side */
  K(124, [.16, -.98], [7, 0, Z[8]], 10.3, Z[8] + 3.4, 22),              /* the Penthouse, from a little above */
  K(150, [-.12, -.99], [7, 0, zAt(150)], 10.3, zAt(150) + 2.2, 22), K(178, [-.2, -.97], [7, 0, zAt(178)], 10.3, zAt(178) - .6, 22), K(205, [.05, -1], [7, 0, Z[3]], 10.3, Z[3] - 2.6, 22),
  K(250, [-.12, -.99], [7, 0, Z[2]], 10.3, Z[2] - .9, 22, true), K(264, [-.12, -.99], [7, 0, Z[2]], 10.3, Z[2] - .9, 22, true),   /* the Gallery */
  K(293, [.42, -.9], [10.5, 1, 19], 20, 1.15, 16),                      /* the splash page: on the wet road, looking up at all of it */
  K(323, [.24, -.97], [8, .6, 3], 11.5, 1.75, 26, true), K(333, [.24, -.97], [8, .6, 3], 11.5, 1.75, 26, true),   /* landing on the street for a beat, pressed in on the bodega */
  ...WORLD.track.keys.filter(k => k.frame >= 345)                        /* the manhole and the basement, as in the ride */
];
const TILT = [[75, -3], [90, 2], [107, 5], [124, -3.5], [150, 3], [178, -3], [205, 2.5], [250, 0], [264, 0], [293, 7], [316, 0]], WALL = 11.8 / .7 / 2, WALL_UP = 11.8 / .8 / 2, STREET = 6.6;
const along = (T, f) => { if (f <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (f < T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * smooth(ramp(f, T[i - 1][0], T[i][0])); return T[T.length - 1][1]; };
const tip = new THREE.Vector3(), q = new THREE.Quaternion(), dirV = new THREE.Vector3(); let lookZ = 40;
const passing = (fl, f) => f < CUES.floors.from || f > CUES.floors.to ? 0 : clamp(1 - Math.abs(lookZ - Z[fl]) / 2.8, 0, 1);
function frameShot(f, v, o) {
  const { asp, hAct } = o;
  if (f < 345) {
    /* on the way down the windows fill 70% of the width on any wide screen, 80% on an upright one. The street beat keeps the shop front whole */
    const w = smooth(ramp(f, 109, 124)) * (1 - smooth(ramp(f, 266, 284))), s = smooth(ramp(f, 300, 320)) * (1 - smooth(ramp(f, 334, 344))), d = Math.hypot(v[0] - v[3], v[1] - v[4]), upright = smooth(ramp(asp, 1.15, .85));
    const k = 1 + w * ((WALL + (WALL_UP - WALL) * upright) / Math.tan(hAct / 2) / d - 1) + s * Math.max(0, STREET / Math.tan(hAct / 2) / d - 1); for (const i of [0, 1]) v[i] = v[3 + i] + (v[i] - v[3 + i]) * k; if (w) v[2] = v[5] + (v[2] - v[5]) * (1 + w * (Math.min(k, 1.6) - 1));
  }
  lookZ = v[5]; dirV.set(v[3] - v[0], v[5] - v[2], v[1] - v[4]).normalize(); tip.set(0, 1, 0).applyQuaternion(q.setFromAxisAngle(dirV, (reduce ? 0 : along(TILT, f)) * Math.PI / 180));
  peep(f, v, o, tip); if (cur && trans > .45) tip.set(0, 1, 0); camera.up.copy(tip);
  if (f >= UNDER) { rideShot(f, v, o); const wc = smooth(ramp(f, ...CUES.basementFills)), narrow = smooth(ramp(asp, 1.15, .8)); if (narrow) { const near = (MY + 1.2) - 3 / Math.tan(hAct / 2); v[1] += (near - v[1]) * wc * narrow; v[0] += basementPan() * wc; v[3] += basementPan() * wc; } }
}
whenBelow(() => camera.position.y < 0);
const DAY = [[75, 1], [122, .82], [205, .4], [250, .26], [293, .14], [345, .07]], dayAt = f => along(DAY, f);

/* ---------- what changes with the frame ---------- */
const floorsLit = fl => fl === zoom.fl && zoom.k > 0 ? zoom.k : 0; let shellOn = true, hidden = [];
function effects(f, secs) {
  const under = ramp(f, ...CUES.underground), inside = !!cur && trans >= .5, now = performance.now(); hour(dayAt(f) * (1 - under), inside || under > .5); amb.intensity = .42 * under;
  cover.position.x = 7 + 1.75 * smooth(ramp(f, ...CUES.manholeOpens));
  const [la, lb] = CUES.lamp, on = smooth(ramp(f, la, lb)), flick = (f > la && f < lb) ? (Math.sin(f * 17.3) > -.25 ? 1 : .15) : 1; lampLight.intensity = 2.2 * on * flick; M.bulb.emissiveIntensity = 3 * on * flick;
  lamp.rotation.z = reduce ? 0 : Math.sin(secs * 1.1) * .035; lamp.rotation.x = reduce ? 0 : Math.sin(secs * .8 + 1) * .02; boiler.step(reduce ? 1 : secs, hoverKind, under > .5 && !cur);
  if (!cur && shellOn === under > .5) { shellOn = !shellOn; if (shellOn) hidden.forEach(o => o.visible = true); else { hidden = scene.children.filter(o => o.visible && !o.isLight && !S.under.includes(o)); hidden.forEach(o => o.visible = false); } }   /* nothing above the street is drawn while you are below it */
  blackEl.style.opacity = (smooth(ramp(f, ...CUES.dip.dark)) * (1 - smooth(ramp(f, ...CUES.dip.light)))).toFixed(3); backTick();
  if (!inside && under < .5) { secretsTick(now); const [pa, ph] = PAUSES.gallery, g = CUES.galleryGlow, r = rest(f);
    roomsTick(now, zoom.k > .4 ? Z[zoom.fl] : lookZ, fl => Math.max(floorsLit(fl), fl === 2 ? smooth(ramp(f, pa - g, pa)) * (1 - smooth(ramp(f, ph, ph + g))) : fl === 1 ? r : Math.max(smooth(passing(fl, f)), smooth(ramp(f, 268, 288))))); drawMirror(); }
}
/* off, not just dark: with the same lamps as when it is seen through its window, a room reuses what is already prepared, and stepping in does not pause */
const carParts = scene.children.filter(o => !street.has(o) && o.isGroup).flatMap(o => o.children), lampsOut = on => { if (S.sun.visible === on) return; S.sun.visible = on; for (const o of carParts) o.visible = on; };   /* the passing car too: its headlights would light the room */
const lightsInside = () => lampsOut(false), lightsOutside = () => lampsOut(true);

/* ---------- hover labels and clicks. Floors have no pop-up label: each one carries its own lit sign inside ---------- */
const RIDE_TO = { 8: 124, 7: 138, 6: 155, 5: 172, 4: 188, 3: 205, 2: 257, 1: 328 };
function labelOf(d) { if (d.kind === 'floor' || d.kind === 'egg') return null; if (d.kind === 'riser') return ['Ride up', SPACE[d.floor].name]; if (d.kind === 'disp' || d.kind === 'speaker' || d.kind === 'basket') return [d.k, d.v]; const w = copyOf(d); return w && [w[0], w[1]]; }
const stairs = WORLD.signals.basement.stairs, copyOf = d => d.kind === 'stairs' ? [stairs.label, stairs.title, stairs.meta, stairs.text] : WORDS[d.kind];
const below = [...pick.filter(m => m.userData.kind === 'stairs'), ...boiler.picks], reachable = () => camera.position.y < 0 ? below : S.picks, go = document.getElementById('mGo');
function onPick(d, point) {
  if (d.kind === 'egg') return d.fn();
  if (d.kind === 'riser') return scrollTo({ top: frameToY(RIDE_TO[d.floor]), behavior: reduce ? 'auto' : 'smooth' });
  if (d.kind === 'floor') { const held = zoom.k > .5 && zoom.fl, fl = held || d.floor; if (ptr.type !== 'mouse' && !held && !(ptr.type === 'pen' && ptr.over && zoom.on)) return lockTo(d.floor, point); return keepQuiet(() => enterFloor(fl, B(clamp(point.x, 1, 13), 0, Z[fl]))); }
  boiler.turn(d.kind); const w = copyOf(d); go.hidden = !(w && w[4]); if (w && w[4]) go.href = w[4]; openModal(d);
}

defineWorld({
  F0, TOTAL, FZ, LINK_DEMO: WORLD.world.standInLink, scrollPerFrame: WORLD.track.scrollPerFrame,
  text: { ...WORLD.world, subtitle: 'Real experiences in virtual spaces', scrollHint: WORLD.signals.scrollHint, insideHint: WORLD.signals.insideHint },
  mixer: WORLD.sound.mixer, putting: Object.fromEntries(Object.entries(WORLD.sound.putting).map(([k, v]) => [k, mediaURL(v)])),
  keys, frameShot, SHOTS: SHOTS.map(([f, n]) => [f, n === 'The basement' ? 'The boiler room' : n]), RAIL: RAIL.map(([f, n]) => n === 'Projects' ? [124, n] : n === 'Basement' ? [412, 'Boiler room'] : [f, n]), INTRO_FADE, TAGS: [], sky: S.sky, skyTick: () => {}, effects, lightsInside, lightsOutside,
  reachable, floorWins: S.floorWins, getRoom: roomFor, labelOf, copyOf, onPick, startCity, soundTick
});
