/* The rooftop look test: loads clean, draws, and turns when dragged, at desktop, tablet and phone sizes. */
import { test, expect } from '@playwright/test';
for(const [name,width,height] of [['desktop',1600,900],['tablet',1280,800],['phone',412,915]]){
  test('look test loads and turns on a '+name,async({page})=>{
    const errs=[]; page.on('pageerror',e=>errs.push(String(e))); page.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
    await page.setViewportSize({width,height}); await page.goto('/look/?t=16&stats'); await expect(page.locator('body')).toHaveAttribute('data-ready','1',{timeout:40000});
    await expect(page.locator('#stats')).toContainText('draw calls',{timeout:20000});
    const seen=await page.evaluate(()=>{ const {renderer,scene,camera}=look, gl=renderer.getContext(), p=new Uint8Array(4), s=new Set(); renderer.render(scene,camera); for(let i=1;i<20;i++){ gl.readPixels(gl.drawingBufferWidth*i/20|0,gl.drawingBufferHeight/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p); s.add(p.join()); } return s.size; });
    expect(seen).toBeGreaterThan(8);
    await page.mouse.move(width*.6,height*.5); await page.mouse.down(); await page.mouse.move(width*.4,height*.45,{steps:5}); await page.mouse.up();
    expect(await page.evaluate(()=>look.off.az)).toBeGreaterThan(3); expect(errs).toEqual([]);
  });
}
