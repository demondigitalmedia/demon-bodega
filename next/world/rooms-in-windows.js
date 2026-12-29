/* Looking into the real rooms. Each floor's own room (the ride's, built by its usual builder) is drawn from exactly where you are standing,
   through the opening of its windows, so you can lean and see round things. The floor you are on is redrawn as you move.
   The others keep their last picture, bent to fit the new view, and are refreshed in turn. No rooms are drawn while you are inside one. */
import { scene, renderer, camera } from '../../engine/core.js';
import { DISPLAY, ctex } from '../../engine/helpers.js';
import { cur } from '../../engine/visit.js';
import { getRoom } from '../../worlds/demon-digital/floors/index.js';
import { FZ, SPACE, FLOOR_TH } from './plan.js';
import { S, B, glows } from './shell.js';

const touch = matchMedia('(pointer: coarse)').matches, X0 = .3, X1 = 13.7, MID = 7.5, WARM = '#ffb15c';
const fill = new THREE.AmbientLight(0xffffff, .62), spill = []; fill.visible = false; scene.add(fill);   /* fill: shop window light, on only while a room is being drawn into its windows */

/* the two street floors have narrow panes, so their box is tall and hangs close behind the glass of one of them */
function blade(r) {
  const fl = r.fl, words = SPACE[fl].name.toUpperCase().split(' '), acc = (FLOOR_TH[fl] || {}).acc || WARM, w = 1.36, h = .98, x = fl === 1 ? 7.45 : 6, y = r.bounds.y0 + (fl === 1 ? 1 : 1.2), z = fl === 1 ? r.zc - 1.5 : r.zf + 4.1, dark = new THREE.MeshBasicMaterial({ color: 0x08070a }), K = r.K;
  const c = ctex(1024, 738, (g, W, H) => { g.fillStyle = acc; g.fillRect(0, 0, W, H); const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, 'rgba(0,0,0,.22)'); l.addColorStop(.5, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.fillStyle = '#0b090d'; g.fillRect(0, 0, W, 246); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 190px ${DISPLAY}`; g.fillStyle = acc; g.fillText('FLOOR 0' + fl, W / 2, 134); g.fillStyle = '#0b090d'; words.forEach((t, i) => { let p = 236; g.font = `800 ${p}px ${DISPLAY}`; while (g.measureText(t).width > W - 90) g.font = `800 ${p -= 6}px ${DISPLAY}`; g.fillText(t, W / 2, 374 + i * 232); }); });
  K.box(x - w / 2 - .04, x + w / 2 + .04, y, y + .12, z - h / 2 - .04, z + h / 2 + .04, dark); K.plane(w, h, new THREE.MeshBasicMaterial({ map: c.t }), x, y - .01, z, 0); for (const k of [-.36, .36]) K.box(x + w * k - .012, x + w * k + .012, y + .05, y + .074, z + h / 2, r.zc, dark);
}
/* the lit reminder: a light box hung inside every floor, with its number and its topic */
function lightBox(r) {
  if (r.fl < 3) return blade(r);
  const fl = r.fl, acc = (FLOOR_TH[fl] || {}).acc || WARM, name = SPACE[fl].name.toUpperCase(), h = .66;
  const c = ctex(2048, 192, (g, w, H) => { g.fillStyle = acc; g.fillRect(0, 0, w, H); const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, 'rgba(0,0,0,.28)'); l.addColorStop(.5, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = l; g.fillRect(0, 0, w, H);
    g.fillStyle = '#0b090d'; g.fillRect(0, 0, 300, H); g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `800 168px ${DISPLAY}`; g.fillStyle = acc; g.fillText('0' + fl, 150, H * .55); g.fillStyle = '#0b090d'; g.textAlign = 'left'; let px = 160; g.font = `800 ${px}px ${DISPLAY}`; while (g.measureText(name).width > w - 420) g.font = `800 ${px -= 6}px ${DISPLAY}`; g.fillText(name, 350, H * .55); r.signW = Math.min(1, (420 + g.measureText(name).width) / w); });
  c.t.repeat.x = r.signW; const w = h * 2048 / 192 * r.signW, bd = r.bounds, y = bd.backY - .95, z = fl === 1 ? r.zc - .5 : r.zf + (fl === 2 ? 4.75 : 3.36), x = fl === 1 ? 7.6 : 7, dark = new THREE.MeshBasicMaterial({ color: 0x08070a }), K = r.K;
  K.box(x - w / 2 - .05, x + w / 2 + .05, y, y + .14, z - h / 2 - .05, z + h / 2 + .05, dark); K.plane(w, h, new THREE.MeshBasicMaterial({ map: c.t }), x, y - .01, z, 0); for (const k of [-.4, .4]) K.box(x + w * k - .012, x + w * k + .012, y + .06, y + .084, z + h / 2, r.zc, dark);
}
function roomFor(fl) { const r = getRoom(fl); if (!r.lit) { r.lit = true; lightBox(r); } return r; }

const VERT = 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
const FRAG = `uniform sampler2D map; uniform mat4 vp; uniform float gain, mid; varying vec3 w;
void main(){ vec3 d=w-cameraPosition; vec3 q=cameraPosition+d*((mid-cameraPosition.z)/min(-.001,d.z)); vec4 p=vp*vec4(q,1.); vec2 u=p.xy/p.w*.5+.5, e=smoothstep(vec2(-.02),vec2(.01),u)*smoothstep(vec2(1.02),vec2(.99),u); u=clamp(u,.002,.998);
  vec3 c=pow(texture2D(map,u).rgb,vec3(2.2))*gain*(.12+.88*e.x*e.y); c=mix(c,1.-exp(-c*1.25),smoothstep(.35,1.,max(c.r,max(c.g,c.b)))); gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}`;
const show = {}, order = [8, 7, 6, 5, 4, 3, 2, 1]; let queue = order.slice(), last = 0, turn = 0, before = 0, slow = 16;
const eye = new THREE.PerspectiveCamera(), Target = renderer.capabilities.isWebGL2 && !touch ? THREE.WebGLMultisampleRenderTarget : THREE.WebGLRenderTarget;
function make(fl) {
  const r = roomFor(fl), z0 = FZ[fl][0] + .16, z1 = FZ[fl][1] - .16, y = fl === 1 ? .78 : .33, [xa, xb] = fl === 1 ? [2.7, 12.7] : [X0, X1], w = touch ? 1024 : 2048, rt = new Target(w, Math.round(w * (z1 - z0) / (X1 - X0)), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rt.texture.encoding = THREE.sRGBEncoding;
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture }, vp: { value: new THREE.Matrix4() }, gain: { value: 1.5 }, mid: { value: -MID } }, vertexShader: VERT, fragmentShader: FRAG });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, z1 - z0), mat); m.position.copy(B((xa + xb) / 2, y, (z0 + z1) / 2)); m.renderOrder = 1; scene.add(m); (S.floorWins[fl] = S.floorWins[fl] || []).push(m);
  const col = new THREE.Color((FLOOR_TH[fl] || {}).acc || WARM), zm = (z0 + z1) / 2; for (const x of [2.8, 7, 11.2]) spill.push([x, -.25, zm, 8.5, [col.r, col.g, col.b], .035]); if (fl === 1) scene.add(glows(spill));
  return show[fl] = { r, rt, mat, fl, z0, z1, y, zm };
}
function shoot(s, dt) {
  const r = s.r, c = camera.position, cy = -c.z, dp = s.y - cy; if (dp < .3) return;
  if (dt) { r.anim.forEach(a => a.step(dt)); r.spin.forEach(o => { o.m.rotation.y += dt * o.s; if (o.sx) o.m.rotation.x += dt * o.sx; }); const secs = performance.now() / 1000; r.tickers.forEach(f => f(secs, dt)); }
  /* an eye at the camera, looking square at the wall, whose frame is exactly the window opening and which only sees past the room's own front wall */
  const n = r.bounds.y0 + .05 - cy, k = n / dp; eye.position.copy(c); eye.updateMatrixWorld(); eye.projectionMatrix.makePerspective((X0 - c.x) * k, (X1 - c.x) * k, (s.z1 - c.y) * k, (s.z0 - c.y) * k, n, n + 45); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  s.mat.uniforms.vp.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
  const vis = scene.children.filter(o => o.visible && o !== r.g); vis.forEach(o => o.visible = false); r.g.visible = fill.visible = true; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(s.rt); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(null); renderer.shadowMap.enabled = sm; r.g.visible = fill.visible = false; vis.forEach(o => o.visible = true);
}
/* called every frame from outside a room, once the camera is in place. at: the height being looked at. glow(fl): 0 to 1, how strongly that floor is lit up */
function roomsTick(now, at, glow) {
  if (cur || camera.position.y < 0) return; turn++;
  if (queue.length && now - last > 140) { last = now; const s = make(queue.shift()); shoot(s, .05); }
  slow += (Math.min(100, now - before) - slow) * .05; before = now; const weak = touch || slow > 26;   /* a machine that struggles redraws the rooms less often */
  const list = Object.values(show).sort((a, b) => Math.abs(a.zm - at) - Math.abs(b.zm - at)); if (!list.length) return; const best = list[0];
  if (!weak || turn % 2) shoot(best, weak ? .033 : .016); if (list[1] && (weak ? turn % 4 === 0 : Math.abs(list[1].zm - at) < 5.2)) shoot(list[1], .016);
  const every = weak ? 10 : 4; if (turn % every === 0) { const near = list.filter(s => s !== best && Math.abs(s.zm - at) < 8), o = turn % (every * 3) ? near[(turn / every | 0) % (near.length || 1)] : list[(turn / every / 3 | 0) % list.length]; if (o && o !== best) shoot(o, .06); }
  for (const s of list) s.mat.uniforms.gain.value = 1.6 + .9 * glow(s.fl);
}
/* for the run through behind the front door */
const roomsLeft = () => queue.length, buildNext = () => { last = performance.now(); shoot(make(queue.shift()), .05); };
export { roomsTick, roomFor, show, roomsLeft, buildNext };
