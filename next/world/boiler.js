/* The boiler room: what makes the whole building run. One boiler, a pipe to every floor (click one and you ride up to it),
   the furnace door (contact), valve wheels (links) and brass plates (credits). The shaft, the manhole and the bare room are the ride's own.
   This file is public: contact details stay stand-ins until Damion gives the real ones. */
import { scene } from '../../engine/core.js';
import { B, std, ctex, DISPLAY } from '../../engine/helpers.js';
import { WORLD } from '../../worlds/demon-digital/world.js';
import { SPACE, FLOOR_TH, MY } from './plan.js';
import { clamp, smooth, ramp } from './shell.js';

const props = WORLD.signals.basement, STAND_IN = WORLD.world.standInLink, WARM = '#ffb15c', X = 7, Y = MY + 2.9, MONO = '"IBM Plex Mono",monospace';
/* label, title, small line, text, link */
export const WORDS = {
  boiler: [props.making.label, props.making.title, props.making.meta, props.making.text],
  contact: ['Furnace door', 'Contact', 'Stand-in details', 'The fire is always on. This is where you reach Demon Digital Media: a name, an email, a phone number and the hours.\n\nStand-ins for now. The real details go here.', STAND_IN],
  'valve-1': ['Valve', 'Work', 'Link · stand-in', 'Opens the full body of work.', STAND_IN], 'valve-2': ['Valve', 'Social', 'Link · stand-in', 'Opens the social channels.', STAND_IN], 'valve-3': ['Valve', 'Shop', 'Link · stand-in', 'Opens the store.', STAND_IN],
  credits: ['Brass plates', 'Credits', 'Who and what built this', 'Concept, direction, design: Demon Digital Media\nMusic and sound: Demon Digital Media\nBuilding, light and textures: made in Blender and Python\nReal time 3D: three.js\nLettering: Big Shoulders Display, IBM Plex Mono']
};
export function buildBoiler(B1, ZF, ZC, BX0 = 2, BX1 = 12) {
  const g = new THREE.Group(), picks = [], spin = {}, tick = []; scene.add(g);
  const iron = std('#23282b', { r: .5, m: .65 }), dark = std('#0e0f11', { r: .6, m: .5 }), copper = std('#b0602f', { r: .32, m: .85 }), brass = std('#c79a45', { r: .3, m: .9 }), red = std('#a01420', { r: .4, m: .3 }), rivet = std('#4a5256', { r: .4, m: .7 });
  const add = (geo, m, x, y, z, d, rx = 0, rz = 0, p = g) => { const o = new THREE.Mesh(geo, m); o.position.copy(B(x, y, z)); o.rotation.x = rx; o.rotation.z = rz; if (d) { o.userData = d; picks.push(o); } p.add(o); return o; };
  const cyl = (r0, r1, h, x, y, z, m, d, rx, rz, n = 28) => add(new THREE.CylinderGeometry(r1, r0, h, n), m, x, y, z, d, rx, rz), box = (w, dp, h, x, y, z, m, d) => add(new THREE.BoxGeometry(w, h, dp), m, x, y, z, d), H = Math.PI / 2;
  const plate = (w, h, px, draw, x, y, z, d) => { const c = ctex(px, Math.round(px * h / w), draw); const o = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: c.t, transparent: true }), x, y, z, d); return o; };
  /* the boiler: a fat riveted drum with a domed head */
  const dB = { kind: 'boiler' }, R = 1.35, z0 = ZF + .35, z1 = ZF + 3.15;
  cyl(R + .12, R + .12, .35, X, Y, ZF + .175, dark, dB); cyl(R, R, z1 - z0, X, Y, (z0 + z1) / 2, iron, dB, 0, 0, 40); add(new THREE.SphereGeometry(R, 40, 14, 0, Math.PI * 2, 0, H), iron, X, Y, z1, dB).scale.y = .55;
  for (const z of [z0 + .12, ZF + 1.75, z1 - .05]) { cyl(R + .05, R + .05, .13, X, Y, z, dark, dB, 0, 0, 40); }
  { const n = 72, m = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 6, 5), rivet, n), M = new THREE.Matrix4(); let i = 0; for (const z of [z0 + .12, ZF + 1.75, z1 - .05]) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, p = B(X + Math.cos(a) * (R + .06), Y + Math.sin(a) * (R + .06), z); m.setMatrixAt(i++, M.makeTranslation(p.x, p.y, p.z)); } g.add(m); }
  /* the furnace door: fire behind it, and it swings open when you come near */
  const yf = Y - R - .02, dC = { kind: 'contact' }, fireC = ctex(256, 192), fire = add(new THREE.PlaneGeometry(1.12, .84), new THREE.MeshBasicMaterial({ map: fireC.t }), X, yf - .06, ZF + 1.02, dC); box(1.42, .16, 1.14, X, yf + .04, ZF + 1.02, dark, dC);
  const hinge = new THREE.Group(); hinge.position.copy(B(X - .6, yf - .1, ZF + 1.02)); g.add(hinge); { const add2 = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.userData = dC; picks.push(o); hinge.add(o); return o; };
    add2(new THREE.BoxGeometry(1.2, .92, .09), iron, .6, 0, 0); for (let i = 0; i < 5; i++) add2(new THREE.BoxGeometry(.07, .34, .02), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), .36 + i * .12, -.12, .05); add2(new THREE.CylinderGeometry(.035, .035, .3, 8), brass, 1.05, 0, .12);
    const t = ctex(512, 128, (c, w, h) => { c.fillStyle = '#ffb15c'; c.font = `800 112px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CONTACT', w / 2, h * .55); }); add2(new THREE.PlaneGeometry(.92, .23), new THREE.MeshBasicMaterial({ map: t.t, transparent: true }), .6, .25, .05); }
  const glow = new THREE.PointLight(0xff7a2c, 0, 11, 1.4); glow.position.copy(B(X, yf - 1.1, ZF + 1.1)); g.add(glow);
  /* the big gauge: pressure */
  const zg = ZF + 2.42; cyl(.42, .42, .14, X, yf - .02, zg, brass, dB, H); plate(.72, .72, 256, (c, w) => { c.fillStyle = '#f1e6cc'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); c.strokeStyle = '#1a1512'; c.lineWidth = 4; for (let i = 0; i <= 10; i++) { const a = 2.36 + i * .471; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 100, w / 2 + Math.sin(a) * 100); c.lineTo(w / 2 + Math.cos(a) * 118, w / 2 + Math.sin(a) * 118); c.stroke(); } c.strokeStyle = '#c8061e'; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, w / 2, 108, .3, .78); c.stroke(); c.fillStyle = '#1a1512'; c.textAlign = 'center'; c.font = `800 34px ${DISPLAY}`; c.fillText('PRESSURE', w / 2, w * .78); }, X, yf - .1, zg, dB);
  const hand = new THREE.Group(); hand.position.copy(B(X, yf - .12, zg)); g.add(hand); { const o = new THREE.Mesh(new THREE.BoxGeometry(.03, .3, .01), new THREE.MeshBasicMaterial({ color: 0xc8061e })); o.position.y = .12; hand.add(o); }
  /* the main and its eight risers. Light climbs each one to its floor */
  const yb = B1 - .55, zh = ZF + 4.05, dots = []; cyl(.3, .3, zh - z1 - .3, X, Y, (zh + z1 + .6) / 2, copper, dB); cyl(.2, .2, yb - Y, X, (Y + yb) / 2, zh, copper, dB, H); cyl(.2, .2, 9.1, X, yb, zh, copper, dB, 0, H);
  for (let i = 0; i < 8; i++) { const fl = i + 1, x = 2.95 + i * 1.157, acc = (FLOOR_TH[fl] || {}).acc || WARM, d = { kind: 'riser', floor: fl }, zt = zh + (i % 2 ? .95 : .48), col = new THREE.Color(acc);
    cyl(.095, .095, ZC - zh, x, yb, (ZC + zh) / 2, copper, d, 0, 0, 14); cyl(.17, .17, .1, x, yb, zh + .22, brass, d, 0, 0, 16); box(1.06, .06, .42, x, yb - .2, zt, dark, d);
    plate(1.0, .36, 400, (c, w, h) => { c.fillStyle = acc; c.fillRect(0, 0, w, h); c.fillStyle = '#0b090d'; c.fillRect(0, 0, 104, h); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = acc; c.font = `800 104px ${DISPLAY}`; c.fillText(fl, 52, h * .55); c.fillStyle = '#0b090d'; let p = 74; const t = SPACE[fl].name.toUpperCase(); c.font = `800 ${p}px ${DISPLAY}`; while (c.measureText(t).width > w - 124) c.font = `800 ${p -= 3}px ${DISPLAY}`; c.fillText(t, 104 + (w - 104) / 2, h * .55); }, x, yb - .24, zt, d);
    for (let k = 0; k < 2; k++) { const o = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 8), new THREE.MeshBasicMaterial({ color: col })); g.add(o); dots.push({ o, x, k: k / 2 + i * .13 }); } }
  /* left: three valve wheels on their own pipe */
  const yl = B1 - 2.4; cyl(.12, .12, 2.9, BX0 + 1.45, yl + .35, ZF + 1.55, copper, null, 0, H); cyl(.12, .12, 1.5, BX0 + .1, yl + .35, ZF + .8, copper); cyl(.12, .12, zh - ZF - 1.55, BX0 + 2.85, yl + .35, (zh + ZF + 1.55) / 2, copper);
  for (let i = 0; i < 3; i++) { const id = 'valve-' + (i + 1), d = { kind: id }, x = BX0 + .5 + i * .93, wheel = new THREE.Group(); wheel.position.copy(B(x, yl, ZF + 1.55)); g.add(wheel); const w = (geo, rz = 0, m = red) => { const o = new THREE.Mesh(geo, m); o.rotation.z = rz; o.userData = d; picks.push(o); wheel.add(o); return o; };
    w(new THREE.TorusGeometry(.33, .045, 10, 32)); for (let k = 0; k < 3; k++) w(new THREE.BoxGeometry(.64, .05, .05), k * Math.PI / 3); w(new THREE.CylinderGeometry(.09, .09, .16, 12), 0, brass).rotation.x = H; { const hit = w(new THREE.CircleGeometry(.4, 20)); hit.visible = false; } cyl(.05, .05, .36, x, yl + .2, ZF + 1.55, brass, null, H); spin[id] = { o: wheel, v: 0 };
    plate(.82, .27, 320, (c, W, h) => { c.fillStyle = '#c79a45'; c.fillRect(0, 0, W, h); c.strokeStyle = '#3a2a10'; c.lineWidth = 6; c.strokeRect(9, 9, W - 18, h - 18); c.fillStyle = '#1c1408'; c.font = `800 68px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(WORDS[id][1].toUpperCase(), W / 2, h * .55); }, x, yl - .06, ZF + .92, d); }
  /* right: the credits, stamped in brass */
  const dK = { kind: 'credits' }, xr = BX1 - 1.42; box(2.5, .08, 1.7, xr, B1 - 1.62, ZF + 2.0, dark, dK); box(.08, .08, 1.3, xr - 1, B1 - 1.6, ZF + .6, dark); box(.08, .08, 1.3, xr + 1, B1 - 1.6, ZF + .6, dark);
  plate(2.36, 1.56, 1024, (c, w, h) => { const l = c.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#8d6a2a'); l.addColorStop(.45, '#e2bd6c'); l.addColorStop(1, '#8a6526'); c.fillStyle = l; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a10'; c.lineWidth = 6; c.strokeRect(18, 18, w - 36, h - 36); c.fillStyle = '#1c1408'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `800 118px ${DISPLAY}`; c.fillText('BUILT BY', 56, 112); c.font = `800 72px ${DISPLAY}`; c.fillText('DEMON DIGITAL MEDIA', 56, 220); c.font = `500 37px ${MONO}`; ['Concept, direction, design', 'Music and sound', 'Blender · Python · three.js', 'Click for the full credits'].forEach((t, i) => c.fillText(t, 58, 330 + i * 78)); for (const [x, y] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } }, xr, B1 - 1.68, ZF + 2.0, dK);
  let door = 0, lastFire = 0; const F = fireC.x, seeds = [...Array(34)].map((_, i) => ({ x: Math.random() * 256, v: .5 + Math.random(), p: Math.random(), r: 14 + Math.random() * 26, i }));
  function step(secs, hot, on) {
    g.visible = on; if (!on) return; const flick = .82 + .12 * Math.sin(secs * 11.3) + .08 * Math.sin(secs * 23.7 + 1); door += ((hot === 'contact' ? 1 : .12) - door) * .09; hinge.rotation.y = -door * 1.9; glow.intensity = (1.1 + 1.6 * door) * flick; hand.rotation.z = -.9 + .16 * Math.sin(secs * 1.7) + .05 * Math.sin(secs * 9);
    if (secs - lastFire > .06) { lastFire = secs; F.globalCompositeOperation = 'source-over'; F.fillStyle = '#2a0600'; F.fillRect(0, 0, 256, 192); F.globalCompositeOperation = 'lighter'; for (const s of seeds) { const t = (secs * s.v * .9 + s.p) % 1, x = s.x + Math.sin(secs * 3 + s.i) * 10, y = 196 - t * 170, q = F.createRadialGradient(x, y, 0, x, y, s.r * (1.2 - t)); q.addColorStop(0, `rgba(255,${190 - 130 * t | 0},${70 - 60 * t | 0},${.75 * (1 - t)})`); q.addColorStop(1, 'rgba(255,40,0,0)'); F.fillStyle = q; F.fillRect(0, 0, 256, 192); } fireC.t.needsUpdate = true; }
    for (const p of dots) { const t = (secs * .22 + p.k) % 1; p.o.position.copy(B(p.x, yb - .12, zh + .28 + t * (ZC - zh - .35))); p.o.scale.setScalar(.5 + .7 * Math.sin(t * Math.PI)); }
    for (const id in spin) { const s = spin[id]; s.v = s.v * .95 + (hot === id ? .006 : 0); s.o.rotation.z += s.v; }
  }
  return { g, picks, step, turn: id => { if (spin[id]) spin[id].v = .32; } };
}
