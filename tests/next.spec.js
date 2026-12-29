/* The next version (new building around the ride's own rooms): loads clean, rides down, swells under the pointer, taps and swipes, always has a way back, and has a working boiler room. */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
const open = async (page, frame) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errs.push(r.url()); });
  await page.goto('/next/'); await expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 40000 }); await page.keyboard.press('Enter'); await expect(page.locator('#door')).toHaveCount(0);
  await page.evaluate(f => scrollTo(0, (f - 75) / (412 - 75) * (document.documentElement.scrollHeight - innerHeight)), frame);
  await expect.poll(async () => Math.abs(+(await page.locator('#frNum').textContent()) - frame), { timeout: 25000 }).toBeLessThan(2); await page.waitForTimeout(1200); return errs;
};
const zoom = page => page.evaluate(async () => { const { zoom: z } = await import('/next/world/windows.js'); return { fl: z.fl, k: z.k, lock: z.lock, bay: z.bay }; });
const swipe = (page, dx, dy) => page.evaluate(([dx, dy]) => { const c = document.querySelector('#stage'), x = innerWidth / 2, y = innerHeight / 2, fire = (n, X, Y) => { const e = new Event(n, { bubbles: true, cancelable: true }); e.touches = n === 'touchend' ? [] : [{ clientX: X, clientY: Y }]; c.dispatchEvent(e); }; fire('touchstart', x, y); for (let i = 1; i < 6; i++) fire('touchmove', x + dx * i / 5, y + dy * i / 5); fire('touchend'); }, [dx, dy]);
const inside = page => expect(page.locator('#shotName')).toContainText('Inside', { timeout: 10000 }), outside = page => expect(page.locator('#shotName')).not.toContainText('Inside', { timeout: 10000 });

test('mouse: the floor under the pointer swells, also while scrolling, and a click steps in', async ({ page }) => {
  const errs = await open(page, 165), v = page.viewportSize(); expect((await zoom(page)).k).toBe(0);
  await page.mouse.move(v.width * .45, v.height * .5); await expect.poll(async () => (await zoom(page)).k, { timeout: 8000 }).toBe(1); const a = await zoom(page); expect(a.lock).toBe(false);
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 220); await page.waitForTimeout(150); } await page.waitForTimeout(2500); const b = await zoom(page); expect(b.k).toBe(1); expect(b.fl).toBeLessThan(a.fl);
  await page.mouse.click(v.width * .45, v.height * .5); await inside(page); await expect(page.locator('#backBtn')).toBeVisible(); await page.waitForTimeout(1800);
  await page.locator('#backBtn').click(); await outside(page); await page.mouse.move(2, v.height / 2); await expect.poll(async () => (await zoom(page)).k, { timeout: 8000 }).toBe(0); expect(errs).toEqual([]);
});
test.describe('touch', () => {
  test.use({ viewport: { width: 412, height: 860 }, hasTouch: true });
  test('phone: tap a window, swipe to the next, tap in, and browser Back climbs out one level at a time', async ({ page }) => {
    const errs = await open(page, 165); await page.touchscreen.tap(206, 430); await expect.poll(async () => (await zoom(page)).k, { timeout: 8000 }).toBe(1); const a = await zoom(page); expect(a.lock).toBe(true); expect(a.bay).toBe(1); await expect(page.locator('#backBtn')).toBeVisible();
    await swipe(page, -160, 0); expect((await zoom(page)).bay).toBe(2); await swipe(page, 160, 0); expect((await zoom(page)).bay).toBe(1);
    await swipe(page, 0, -160); expect((await zoom(page)).lock).toBe(false); await page.waitForTimeout(1200);
    await page.touchscreen.tap(206, 430); await expect.poll(async () => (await zoom(page)).k, { timeout: 8000 }).toBe(1); await page.touchscreen.tap(206, 430); await inside(page); await page.waitForTimeout(1800);
    const back = () => page.evaluate(() => history.back()); await back(); await outside(page); expect((await zoom(page)).lock).toBe(true);
    await back(); await expect.poll(async () => (await zoom(page)).lock).toBe(false); await back(); await expect(page.locator('#leave')).toBeVisible(); await page.locator('#lStay').click(); await expect(page.locator('#leave')).toBeHidden(); expect(page.url()).toContain('/next/'); expect(errs).toEqual([]);
  });
});
test('boiler room: valves, furnace and credits open, and a pipe rides up to its floor', async ({ page }) => {
  const errs = await open(page, 412); const at = kind => page.evaluate(async kind => { const { camera, scene } = await import('/engine/core.js'); let o; scene.traverse(m => { if (!o && m.isMesh && m.userData.kind === kind) o = m; }); const p = o.getWorldPosition(new THREE.Vector3()).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, kind);
  for (const [kind, text] of [['valve-2', 'Social'], ['contact', 'Contact'], ['credits', 'Credits']]) { await page.mouse.click(...await at(kind)); await expect(page.locator('#modal')).toBeVisible(); await expect(page.locator('#mTitle')).toHaveText(text); await expect(page.locator('#mGo')).toBeVisible({ visible: kind !== 'credits' }); await page.evaluate(() => history.back()); await expect(page.locator('#modal')).toBeHidden(); }
  await page.mouse.click(...await at('riser')); await expect.poll(async () => +(await page.locator('#frNum').textContent()), { timeout: 15000 }).toBeLessThan(335); expect(errs).toEqual([]);
});
test('secrets: the invader on the brick wakes up when clicked, and never opens a floor', async ({ page }) => {
  const errs = await open(page, 107); const q = await page.evaluate(async () => { const { S } = await import('/next/world/shell.js'), { camera } = await import('/engine/core.js'); const p = S.eggs[1].getWorldPosition(new THREE.Vector3()).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; });
  await page.mouse.click(...q); await page.waitForTimeout(4000); expect(await page.evaluate(async () => { const { scene } = await import('/engine/core.js'); let n = 0; scene.traverse(o => { if (o.isInstancedMesh && o.visible && o.parent.visible && o.parent.children.length === 5) n++; }); return n; })).toBe(5); await outside(page); expect(errs).toEqual([]);
});
test.describe('upright tablet', () => {
  test.use({ viewport: { width: 800, height: 1280 }, hasTouch: true });
  test('upright: a sideways swipe looks across the boiler room', async ({ page }) => { const errs = await open(page, 412), x = () => page.evaluate(async () => (await import('/engine/core.js')).camera.position.x), a = await x(); await swipe(page, -300, 0); await page.waitForTimeout(500); expect(await x()).toBeGreaterThan(a + 1); expect(errs).toEqual([]); });
});
test.describe('front door', () => {
  test.use({ viewport: { width: 412, height: 860 }, hasTouch: true });
  test('front door: text only, shows before the building arrives, counts real bytes, then sends you off by itself', async ({ page }) => {
    const errs = []; page.on('pageerror', e => errs.push(String(e))); let letGo; const held = new Promise(r => letGo = r); await page.route('**/next/media/rooftop.glb', async r => { await held; await r.continue(); });
    await page.goto('/next/', { waitUntil: 'commit' }); await expect(page.locator('#door h1')).toBeVisible({ timeout: 5000 }); const pct = async () => +(await page.locator('#door').getAttribute('data-pct')); expect(await page.locator('#door button').count()).toBe(0);
    await expect.poll(pct, { timeout: 15000 }).toBeGreaterThan(15); expect(await pct()).toBeLessThan(40); await expect(page.locator('#door .slow')).toHaveText(/^Still building. \d+%$/, { timeout: 22000 }); await page.mouse.wheel(0, 900); expect(await page.evaluate(() => scrollY)).toBe(0); letGo();
    await expect(page.locator('#door')).toHaveCount(0, { timeout: 30000 }); await expect.poll(() => page.evaluate(() => scrollY), { timeout: 12000 }).toBe(280); expect(errs).toEqual([]);
  });
  test('front door: once the building is up a scroll goes straight in, and sound is only ever the icon', async ({ page }) => {
    const errs = []; page.on('pageerror', e => errs.push(String(e))); await page.goto('/next/'); await expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 40000 }); const snd = page.locator('#snd'); await expect(snd).toBeVisible();
    await snd.tap(); await expect(snd).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#door')).not.toHaveClass(/gone/); await snd.tap(); await expect(snd).toHaveAttribute('aria-pressed', 'false');
    await page.mouse.move(200, 600); await page.mouse.wheel(0, 300); await expect(page.locator('#door')).toHaveCount(0, { timeout: 5000 }); await snd.click({ delay: 800 }); await expect(page.locator('#mixer')).toBeVisible(); await expect(snd).toHaveAttribute('aria-pressed', 'false'); expect(errs).toEqual([]);
  });
  test('sound stays off when you step into a room, until the icon is tapped', async ({ page }) => {
    const errs = await open(page, 165); await page.touchscreen.tap(206, 430); await expect.poll(async () => (await zoom(page)).k, { timeout: 8000 }).toBe(1); await page.touchscreen.tap(206, 430); await inside(page); const snd = page.locator('#snd'); await expect(snd).toHaveAttribute('aria-pressed', 'false'); expect(await page.evaluate(async () => (await import('/engine/audio.js')).muted)).toBe(true); await snd.tap(); await expect(snd).toHaveAttribute('aria-pressed', 'true'); expect(await page.evaluate(async () => (await import('/engine/audio.js')).muted)).toBe(false); expect(errs).toEqual([]);
  });
  test('the address bar sliding away does not resize or jump the picture, turning the phone does', async ({ page }) => {
    const errs = await open(page, 130), look = () => page.evaluate(async () => { const { camera, canvas } = await import('/engine/core.js'); return [camera.aspect.toFixed(4), canvas.width, canvas.height, canvas.clientHeight, document.querySelector('#frNum').textContent].join(); }), a = await look();
    const size = (width, height) => { page.setViewportSize({ width, height }).catch(() => {}); };   /* not awaited: Firefox's driver waits for innerHeight to change, and here it must not */
    size(412, 800); await expect.poll(() => page.evaluate(() => document.documentElement.clientHeight)).toBe(800); await page.waitForTimeout(700); expect(await look()).toBe(a); size(860, 412); await expect.poll(() => page.evaluate(async () => (await import('/engine/core.js')).camera.aspect)).toBeCloseTo(860 / 412, 1); expect(errs).toEqual([]);
  });
  test('front door: everything is built before it opens', async ({ page }) => { await page.goto('/next/'); await expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 40000 }); expect(await page.evaluate(async () => { const m = await import('/next/world/rooms-in-windows.js'); return [m.roomsLeft(), Object.keys(m.show).length]; })).toEqual([0, 8]); });
  test('stepping into a room prepares nothing new, so it does not pause', async ({ page }) => {
    const errs = await open(page, 124), n = () => page.evaluate(async () => (await import('/engine/core.js')).renderer.info.programs.length), a = await n();
    for (const fl of [8, 7, 2, 1]) { await page.evaluate(async fl => (await import('/engine/visit.js')).enterFloor(fl, new THREE.Vector3(7, 30, 0)), fl); await inside(page); await page.waitForTimeout(900); expect(await n(), 'floor ' + fl).toBe(a); await page.evaluate(async () => (await import('/engine/visit.js')).forceOutside()); await outside(page); }
    expect(errs).toEqual([]);
  });
  test('front door: a file that will not load says so, and a tap tries again', async ({ page }) => { await page.route('**/next/media/rooftop.glb', r => r.fulfill({ status: 404 })); await page.goto('/next/'); await expect(page.locator('#door [role=alert]')).toContainText('Could not load the building', { timeout: 30000 }); await page.unroute('**/next/media/rooftop.glb'); await page.touchscreen.tap(200, 300); await expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 40000 }); });
  test('front door: Back leaves before you board', async ({ page }) => { await page.goto('/look/'); await page.goto('/next/'); await expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 40000 }); await page.evaluate(() => history.back()); await expect.poll(() => page.url()).not.toContain('/next/'); });
  test('front door: reduced motion shows every line at once', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/next/', { waitUntil: 'commit' }); for (const p of await page.locator('#door .lines p').all()) { await expect(p).toBeVisible(); await expect(p).toHaveCSS('opacity', '1'); await expect(p).toHaveCSS('animation-name', 'none'); } });
});
test('front door: the sizes behind the loading count match the files', () => { const src = fs.readFileSync('next/index.html', 'utf8').match(/SIZES = \{([^}]+)\}/)[1]; for (const [, f, kb] of src.matchAll(/'([^']+)': (\d+)/g)) expect(Math.abs(fs.statSync('next/media/' + f).size / 1024 - kb), f).toBeLessThan(Math.max(3, kb * .05)); });
