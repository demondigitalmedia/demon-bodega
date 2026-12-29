/* The new building for the ride: the Blender model from next/media, with its baked light, sunset and dusk skies, wet road and sign.
   It replaces the blockout building, neighbourhood and sky. The rooms, the engine and the words are the ride's own, untouched.
   The ride's renderer does no tone mapping (the rooms were made that way), so the shell tone maps itself in its own shaders.
   scene.fog carries two shell values to every material: its colour is the haze toward the sun, its density is the exposure. */
import { scene, camera, renderer } from '../../engine/core.js';
import { FH, FZ } from './plan.js';
const B = (x, y, z) => new THREE.Vector3(x, z, -y), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t), ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const touch = matchMedia('(pointer: coarse)').matches, M = new URL('../media/', import.meta.url).href, SH = { SHELL: '', SHELL_HAZE: '' };

const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef SHELL_HAZE\nvarying vec3 vFogW;\n#endif'; C.fog_vertex = '#ifdef SHELL_HAZE\nvFogW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif'; C.fog_fragment = '';
C.fog_pars_fragment = `#ifdef SHELL
uniform float fogDensity; uniform vec3 fogColor;
vec3 shellFit(vec3 v){ vec3 a=v*(v+.0245786)-.000090537; vec3 b=v*(.983729*v+.4329510)+.238081; return a/b; }
vec3 shellTone(vec3 c){ c*=fogDensity/.6; c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=shellFit(c); c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c; return clamp(c,0.,1.); }
#ifdef SHELL_HAZE
varying vec3 vFogW;
vec3 haze(vec3 c){ vec3 d=vFogW-cameraPosition; float L=length(d); d/=L; float s=.5+.5*dot(normalize(d.xz),normalize(vec2(.30,-.95)));
  vec3 away=vec3(.10,.05,.16)*(fogColor.r/.8)+vec3(.012,.012,.035); vec3 h=mix(away,fogColor,pow(s,3.)); float low=1.-.45*smoothstep(0.,90.,vFogW.y); return mix(c,h,min(.93,(1.-exp(-max(0.,L-70.)*.00125))*low)); }
#endif
#endif`;
C.tonemapping_fragment = '#ifdef SHELL\n#ifdef SHELL_HAZE\n#ifdef FOG_ADD\ngl_FragColor.rgb*=exp(-max(0.,length(vFogW-cameraPosition)-45.)*.00075);\n#else\ngl_FragColor.rgb=haze(gl_FragColor.rgb);\n#endif\n#endif\ngl_FragColor.rgb=shellTone(gl_FragColor.rgb);\n#endif\n' + C.tonemapping_fragment;

scene.fog = new THREE.FogExp2(0xcc3b13, 1.25); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.localClippingEnabled = true;
const U = { day: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, sign: { value: 1.3 }, dusk: { value: 0 }, mirror: { value: null }, res: { value: new THREE.Vector2(1, 1) }, wet: { value: 0 }, sink: { value: 0 }, expo: { value: 1.25 }, fogc: { value: scene.fog.color }, px: { value: 1 } };
const own = () => ({ fogDensity: U.expo, fogColor: U.fogc });   /* the same two values for the shell's hand written shaders */
/* the front door (next/index.html) is already fetching these files */
const tex = async f => { const u = URL.createObjectURL(await door.get(f)); try { return await new Promise((ok, no) => new THREE.TextureLoader().load(u, ok, undefined, () => no(new Error(f)))); } finally { URL.revokeObjectURL(u); } };
const model = async f => { const b = await (await door.get(f)).arrayBuffer(); return new Promise((ok, no) => new THREE.GLTFLoader().parse(b, M, ok, no)); };

function skyDome(a, b) {
  for (const t of [a, b]) { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; }
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, defines: { SHELL: '' }, uniforms: { map: { value: a }, map2: { value: b }, dusk: U.dusk, sink: U.sink, ...own() },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d;
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map, map2; uniform float dusk, sink; void main(){ vec3 n=normalize(d); float v=asin(clamp(n.y,-1.,1.))/PI+.5; float a=atan(n.z,n.x)/(2.*PI);
      vec2 uv=vec2(abs(a)<.25?a+.5:fract(a+.5),max(0.,(v-.48)/.52)); uv.y+=sink*(1.-uv.y); vec3 c=texture2D(map,uv).rgb, e=texture2D(map2,uv).rgb; gl_FragColor=vec4(mix(c*c,e*e,dusk)*4.,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m); s.frustumCulled = false; s.renderOrder = -1; return s;
}
function reflections(t) {
  const w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(t.image, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let i = 0; i < w * 4; i++) { const v = p[(h - 1 - y) * w * 4 + i] / 255; f[y * w * 4 + i] = i % 4 === 3 ? 1 : v * v * 4; }
  const d = new THREE.DataTexture(f, w, h, THREE.RGBAFormat, THREE.FloatType); d.mapping = THREE.EquirectangularReflectionMapping; d.needsUpdate = true; const g = new THREE.PMREMGenerator(renderer), e = g.fromEquirectangular(d).texture; g.dispose(); d.dispose(); return e;
}
function glows(list) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n); list.forEach(([x, y, z, r, c, k], i) => { pos.set([x, z, -y], i * 3); col.set([c[0] * k, c[1] * k, c[2] * k], i * 3); size[i] = r; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: U.px },
    vertexShader: 'attribute vec3 color; attribute float size; uniform float px; varying vec3 c; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float s=size*px/-p.z; float k=max(s,2.2); c=color*(s/k)*exp(-max(0.,-p.z-45.)*.0011); gl_PointSize=min(k,220.); }',
    fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); a=a*a*(.35+1.6*a*a*a*a); gl_FragColor=vec4(c*a,1.); }' });
  const p = new THREE.Points(g, m); p.renderOrder = 6; p.frustumCulled = false; return p;
}

const picks = [], floorWins = {}, envMats = [], S = { eggs: [], sky: null, sun: null, info: null, picks, floorWins }; let street, streetMesh, ground, decalMat, cityMat, mirror, env;
const win = (fl, o) => (floorWins[fl] = floorWins[fl] || []).push(o);
async function load() {
  const [gltf, info, sky1, lamp1, sky2, lamp2, sky, dusk, refl] = await Promise.all([model('rooftop.glb'), door.get('rooftop.json').then(b => b.text()).then(JSON.parse),
    tex('light-sky.jpg'), tex('light-lamps.jpg'), tex('light-sky2.jpg'), tex('light-lamps2.jpg'), tex('sky.jpg'), tex('sky-dusk.jpg'), tex('sky-reflect.jpg')]); S.info = info;
  const aniso = Math.min(touch ? 4 : 8, renderer.capabilities.getMaxAnisotropy()); S.sky = skyDome(sky, dusk); scene.add(S.sky); env = reflections(refl);
  for (const t of [sky1, lamp1, sky2, lamp2]) { t.flipY = false; t.anisotropy = 4; } sky1.encoding = sky2.encoding = THREE.sRGBEncoding;
  const sun = S.sun = new THREE.DirectionalLight(new THREE.Color(...info.sunColor), info.sunPower / Math.PI), s = info.sun; sun.position.copy(B(s[0] * 80 + 5, s[1] * 80 + 11, s[2] * 80 + 24)); sun.target.position.copy(B(5, 11, 24)); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 29, bottom: -29, near: 10, far: 160 }); sun.shadow.normalBias = .05; sun.shadow.bias = -.0005; scene.add(sun, sun.target); S.sunHi = sun.color.clone();

  const SG = [[16.2, 6.4, 44], [16, 6.4, 39], [15.8, 6.4, 34.5], [11.5, 6.4, 47.2]].map(p => B(...p)), v3 = v => `vec3(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)})`;
  const LFM = C.lights_fragment_maps.replace(/vec3 lightMapIrradiance = [^;]+;/, `vec3 lampT = texture2D(lampMap, vUv2).rgb; vec3 wN = inverseTransformDirection(normal, viewMatrix);
    vec3 lightMapIrradiance = lightMapTexelToLinear(lightMapTexel).rgb * (${info.skyRange.toFixed(2)} * uDay) * uTint + lampT * lampT * ${info.lightRange.toFixed(2)} + (${SG.map(p => `sg1(vFogW, wN, ${v3(p)})`).join('+')}) * uSign;`);
  if (!LFM.includes('lampT')) throw new Error('light map shader changed');
  const HEAD = 'uniform sampler2D lampMap; uniform float uDay, uSign; uniform vec3 uTint;\nvec3 sg1(vec3 p, vec3 n, vec3 c){ vec3 d=c-p; float r2=dot(d,d); return vec3(1.,.07,.09)*max(0.,dot(n,d)*inversesqrt(r2))/(1.+r2*.16); }\n';
  const shell = (m, k) => { m.defines = { ...m.defines, ...SH }; if (k !== undefined && 'envMapIntensity' in m) { m.envMap = env; envMats.push([m, k]); } return m; };
  const baked = (m, a) => { m.lightMap = a ? sky2 : sky1; m.lightMapIntensity = 1; m.normalScale.y = Math.abs(m.normalScale.y) * -1; m.customProgramCacheKey = () => m.name === 'panel' ? 'sheet' : 'baked'; shell(m, 1);
    m.onBeforeCompile = h => { Object.assign(h.uniforms, { lampMap: { value: a ? lamp2 : lamp1 }, uDay: U.day, uTint: U.tint, uSign: U.sign }); h.fragmentShader = HEAD + h.fragmentShader.replace('#include <lights_fragment_maps>', LFM + '\niblIrradiance=vec3(0.); radiance*=.12+.88*clamp(dot(lightMapIrradiance,vec3(.7)),0.,1.);'); }; };
  const side = [new THREE.Plane(new THREE.Vector3(0, 0, -1), -6.9)];   /* the stand-in rooms are kept only behind the side street windows; the front shows the real rooms */
  const done = new Map(), dress = (m, a) => {
    const key = m.uuid + a; if (done.has(key)) return done.get(key); let r = m; if (m.map) m.map.anisotropy = aniso; if (m.normalMap) m.normalMap.anisotropy = aniso; m.side = THREE.FrontSide; const n = m.name;
    if (n.startsWith('inside')) r = shell(new THREE.MeshBasicMaterial({ map: m.map, color: new THREE.Color(1, 1, 1).multiplyScalar(info.insideRange * 2), clippingPlanes: side }));
    else if (n === 'leaf') { r = shell(new THREE.MeshBasicMaterial({ map: m.map, vertexColors: true, alphaTest: .5, side: THREE.DoubleSide }));
      r.onBeforeCompile = h => { h.uniforms.uDay = U.day; h.vertexShader = 'attribute vec2 lamp; varying vec3 vLamp;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=vec3(lamp.x,1.-lamp.y,(1.-lamp.y)*.42);'); h.fragmentShader = 'uniform float uDay; varying vec3 vLamp;\n' + h.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb*${info.leafRange.toFixed(1)}*(.1+.9*uDay)+vLamp*1.6;`); }; }
    else if (n === 'glass') { m.color.set(0); m.roughness = .03; m.metalness = 0; m.normalScale.set(.35, -.35); m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; shell(m, .3); m.defines.FOG_ADD = ''; }
    else if (n === 'neon') r = new THREE.ShaderMaterial({ defines: { SHELL: '' }, uniforms: { map: { value: m.emissiveMap || m.map }, ...own() }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 u; varying vec3 n,v;\n#include <common>\n#include <fog_pars_fragment>\nvoid main(){ vec3 c=texture2D(map,u).rgb; c*=c; float k=pow(abs(dot(normalize(n),normalize(v))),2.); float b=max(c.r,max(c.g,c.b)); if(c.b<.3&&c.g<.05&&c.r>.8&&(c.b>.2||c.b<.07)){ c=vec3(.36,.004,.008); k=0.; }   /* the Gallery entrance and the falling pixels of the sign: a red light, never a white one */\n gl_FragColor=vec4(c*2.+mix(c,vec3(1.,.8,.7),.3)*b*b*k,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    else if (n === 'sign') r = shell(new THREE.MeshBasicMaterial({ map: m.emissiveMap || m.map, color: new THREE.Color(1.5, 1.5, 1.5) }));
    else if (n === 'signs') r = decalMat = shell(new THREE.MeshBasicMaterial({ map: m.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    else if (n === 'asphalt') r = street = wetRoad(shell(m, .5));
    else if (n === 'city') { m.emissive.set(0xffffff); m.emissiveIntensity = 1.5; cityMat = shell(m, .8); }
    else if (n === 'river') { m.normalScale.set(.16, -.16); m.roughness = .22; shell(m, 1.1); }
    else if (n === 'hill') shell(m);
    else baked(r = a ? m.clone() : m, a);
    r.name = n; done.set(key, r); return r;
  };
  const node = {}, FL = { glass8: 8, glass7: 7, glass2: 2, glass1: 1, inside8: 8, inside7: 7, inside2: 2, inside1: 1 };
  for (const top of [...gltf.scene.children]) { node[top.name] = top; const a = top.name === 'base' ? 1 : 0, fl = FL[top.name]; if (fl) win(fl, top);
    top.traverse(o => { if (!o.isMesh) return; o.material = dress(o.material, a); const n = o.material.name, b = !!o.geometry.attributes.uv2 && n !== 'leaf'; o.castShadow = b || n === 'leaf' || n === 'city'; o.receiveShadow = b; if (n === 'glass') { o.renderOrder = 3; o.userData = { kind: 'floor', floor: fl }; picks.push(o); } if (n === 'signs') o.renderOrder = 2; if (n === 'asphalt') streetMesh = o;
      if (n === 'leaf') { o.geometry.setAttribute('lamp', o.geometry.attributes.uv2); o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: o.material.map, alphaTest: .5 }); } }); }
  scene.add(gltf.scene); S.shell = gltf.scene;
  /* each floor's whole front is one target, so a click or tap between the window bars still counts */
  for (let fl = 1; fl <= 8; fl++) { const [a, b] = FZ[fl], m = new THREE.Mesh(new THREE.PlaneGeometry(12.4, b - a), new THREE.MeshBasicMaterial()); m.position.copy(B(7, -.12, (a + b) / 2)); m.visible = false; m.userData = { kind: 'floor', floor: fl }; scene.add(m); picks.push(m); }
  /* the sun itself: it hangs far behind the hills and sinks behind them on the way down */
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), k = g.createRadialGradient(128, 128, 0, 128, 128, 128); k.addColorStop(0, 'rgba(255,240,200,1)'); k.addColorStop(.13, 'rgba(255,214,130,1)'); k.addColorStop(.17, 'rgba(255,150,60,.55)'); k.addColorStop(.42, 'rgba(255,90,40,.16)'); k.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = k; g.fillRect(0, 0, 256, 256);
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.scale.setScalar(520); scene.add(m); S.disc = m; }
  /* floors 3 to 6 borrow floor 7's walls, a storey lower each time. Their rooms are their own */
  [0, 1, 2, 3].forEach(i => ['floor7', 'glass7', 'inside7'].forEach(n => { const c = node[n].clone(), fl = 6 - i; c.position.y -= FH * (i + 1); if (n !== 'floor7') win(fl, c); c.traverse(o => { if (!o.isMesh) return; o.castShadow = n === 'floor7'; if (o.material.name === 'glass') { o.userData = { kind: 'floor', floor: fl }; picks.push(o); } }); scene.add(c); }));
  ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), shell(new THREE.MeshStandardMaterial({ color: 0x120e12, roughness: .6 }), .9)); ground.rotation.x = -Math.PI / 2; ground.position.y = -1; scene.add(ground);
  const warm = [1, .55, .22], pale = [1, .78, .5], pink = [1, .06, .1], L = [];
  info.lamps.forEach(([x, y, z]) => { L.push([x, y, z, 1.6, pale, 1.3], [x, y, 1.2, 15, warm, .10]); }); info.hill.forEach(([x, y, z], i) => L.push([x, y, z, 3.4, i % 7 ? pale : [.7, .8, 1], 1.0]));
  info.bulbs.forEach(([x, y, z, r]) => L.push([x, y, z, r * 1.5, warm, .75])); info.twinkle.forEach(([x, y, z], i) => L.push([x, y, z, .5, i % 5 ? warm : pale, .8]));
  for (let i = 0; i < 4; i++) L.push([16.2, 6, 45 - i * 3.6, 19, pink, .035]); L.push([11.5, 6, 47.5, 19, pink, .035], [1.3, .6, 2.1, 7, [1, .05, .07], .12]);
  S.glow = glows(L); scene.add(S.glow); renderer.shadowMap.needsUpdate = true; return S;
}

/* ---------- the wet road: the scene drawn once more upside down, then smeared by the road's own bumps ---------- */
function wetRoad(m) {
  m.color.set(0x8a8690); m.roughness = .5; m.metalness = 0; m.normalScale.set(.7, -.7); m.map.wrapS = m.map.wrapT = m.normalMap.wrapS = m.normalMap.wrapT = THREE.RepeatWrapping;
  m.onBeforeCompile = h => { Object.assign(h.uniforms, { tMirror: U.mirror, uRes: U.res, uWet: U.wet });
    h.fragmentShader = 'uniform sampler2D tMirror; uniform vec2 uRes; uniform float uWet;\n' + h.fragmentShader.replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
    { vec2 suv=gl_FragCoord.xy/uRes; vec3 bump=texture2D(normalMap,vUv).xyz*2.-1.; vec3 big=texture2D(normalMap,vUv*.13).xyz*2.-1.; float dist=length(vViewPosition);
      float puddle=smoothstep(-.25,.35,big.x+big.y*.6); float fres=.05+.95*pow(1.-max(0.,dot(normalize(vViewPosition),normal)),4.); vec2 o=bump.xy*vec2(.014,.05)*(.35+.65*puddle)/(1.+dist*.03); vec3 r=vec3(0.);
      for(int i=0;i<8;i++){ float t=float(i); vec2 j=vec2(sin(t*2.4+bump.x*9.),t-1.5)*vec2(.006,.011)*(.5+puddle); r+=texture2D(tMirror,vec2(suv.x+o.x+j.x,1.-suv.y+o.y-j.y)).rgb; } r*=.125;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,r,clamp(fres*(.55+.6*puddle),0.,.92)*uWet); }`); };
  return m;
}
const mirrorCam = new THREE.PerspectiveCamera(), fwd = new THREE.Vector3();
function drawMirror() {
  const w = renderer.domElement.width, h = renderer.domElement.height; if (!mirror || mirror.width !== Math.max(2, w >> 1) || mirror.height !== Math.max(2, h >> 1)) { if (mirror) mirror.dispose(); mirror = new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.mirror.value = mirror.texture; }
  U.res.value.set(w, h); U.px.value = h / (2 * Math.tan(camera.fov * Math.PI / 360));
  const k = camera.position.y < 0 ? 0 : ramp(camera.position.y, 22, 9); U.wet.value = k; if (!k || !streetMesh || !streetMesh.visible) return;
  mirrorCam.copy(camera); camera.getWorldDirection(fwd); mirrorCam.position.y *= -1; fwd.y *= -1; mirrorCam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); mirrorCam.up.x *= -1; mirrorCam.up.z *= -1; mirrorCam.lookAt(fwd.add(mirrorCam.position)); mirrorCam.updateMatrixWorld();
  const hide = [streetMesh, ground, ...(S.under || [])].filter(o => o.visible); hide.forEach(o => o.visible = false); renderer.setRenderTarget(mirror); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null); hide.forEach(o => o.visible = true);
}

/* ---------- the light of the hour. day: 1 = sunset, 0 = dusk. under: 1 = below the street ---------- */
const sunLo = new THREE.Color(1, .22, .08), fogHi = new THREE.Color(.80, .23, .075), fogLo = new THREE.Color(.16, .045, .06), cool = new THREE.Color(.5, .56, 1), white = new THREE.Color(1, 1, 1);
function hour(day, inside) {
  U.day.value = .24 + .76 * day; U.dusk.value = smooth(ramp(day, .8, .12)); U.sink.value = .10 * smooth(ramp(day, 1, .35));
  { const s = S.info.sun, h = Math.hypot(s[0], s[1]), el = .085 - .115 * smooth(ramp(day, 1, .42)); S.disc.position.copy(camera.position).add(B(s[0] / h * 1500, s[1] / h * 1500, el * 1500)); S.disc.material.opacity = ramp(day, .3, .55); } U.tint.value.copy(cool).lerp(white, smooth(ramp(day, .1, .7)));
  S.sun.intensity = inside ? 0 : S.info.sunPower / Math.PI * Math.pow(ramp(day, .3, .95), 1.4); S.sun.color.copy(sunLo).lerp(S.sunHi, ramp(day, .3, 1)); scene.fog.color.copy(fogLo).lerp(fogHi, smooth(ramp(day, .05, .9)));
  U.expo.value = scene.fog.density = 1.75 - .5 * day; for (const [m, k] of envMats) m.envMapIntensity = k * (.22 + .78 * day); if (decalMat) decalMat.color.setScalar(.3 + .5 * day); if (cityMat) cityMat.emissiveIntensity = 1.5 + .8 * (1 - day);
}
export { load, hour, drawMirror, glows, S, B, clamp, smooth, ramp };
