/* The look test: loads clean, draws, rides down when scrolled, steps up to a floor on a click and comes back, at desktop, tablet and phone sizes. */
import { test, expect } from '@playwright/test';
for(const [name,width,height] of [['desktop',1600,900],['tablet',1280,800],['phone',412,915]]){
  test('look test rides and steps into a floor on a '+name,async({page})=>{
    const errs=[]; page.on('pageerror',e=>errs.push(String(e))); page.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
    await page.setViewportSize({width,height}); await page.goto('/look/?stats'); await expect(page.locator('body')).toHaveAttribute('data-ready','1',{timeout:40000});
    await expect(page.locator('#stats')).toContainText('draw calls',{timeout:20000});
    const seen=await page.evaluate(()=>{ const {renderer,scene,camera}=look, gl=renderer.getContext(), p=new Uint8Array(4), s=new Set(); renderer.render(scene,camera); for(let i=1;i<20;i++){ gl.readPixels(gl.drawingBufferWidth*i/20|0,gl.drawingBufferHeight/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p); s.add(p.join()); } return s.size; });
    expect(seen).toBeGreaterThan(8);
    const top=await page.evaluate(()=>look.camera.position.y);
    await page.evaluate(()=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.55)); await page.waitForFunction(()=>look.pos>61.59,null,{timeout:15000});
    expect(await page.evaluate(()=>look.camera.position.y)).toBeLessThan(top-15);
    /* click a window: find one on screen, step in, then Back returns to the same spot */
    const spot=await page.evaluate(()=>{ const r=new THREE.Raycaster(), W=innerWidth, H=innerHeight; for(let y=.3;y<.8;y+=.05) for(let x=.2;x<.8;x+=.05){ r.setFromCamera(new THREE.Vector2(x*2-1,-(y*2-1)),look.camera); if(r.intersectObjects(look.picks,false)[0]) return [x*W,y*H]; } return null; });
    expect(spot).not.toBeNull(); const before=await page.evaluate(()=>look.pos);
    await page.mouse.click(spot[0],spot[1]); await page.waitForFunction(()=>look.room&&look.into>=1,null,{timeout:10000}); await expect(page.locator('#back')).toBeVisible();
    await page.keyboard.press('Escape'); await page.waitForFunction(()=>!look.room,null,{timeout:10000});
    expect(Math.abs(await page.evaluate(()=>look.pos)-before)).toBeLessThan(.5); expect(errs).toEqual([]);
  });
}
