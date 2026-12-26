/* Look test: the Demon Digital building from Blender. Stands alone, shares nothing with the ride.
   Scroll is the only way to move: it rides the camera down a set track while the sun goes down. Click a window to step up to that floor, Back to return.
   Positions are Blender metres, Z up, like the ride. B() turns them into three.js space.
   Daylight and lamp light are baked into separate pictures, so the day can fade while the lamps stay on. Add ?stats for numbers, ?t=0..112 to hold a spot. */
const B = (x, y, z) => new THREE.Vector3(x, z, -y), $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const canvas = $('stage'), fail = m => { $('load').textContent = m; }, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t), ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

/* ---------- the track. at: scroll position. cam and look in metres. lens in mm. day: 1 = sunset light, 0 = dusk. settle: the move comes to rest here ---------- */
const TRACK = [
  { at: 0,   cam: [38, -27, 47],     look: [5, 10, 37.5],   lens: 22, day: 1,    settle: true },   /* high over the roof: the sign, the river, the hills */
  { at: 16,  cam: [38, -25, 37],     look: [7, 6, 31],      lens: 30, day: .95 },                   /* coming down to the cornice */
  { at: 30,  cam: [33, -31, 30],     look: [7, 4, 30.6],    lens: 38, day: .8 },                    /* the Penthouse */
  { at: 64,  cam: [30, -31, 13],     look: [7, 3, 13.4],    lens: 42, day: .36 },                   /* gliding past floors 7 to 3 */
  { at: 78,  cam: [25, -28, 8.3],    look: [7, 2, 8],       lens: 38, day: .24,  settle: true },   /* the Gallery */
  { at: 100, cam: [25, -37, 1.6],    look: [6, 3, 15.5],    lens: 22, day: .1,   settle: true },   /* the street after the rain */
  { at: 112, cam: [9.5, -15, 1.1],   look: [7, -11.5, 0],   lens: 30, day: .03,  settle: true }    /* down toward the manhole: the ride goes on below */
];
const END = TRACK[TRACK.length - 1].at, SCROLL = 60;   /* pixels of scrolling per track step */
const FLOORS = { 8: ['Floor 08', 'Penthouse', 31.05], 7: ['Floor 07', 'Flightline DG', 26.85], 6: ['Floor 06', 'Project 4', 23.25], 5: ['Floor 05', 'Project 3', 19.65], 4: ['Floor 04', 'Project 2', 16.05], 3: ['Floor 03', 'Project 1', 12.45], 2: ['Floor 02', 'The Gallery', 7.9], 1: ['Street level', 'Demon Bodega', 2.3] };

/* ---------- haze: far things take the colour of the sky behind them. scene.fog.color is the colour toward the sun ---------- */
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif'; C.fog_fragment = '';
C.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vFogW; uniform float fogDensity; uniform vec3 fogColor;
vec3 haze(vec3 c){ vec3 d=vFogW-cameraPosition; float L=length(d); d/=L; float s=.5+.5*dot(normalize(d.xz),normalize(vec2(-.915,.38)));
  vec3 away=vec3(.10,.05,.16)*(fogColor.r/.8)+vec3(.012,.012,.035); vec3 h=mix(away,fogColor,pow(s,3.)); float low=1.-.45*smoothstep(0.,90.,vFogW.y); return mix(c,h,min(.93,(1.-exp(-max(0.,L-70.)*fogDensity))*low)); }
#endif`;
C.tonemapping_fragment = '#ifdef USE_FOG\n#ifdef FOG_ADD\ngl_FragColor.rgb*=exp(-max(0.,length(vFogW-cameraPosition)-45.)*fogDensity*.6);\n#else\ngl_FragColor.rgb=haze(gl_FragColor.rgb);\n#endif\n#endif\n' + C.tonemapping_fragment;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail('This browser could not start 3D graphics.'); throw e; }
let ratio = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2); renderer.setPixelRatio(ratio);
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .3, 3000), mirrorCam = new THREE.PerspectiveCamera(); scene.fog = new THREE.FogExp2(0xcc3b13, .00125);
const U = { day: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, sign: { value: 1.3 }, dusk: { value: 0 }, mirror: { value: null }, res: { value: new THREE.Vector2(1, 1) }, wet: { value: 0 } };

const M = 'media/', man = new THREE.LoadingManager(); man.onProgress = (u, a, b) => fail('Loading ' + Math.round(a / b * 100) + '%');
const tex = f => new Promise((ok, no) => new THREE.TextureLoader(man).load(M + f, ok, undefined, () => no(new Error(f))));

/* the painted skies are stored as the square root of light / 4, so the glow keeps its strength. Two of them: sunset, and the dusk it fades to */
function skyDome(a, b) {
  for (const t of [a, b]) { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; }
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: a }, map2: { value: b }, dusk: U.dusk },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d;
#include <common>
uniform sampler2D map, map2; uniform float dusk; void main(){ vec3 n=normalize(d); float v=asin(clamp(n.y,-1.,1.))/PI+.5; float a=atan(n.z,n.x)/(2.*PI);
      vec2 uv=vec2(abs(a)<.25?a+.5:fract(a+.5),max(0.,(v-.48)/.52)); vec3 c=texture2D(map,uv).rgb, e=texture2D(map2,uv).rgb; gl_FragColor=vec4(mix(c*c,e*e,dusk)*4.,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m); s.frustumCulled = false; s.renderOrder = 1; return s;
}
function reflections(t) {
  const w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(t.image, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let i = 0; i < w * 4; i++) { const v = p[(h - 1 - y) * w * 4 + i] / 255; f[y * w * 4 + i] = i % 4 === 3 ? 1 : v * v * 4; }
  const d = new THREE.DataTexture(f, w, h, THREE.RGBAFormat, THREE.FloatType); d.mapping = THREE.EquirectangularReflectionMapping; d.needsUpdate = true; const g = new THREE.PMREMGenerator(renderer), e = g.fromEquirectangular(d).texture; g.dispose(); d.dispose(); return e;
}
/* soft round lights: bulbs, street lamps, tree lights, the far hillside */
function glows(list, scale) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n); list.forEach(([x, y, z, r, c, k], i) => { pos.set([x, z, -y], i * 3); col.set([c[0] * k, c[1] * k, c[2] * k], i * 3); size[i] = r; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: scale },
    vertexShader: 'attribute vec3 color; attribute float size; uniform float px; varying vec3 c; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float s=size*px/-p.z; float k=max(s,2.2); c=color*(s/k)*exp(-max(0.,-p.z-45.)*.0011); gl_PointSize=min(k,220.); }',
    fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); a=a*a*(.35+1.6*a*a*a*a); gl_FragColor=vec4(c*a,1.); }' });
  const p = new THREE.Points(g, m); p.renderOrder = 6; p.frustumCulled = false; return p;
}

const px = { value: 1 }, picks = [], envMats = []; let sun, street, ground, decalMat, cityMat, info;
async function load() {
  const [gltf, inf, sky1, lamp1, sky2, lamp2, sky, dusk, refl] = await Promise.all([new Promise((ok, no) => new THREE.GLTFLoader(man).load(M + 'rooftop.glb', ok, undefined, no)), fetch(M + 'rooftop.json').then(r => { if (!r.ok) throw new Error('rooftop.json'); return r.json(); }),
    tex('light-sky.jpg'), tex('light-lamps.jpg'), tex('light-sky2.jpg'), tex('light-lamps2.jpg'), tex('sky.jpg'), tex('sky-dusk.jpg'), tex('sky-reflect.jpg')]); info = inf;
  const aniso = Math.min(touch ? 4 : 8, renderer.capabilities.getMaxAnisotropy()); scene.add(skyDome(sky, dusk)); scene.environment = reflections(refl);
  for (const t of [sky1, lamp1, sky2, lamp2]) { t.flipY = false; t.anisotropy = 4; } sky1.encoding = sky2.encoding = THREE.sRGBEncoding;
  sun = new THREE.DirectionalLight(new THREE.Color(...info.sunColor), info.sunPower / Math.PI); const s = info.sun; sun.position.copy(B(s[0] * 80 + 5, s[1] * 80 + 11, s[2] * 80 + 18)); sun.target.position.copy(B(5, 11, 18)); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 10, far: 160 }); sun.shadow.normalBias = .05; sun.shadow.bias = -.0005; scene.add(sun, sun.target);

  /* baked surfaces: daylight picture times the day, plus the lamp picture, plus the pink of the sign worked out on the spot */
  const SG = [[18.3, 6.4, 33.5], [18, 6.4, 28.5], [17.8, 6.4, 23.5]].map(p => B(...p)), v3 = v => `vec3(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)})`;
  const LFM = C.lights_fragment_maps.replace(/vec3 lightMapIrradiance = [^;]+;/, `vec3 lampT = texture2D(lampMap, vUv2).rgb; vec3 wN = inverseTransformDirection(normal, viewMatrix);
    vec3 lightMapIrradiance = lightMapTexelToLinear(lightMapTexel).rgb * (${info.skyRange.toFixed(2)} * uDay) * uTint + lampT * lampT * ${info.lightRange.toFixed(2)} + (sg1(vFogW, wN, ${v3(SG[0])}) + sg1(vFogW, wN, ${v3(SG[1])}) + sg1(vFogW, wN, ${v3(SG[2])})) * uSign;`);
  if (!LFM.includes('lampT')) throw new Error('light map shader changed');
  const HEAD = 'uniform sampler2D lampMap; uniform float uDay, uSign; uniform vec3 uTint;\nvec3 sg1(vec3 p, vec3 n, vec3 c){ vec3 d=c-p; float r2=dot(d,d); return vec3(1.,.10,.42)*max(0.,dot(n,d)*inversesqrt(r2))/(1.+r2*.16); }\n';
  const baked = (m, a) => { m.lightMap = a ? sky2 : sky1; m.lightMapIntensity = 1; m.envMapIntensity = 1; m.normalScale.y = Math.abs(m.normalScale.y) * -1; m.customProgramCacheKey = () => m.name === 'panel' ? 'sheet' : 'baked';
    m.onBeforeCompile = h => { Object.assign(h.uniforms, { lampMap: { value: a ? lamp2 : lamp1 }, uDay: U.day, uTint: U.tint, uSign: U.sign }); h.fragmentShader = HEAD + h.fragmentShader.replace('#include <lights_fragment_maps>', LFM + '\niblIrradiance=vec3(0.); radiance*=.12+.88*clamp(dot(lightMapIrradiance,vec3(.7)),0.,1.);'); }; };
  const done = new Map(), dress = (m, a) => {
    const key = m.uuid + a; if (done.has(key)) return done.get(key); let r = m; if (m.map) m.map.anisotropy = aniso; if (m.normalMap) m.normalMap.anisotropy = aniso; m.side = THREE.FrontSide; const n = m.name;
    if (n.startsWith('inside')) r = new THREE.MeshBasicMaterial({ map: m.map, color: new THREE.Color(1, 1, 1).multiplyScalar(info.insideRange * 2) });
    else if (n === 'leaf') { r = new THREE.MeshBasicMaterial({ map: m.map, vertexColors: true, alphaTest: .5, side: THREE.DoubleSide });
      r.onBeforeCompile = h => { h.uniforms.uDay = U.day; h.vertexShader = 'attribute vec2 lamp; varying vec3 vLamp;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=vec3(lamp.x,1.-lamp.y,(1.-lamp.y)*.42);'); h.fragmentShader = 'uniform float uDay; varying vec3 vLamp;\n' + h.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb*${info.leafRange.toFixed(1)}*(.1+.9*uDay)+vLamp*1.6;`); }; }
    else if (n === 'glass') { m.color.set(0); m.roughness = .03; m.metalness = 0; m.envMapIntensity = 1.5; m.normalScale.set(.35, -.35); m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; m.defines = { ...m.defines, FOG_ADD: '' }; envMats.push([m, 1.5]); }
    else if (n === 'neon') r = new THREE.ShaderMaterial({ uniforms: { map: { value: m.emissiveMap || m.map } }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 u; varying vec3 n,v;\n#include <common>\nvoid main(){ vec3 c=texture2D(map,u).rgb; c*=c; float k=pow(abs(dot(normalize(n),normalize(v))),2.); float b=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*2.+mix(c,vec3(1.,.8,.7),.3)*b*b*k,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    else if (n === 'sign') r = new THREE.MeshBasicMaterial({ map: m.emissiveMap || m.map, color: new THREE.Color(1.2, 1.2, 1.2), side: THREE.FrontSide });
    else if (n === 'signs') r = decalMat = new THREE.MeshBasicMaterial({ map: m.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    else if (n === 'asphalt') r = street = wetRoad(m);
    else if (n === 'city') { m.emissive.set(0xffffff); m.emissiveIntensity = 1.5; cityMat = m; envMats.push([m, .8]); }
    else if (n === 'river') { m.normalScale.set(.16, -.16); m.roughness = .22; envMats.push([m, 1.1]); }
    else if (n !== 'hill') baked(r = a ? m.clone() : m, a);
    r.name = n; done.set(key, r); return r;
  };
  const node = {}; for (const top of [...gltf.scene.children]) { node[top.name] = top; const a = top.name === 'base' ? 1 : 0, fl = { glass8: 8, glass7: 7, glassB: 2 }[top.name];
    top.traverse(o => { if (!o.isMesh) return; o.material = dress(o.material, a); const n = o.material.name, b = !!o.geometry.attributes.uv2 && n !== 'leaf'; o.castShadow = b || n === 'leaf' || n === 'city'; o.receiveShadow = b; if (n === 'glass') { o.renderOrder = 3; o.userData.floor = fl; picks.push(o); } if (n === 'signs') o.renderOrder = 2;
      if (n === 'leaf') { o.geometry.setAttribute('lamp', o.geometry.attributes.uv2); o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: o.material.map, alphaTest: .5 }); } }); }
  scene.add(gltf.scene);
  /* floors 3 to 6 borrow floor 7, a storey lower each time, with their own mood in the windows */
  [[1, .74, .78], [.62, .55, .62], [1.05, .95, .8], [.8, .6, .5]].forEach((t, i) => ['floor7', 'glass7', 'inside7'].forEach(n => { const c = node[n].clone(); c.position.y -= 3.6 * (i + 1); c.traverse(o => { if (!o.isMesh) return; o.castShadow = n === 'floor7'; if (o.material.name === 'glass') { o.userData = { floor: 6 - i }; picks.push(o); } if (o.material.name.startsWith('inside')) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(...t)); } }); scene.add(c); }));
  ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x120e12, roughness: .6 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1; scene.add(ground); envMats.push([ground.material, .9]);

  const warm = [1, .55, .22], pale = [1, .78, .5], pink = [1, .08, .4]; const L = [];
  info.lamps.forEach(([x, y, z]) => { L.push([x, y, z, 1.6, pale, 1.3], [x, y, 1.2, 15, warm, .10]); }); info.hill.forEach(([x, y, z], i) => L.push([x, y, z, 3.4, i % 7 ? pale : [.7, .8, 1], 1.0]));
  info.bulbs.forEach(([x, y, z, r]) => L.push([x, y, z, r * 1.5, warm, .75])); info.twinkle.forEach(([x, y, z], i) => L.push([x, y, z, .5, i % 5 ? warm : pale, .8]));
  const sg = info.sign; for (let i = 0; i < 4; i++) L.push([17.6 + i * .25, sg[4] - .4, 34 - i * 3.4, 22, pink, .035]); L.push([1.3, .6, 1.8, 7, pink, .12]);
  scene.add(glows(L, px));
}

/* ---------- the wet road: the scene drawn once more upside down, then smeared by the road's own bumps ---------- */
let mirror;
function wetRoad(m) {
  m.color.set(0x8a8690); m.roughness = .5; m.metalness = 0; m.normalScale.set(.7, -.7); envMats.push([m, .5]); m.map.wrapS = m.map.wrapT = m.normalMap.wrapS = m.normalMap.wrapT = THREE.RepeatWrapping;
  m.onBeforeCompile = h => { Object.assign(h.uniforms, { tMirror: U.mirror, uRes: U.res, uWet: U.wet });
    h.fragmentShader = 'uniform sampler2D tMirror; uniform vec2 uRes; uniform float uWet;\n' + h.fragmentShader.replace('#include <tonemapping_fragment>', `{ vec2 suv=gl_FragCoord.xy/uRes; vec3 bump=texture2D(normalMap,vUv).xyz*2.-1.; vec3 big=texture2D(normalMap,vUv*.13).xyz*2.-1.; float dist=length(vViewPosition);
      float puddle=smoothstep(-.25,.35,big.x+big.y*.6); float fres=.05+.95*pow(1.-max(0.,dot(normalize(vViewPosition),normal)),4.); vec2 o=bump.xy*vec2(.014,.05)*(.35+.65*puddle)/(1.+dist*.03); vec3 r=vec3(0.);
      for(int i=0;i<8;i++){ float t=float(i); vec2 j=vec2(sin(t*2.4+bump.x*9.),t-1.5)*vec2(.006,.011)*(.5+puddle); r+=texture2D(tMirror,vec2(suv.x+o.x+j.x,1.-suv.y+o.y-j.y)).rgb; } r*=.125;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,r*1.15,clamp(fres*(.55+.6*puddle),0.,.92)*uWet); }\n#include <tonemapping_fragment>`); };
  return m;
}
function drawMirror() {
  const k = ramp(camera.position.y, 22, 9); U.wet.value = k; if (!k || !mirror) return;
  mirrorCam.copy(camera); mirrorCam.position.y *= -1; const t = aim.clone(); t.y *= -1; mirrorCam.up.set(0, 1, 0); mirrorCam.lookAt(t); mirrorCam.updateMatrixWorld();
  const vis = [street && streetMesh, ground].filter(Boolean); vis.forEach(o => o.visible = false); renderer.setRenderTarget(mirror); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null); vis.forEach(o => o.visible = true);
}
let streetMesh;

/* ---------- the track: scroll position to camera. Flows through the keys without overshooting, stops only where marked (the ride's own method) ---------- */
const K = TRACK.map(k => ({ f: k.at, v: [...k.cam, ...k.look, k.lens, k.day], stop: !!k.settle }));
const TAN = K.map((k, i) => (k.stop || i === 0 || i === K.length - 1) ? k.v.map(() => 0) : k.v.map((_, j) => { const dl = (k.v[j] - K[i - 1].v[j]) / (k.f - K[i - 1].f), dr = (K[i + 1].v[j] - k.v[j]) / (K[i + 1].f - k.f); if (dl * dr <= 0) return 0; const m = (dl + dr) / 2, lim = 3 * Math.min(Math.abs(dl), Math.abs(dr)); return Math.sign(m) * Math.min(Math.abs(m), lim); }));
function sample(f) {
  if (f <= K[0].f) return K[0].v; const n = K.length; if (f >= K[n - 1].f) return K[n - 1].v; let i = 0; while (K[i + 1].f < f) i++;
  const A = K[i], Bk = K[i + 1], dt = Bk.f - A.f, s = (f - A.f) / dt, s2 = s * s, s3 = s2 * s, h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  return A.v.map((p, j) => h00 * p + h10 * dt * TAN[i][j] + h01 * Bk.v[j] + h11 * dt * TAN[i + 1][j]);
}
const aim = new THREE.Vector3(), pose = { p: new THREE.Vector3(), t: new THREE.Vector3(), fov: 40 }, lensFov = lens => { const h = 2 * Math.atan(18 / lens), a = camera.aspect; return Math.min(a >= 16 / 9 ? 2 * Math.atan(Math.tan(h / 2) / (16 / 9)) : 2 * Math.atan(Math.tan(h / 2) / a), Math.PI * .5) * 180 / Math.PI; };
function trackPose(f, out) { const v = sample(f), tall = clamp((1.25 - camera.aspect) / .8, 0, 1); out.t.copy(B(v[3], v[4], v[5])); out.p.copy(B(v[0], v[1], v[2])).sub(out.t).multiplyScalar(1 + .08 * tall).add(out.t); out.fov = lensFov(v[6]); return v[7]; }

/* ---------- stepping up to a floor and back. One level in, one level out, back to the same spot on the track ---------- */
let pos = 0, room = null, into = 0, dir = 0; const roomPose = { p: new THREE.Vector3(), t: new THREE.Vector3(), fov: 30 }, ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
const hit = e => { const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(picks, false)[0]; if (!h) return null; const side = Math.abs(h.face.normal.x) > .5 || h.point.x > 13.9; let fl = h.object.userData.floor; if (fl === 2 && h.point.y < 5.15) fl = 1; return { fl, side, point: h.point }; };
function enter(h) { if (room || dir) return; room = h.fl; const z = FLOORS[room][2], c = new THREE.Vector3(h.side ? 14 : clamp(h.point.x, 2.5, 11.5), z, h.side ? clamp(h.point.z, -21, -3) : 0), n = h.side ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), tall = clamp((1.25 - camera.aspect) / .8, 0, 1);
  roomPose.t.copy(c).addScaledVector(n, -2); roomPose.p.copy(c).addScaledVector(n, (room === 1 ? 6.2 : 7.4) * (1 + .5 * tall)); roomPose.p.y += .15; roomPose.fov = lensFov(34); dir = 1; $('tip').hidden = true; $('room').innerHTML = `<b>${FLOORS[room][0]}</b> · ${FLOORS[room][1]}`; document.body.classList.add('in'); }
function leave() { if (!room || dir < 0) return; dir = -1; document.body.classList.remove('in'); }
canvas.addEventListener('click', e => { if (room) return leave(); const h = hit(e); if (h) enter(h); });
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || room) return; const h = hit(e), tip = $('tip'); canvas.style.cursor = h ? 'pointer' : ''; tip.hidden = !h; if (h) { tip.innerHTML = `<b>${FLOORS[h.fl][0]}</b> · ${FLOORS[h.fl][1]}`; tip.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 12}px)`; } });
$('back').addEventListener('click', leave); addEventListener('keydown', e => { if (room && ['Escape', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Backspace'].includes(e.key)) { e.preventDefault(); leave(); } });
addEventListener('wheel', e => { if (room) { e.preventDefault(); if (Math.abs(e.deltaY) > 4) leave(); } }, { passive: false });
let ty = null; addEventListener('touchstart', e => { ty = room ? e.touches[0].clientY : null; if (room && e.touches.length > 1) leave(); }, { passive: true });
addEventListener('touchmove', e => { if (!room) return; e.preventDefault(); if (ty !== null && Math.abs(e.touches[0].clientY - ty) > 40) leave(); }, { passive: false });

function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; const w = Math.max(2, renderer.domElement.width >> 1), h = Math.max(2, renderer.domElement.height >> 1); if (mirror) mirror.dispose(); mirror = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); U.mirror.value = mirror.texture; U.res.value.set(renderer.domElement.width, renderer.domElement.height); }
addEventListener('resize', size); $('track').style.height = `calc(${END * SCROLL}px + 100vh)`;
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight), frozen = q.has('t'), want = () => frozen ? +q.get('t') : scrollY / maxScroll() * END;

/* ---------- the light of the hour ---------- */
const sunHi = new THREE.Color(), sunLo = new THREE.Color(1, .22, .08), fogHi = new THREE.Color(.80, .23, .075), fogLo = new THREE.Color(.16, .045, .06), cool = new THREE.Color(.5, .56, 1);
function hour(day) {
  U.day.value = .24 + .76 * day; U.dusk.value = smooth(ramp(day, .85, .12)); U.tint.value.copy(cool).lerp(new THREE.Color(1, 1, 1), smooth(ramp(day, .1, .7)));
  sun.intensity = info.sunPower / Math.PI * Math.pow(ramp(day, .3, .95), 1.4); sun.color.copy(sunLo).lerp(sunHi, ramp(day, .3, 1)); scene.fog.color.copy(fogLo).lerp(fogHi, smooth(ramp(day, .05, .9)));
  renderer.toneMappingExposure = 1.75 - .5 * day; for (const [m, k] of envMats) m.envMapIntensity = k * (.22 + .78 * day); if (decalMat) decalMat.color.setScalar(.3 + .5 * day); if (cityMat) cityMat.emissiveIntensity = 1.5 + .8 * (1 - day);
}

/* ---------- the loop. If the device cannot keep up it draws fewer pixels, once or twice, rather than stutter ---------- */
let n = 0, sum = 0, last = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
  const w = want(); pos = still || frozen ? w : pos + (w - pos) * (1 - Math.exp(-dt * 7)); if (Math.abs(w - pos) < .001) pos = w;
  if (dir) { into = clamp(into + dir * dt / (still ? .2 : 1.1), 0, 1); if (into >= 1 && dir > 0) dir = 0; if (into <= 0 && dir < 0) { dir = 0; room = null; } }
  const day = trackPose(pos, pose), s = smooth(into); camera.position.copy(pose.p).lerp(roomPose.p, s); aim.copy(pose.t).lerp(roomPose.t, s); camera.fov = pose.fov + (roomPose.fov - pose.fov) * s; camera.lookAt(aim); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  px.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); hour(day);
  const fl = [8, 7, 6, 5, 4, 3, 2, 1].find(f => aim.y > FLOORS[f][2] - (f === 8 ? 2.6 : f === 2 ? 2.8 : 1.8)) || 1; $('where').innerHTML = room ? '' : pos < 22 ? '<b>The roof</b> · Demon Digital Media' : pos > 104 ? '<b>Below</b> · the ride goes on' : pos > 90 ? `<b>${FLOORS[1][0]}</b> · ${FLOORS[1][1]}` : `<b>${FLOORS[fl][0]}</b> · ${FLOORS[fl][1]}`;
  $('fade').style.opacity = smooth(ramp(pos, 104, 112)) * .96; $('hint').classList.toggle('on', pos < 1.5 && !room);
  drawMirror(); renderer.render(scene, camera);
  if (raw < .5) { sum += raw; n++; } if (n === 90) { const ms = sum / n * 1000; if (ms > 24 && ratio > 1 && !frozen) { ratio = Math.max(1, ratio * .75); renderer.setPixelRatio(ratio); size(); } if (q.has('stats')) $('stats').textContent = `${(1000 / ms).toFixed(0)} frames a second\n${renderer.info.render.calls} draw calls\n${renderer.info.render.triangles.toLocaleString()} triangles\npixel ratio ${ratio.toFixed(2)}`; n = sum = 0; }
}
$('stats').hidden = !q.has('stats');
load().then(() => { size(); sunHi.copy(sun.color); scene.traverse(o => { if (o.isMesh && o.material === street) streetMesh = o; }); pos = want(); renderer.shadowMap.needsUpdate = true; frame(performance.now());
  window.look = { renderer, scene, camera, get pos() { return pos; }, get room() { return room; }, get into() { return into; }, picks }; document.body.dataset.ready = '1'; $('cover').classList.add('up'); }).catch(e => { console.error(e); fail('Could not load the building. Reload to try again.'); });
