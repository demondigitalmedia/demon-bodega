/* The next version (new building around the ride's own rooms): loads clean, rides down, steps into a floor through its window and comes back out. */
import { test, expect } from '@playwright/test';
test('next version rides down and steps into a floor', async ({ page }) => {
  const errs = [], missing = []; page.on('pageerror', e => errs.push(String(e))); page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
  await page.goto('/next/'); await expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 40000 });
  await page.evaluate(() => scrollTo(0, (170 - 75) / (412 - 75) * (document.documentElement.scrollHeight - innerHeight)));
  await expect(page.locator('#frNum')).toHaveText('170', { timeout: 15000 }); await page.waitForTimeout(2500);
  const v = page.viewportSize(); await page.mouse.click(v.width * .44, v.height * .45);
  await expect(page.locator('#shotName')).toContainText('Inside', { timeout: 10000 });
  await page.waitForTimeout(1800); await page.keyboard.press('Escape'); await expect(page.locator('#shotName')).not.toContainText('Inside', { timeout: 10000 });
  expect(errs).toEqual([]); expect(missing).toEqual([]);
});
