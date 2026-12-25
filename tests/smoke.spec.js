/* Does the ride work? Loads it, takes the track, goes into every floor, zooms into a piece, comes back out. */
import { test, expect } from '@playwright/test';
const frame=async p=>+(await p.locator('#frNum').textContent());
async function board(page){
  const errs=[]; page.on('pageerror',e=>errs.push(String(e))); page.on('console',m=>{ if(m.type()==='error'&&!/favicon/.test(m.location().url)) errs.push(m.text()); });
  await page.goto('/'); await expect(page.locator('#hud')).toHaveClass(/on/,{timeout:30000}); return errs;
}
async function ride(page,f){ await page.evaluate(f=>scrollTo(0,(f-75)/337*(document.documentElement.scrollHeight-innerHeight)),f); await expect.poll(()=>frame(page),{timeout:20000}).toBe(f); }
/* sweep the mouse until the hover label says what we want, then click there */
async function clickOn(page,want){
  const box=page.viewportSize(), tip=page.locator('#tip');
  for(let y=box.height*.5,k=0;k<14;k++){ y=box.height*(.5+(k%2?1:-1)*Math.ceil(k/2)*.06);
    for(let x=box.width*.2;x<box.width*.8;x+=70){ await page.mouse.move(x,y);
      const t=await tip.evaluate(e=>e.hidden?'':e.textContent); if(t&&want.test(t)){ await page.mouse.click(x,y); return t; } } }
  throw new Error('nothing on screen labelled '+want);
}
test('rides the track from roof to basement',async({page})=>{
  const errs=await board(page), shot=page.locator('#shotName');
  await expect(shot).toHaveText('Sky and sign');
  await ride(page,257); await expect(shot).toHaveText('Gallery floor'); await expect(page.locator('.tag',{hasText:'The Gallery'})).toBeVisible();
  await ride(page,328); await expect(shot).toHaveText('Street level'); await expect(page.locator('.tag',{hasText:'Demon Bodega'})).toBeVisible();
  await ride(page,412); await expect(shot).toHaveText('The basement'); await expect(page.locator('.tag',{hasText:'Making of'})).toBeVisible();
  expect(errs).toEqual([]);
});
for(const [name,f,label] of [['Penthouse',104,/Penthouse/],['Flightline DG',127,/Flightline DG/],['Project 4',150,/Project 4/],['Project 1',224,/Project 1/],['The Gallery',257,/Gallery/],['Demon Bodega',328,/Demon Bodega/]]){
  test('goes into '+name+' and back out',async({page})=>{
    const errs=await board(page); await ride(page,f); await clickOn(page,label);
    await expect(page.locator('#shotName')).toHaveText('Inside · '+name); await expect(page.locator('#chevR')).toHaveCSS('opacity','1');
    await expect(page.locator('#audioBtn')).toHaveText('Sound on');
    const piece=await clickOn(page,/^(?!.*(peaker|Sub|Basket))./); const card=page.locator('#focus');
    await expect(card).toBeVisible(); await expect(page.locator('#fTitle')).toHaveText(piece.split(' · ').slice(1).join(' · ')); await page.waitForTimeout(1200);
    await page.keyboard.press('Escape'); await expect(card).toBeHidden(); await page.waitForTimeout(900);
    await page.keyboard.press('Escape'); await expect(page.locator('#inHint')).toBeHidden(); await expect(page.locator('#shotName')).not.toContainText('Inside');
    expect(await frame(page)).toBe(f); expect(errs).toEqual([]);
  });
}
