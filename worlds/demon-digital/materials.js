/* Materials for the building, the street and the basement. */
import { std } from '../../engine/helpers.js';

/* ---------- materials ---------- */
const M = {
  asphalt:std('#0d0d10',{r:.35}), walk:std('#4a4744',{r:.5}), ground:std('#121611',{r:.9}),
  water:std('#1e2f62',{r:.12,m:.35,e:'#3a2650',ei:.35}),
  brick:std('#6a2817',{r:.85}), stone:std('#b4a184',{r:.7}), iron:std('#1f2731',{r:.5,m:.3}),
  store:std('#0a0a0c',{r:.4,m:.2}), nook:std('#050407',{r:.95}), awning:std('#101013',{r:.6}),
  bodega:std('#1a0d06',{r:.1,e:'#ff8a38',ei:1.5}), door:std('#1a0008',{r:.2,e:'#f2195a',ei:1.6}),
  plant:std('#16341a',{r:.8}), wood:std('#3f2a1a',{r:.85}), city:std('#16192a',{r:.7}), cityGlow:std('#100c08',{e:'#ffb066',ei:1}),
  paint:std('#bdbdb5',{r:.5}), bark:std('#1e140e',{r:.9}), leaf:std('#3a4a14',{r:.8}),
  panel:std('#2a0610',{r:.5,e:'#5a0a16',ei:.6}), cover:std('#2a2520',{r:.45,m:.7}), rim:std('#0f0d0c',{r:.6,m:.5}),
  shaft:new THREE.MeshBasicMaterial({color:0x000000}),
  soil:std('#1d140f',{r:.95}), conc:std('#4a4440',{r:.85,side:true}), bbrick:std('#5a2618',{r:.9,side:true}),
  pit:new THREE.MeshBasicMaterial({color:0x020102}), step:std('#3a3532',{r:.9}),
  bulb:std('#fff2d6',{e:'#ffd08a',ei:0}), shade:std('#1c1f22',{r:.5,m:.4,side:true})
};
/* basement props: one material per prop so each can light up on hover */
const P = {
  connections:std('#8a4a2a',{r:.4,m:.7,e:'#ff7a3a',ei:0}),
  making:std('#2e3a36',{r:.5,m:.6,e:'#ffb15c',ei:0}),
  links:std('#4a4f55',{r:.5,m:.5,e:'#7fd0ff',ei:0}),
  thanks:std('#2c2620',{r:.6,m:.3,e:'#ffe0a0',ei:0})
};

export { M, P };
