/* The manhole, its shaft and the basement cutaway. */
import { scene } from '../../engine/core.js';
import { cyl, box, B, pipeX, discY } from '../../engine/helpers.js';
import { MY } from './plan.js';
import { M, P } from './materials.js';
import { pick } from './building.js';

/* ---------- manhole + shaft ---------- */
cyl(.86,.86,.02,24,7,MY,.005,M.rim);
const cover=cyl(.78,.78,.06,24,7,MY,.035,M.cover);
box(6.4,6.5,MY-.6,MY+.6,-3,-0.05,M.shaft); box(7.5,7.6,MY-.6,MY+.6,-3,-0.05,M.shaft);
box(6.5,7.5,MY-.6,MY-.5,-3,-0.05,M.shaft); box(6.5,7.5,MY+.5,MY+.6,-3,-0.05,M.shaft);

/* ---------- basement: dollhouse cutaway (south wall removed, soil section around the opening) ---------- */
const B0=MY-5.5, B1=MY+5.5, ZF=-8.6, ZC=-3.0;         /* 10 m wide, 5.6 m tall: close to screen proportions */
const RX0=2, RX1=12;                                   /* interior side walls */
const SX0=9.0, SX1=11.8, SY0=B1-3.6;                   /* stair opening, back right */
box(RX0,RX1,B0,SY0,ZF-.1,ZF,M.conc); box(RX0,SX0,SY0,B1,ZF-.1,ZF,M.conc); box(SX1,RX1,SY0,B1,ZF-.1,ZF,M.conc);
box(RX0,RX1,B0,MY-.5,ZC,ZC+.1,M.conc); box(RX0,RX1,MY+.5,B1,ZC,ZC+.1,M.conc); box(RX0,6.5,MY-.5,MY+.5,ZC,ZC+.1,M.conc); box(7.5,RX1,MY-.5,MY+.5,ZC,ZC+.1,M.conc);
box(RX0-.25,RX1+.25,B1,B1+.25,ZF-3.2,ZC,M.bbrick); box(RX0-.25,RX0,B0,B1,ZF,ZC,M.bbrick); box(RX1,RX1+.25,B0,B1,ZF,ZC,M.bbrick);
/* soil section */
box(-60,RX0-.25,B0-.06,B0,-40,-0.06,M.soil); box(RX1+.25,74,B0-.06,B0,-40,-0.06,M.soil);
box(RX0-.25,RX1+.25,B0-.06,B0,-40,ZF-.1,M.soil); box(RX0-.25,RX1+.25,B0-.06,B0,ZC+.1,-0.06,M.soil);
box(-60,74,B0-.07,B0-.06,-0.06,0,M.walk);
/* stairway dropping away at the back */
box(SX0-.1,SX0,SY0,B1,ZF-3.2,ZF,M.pit); box(SX1,SX1+.1,SY0,B1,ZF-3.2,ZF,M.pit); box(SX0,SX1,SY0-.1,SY0,ZF-3.2,ZF,M.pit); box(SX0,SX1,SY0,B1,ZF-3.3,ZF-3.2,M.pit);
for(let i=0;i<10;i++){ const y0=SY0+i*.36; box(SX0+.1,SX1-.1,y0,y0+.36,ZF-3.2,ZF-(i+1)*.3,M.step,{kind:'stairs'}); }
pick.push(...scene.children.filter(o=>o.userData&&o.userData.kind==='stairs'));
box(SX0-.08,SX0-.02,SY0,B1-.2,ZF,ZF+.95,M.iron); box(SX0-.08,SX1,SY0-.08,SY0-.02,ZF,ZF+.95,M.iron);
/* hanging light, centre of the room */
const lamp = new THREE.Group(); lamp.position.copy(B(7,MY+1.6,ZC)); scene.add(lamp);
const cord = new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,2.0,6), M.iron); cord.position.y=-1.0; lamp.add(cord);
const shadeM = new THREE.Mesh(new THREE.CylinderGeometry(.08,.42,.32,20,1,true), M.shade); shadeM.position.y=-2.1; lamp.add(shadeM);
const bulbM = new THREE.Mesh(new THREE.SphereGeometry(.09,12,8), M.bulb); bulbM.position.y=-2.22; lamp.add(bulbM);
const lampLight = new THREE.PointLight(0xffc78a, 0, 22, 1.3); lampLight.position.y=-2.3; lamp.add(lampLight);
/* plumbing: connections */
const dC={kind:'connections'};
[ZC-.35,ZC-.75].forEach((z,i)=>pick.push(pipeX(RX0,RX1,B1-.35-i*.25,z,.11-i*.02,P.connections,dC)));
[2.5,5.0,8.4].forEach(x=>pick.push(cyl(.09,.09,ZC-ZF-.35,10,x,B1-.35,ZF+(ZC-ZF-.35)/2,P.connections,dC)));
pick.push(pipeX(RX0,RX1-.1,B0+1.2,ZC-.3,.08,P.connections,dC));
/* boiler: making of */
const dM={kind:'making'};
pick.push(cyl(1.0,1.0,3.4,24,3.3,MY+2.6,ZF+1.7,P.making,dM));
pick.push(cyl(1.05,1.05,.12,24,3.3,MY+2.6,ZF+3.42,P.making,dM));
pick.push(cyl(.18,.18,ZC-(ZF+3.4),10,3.3,MY+2.6,(ZC+ZF+3.4)/2,P.making,dM));
pick.push(box(2.1,4.5,MY+1.5,MY+1.62,ZF+.5,ZF+1.4,P.making,dM));
/* fuse box: links */
const dL={kind:'links'};
pick.push(box(RX1-.28,RX1,MY-1.6,MY+0.2,ZF+1.6,ZF+3.1,P.links,dL));
[MY-1.2,MY-0.7,MY-0.2].forEach(y=>pick.push(cyl(.04,.04,ZC-(ZF+3.1),6,RX1-.14,y,(ZC+ZF+3.1)/2,P.links,dL)));
/* gauge board: thanks */
const dT={kind:'thanks'};
pick.push(box(4.4,7.6,B1-.1,B1,ZF+1.3,ZF+2.5,P.thanks,dT));
[5.0,6.0,7.0].forEach(x=>pick.push(discY(.28,x,B1-.14,ZF+1.95,P.thanks,dT)));

export { B1, ZC, ZF, cover, lampLight, lamp };
