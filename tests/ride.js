/* Shared by the tests: load the page, go to a frame, click something by its label. */
import { expect } from '@playwright/test';
export const frame=async p=>+(await p.locator('#frNum').textContent());
export async function board(page){
  const errs=[]; page.on('pageerror',e=>errs.push(String(e))); page.on('console',m=>{ if(m.type()==='error'&&!/favicon/.test(m.location().url)) errs.push(m.text()); });
  await page.goto('/'); await expect(page.locator('#hud')).toHaveClass(/on/,{timeout:30000}); return errs;
}
export async function ride(page,f){ await page.evaluate(f=>scrollTo(0,(f-75)/337*(document.documentElement.scrollHeight-innerHeight)),f); await expect.poll(()=>frame(page),{timeout:20000}).toBe(f); }
/* sweep the mouse until the hover label says what we want, then click there */
export async function clickOn(page,want){
  const box=page.viewportSize(), tip=page.locator('#tip');
  for(let y=box.height*.5,k=0;k<14;k++){ y=box.height*(.5+(k%2?1:-1)*Math.ceil(k/2)*.06);
    for(let x=box.width*.2;x<box.width*.8;x+=70){ await page.mouse.move(x,y);
      const t=await tip.evaluate(e=>e.hidden?'':e.textContent); if(t&&want.test(t)){ await page.mouse.click(x,y); return t; } } }
  throw new Error('nothing on screen labelled '+want);
}
