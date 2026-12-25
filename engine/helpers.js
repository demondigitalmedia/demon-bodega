/* Shape, colour and maths helpers. All coordinates are Blender metres, Z up. */
import { scene } from './core.js';

/* ---------- helpers (all coordinates are Blender metres, Z up) ---------- */
const lin = h => { const m=typeof h==='string'&&h.match(/^hsl\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/); return (m?new THREE.Color().setHSL((+m[1]%360)/360,+m[2]/100,+m[3]/100):new THREE.Color(h)).convertSRGBToLinear(); };
const B = (x,y,z) => new THREE.Vector3(x,z,-y);
function std(hex, o={}){
  const m = new THREE.MeshStandardMaterial({color:lin(hex), roughness:o.r??0.8, metalness:o.m??0});
  m.emissive = lin(o.e||'#000000'); m.emissiveIntensity=o.ei??1;
  if(o.side) m.side=THREE.DoubleSide;
  return m;
}
function box(x0,x1,y0,y1,z0,z1,mat,data){
  const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0, z1-z0, y1-y0),mat); m.position.set((x0+x1)/2,(z0+z1)/2,-(y0+y1)/2);
  if(data) m.userData=data; scene.add(m); return m;
}
function cyl(r1,r2,h,seg,cx,cy,cz,mat,data){ const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,h,seg),mat); m.position.set(cx,cz,-cy); if(data) m.userData=data; scene.add(m); return m; }
function pipeX(x0,x1,y,z,r,mat,data){ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,x1-x0,12),mat); m.rotation.z=Math.PI/2; m.position.set((x0+x1)/2,z,-y); if(data) m.userData=data; scene.add(m); return m; }
function discY(r,cx,cy,cz,mat,data){ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.06,20),mat); m.rotation.x=Math.PI/2; m.position.set(cx,cz,-cy); if(data) m.userData=data; scene.add(m); return m; }
function sphere(r,cx,cy,cz,mat){ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat); m.position.set(cx,cz,-cy); scene.add(m); return m; }
function textPlane(draw, w, h, px, cx, cy, cz){
  const c=document.createElement('canvas'); c.width=px; c.height=Math.round(px*h/w);
  draw(c.getContext('2d'), c.width, c.height);
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=4;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({map:t, transparent:true}));
  m.position.set(cx,cz,-cy); scene.add(m); return m;
}
const DISPLAY='"Big Shoulders Display","Oswald","Arial Narrow",Impact,sans-serif';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const ramp=(f,a,b)=>clamp((f-a)/(b-a),0,1);
const smooth=x=>x*x*(3-2*x);
const UPV=new THREE.Vector3(0,1,0);
let seedR=1; const setSeed=n=>{ seedR=n; };   /* seeded random: placeholders stay the same between visits */
const rnd=()=>((seedR=(seedR*16807)%2147483647)/2147483647);
const hsh=n=>{ const s=Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s); };
function ctex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); if(draw) draw(x,w,h); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=4; return {c,x,t}; }

export { ramp, smooth, std, B, setSeed, ctex, DISPLAY, UPV, rnd, hsh, lin, clamp, box, sphere, cyl, textPlane, pipeX, discY };
