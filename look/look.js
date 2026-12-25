/* Look test: the rooftop from Blender, at sunset. Stands alone, shares nothing with the ride.
   Positions are Blender metres, Z up, like the ride. B() turns them into three.js space.
   The sky, neon and window light is baked into rooftop-light.jpg. Only the sun is live. Add ?stats to the address for numbers. */
const B = (x, y, z) => new THREE.Vector3(x, z, -y), $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const canvas = $('stage'), fail = m => { $('load').textContent = m; };

/* ---------- the camera move. az: degrees round the building (-90 = square to the street, 0 = side street). el: degrees up. dist and look in metres. light: brightness ---------- */
const SHOTS = [
  { at: 0,  az: 8,  el: 64, dist: 34, look: [6.5, 9, 35], light: 1.75 },       /* over the roof, looking down */
  { at: 8,  az: -22, el: 30, dist: 35, look: [7.5, 7.5, 36], light: 1.4 },     /* circling left, coming down to the roof */
  { at: 16, az: -52, el: 7,  dist: 36, look: [7.2, 4.5, 34.6], light: 1.15 }    /* the 3/4: windows on two sides */
];
const SWAY = { degrees: 5, seconds: 46 };

/* ---------- haze: far things take the colour of the sky behind them ---------- */
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif'; C.fog_fragment = '';
C.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vFogW; uniform float fogDensity; uniform vec3 fogColor;
vec3 haze(vec3 c){ vec3 d=vFogW-cameraPosition; float L=length(d); d/=L; float s=.5+.5*dot(normalize(d.xz),normalize(vec2(-.915,.38)));
  vec3 h=mix(vec3(.12,.065,.13),vec3(.80,.23,.075),pow(s,3.)); float low=1.-.45*smoothstep(0.,90.,vFogW.y); return mix(c,h,min(.93,(1.-exp(-max(0.,L-70.)*fogDensity))*low)); }
#endif`;
C.tonemapping_fragment = '#ifdef USE_FOG\n#ifdef FOG_ADD\ngl_FragColor.rgb*=exp(-max(0.,length(vFogW-cameraPosition)-45.)*fogDensity*.6);\n#else\ngl_FragColor.rgb=haze(gl_FragColor.rgb);\n#endif\n#endif\n' + C.tonemapping_fragment;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail('This browser could not start 3D graphics.'); throw e; }
let ratio = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2); renderer.setPixelRatio(ratio);
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .5, 3000); scene.fog = new THREE.FogExp2(0x000000, .00125);

const M = 'media/', man = new THREE.LoadingManager(); man.onProgress = (u, a, b) => fail('Loading ' + Math.round(a / b * 100) + '%');
const tex = f => new Promise((ok, no) => new THREE.TextureLoader(man).load(M + f, ok, undefined, () => no(new Error(f))));

/* the painted sky is stored as the square root of light / 4, so the glow keeps its strength */
function skyDome(t) {
  t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: t } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D map; void main(){ vec3 n=normalize(d); float v=asin(clamp(n.y,-1.,1.))/PI+.5; float a=atan(n.z,n.x)/(2.*PI);
      vec2 uv=vec2(abs(a)<.25?a+.5:fract(a+.5),max(0.,(v-.48)/.52)); vec3 c=texture2D(map,uv).rgb; gl_FragColor=vec4(c*c*4.,1.); #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`.replace('#include <tonemapping', '\n#include <tonemapping').replace('uniform sampler2D map;', '#include <common>\nuniform sampler2D map;').replace('varying vec3 d; #include', 'varying vec3 d;\n#include') });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m); s.frustumCulled = false; s.renderOrder = 1; return s;
}
function reflections(t) {
  const w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(t.image, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let i = 0; i < w * 4; i++) { const v = p[(h - 1 - y) * w * 4 + i] / 255; f[y * w * 4 + i] = i % 4 === 3 ? 1 : v * v * 4; }
  const d = new THREE.DataTexture(f, w, h, THREE.RGBAFormat, THREE.FloatType); d.mapping = THREE.EquirectangularReflectionMapping; d.needsUpdate = true; const g = new THREE.PMREMGenerator(renderer), e = g.fromEquirectangular(d).texture; g.dispose(); d.dispose(); return e;
}
/* soft round lights: bulbs, street lamps, the far hillside */
function glows(list, scale) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n); list.forEach(([x, y, z, r, c, k], i) => { pos.set([x, z, -y], i * 3); col.set([c[0] * k, c[1] * k, c[2] * k], i * 3); size[i] = r; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: scale },
    vertexShader: 'attribute vec3 color; attribute float size; uniform float px; varying vec3 c; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float s=size*px/-p.z; float k=max(s,2.2); c=color*(s/k)*exp(-max(0.,-p.z-45.)*.0011); gl_PointSize=min(k,180.); }',
    fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); a=a*a*(.35+1.6*a*a*a*a); gl_FragColor=vec4(c*a,1.); }' });
  const p = new THREE.Points(g, m); p.renderOrder = 6; return p;
}

const px = { value: 1 }; let halo;
async function load() {
  const [gltf, info, light, sky, refl, hal] = await Promise.all([new Promise((ok, no) => new THREE.GLTFLoader(man).load(M + 'rooftop.glb', ok, undefined, no)), fetch(M + 'rooftop.json').then(r => { if (!r.ok) throw new Error('rooftop.json'); return r.json(); }), tex('rooftop-light.jpg'), tex('sky.jpg'), tex('sky-reflect.jpg'), tex('sign-glow.jpg')]);
  const aniso = Math.min(touch ? 4 : 8, renderer.capabilities.getMaxAnisotropy()); scene.add(skyDome(sky)); scene.environment = reflections(refl);
  light.flipY = false; light.encoding = THREE.sRGBEncoding; light.anisotropy = 4;
  const sun = new THREE.DirectionalLight(new THREE.Color(...info.sunColor), info.sunPower / Math.PI), s = info.sun; sun.position.copy(B(s[0] * 70 + 5, s[1] * 70 + 11, s[2] * 70 + 33)); sun.target.position.copy(B(5, 11, 33)); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 30, far: 110 }); sun.shadow.normalBias = .035; sun.shadow.bias = -.0004; scene.add(sun, sun.target);

  const baked = m => { m.lightMap = light; m.lightMapIntensity = info.lightRange; m.envMapIntensity = 1; m.normalScale.y = Math.abs(m.normalScale.y) * -1; m.customProgramCacheKey = () => m.name === 'panel' ? 'sheet' : 'baked'; m.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace('#include <lights_fragment_maps>', C.lights_fragment_maps + '\niblIrradiance=vec3(0.); radiance*=.12+.88*clamp(dot(lightMapIrradiance,vec3(.7)),0.,1.);').replace('#include <aomap_fragment>', m.name === 'panel' ? 'reflectedLight.directSpecular*=.12; reflectedLight.indirectSpecular*=.5;' : ''); }; };
  const done = new Map(), dress = m => {
    if (done.has(m)) return done.get(m); let r = m; if (m.map) m.map.anisotropy = aniso; if (m.normalMap) m.normalMap.anisotropy = aniso; m.side = THREE.FrontSide;
    if (m.name === 'inside') r = new THREE.MeshBasicMaterial({ map: m.map, color: new THREE.Color(1, 1, 1).multiplyScalar(info.insideRange * 2) });
    else if (m.name === 'leaf') r = new THREE.MeshBasicMaterial({ map: m.map, vertexColors: true, alphaTest: .5, side: THREE.DoubleSide, color: new THREE.Color(1, 1, 1).multiplyScalar(info.leafRange) });
    else if (m.name === 'glass') { r = m; m.color.set(0); m.roughness = .03; m.metalness = 0; m.envMapIntensity = 1.5; m.normalScale.set(.35, -.35); m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; m.defines = { ...m.defines, FOG_ADD: '' }; }
    else if (m.name === 'neon') r = new THREE.ShaderMaterial({ uniforms: { map: { value: m.emissiveMap || m.map } }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 u; varying vec3 n,v;\n#include <common>\nvoid main(){ vec3 c=texture2D(map,u).rgb; c*=c; float k=pow(abs(dot(normalize(n),normalize(v))),2.); float b=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*2.+mix(c,vec3(1.,.8,.7),.3)*b*b*k,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    else if (m.name === 'city') { m.emissive.set(0xffffff); m.emissiveIntensity = 1.5; m.envMapIntensity = .8; }
    else if (m.name === 'river') { m.envMapIntensity = 1.1; m.normalScale.set(.16, -.16); m.roughness = .22; }
    else if (m.name !== 'hill') baked(m);
    r.name = m.name; done.set(m, r); return r;
  };
  const node = {}; gltf.scene.traverse(o => { if (!o.isMesh) return; o.material = dress(o.material); const n = o.material.name, b = !!o.geometry.attributes.uv2; o.castShadow = b || n === 'leaf'; o.receiveShadow = b; if (n === 'glass') o.renderOrder = 3;
    if (n === 'leaf') o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: o.material.map, alphaTest: .5 }); }); scene.add(gltf.scene);
  for (const o of [...gltf.scene.children]) node[o.name] = o;
  /* floors 3 to 6 borrow floor 7, a storey lower each time, with their own mood in the windows */
  [[1, .74, .78], [.62, .55, .62], [1.05, .95, .8], [.8, .6, .5]].forEach((t, i) => ['floor7', 'glass7', 'inside7'].forEach(n => { const c = node[n].clone(); c.position.y -= 3.6 * (i + 1); c.traverse(o => { if (!o.isMesh) return; o.castShadow = false; if (o.material.name === 'inside') { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(...t)); } }); scene.add(c); }));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x120e12, roughness: .6, envMapIntensity: .9 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1; scene.add(ground);

  const warm = [1, .55, .22], pale = [1, .78, .5], pink = [1, .05, .22]; const L = [];
  info.lamps.forEach(([x, y, z]) => { L.push([x, y, z, 1.6, pale, 1.3], [x, y, 1.2, 15, warm, .10]); }); info.hill.forEach(([x, y, z], i) => L.push([x, y, z, 3.4, i % 7 ? pale : [.7, .8, 1], 1.0]));
  info.bulbs.forEach(([x, y, z, r]) => L.push([x, y, z, r * 1.5, warm, .75])); for (let x = .3; x < 14; x += .45) L.push([x, -.2, 33.1, 1.0, pink, .11]); for (let y = .2; y < 24; y += .45) L.push([14.2, y, 33.1, 1.0, pink, .11]);
  scene.add(glows(L, px));
  const g = info.glow; hal.encoding = THREE.sRGBEncoding; halo = new THREE.Mesh(new THREE.PlaneGeometry(g[1] - g[0], g[3] - g[2]), new THREE.MeshBasicMaterial({ map: hal, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide })); halo.position.copy(B((g[0] + g[1]) / 2, g[4], (g[2] + g[3]) / 2)); halo.renderOrder = 5; scene.add(halo);
}

/* ---------- moving and looking ---------- */
let clock = 0, off = { az: 0, el: 0, zoom: 1 }, vel = { az: 0, el: 0 }, held = false, rest = 0, last = 0; const END = SHOTS[SHOTS.length - 1].at, fingers = new Map(); let pinch = 0;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hint = on => $('hint').classList.toggle('on', on);
/* one smooth curve through the shots: no stop in the middle */
function spline(t, get) { const n = SHOTS.length, i = clamp(SHOTS.findIndex(s => t < s.at) - 1, 0, n - 2) || (t >= END ? n - 2 : 0), a = SHOTS[i], b = SHOTS[i + 1], d = b.at - a.at, u = clamp((t - a.at) / d, 0, 1), sl = k => k <= 0 || k >= n - 1 ? 0 : (get(SHOTS[k + 1]) - get(SHOTS[k - 1])) / (SHOTS[k + 1].at - SHOTS[k - 1].at), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * d * sl(i) + (3 * u2 - 2 * u3) * get(b) + (u3 - u2) * d * sl(i + 1); }
function place() {
  const t = still ? END : Math.min(clock, END), sway = still ? 0 : SWAY.degrees * Math.sin(Math.max(0, clock - END) / SWAY.seconds * 2 * Math.PI);
  const az = (spline(t, s => s.az) + sway + off.az) * Math.PI / 180, el = clamp(spline(t, s => s.el) + off.el, -6, 82) * Math.PI / 180, tall = clamp((1.25 - camera.aspect) / .8, 0, 1), dist = spline(t, s => s.dist) * off.zoom * (1 + .55 * tall), look = B(...[0, 1, 2].map(k => spline(t, s => s.look[k])));
  renderer.toneMappingExposure = spline(t, s => s.light); camera.fov = 38 + 10 * tall; camera.position.set(look.x + dist * Math.cos(el) * Math.cos(az), look.y + dist * Math.sin(el), look.z - dist * Math.cos(el) * Math.sin(az)); camera.lookAt(look); camera.updateProjectionMatrix(); px.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
}
function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; } addEventListener('resize', size); size();
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); held = true; pinch = 0; canvas.classList.add('held'); hint(false); });
canvas.addEventListener('pointermove', e => { const p = fingers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) off.zoom = clamp(off.zoom * pinch / d, .4, 1.5); pinch = d; return; }
  const k = 130 / Math.min(innerWidth, 1100); vel.az = -dx * k; vel.el = dy * k * .7; turn(vel.az, vel.el); });
const turn = (a, e) => { off.az = clamp(off.az + a, -75, 130); off.el = clamp(off.el + e, -80, 80); rest = 0; };
const drop = e => { fingers.delete(e.pointerId); pinch = 0; if (!fingers.size) { held = false; canvas.classList.remove('held'); } }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('wheel', e => { e.preventDefault(); off.zoom = clamp(off.zoom * Math.exp(clamp(e.deltaY, -120, 120) * .0011), .4, 1.5); }, { passive: false });
canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (k) { e.preventDefault(); turn(...k); hint(false); } });
$('again').addEventListener('click', () => { clock = 0; off = { az: 0, el: 0, zoom: 1 }; vel = { az: 0, el: 0 }; });

/* ---------- the loop. If the device cannot keep up it draws fewer pixels, once or twice, rather than stutter ---------- */
let n = 0, sum = 0, told = false;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
  if (!held) { const f = Math.exp(-dt * 4); off.az = clamp(off.az + vel.az * dt * 30, -75, 130); off.el += vel.el * dt * 30; vel.az *= f; vel.el *= f; }
  if (!held && !frozen) clock += dt; if (clock > END + .5 && !told) { told = true; if (!off.az && !off.el) { hint(true); setTimeout(() => hint(false), 6000); } }
  if (halo && !still) halo.material.color.setScalar(.95 + .05 * Math.sin(now * .011) * Math.sin(now * .0037));
  place(); renderer.render(scene, camera);
  if (raw < .5) { sum += raw; n++; } if (n === 90) { const ms = sum / n * 1000; if (ms > 24 && ratio > 1 && !frozen) { ratio = Math.max(1, ratio * .75); renderer.setPixelRatio(ratio); size(); } if (q.has('stats')) $('stats').textContent = `${(1000 / ms).toFixed(0)} frames a second\n${renderer.info.render.calls} draw calls\n${renderer.info.render.triangles.toLocaleString()} triangles\npixel ratio ${ratio.toFixed(2)}`; n = sum = 0; }
}
const frozen = q.has('t'); if (frozen) clock = +q.get('t'); $('stats').hidden = !q.has('stats');
load().then(() => { place(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); window.look = { renderer, scene, camera, off }; document.body.dataset.ready = '1'; $('cover').classList.add('up'); last = performance.now(); requestAnimationFrame(frame); }).catch(e => { console.error(e); fail('Could not load the rooftop. Reload to try again.'); });
