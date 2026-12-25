/* Does the ride work? Loads it, takes the track, goes into every floor, zooms into a piece, comes back out. */
import { test, expect } from '@playwright/test';
import { frame, board, ride, clickOn } from './ride.js';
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
