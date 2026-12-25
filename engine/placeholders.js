/* Generated placeholder art: brick, posters, paintings, photos, shirts. */
import { ctex, rnd, setSeed, DISPLAY } from './helpers.js';

/* ---- textures ---- */
function brickTex(base,mortar,rx,ry){
  const S=ctex(256,256,(g,w,h)=>{ g.fillStyle=mortar; g.fillRect(0,0,w,h); const bh=16,bw=48;
    for(let row=0;row*bh<h;row++){ const off=row%2?bw/2:0; for(let x=-bw;x<w+bw;x+=bw){ g.globalAlpha=.7+rnd()*.3; g.fillStyle=base; g.fillRect(x+off+1,row*bh+1,bw-3,bh-3); } }
    g.globalAlpha=1; });
  S.t.wrapS=S.t.wrapT=THREE.RepeatWrapping; S.t.repeat.set(rx,ry); return S.t;
}
/* placeholder artwork in a few families; every piece is seeded so it stays the same between visits */
function paint(kind,seed,w,h,label,hue){
  setSeed(seed*977+13); const S=ctex(w,h), x=S.x; let G=null;
  if(kind==='poster'){
    const acc=`hsl(${hue} 90% 60%)`, acc2=`hsl(${(hue+180)%360} 70% 55%)`;
    x.fillStyle='#120f16'; x.fillRect(0,0,w,h); const st=seed%4;
    if(st===0){ x.fillStyle=acc; x.beginPath(); x.arc(w*.6,h*.38,Math.min(w,h)*.3,0,7); x.fill(); }
    else if(st===1){ for(let i=0;i<9;i++){ x.globalAlpha=.85; x.fillStyle=i%2?acc:acc2; x.fillRect(0,h*.06+i*h*.065,w*(.3+rnd()*.7),h*.035); } x.globalAlpha=1; }
    else if(st===2){ x.fillStyle=acc; x.fillRect(w*.08,h*.08,w*.84,h*.55); x.fillStyle=acc2; x.beginPath(); x.moveTo(w*.08,h*.63); x.lineTo(w*.92,h*.08); x.lineTo(w*.92,h*.63); x.fill(); }
    else { for(let i=0;i<14;i++){ x.strokeStyle=i%3?acc:'#f3e9da'; x.lineWidth=2+rnd()*6; x.beginPath(); x.arc(w*.5,h*.38,6+i*Math.min(w,h)*.03,0,Math.PI*(1+rnd())); x.stroke(); } }
    const fs=Math.round(Math.min(h*.11,w*.13));
    x.fillStyle='#f3e9da'; x.font=`800 ${fs}px ${DISPLAY}`; x.fillText(label,w*.08,h*.84);
    x.fillStyle='#b9ab9b'; x.font=`500 ${Math.round(fs*.42)}px ${DISPLAY}`; x.fillText('PLACEHOLDER',w*.08,h*.93);
    /* what glows under the black light */
    G=ctex(w,h,(g)=>{ g.fillStyle='#000'; g.fillRect(0,0,w,h); g.strokeStyle=`hsl(${(hue+60)%360} 100% 55%)`; g.lineWidth=Math.max(3,w*.012); g.strokeRect(w*.05,h*.05,w*.9,h*.9);
      g.fillStyle=`hsl(${hue} 100% 50%)`; g.font=`800 ${fs}px ${DISPLAY}`; g.fillText(label,w*.08,h*.84); });
  } else if(kind==='art'||kind==='mural'){
    x.fillStyle=`hsl(${(hue+20)%360} 25% ${kind==='mural'?14:88}%)`; x.fillRect(0,0,w,h);
    const n=kind==='mural'?34:6+Math.floor(rnd()*7);
    for(let i=0;i<n;i++){ const t=rnd(); x.globalAlpha=.55+rnd()*.45; const col=`hsl(${(hue+rnd()*140-70+360)%360} ${50+rnd()*40}% ${30+rnd()*40}%)`; x.fillStyle=col; x.strokeStyle=col;
      if(t<.4){ x.beginPath(); x.arc(rnd()*w,rnd()*h,(.05+rnd()*.22)*Math.min(w,h),0,7); x.fill(); }
      else if(t<.75){ x.fillRect(rnd()*w*.85,rnd()*h*.85,(.06+rnd()*.35)*w,(.05+rnd()*.35)*h); }
      else { x.lineWidth=2+rnd()*10; x.beginPath(); x.moveTo(rnd()*w,rnd()*h); x.bezierCurveTo(rnd()*w,rnd()*h,rnd()*w,rnd()*h,rnd()*w,rnd()*h); x.stroke(); } }
    x.globalAlpha=1;
  } else if(kind==='photo'){
    const gr=x.createLinearGradient(0,0,0,h); gr.addColorStop(0,`hsl(${hue} 50% 70%)`); gr.addColorStop(.6,`hsl(${(hue+30)%360} 45% 45%)`); gr.addColorStop(1,`hsl(${(hue+60)%360} 30% 18%)`);
    x.fillStyle=gr; x.fillRect(0,0,w,h);
    x.fillStyle=`hsl(${(hue+200)%360} 25% 15%)`; x.beginPath(); x.moveTo(0,h); for(let i=0;i<=8;i++) x.lineTo(i*w/8,h*(.55+rnd()*.2)); x.lineTo(w,h); x.fill();
    x.fillStyle='rgba(255,255,255,.85)'; x.beginPath(); x.arc(w*(.2+rnd()*.6),h*.25,h*.07,0,7); x.fill();
    x.strokeStyle='#f4f0e8'; x.lineWidth=Math.max(4,w*.06); x.strokeRect(0,0,w,h);
  } else if(kind==='text'){
    x.fillStyle='#efe9dc'; x.fillRect(0,0,w,h); x.fillStyle='#1a1614'; x.font=`800 ${Math.round(h*.1)}px ${DISPLAY}`; x.fillText(label.toUpperCase(),w*.08,h*.17);
    for(let i=0;i<12;i++){ x.fillStyle='rgba(26,22,20,.55)'; x.fillRect(w*.08,h*(.27+i*.055),w*(.5+rnd()*.35),h*.018); }
  }
  S.t.needsUpdate=true; return {t:S.t,glow:G&&G.t};
}
function teeTex(col,mark,logo){ return ctex(128,150,(g)=>{ g.clearRect(0,0,128,150); g.fillStyle=col; g.beginPath();
  g.moveTo(42,8);g.lineTo(86,8);g.lineTo(124,30);g.lineTo(110,58);g.lineTo(96,50);g.lineTo(96,146);g.lineTo(32,146);g.lineTo(32,50);g.lineTo(18,58);g.lineTo(4,30);g.closePath(); g.fill();
  g.fillStyle='rgba(0,0,0,.3)'; g.beginPath(); g.arc(64,8,13,0,Math.PI); g.fill(); g.fillStyle=mark; if(logo){ g.font=`800 30px ${DISPLAY}`; g.textAlign='center'; g.fillText(logo,64,84); } else g.fillRect(48,56,32,26); }).t; }

export { paint, teeTex, brickTex };
