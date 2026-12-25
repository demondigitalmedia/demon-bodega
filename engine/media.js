/* Real media files: pictures and video for the pieces. Every file has a placeholder behind it, and a file that will not load leaves it there. */
import { artMat } from './rooms.js';
import { refreshCard } from './warp.js';

const isVideo=url=>/\.(mp4|m4v|webm|mov|ogv)([?#]|$)/i.test(url);
const warned=new Set();
function mediaFailed(url,why){ if(warned.has(url)) return; warned.add(url); console.warn(`Media file did not load, keeping the placeholder: ${url}${why?' ('+why+')':''}`); }

/* paint a picture or a video frame onto a canvas: turns phone photos upright and keeps huge files from filling the phone's memory */
function toTexture(src,w,h){
  const k=Math.min(1,2048/Math.max(w,h)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*k)); c.height=Math.max(1,Math.round(h*k));
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);
  const dot=document.createElement('canvas'); dot.width=dot.height=1; const x=dot.getContext('2d'); x.drawImage(c,0,0,1,1); const p=x.getImageData(0,0,1,1).data;
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=4;
  return {t,canvas:c,aspect:w/h,tint:[p[0]/255,p[1]/255,p[2]/255]};
}
function loadImage(url){ return new Promise((ok,no)=>{ const i=new Image(); i.crossOrigin='anonymous';
  i.onload=()=>{ try{ ok(toTexture(i,i.naturalWidth||1024,i.naturalHeight||1024)); }catch(e){ no(e); } }; i.onerror=()=>no(new Error('missing, blocked or not a picture')); i.src=url; }); }
/* the first frame of a video, then the video is let go until someone plays it */
function loadFirstFrame(url){ return new Promise((ok,no)=>{ const v=document.createElement('video'); v.crossOrigin='anonymous'; v.muted=true; v.playsInline=true; v.preload='auto';
  const done=()=>{ v.onloadeddata=v.onerror=null; v.removeAttribute('src'); v.load(); };
  v.onloadeddata=()=>{ try{ ok(toTexture(v,v.videoWidth,v.videoHeight)); }catch(e){ no(e); } done(); };
  v.onerror=()=>{ no(new Error('missing, blocked or not a playable video')); done(); }; v.src=url; v.load(); }); }
/* hands back the picture, or null after a warning */
const loadPicture=url=>(isVideo(url)?loadFirstFrame(url):loadImage(url)).catch(e=>{ mediaFailed(url,e.message); return null; });

/* the largest shape of this aspect that fits the space the placeholder had */
function fit(w,h,aspect){ return aspect>w/h?[w,w/aspect]:[h*aspect,h]; }
function reshape(mesh,aspect){ const g=mesh.geometry.parameters; mesh.slotBox=mesh.slotBox||[g.width,g.height]; const [w,h]=fit(...mesh.slotBox,aspect);
  if(Math.abs(w-g.width)>1e-4||Math.abs(h-g.height)>1e-4){ mesh.geometry.dispose(); mesh.geometry=new THREE.PlaneGeometry(w,h); } mesh.userData._fi=null; return [w,h]; }

/* a file that did not load: the placeholder stays, and so do the sounds it makes */
function failMedia(d){ const m=d.media; m.state='failed'; const f=m.onFail; m.onFail=null; if(f) f(); }

/* a still piece on a wall: swap the art in and let the frame take its shape */
function mountPicture(mesh,frameMesh,fr,d){
  const m=d.media; m.mounted=true;
  loadPicture(m.src).then(p=>{ if(!p){ failMedia(d); return; } m.state='ok';
    const mat=mesh.material, glow=!!mat.emissiveMap; const [w,h]=reshape(mesh,p.aspect);
    mesh.material=artMat(p.t,glow?p.t:null); if(glow) mesh.material.emissiveIntensity=.2;
    if(frameMesh){ frameMesh.geometry.dispose(); frameMesh.geometry=new THREE.BoxGeometry(w+fr*2,h+fr*2,.05); }
    refreshCard(); });
}
/* a screen: a still, or the first frame of a video, resting on it until someone zooms in */
function mountScreen(screen,d){
  const m=d.media, mesh=screen.mesh; m.mounted=true;
  loadPicture(m.src).then(p=>{ if(!p){ if(!m.ctrl) d.ctrl=null; failMedia(d); refreshCard(); return; } m.state='ok';
    reshape(mesh,p.aspect); screen.rest=p.t; screen.tint=p.tint; if(!d._vid){ mesh.material.map=p.t; mesh.material.needsUpdate=true; }
    if(!m.video) d.ctrl=null;   /* nothing to play or pause on a still */
    refreshCard(); });
}

export { isVideo, mediaFailed, failMedia, loadPicture, reshape, mountPicture, mountScreen };
