/* Everything around the building: street, waterfront, hillside, the U of neighbors, the park. */
import { scene } from '../../engine/core.js';
import { box, sphere, std, cyl, B } from '../../engine/helpers.js';
import { MY } from './plan.js';
import { M } from './materials.js';

/* ---------- ground, street, water ---------- */
const SHORE=38;   /* the U of buildings ends here; park, promenade and river beyond */
box(-60,80,-70,MY-.5,-0.05,0,M.asphalt); box(-60,80,MY+.5,SHORE,-0.05,0,M.asphalt);
box(-60,6.5,MY-.5,MY+.5,-0.05,0,M.asphalt); box(7.5,80,MY-.5,MY+.5,-0.05,0,M.asphalt);
box(-400,400,-400,MY-.5,-0.15,-0.06,M.ground); box(-400,400,MY+.5,SHORE,-0.15,-0.06,M.ground);
box(-400,6.5,MY-.5,MY+.5,-0.15,-0.06,M.ground); box(7.5,400,MY-.5,MY+.5,-0.15,-0.06,M.ground);
box(-12,18.5,-4.5,0,0,0.15,M.walk); box(14,18.5,0,SHORE,0,0.15,M.walk);
for(let i=0;i<9;i++){ const x=-6+i*2.4; box(x,x+1.2,-13,-8.5,0,0.012,M.paint); }
[[-8,-3],[-14,-3],[-20,-3],[17.5,6],[17.5,16],[26,-3]].forEach(([x,y])=>{ box(x-.2,x+.2,y-.2,y+.2,.15,6,M.bark); sphere(3.2,x,y,8,M.leaf); });

/* ---------- waterfront: park, promenade, seawall, river, far bank ---------- */
let nseed=7; const nr=()=>{ nseed=(nseed*16807)%2147483647; return nseed/2147483647; };
const grassM=std('#1a2416',{r:.95}), treeD=std('#1d2f1c',{r:.9}), treeF=std('#162418',{r:.9}), hillM=std('#1b1a2c',{r:1});
const lampGlow=std('#fff0d0',{e:'#ffcf8a',ei:2.2});
box(-400,400,SHORE,56,-0.12,0.1,grassM);                    /* park behind the U */
box(-400,400,56,57.8,0,0.14,M.walk);                        /* promenade */
box(-400,400,57.62,57.7,0.14,1.1,M.iron);                   /* railing */
box(-400,400,57.8,58.3,-1.4,0.14,M.stone);                  /* seawall */
box(-400,400,58.3,175,-1.0,-0.7,M.water);                   /* the river */
box(-400,400,175,700,-0.7,0.5,grassM);                      /* far bank */
for(let x=-110;x<=130;x+=9){ const h=5+nr()*2.5; box(x-.15,x+.15,54.6,54.9,0.1,h-2,M.bark); sphere(2.2+nr()*1.2,x+nr(),54.75,h,M.leaf); }
for(let x=-108;x<=132;x+=14){ box(x-.06,x+.06,57.1,57.22,0.14,3.6,M.iron); sphere(.22,x,57.16,3.75,lampGlow); }
for(let x=-420;x<=420;x+=6+nr()*5){ const y=180+nr()*26, h=8+nr()*9; cyl(2.6+nr()*2,0,h,7,x,y,0.5+h/2,nr()>.5?treeD:treeF); }
/* the hillside across the river: one long slope rising from the far-bank trees to a ridge, facing the town */
function hillH(x,y){ const t=Math.min(1,Math.max(0,(y-190)/330)), s=t*t*(3-2*t); return .45 + s*(55 + 12*Math.sin(x*.011+1.3) + 7*Math.sin(x*.027)); }
{ const hg=new THREE.PlaneGeometry(1500,420,150,60); hg.rotateX(-Math.PI/2); hg.translate(-350,0,-400);
  const pa=hg.attributes.position; for(let i=0;i<pa.count;i++){ pa.setY(i, hillH(pa.getX(i), -pa.getZ(i))); }
  hg.computeVertexNormals(); scene.add(new THREE.Mesh(hg,hillM)); }
/* hillside lights: neighborhoods in loose street grids plus a few taller buildings near the base.
   Each light carries a phase value so they can be animated later. */
const hillLights=(()=>{
  const pos=[], col=[], phase=[];
  const pal=[[1,.81,.54],[1,.95,.88],[1,.7,.42],[.66,.78,1],[1,.45,.4]];
  const add=(x,y,z,ci)=>{ pos.push(x,z,-y); col.push(...pal[ci]); phase.push(nr()); };
  for(let k=0;k<22;k++){
    const cx=-900+nr()*1150, cy=215+nr()*265, n=25+Math.floor(nr()*55), ang=nr()*Math.PI, ca=Math.cos(ang), sa=Math.sin(ang);
    for(let i=0;i<n;i++){
      const u=(Math.floor(nr()*8)-4)*7+nr()*2, v=(nr()-.5)*40, x=cx+u*ca-v*sa, y=cy+u*sa+v*ca;
      if(y<200||y>600||x<-1090||x>390) continue;
      const r=nr(), ci = r<.6?0 : r<.8?1 : r<.9?2 : r<.97?3 : 4;
      add(x,y,hillH(x,y)+1+nr()*2,ci);
    }
  }
  for(let k=0;k<9;k++){ const x=-700+nr()*900, y=205+nr()*40, fl=4+Math.floor(nr()*8);
    for(let f=0;f<fl;f++) if(nr()<.7) add(x+nr()*3,y,hillH(x,y)+2+f*3.2, nr()<.7?1:0); }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('phase',new THREE.Float32BufferAttribute(phase,1));
  const m=new THREE.Points(g,new THREE.PointsMaterial({size:1.8,sizeAttenuation:true,vertexColors:true,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));
  m.name='hillLights'; scene.add(m); return m;
})();

/* ---------- the neighborhood: a U of low buildings nesting the bodega building, park behind ---------- */
const litM=std('#120c06',{e:'#ffb066',ei:1.1}), darkWin=std('#0d1118',{r:.2,m:.4}), corniceM=std('#cdbfa6',{r:.7}), roofM=std('#2a2226',{r:.8});
function gable(x0,x1,y0,y1,z,ph,mat){
  const w=x1-x0, sh=new THREE.Shape(); sh.moveTo(-w/2-.15,0); sh.lineTo(w/2+.15,0); sh.lineTo(0,ph); sh.lineTo(-w/2-.15,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:y1-y0,bevelEnabled:false}); const m=new THREE.Mesh(g,mat);
  m.position.set((x0+x1)/2,z,-y1); scene.add(m); return m;
}
/* faces: which sides get windows. s = toward the front street, e / w = toward the bodega building */
function house(x0,x1,y0,y1,h,col,roof,faces,shop){
  box(x0,x1,y0,y1,0,h,std(col,{r:.85}));
  if(roof==='gable') gable(x0,x1,y0,y1,h,2.2,roofM); else box(x0-.1,x1+.1,y0-.1,y1+.1,h-.35,h,corniceM);
  faces.forEach(fc=>{
    const isShop = shop && fc==='s', z0 = isShop?4.4:1.3;
    if(fc==='s'){
      if(isShop){ box(x0+.5,x1-.5,y0-.05,y0-.01,.5,3.2,litM); box(x0+.2,x1-.2,y0-1.4,y0,3.4,3.9,std(shop,{r:.6})); }
      for(let z=z0; z+1.5<h-.5; z+=3) for(let x=x0+.8; x+1.0<=x1-.6; x+=1.7) box(x,x+1.0,y0-.05,y0-.01,z,z+1.5, nr()<.6?litM:darkWin);
    } else {
      const fx = fc==='e' ? x1 : x0, a = fc==='e' ? fx+.01 : fx-.05, b = fc==='e' ? fx+.05 : fx-.01;
      box(a,b,(y0+y1)/2-.5,(y0+y1)/2+.5,.15,2.3,std('#2a1a12',{e:'#ff9a50',ei:.25}));
      for(let z=z0+ (fc!=='s'?3:0); z+1.5<h-.5; z+=3) for(let y=y0+.8; y+1.0<=y1-.6; y+=1.7) box(a,b,y,y+1.0,z,z+1.5, nr()<.6?litM:darkWin);
    }
  });
}
/* west arm, across the alley, faces turned in */
house(-19,-10, 0, 9, 9,  '#c9b48e','flat',['s','e'],'#1f3a2e');
house(-19,-10, 9,18, 11, '#4f6a5e','flat',['e']);
house(-19,-10,18,30, 12.5,'#3e4f6a','flat',['e']);
/* east arm, across the side street, faces turned in */
house(26,35, 0, 9, 9.5, '#5a3a5e','flat',['s','w'],'#2a3a5e');
house(26,35, 9,18, 12,  '#7a3b2a','flat',['w']);
house(26,35,18,30, 11,  '#b5832f','flat',['w']);
/* back of the U, behind the bodega building */
[[-19,-8,13,'#7a3b2a','gable'],[-8,4,11,'#b5832f','flat'],[4,14,12,'#5a3a5e','gable'],[14,24,10.5,'#c9b48e','flat'],[24,35,13.5,'#4f6a5e','gable']]
  .forEach(([a,b,h,c,r])=>house(a,b,30,38,h,c,r,['s']));
box(-20,36,-4.5,0,0,0.15,M.walk);
[-14,24,32].forEach(x=>{ box(x-.06,x+.06,-4.0,-3.88,.15,4.2,M.iron); sphere(.24,x,-3.94,4.35,lampGlow); });
/* park behind the U: gazebo, benches, trees */
const GY=47;
for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; box(7+Math.cos(a)*2.4-.07,7+Math.cos(a)*2.4+.07,GY+Math.sin(a)*2.4-.07,GY+Math.sin(a)*2.4+.07,.1,2.7,corniceM); }
cyl(3.0,0,1.6,8,7,GY,3.5,roofM); box(4.6,9.4,GY-2.4,GY+2.4,.1,.25,corniceM);
const gz=new THREE.PointLight(0xffcf8a,.9,9,1.5); gz.position.copy(B(7,GY,2.4)); scene.add(gz);
[[-8,42],[20,43],[-17,49],[31,50],[-26,44],[40,45],[-4,52],[18,52]].forEach(([x,y])=>{ box(x-.15,x+.15,y-.15,y+.15,.1,3.5,M.bark); sphere(2+nr(),x,y,5,M.leaf); });
[[2,51.5],[12,51.5]].forEach(([x,y])=>box(x-.9,x+.9,y-.25,y+.25,.1,.55,std('#3a2416',{r:.6})));
