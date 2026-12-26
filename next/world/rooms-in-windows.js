/* The windows show the real rooms. Each floor's own room (the ride's, built by its usual builder) is drawn to a picture from just inside the glass,
   and that picture stands a few metres behind the windows. The floor the camera is passing is redrawn as it goes, so its screens and lights move.
   Only one room is ever lit at a time, and none while you are inside one, so the cost stays small. */
import { scene, renderer, camera } from '../../engine/core.js';
import { cur } from '../../engine/visit.js';
import { getRoom } from '../../worlds/demon-digital/floors/index.js';
import { FZ, SPACE, FLOOR_TH } from '../../worlds/demon-digital/plan.js';
import { DISPLAY } from '../../engine/helpers.js';
import { S, B, glows } from './shell.js';

const W = 13.4, DEPTH = 3.2, OUT = 11, fill = new THREE.AmbientLight(0xffffff, .62), signs = [], spill = [];   /* fill: shop window light, on only while a room's picture is taken */
fill.visible = false; scene.add(fill);
/* a neon name in one window of each floor, in that floor's own colour */
function neon(fl, x, z, acc) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 128; const g = c.getContext('2d'), txt = SPACE[fl].name.toUpperCase(); g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 104; g.font = `800 ${px}px ${DISPLAY}`;
  while (g.measureText(txt).width > 700) { px -= 6; g.font = `800 ${px}px ${DISPLAY}`; } g.shadowColor = acc; g.shadowBlur = 26; g.fillStyle = acc; g.fillText(txt, 384, 68); g.fillText(txt, 384, 68); g.shadowBlur = 8; g.fillStyle = '#fff8f0'; g.fillText(txt, 384, 68);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1 / 6), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.position.copy(B(x, .34, z)); m.renderOrder = 2; scene.add(m); S.floorWins[fl].push(m); signs.push({ m, seed: fl * 1.7 }); return m;
}
const show = {}, order = [8, 7, 6, 5, 4, 3, 2, 1]; let queue = order.slice(), last = 0, turn = 0;
function make(fl) {
  const r = getRoom(fl), [z0, z1] = FZ[fl], h = z1 - z0 - .45, zm = (z0 + z1) / 2, bd = r.bounds, a = W / h, k = (OUT + DEPTH) / OUT;
  const rt = new THREE.WebGLRenderTarget(1024, Math.round(1024 / a), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rt.texture.encoding = THREE.sRGBEncoding; rt.texture.anisotropy = 4;
  /* the picture is taken from out in the street, where the ride's camera is, starting just inside the room's front wall */
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(h / 2 / OUT) * 180 / Math.PI, a, OUT + bd.camY - .2, OUT + 45); cam.position.copy(B(7, -OUT, zm)); cam.lookAt(B(7, 10, zm)); cam.updateMatrixWorld();
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -(z0 + .12)), new THREE.Plane(new THREE.Vector3(0, -1, 0), z1 - .12), new THREE.Plane(new THREE.Vector3(1, 0, 0), -.25), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 13.75)];
  const mat = new THREE.MeshBasicMaterial({ map: rt.texture, clippingPlanes: clip }), plane = new THREE.Mesh(new THREE.PlaneGeometry(W * k, h * k), mat); plane.position.copy(B(7, DEPTH, zm)); plane.renderOrder = 1; scene.add(plane); (S.floorWins[fl] = S.floorWins[fl] || []).push(plane);
  const acc = (FLOOR_TH[fl] || {}).acc || '#ffb15c', col = new THREE.Color(acc), DARK = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(.10) });
  if (fl > 1) neon(fl, [2.8, 7, 11.2][fl % 3], z1 - (fl === 2 ? 1.5 : fl === 1 ? 2.1 : 1.02), acc); for (const x of [2.8, 7, 11.2]) spill.push([x, -.25, zm, 8.5, [col.r, col.g, col.b], .045]);
  if (fl === 1) { scene.add(glows(spill)); }
  for (const [x, ry] of [[.25, Math.PI / 2], [13.75, -Math.PI / 2]]) { const wall = new THREE.Mesh(new THREE.PlaneGeometry(DEPTH, h), DARK); wall.position.copy(B(x, DEPTH / 2 + .15, zm)); wall.rotation.y = ry; scene.add(wall); S.floorWins[fl].push(wall); }   /* side walls, so a slanting look never runs off the picture */
  return show[fl] = { r, rt, cam, mat, fl, zm };
}
function shoot(s, dt) {
  const r = s.r; if (dt) { r.anim.forEach(a => a.step(dt)); r.spin.forEach(o => { o.m.rotation.y += dt * o.s; if (o.sx) o.m.rotation.x += dt * o.sx; }); const secs = performance.now() / 1000; r.tickers.forEach(f => f(secs, dt)); }
  const vis = scene.children.filter(o => o.visible && o !== r.g); vis.forEach(o => o.visible = false); r.g.visible = fill.visible = true; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(s.rt); renderer.clear(); renderer.render(scene, s.cam); renderer.setRenderTarget(null); renderer.shadowMap.enabled = sm; r.g.visible = fill.visible = false; vis.forEach(o => o.visible = true);
}
/* called every frame from outside a room. glow(fl): 0 to 1, how strongly that floor's windows are lit up (passing, or under the pointer) */
function roomsTick(now, glow) {
  if (cur || camera.position.y < 0) return;
  if (queue.length) { if (now - last > 180) { last = now; const s = make(queue.shift()); shoot(s, .05); shoot(s, .05); } }
  else if (now - last > 66) { const dt = Math.min(.2, (now - last) / 1000); last = now; const h = camera.position.y; let best = show[8];
    for (const f of order) if (Math.abs(show[f].zm - h) < Math.abs(best.zm - h)) best = show[f];
    shoot(best, dt); if (++turn % 6 === 0) { const o = show[order[(turn / 6) % 8 | 0]]; if (o !== best) shoot(o, .4); } }
  for (const f in show) show[f].mat.color.setScalar(1.55 + .85 * glow(+f));
  const t = now / 1000; for (const s of signs) s.m.material.opacity = Math.sin(t * 7 + s.seed * 9) > -.96 || Math.sin(t * 1.3 + s.seed) < .6 ? .95 + .05 * Math.sin(t * 40 + s.seed) : .35;   /* a tube that sputters now and then */
}
export { roomsTick, show };
