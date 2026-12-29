/* Peeping in. Mouse, pen or touch pad: the floor under the pointer swells to fill 95% of the screen, also while you scroll.
   Touch: tap once to bring the windows up to full width (upright screens: the one window you tapped, then swipe sideways for the next), tap again to go in, swipe up to back out.
   What the pointer is over is always worked out from the resting view, never from the swollen one, so the picture cannot flicker between two floors. */
import { camera, canvas, reduce } from '../../engine/core.js';
import { cur } from '../../engine/visit.js';
import { WIN, FZ, FLOOR_Z } from './plan.js';
import { S, clamp, smooth, ramp } from './shell.js';

const BAYS = fl => fl === 1 ? [[5.3, 2.3], [7.65, 2.3], [10, 2.3]] : [[2.8, 3.8], [7, 3.8], [11.2, 3.8]];
const zoom = { fl: 0, bay: 1, lock: false, k: 0, x: 7, z: 38, d: 9, on: false }, ptr = { x: 0, y: 0, over: false, type: 'mouse' };
const probe = new THREE.PerspectiveCamera(), ray = new THREE.Raycaster(), up = new THREE.Vector3(); let lastNow = 0, dirty = true, pan = 0;
const near = z => { let b = 8; for (let f = 1; f <= 8; f++) if (Math.abs(z - (FZ[f][0] + FZ[f][1]) / 2) - (FZ[f][1] - FZ[f][0]) / 2 < Math.abs(z - (FZ[b][0] + FZ[b][1]) / 2) - (FZ[b][1] - FZ[b][0]) / 2) b = f; return b; };
const upright = () => camera.aspect < 1, changed = () => dispatchEvent(new Event('levelchange'));

canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = 1 - (e.clientY - r.top) / r.height * 2; ptr.type = e.pointerType; ptr.over = e.pointerType !== 'touch'; });
canvas.addEventListener('pointerdown', e => { ptr.type = e.pointerType; }, true);
document.addEventListener('pointerleave', () => ptr.over = false); document.addEventListener('mouseout', e => { if (!e.relatedTarget) ptr.over = false; });

/* v: [camera x,y,z, look x,y,z, lens] for this frame, changed in place. up3: which way is up (the comic book tilt) */
function peep(f, v, { asp, vf, hAct }, up3) {
  const now = performance.now(), dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now; const live = f > 114 && f < 338; let want = 0;
  if (!cur) {
    zoom.on = false; canvas.classList.remove('peep');
    if (!live && zoom.lock) release();
    if (zoom.lock) want = 1;
    else if (live && ptr.over) {
      probe.fov = vf * 180 / Math.PI; probe.aspect = asp; probe.updateProjectionMatrix(); probe.position.set(v[0], v[2], -v[1]); probe.up.copy(up3); probe.lookAt(v[3], v[5], -v[4]); probe.updateMatrixWorld(); ray.setFromCamera(ptr, probe);
      const egg = S.eggs.length && ray.intersectObjects(S.eggs, true)[0], o = ray.ray.origin, d = ray.ray.direction, t = -o.z / d.z;   /* where the pointer meets the wall */
      if (!egg && t > 0) { const x = o.x + d.x * t, z = o.y + d.y * t; if (x > .85 && x < 13.15 && z > WIN[1][0] && z < WIN[8][1]) { want = 1; const fl = near(z); if (fl !== zoom.fl) { zoom.fl = fl; } zoom.on = true; canvas.classList.add('peep'); } }
    }
  } else want = zoom.lock || zoom.k > .5 ? 1 : 0;
  if (want) {
    const fl = zoom.fl, one = zoom.lock && upright(), [bx, bw] = one ? BAYS(fl)[zoom.bay] : [fl === 1 ? 7.65 : 7, fl === 1 ? 10.2 : 12.1], hw = bw / .95 / 2, hh = (WIN[fl][1] - WIN[fl][0]) * 1.1 / 2, d = Math.max(hw / Math.tan(hAct / 2), hh / Math.tan(vf / 2)), py = ptr.y * Math.tan(vf / 2) * d, lim = (WIN[fl][1] - WIN[fl][0]) * .44;
    const tz = FLOOR_Z[fl] - (zoom.lock || cur ? 0 : py - clamp(py, -lim, lim)), e = reduce || zoom.k < .02 ? 1 : 1 - Math.exp(-dt * 7); zoom.x += (bx - zoom.x) * e; zoom.z += (tz - zoom.z) * e; zoom.d += (d - zoom.d) * e;
  }
  zoom.k = reduce ? want : clamp(zoom.k + clamp((want - zoom.k) * dt * 6, -.06, .06) + Math.sign(want - zoom.k) * .002, 0, 1); if (Math.abs(zoom.k - want) < .004) zoom.k = want;
  const s = smooth(zoom.k); if (s > 0) { const to = [zoom.x, -zoom.d, zoom.z, zoom.x, 0, zoom.z]; for (let i = 0; i < 6; i++) v[i] += (to[i] - v[i]) * s; up3.lerp(up.set(0, 1, 0), s).normalize(); }
}
function lockTo(fl, point) { zoom.fl = fl; zoom.lock = true; if (upright()) { let b = 1; BAYS(fl).forEach(([x], i) => { if (Math.abs(x - point.x) < Math.abs(BAYS(fl)[b][0] - point.x)) b = i; }); zoom.bay = b; } canvas.style.touchAction = 'none'; changed(); }
function release() { if (!zoom.lock) return false; zoom.lock = false; canvas.style.touchAction = ''; changed(); return true; }
const step = n => { zoom.bay = clamp(zoom.bay + n, 0, 2); changed(); };

/* swipes: only while a window is held up close, or sideways across the boiler room on an upright screen */
let ts = null, below = () => false;
addEventListener('touchstart', e => { ts = !cur && e.touches.length === 1 && e.target === canvas ? { x: e.touches[0].clientX, y: e.touches[0].clientY, pan } : null; }, { passive: true });
addEventListener('touchmove', e => {
  if (cur) return; if (zoom.lock && e.cancelable) e.preventDefault(); if (!ts) return; const dx = e.touches[0].clientX - ts.x, dy = e.touches[0].clientY - ts.y;
  if (zoom.lock) { if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.2) { ts = null; release(); } else if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) { ts = null; if (upright()) step(dx < 0 ? 1 : -1); } }
  else if (below() && upright() && Math.abs(dx) > Math.abs(dy)) pan = clamp(ts.pan - dx * 6 / innerWidth, -2.7, 2.7);
}, { passive: false });
addEventListener('wheel', () => { if (!cur) release(); }, { passive: true });
addEventListener('keydown', e => { if (cur || !zoom.lock) return; if (e.key === 'Escape') release(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });
export { peep, zoom, ptr, lockTo, release, near };
export const basementPan = () => pan, whenBelow = f => { below = f; };
