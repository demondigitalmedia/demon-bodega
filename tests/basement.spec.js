/* In the basement view the building is still up there behind the soil. A tap must never land on it. */
import { test, expect } from '@playwright/test';
import { board, ride, clickOn } from './ride.js';
for(const [shape,size] of [['landscape',{width:1280,height:720}],['phone',{width:412,height:915}]]){
  test('underground, only basement things answer: '+shape,async({page})=>{
    await page.setViewportSize(size); const errs=await board(page);
    for(const f of [390,412]){ await ride(page,f);
      /* every spot on the screen, on a fine grid */
      const seen=await page.evaluate(()=>{ const c=document.getElementById('stage'), t=document.getElementById('tip'), o={}; for(let y=6;y<innerHeight;y+=12) for(let x=6;x<innerWidth;x+=12){ c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:x,clientY:y})); if(!t.hidden) o[t.textContent]=[x,y]; } return o; });
      const names=Object.keys(seen); expect(names.filter(n=>!/^(Plumbing|Boiler|Fuse box|Gauges|Stairs)/.test(n)),'frame '+f).toEqual([]);
      if(f===412){ expect(names.length).toBeGreaterThanOrEqual(shape==='phone'?4:5); await page.mouse.click(...seen[names.find(n=>/^Boiler/.test(n))]); await expect(page.locator('#mTitle')).toHaveText('Making of'); await page.keyboard.press('Escape'); await expect(page.locator('#modal')).toBeHidden(); } }
    await page.evaluate(()=>{ const c=document.getElementById('stage'); for(let y=6;y<innerHeight*.3;y+=12) for(let x=6;x<innerWidth;x+=12) c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:x,clientY:y})); document.getElementById('mClose').click(); });
    await expect(page.locator('#shotName')).toHaveText('The basement'); await expect(page.locator('#inHint')).toBeHidden();
    await ride(page,257); await clickOn(page,/Gallery/); await expect(page.locator('#inHint')).toBeVisible(); expect(errs).toEqual([]);   /* back above ground, the windows answer again */
  });
}
