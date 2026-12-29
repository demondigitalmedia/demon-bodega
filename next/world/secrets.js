/* Things outside the window frames. Nobody is told about them: that is the point. Each is a target with its own little act. */
import { scene, reduce } from '../../engine/core.js';
import { S, B } from './shell.js';
import { WIN } from './plan.js';

const INVADER = ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'], acts = [];
const flat = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), target = (w, h, x, y, z, fn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(0)); m.visible = false; m.position.copy(B(x, y, z)); m.userData = { kind: 'egg', fn }; scene.add(m); S.eggs.push(m); S.picks.push(m); return m; };

/* a black cat on the ledge of the fifth floor. It watches, it blinks, and it does not like being touched */
{ const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.2, 0); s.quadraticCurveTo(-.24, .3, -.05, .42); s.lineTo(-.06, .56); s.lineTo(.0, .5); s.lineTo(.08, .5); s.lineTo(.14, .57); s.lineTo(.15, .42); s.quadraticCurveTo(.18, .3, .1, .26); s.quadraticCurveTo(.2, .12, .16, 0); s.closePath();
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(s, 10), flat(0x050407))); const tail = new THREE.Mesh(new THREE.TorusGeometry(.13, .028, 6, 14, 3.4), flat(0x050407)); tail.position.set(-.24, -.04, .01); g.add(tail); const eyes = [.015, .09].map(x => { const e = new THREE.Mesh(new THREE.CircleGeometry(.018, 8), flat(0xd8ff5a)); e.position.set(x, .42, .02); g.add(e); return e; });
  const spots = [4.9, 9.1, .55, 13.4]; let at = 0, x = spots[0], hop = 0, from = x; const z = WIN[5][0] - .02; scene.add(g); g.scale.setScalar(1.35);
  const hit = target(.9, 1, x, -.32, z + .35, () => { from = x; at = (at + 1) % spots.length; hop = .001; });
  acts.push((t, dt) => { if (hop) { hop = Math.min(1, hop + dt * 1.1); x = from + (spots[at] - from) * hop; if (hop === 1) hop = 0; } const up = hop ? Math.abs(Math.sin(hop * Math.PI * 3)) * .35 : 0; g.position.copy(B(x, -.2, z + up)); g.scale.x = hop && spots[at] < from ? -1.35 : 1.35; hit.position.x = x; tail.rotation.z = Math.sin(t * 2.1) * .25; const open = t % 4.3 > .16 ? 1 : .1; eyes.forEach(e => e.scale.y = open); }); }

/* the invader painted on the brick tower wakes up, drops off the wall and marches across the front of the building */
{ const troop = new THREE.Group(), geo = new THREE.PlaneGeometry(.095, .095), n = INVADER.join('').split('#').length - 1, M = new THREE.Matrix4(), cols = [0xff2038, 0xffb15c, 0x2ef2c8, 0x7dfcff, 0xa07cff]; troop.visible = false; scene.add(troop);
  const each = cols.map((c, k) => { const m = new THREE.InstancedMesh(geo, flat(c), n); let i = 0; INVADER.forEach((row, j) => [...row].forEach((ch, a) => { if (ch === '#') m.setMatrixAt(i++, M.makeTranslation((a - 5) * .1, (4 - j) * .1, 0)); })); troop.add(m); return m; }); let t0 = -1;
  target(2.4, 3.8, -2, -.56, 28, () => { t0 = 0; });
  acts.push((t, dt) => { if (t0 < 0) return; t0 += dt; troop.visible = t0 < 16; if (t0 > 16) { t0 = -1; return; } const beat = Math.floor(t0 * 3) / 3; each.forEach((m, k) => { const q = beat - k * .5, run = 15.5, a = Math.max(0, q * 2.6), row = Math.floor(a / run), f = a % run, x = row % 2 ? 13.4 - f : -2 + f; m.position.copy(B(x, -.42, 27.6 - row * 2.3)); m.visible = q > 0; m.rotation.z = Math.floor(q * 3) % 2 ? .09 : -.09; }); }); }

let last = 0;
export function secretsTick(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; for (const a of acts) a(reduce ? .5 : now / 1000, dt); }
