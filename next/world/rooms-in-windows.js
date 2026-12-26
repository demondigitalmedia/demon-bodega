/* The windows show the real rooms. Each floor's own room (the ride's, built by its usual builder) is drawn to a picture from just inside the glass,
   and that picture stands a few metres behind the windows. The floor the camera is passing is redrawn as it goes, so its screens and lights move.
   Only one room is ever lit at a time, and none while you are inside one, so the cost stays small. */
import { scene, renderer, camera } from '../../engine/core.js';
import { cur } from '../../engine/visit.js';
import { getRoom } from '../../worlds/demon-digital/floors/index.js';
import { FZ } from '../../worlds/demon-digital/plan.js';
import { S, B } from './shell.js';

const DARK = new THREE.MeshBasicMaterial({ color: 0x0b0a10 }), W = 13.4, DEPTH = 4.5, OUT = 11, show = {}, order = [8, 7, 6, 5, 4, 3, 2, 1]; let queue = order.slice(), last = 0, turn = 0;
function make(fl) {
  const r = getRoom(fl), [z0, z1] = FZ[fl], h = z1 - z0 - .45, zm = (z0 + z1) / 2, bd = r.bounds, a = W / h, k = (OUT + DEPTH) / OUT;
  const rt = new THREE.WebGLRenderTarget(1024, Math.round(1024 / a), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rt.texture.encoding = THREE.sRGBEncoding; rt.texture.anisotropy = 4;
  /* the picture is taken from out in the street, where the ride's camera is, starting just inside the room's front wall */
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(h / 2 / OUT) * 180 / Math.PI, a, OUT + bd.camY - .2, OUT + 45); cam.position.copy(B(7, -OUT, zm)); cam.lookAt(B(7, 10, zm)); cam.updateMatrixWorld();
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -(z0 + .12)), new THREE.Plane(new THREE.Vector3(0, -1, 0), z1 - .12), new THREE.Plane(new THREE.Vector3(1, 0, 0), -.25), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 13.75)];
  const mat = new THREE.MeshBasicMaterial({ map: rt.texture, clippingPlanes: clip }), plane = new THREE.Mesh(new THREE.PlaneGeometry(W * k, h * k), mat); plane.position.copy(B(7, DEPTH, zm)); plane.renderOrder = 1; scene.add(plane); (S.floorWins[fl] = S.floorWins[fl] || []).push(plane);
  for (const [x, ry] of [[.25, Math.PI / 2], [13.75, -Math.PI / 2]]) { const wall = new THREE.Mesh(new THREE.PlaneGeometry(DEPTH, h), DARK); wall.position.copy(B(x, DEPTH / 2 + .15, zm)); wall.rotation.y = ry; scene.add(wall); S.floorWins[fl].push(wall); }   /* side walls, so a slanting look never runs off the picture */
  return show[fl] = { r, rt, cam, mat, fl, zm };
}
function shoot(s, dt) {
  const r = s.r; if (dt) { r.anim.forEach(a => a.step(dt)); r.spin.forEach(o => { o.m.rotation.y += dt * o.s; if (o.sx) o.m.rotation.x += dt * o.sx; }); const secs = performance.now() / 1000; r.tickers.forEach(f => f(secs, dt)); }
  const vis = scene.children.filter(o => o.visible && o !== r.g); vis.forEach(o => o.visible = false); r.g.visible = true; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(s.rt); renderer.clear(); renderer.render(scene, s.cam); renderer.setRenderTarget(null); renderer.shadowMap.enabled = sm; r.g.visible = false; vis.forEach(o => o.visible = true);
}
/* called every frame from outside a room. glow(fl): 0 to 1, how strongly that floor's windows are lit up (passing, or under the pointer) */
function roomsTick(now, glow) {
  if (cur || camera.position.y < 0) return;
  if (queue.length) { if (now - last > 180) { last = now; const s = make(queue.shift()); shoot(s, .05); shoot(s, .05); } }
  else if (now - last > 66) { const dt = Math.min(.2, (now - last) / 1000); last = now; const h = camera.position.y; let best = show[8];
    for (const f of order) if (Math.abs(show[f].zm - h) < Math.abs(best.zm - h)) best = show[f];
    shoot(best, dt); if (++turn % 6 === 0) { const o = show[order[(turn / 6) % 8 | 0]]; if (o !== best) shoot(o, .4); } }
  for (const f in show) show[f].mat.color.setScalar(1.7 + .9 * glow(+f));
}
export { roomsTick, show };
