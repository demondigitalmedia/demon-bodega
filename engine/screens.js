/* Screens: little looping canvases that also throw coloured light into the room. */
import { DISPLAY, hsh, ctex, UPV, rnd } from './helpers.js';
import { mountScreen } from './media.js';

/* ---- screens: little looping canvases that also throw coloured light into the room ---- */
function grid(x,w,h,c){ x.strokeStyle=c; x.lineWidth=1; x.beginPath(); for(let i=0;i<w;i+=16){ x.moveTo(i,0); x.lineTo(i,h); } for(let j=0;j<h;j+=16){ x.moveTo(0,j); x.lineTo(w,j); } x.stroke(); }
const SCREENS={
  /* the simulator: a hole in perspective and a disc flying it, on a loop */
  fairway(x,w,h,t){ const hz=h*.45, g=x.createLinearGradient(0,0,0,hz); g.addColorStop(0,'#2a4a7a'); g.addColorStop(1,'#f0a868'); x.fillStyle=g; x.fillRect(0,0,w,hz);
    x.fillStyle='#24502a'; x.fillRect(0,hz,w,h-hz);
    x.fillStyle='#4f8a3a'; x.beginPath(); x.moveTo(w*.47,hz); x.lineTo(w*.53,hz); x.lineTo(w*.8,h); x.lineTo(w*.2,h); x.fill();
    for(let i=1;i<15;i++){ const d=i/15, y=hz+d*d*(h-hz), sz=4+d*d*46; [w*(.45-d*.33),w*(.55+d*.33)].forEach(px=>{ x.fillStyle=i%2?'#123018':'#1a3e22'; x.beginPath(); x.moveTo(px,y-sz*2.2); x.lineTo(px-sz*.7,y); x.lineTo(px+sz*.7,y); x.fill(); }); }
    const bx=w*.5, by=hz+4; x.strokeStyle='#ffd23a'; x.lineWidth=2; x.beginPath(); x.moveTo(bx,by); x.lineTo(bx,by-12); x.stroke(); x.fillStyle='#d8d8d8'; x.fillRect(bx-5,by-9,10,3);
    const p=(t%3.4)/3.4, n=Math.floor(Math.min(1,p*1.15)*40), pts=[];
    for(let i=0;i<=40;i++){ const s=i/40; pts.push([w*.5+Math.sin(s*Math.PI)*w*.17*(1-s*1.25), h*.97-(h*.97-by+6)*Math.pow(s,.7)-Math.sin(s*Math.PI)*h*.16*(1-s)]); }
    x.strokeStyle='rgba(255,255,255,.85)'; x.lineWidth=2; x.beginPath(); pts.slice(0,n+1).forEach(([X,Y],i)=>i?x.lineTo(X,Y):x.moveTo(X,Y)); x.stroke();
    const [dx,dy]=pts[n], k=1-n/48; x.fillStyle='#39ff14'; x.beginPath(); x.ellipse(dx,dy,9*k+2,3.5*k+1,0,0,7); x.fill();
    x.fillStyle='rgba(0,0,0,.45)'; x.fillRect(w-130,10,120,30); x.fillStyle='#e8fff8'; x.font=`500 15px ${DISPLAY}`; x.fillText('DIST  '+Math.round(n/40*300)+' FT',w-120,30);
    return [.36,.45,.45]; },
  /* a design turning on a CAD grid: the cart toolbox */
  cad(x,w,h,t,hue){ x.fillStyle='#0b1418'; x.fillRect(0,0,w,h); grid(x,w,h,'rgba(80,160,190,.16)');
    const a=t*.6, ca=Math.cos(a), sa=Math.sin(a), tl=.45, V=[[-1,-.5,-.6],[1,-.5,-.6],[1,.5,-.6],[-1,.5,-.6],[-1,-.5,.6],[1,-.5,.6],[1,.5,.6],[-1,.5,.6],[-.35,.5,0],[-.35,.75,0],[.35,.75,0],[.35,.5,0]];
    const P=V.map(([X,Y,Zv])=>{ const x2=X*ca-Zv*sa, z2=X*sa+Zv*ca, sc=h*.26; return [w*.5+x2*sc, h*.55-(Y*Math.cos(tl)-z2*Math.sin(tl))*sc]; });
    x.strokeStyle=`hsl(${hue},90%,65%)`; x.lineWidth=2; x.beginPath();
    [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],[8,9],[9,10],[10,11]].forEach(([i,j])=>{ x.moveTo(...P[i]); x.lineTo(...P[j]); }); x.stroke();
    return [hue/360,.7,.5]; },
  /* flight paths from the simulator's flight model */
  flight(x,w,h,t,hue){ x.fillStyle='#071012'; x.fillRect(0,0,w,h); grid(x,w,h,'rgba(80,190,160,.14)');
    const path=(s,k)=>[w*.5+(Math.sin(s*Math.PI*.9)*(.08+k*.03)-Math.pow(s,3)*(.18+k*.04))*w, h*.92-s*h*.82];
    for(let k=0;k<4;k++){ x.strokeStyle=`hsla(${(hue+k*30)%360},80%,60%,${k?.4:1})`; x.lineWidth=k?1.5:2.5; x.beginPath(); for(let i=0;i<=60;i++){ const [X,Y]=path(i/60,k); i?x.lineTo(X,Y):x.moveTo(X,Y); } x.stroke(); }
    const [X,Y]=path((t*.35)%1,0); x.fillStyle='#fff'; x.beginPath(); x.arc(X,Y,4,0,7); x.fill(); return [hue/360,.7,.5]; },
  /* a shoe profile under a scan line */
  shoe(x,w,h,t,hue){ x.fillStyle='#120e14'; x.fillRect(0,0,w,h); grid(x,w,h,'rgba(190,140,90,.13)'); const ox=w*.13, oy=h*.74;
    x.strokeStyle=`hsl(${hue},90%,65%)`; x.lineWidth=2.5; x.beginPath(); x.moveTo(ox,oy); x.lineTo(ox+w*.72,oy); x.quadraticCurveTo(ox+w*.76,oy-h*.2,ox+w*.56,oy-h*.26); x.lineTo(ox+w*.33,oy-h*.32);
    x.quadraticCurveTo(ox+w*.2,oy-h*.55,ox+w*.05,oy-h*.5); x.lineTo(ox,oy-h*.22); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(ox-4,oy+9); x.lineTo(ox+w*.74,oy+9); x.stroke(); for(let i=0;i<12;i++){ x.beginPath(); x.moveTo(ox+i*w*.06,oy+9); x.lineTo(ox+i*w*.06+5,oy+16); x.stroke(); }
    const sx=ox+((t*.25)%1)*w*.78; x.strokeStyle='rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(sx,h*.1); x.lineTo(sx,h*.9); x.stroke(); return [hue/360,.7,.5]; },
  reel(x,w,h,t,hue){ x.fillStyle='#07060a'; x.fillRect(0,0,w,h);
    for(let i=0;i<7;i++){ const px=((t*60+i*90)%(w+120))-120; x.globalAlpha=.22+.1*(i%3); x.fillStyle=i%2?`hsl(${hue},90%,60%)`:'#f3e9da'; x.fillRect(px,0,40+i*6,h); }
    x.globalAlpha=1; x.fillStyle='rgba(0,0,0,.2)'; for(let y=0;y<h;y+=4) x.fillRect(0,y,w,1); return [hue/360,.85,.55]; },
  orbs(x,w,h,t,hue){ x.fillStyle='#05040a'; x.fillRect(0,0,w,h); x.globalCompositeOperation='lighter';
    for(let i=0;i<5;i++){ const cx=w*(.5+.38*Math.sin(t*.4+i*1.7)), cy=h*(.5+.35*Math.cos(t*.53+i*2.1)), rr=Math.min(w,h)*(.32+.12*Math.sin(t+i));
      const gr=x.createRadialGradient(cx,cy,0,cx,cy,rr); gr.addColorStop(0,`hsla(${(hue+i*40)%360},90%,60%,.9)`); gr.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=gr; x.fillRect(0,0,w,h); }
    x.globalCompositeOperation='source-over'; return [(((hue+40*Math.sin(t*.4))%360+360)%360)/360,.85,.5]; },
  wave(x,w,h,t,hue){ x.fillStyle='#050608'; x.fillRect(0,0,w,h); x.lineWidth=2;
    for(let k=0;k<5;k++){ x.strokeStyle=`hsla(${(hue+k*25)%360},90%,${55+k*5}%,.9)`; x.beginPath();
      for(let i=0;i<=w;i+=4){ const y=h*.5+Math.sin(i*.03+t*(1.2+k*.3)+k)*h*.18*Math.sin(t*.5+k)+(k-2)*h*.08; i?x.lineTo(i,y):x.moveTo(i,y); } x.stroke(); }
    return [hue/360,.8,.5]; },
  code(x,w,h,t,hue){ x.fillStyle='#06080a'; x.fillRect(0,0,w,h); const lh=13, sc=t*26, base=Math.floor(sc/lh), off=sc%lh;
    for(let i=0;i<h/lh+2;i++){ const n=base+i, y=i*lh-off, ind=Math.floor(hsh(n)*4)*14, len=20+hsh(n+.5)*w*.5;
      x.fillStyle=`hsla(${(hue+hsh(n+.2)*80)%360},80%,65%,.85)`; x.fillRect(10+ind,y,len,6);
      if(hsh(n+.7)>.6){ x.fillStyle='rgba(243,233,218,.6)'; x.fillRect(16+ind+len,y,hsh(n+.9)*60,6); } }
    return [hue/360,.6,.45]; },
  feed(x,w,h,t,hue){ x.fillStyle='#0d0b10'; x.fillRect(0,0,w,h); const pad=10, cols=2, rows=3, top=Math.round(h*.13), tw=(w-pad*3)/2, th=(h-top-pad*5)/3;
    const cyc=Math.floor(t/3.5), ph=(t%3.5)/3.5;
    x.fillStyle='#f3e9da'; x.font=`800 ${Math.round(w*.1)}px ${DISPLAY}`; x.fillText('LATEST POSTS',pad,top-12);
    for(let rr=0;rr<rows;rr++) for(let c=0;c<cols;c++){ const k=rr*cols+c, n=cyc-k, X=pad+c*(tw+pad), Y=top+pad+rr*(th+pad);
      x.fillStyle=`hsl(${(hue+hsh(n)*140)%360},60%,${32+hsh(n+.3)*25}%)`; x.fillRect(X,Y,tw,th);
      x.fillStyle='rgba(255,255,255,.75)'; x.beginPath(); x.arc(X+tw*(.25+hsh(n+.6)*.5),Y+th*.45,th*.18,0,7); x.fill();
      if(k===0&&ph<.12){ x.fillStyle=`rgba(255,255,255,${(1-ph/.12)*.6})`; x.fillRect(X,Y,tw,th); } }
    x.fillStyle='#b9ab9b'; x.font=`500 ${Math.round(w*.045)}px ${DISPLAY}`; x.fillText('PLACEHOLDER FEED',pad,h-12); return [hue/360,.6,.5]; }
};
function addScreen(r,w,h,x,y,z,rotY,data,style,hue,txt,o={}){
  const cw=o.px||320, ch=Math.round(cw*h/w), S=ctex(cw,ch);
  const mat=new THREE.MeshBasicMaterial({map:S.t,toneMapped:false,transparent:!!o.add,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:!o.add,opacity:o.add?.9:1});
  const m=r.K.plane(w,h,mat,x,y,z,rotY,data);
  const n=new THREE.Vector3(0,0,1).applyAxisAngle(UPV,rotY||0), li=o.li??.6;
  const l=o.light===false?null:new THREE.PointLight(0xffffff,li,o.ld??Math.max(3.5,w*2.4),1.6); if(l){ l.position.copy(m.position).addScaledVector(n,o.lo??.6); r.g.add(l); }
  const e={t:rnd()*20,acc:1,paused:false,step(dt){ if(!this.paused) this.t+=dt; this.acc+=dt; if(this.acc<1/24) return; this.acc=0;
    if(this.rest){ if(l){ l.color.setRGB(...this.tint); l.intensity=(this.paused?.35:1)*li; } return; }   /* a real picture or video is on it */
    const c=(typeof style==='function'?style:SCREENS[style])(S.x,cw,ch,this.t,hue);
    if(txt){ S.x.fillStyle='rgba(0,0,0,.5)'; S.x.fillRect(0,ch-22,cw,22); S.x.fillStyle=`hsl(${hue},90%,72%)`; S.x.font=`500 15px ${DISPLAY}`; S.x.fillText(txt,10,ch-6); }
    S.t.needsUpdate=true; if(l){ if(c) l.color.setHSL(c[0],c[1],c[2]); l.intensity=(this.paused?.35:1)*li; } }, tex:S.t, mesh:m};
  const real=data&&data.media&&data.media.src; if(real){ data.media.ctrl=data.ctrl; if(data.media.video&&!data.ctrl) data.ctrl='video'; }
  r.anim.push(e); if(data){ data.screen=e; if(!data.sound&&data.ctrl==='video') data.sound={kind:'screen'}; } if(real) mountScreen(e,data); return m;
}

export { addScreen, SCREENS };
