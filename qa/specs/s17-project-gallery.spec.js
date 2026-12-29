// S17 project page: overview columns align; the photo/reel carousel and its full-screen view work.
import { test, expect, open, topOf, scrollToY, stateShot } from '../helpers.js';

test('S17 project overview and photo/reel carousel', { tag: '@quick' }, async ({ page }, testInfo) => {
  await open(page, '/villa-albinoni.html');
  if (!testInfo.project.name.includes('phone')) {
    const [img, text] = await page.evaluate(() => ['.pover_img', '.pover_b'].map((s) => document.querySelector(s).getBoundingClientRect().height));
    expect(Math.abs(img - text), 'photo and summary end on the same line').toBeLessThan(2);
  }
  await scrollToY(page, (await topOf(page, '#gallery')) - 60, 1200);
  const prev = page.locator('[data-swiper-prev]'); const next = page.locator('[data-swiper-next]');
  await expect(prev).toBeDisabled();
  const w = await page.evaluate(() => [...document.querySelectorAll('.pgal_media')].map((m) => m.getBoundingClientRect()).map((r) => [Math.round(r.width), Math.round(r.height)]));
  expect(new Set(w.map(([, h]) => h)).size, 'slides share one height').toBe(1);
  expect(w[0][0], 'the next slide peeks in').toBeLessThan(await page.evaluate(() => innerWidth) - 16);
  for (let i = 0; i < 10 && (await next.isEnabled()); i++) { await next.click(); await page.waitForTimeout(1000); }
  await expect(next, 'reaches the end').toBeDisabled();
  for (let i = 0; i < 10 && (await prev.isEnabled()); i++) { await prev.click(); await page.waitForTimeout(1000); }
  await stateShot(page, testInfo, 'S17-gallery');

  // photo opens full screen; the arrow key moves on to a reel, which shows as video; Escape closes
  await page.locator('.pgal_media').first().click();
  await expect(page.locator('[data-lightbox]')).toHaveClass(/is-open/);
  await expect(page.locator('[data-lightbox-img]')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-lightbox-video]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-lightbox]')).not.toHaveClass(/is-open/);
});

// Solution pages show every completed project for that solution, however many there are.
for (const p of ['/curtains.html', '/outdoor.html']) {
  test(`S17 completed projects carousel on ${p}`, { tag: '@quick' }, async ({ page }) => {
    await open(page, p);
    await scrollToY(page, (await topOf(page, '#project')) + 40, 1200);
    const next = page.locator('#project [data-swiper-next]');
    const n = await page.locator('#project .pgal_slide').count();
    expect(await page.locator('[data-gallery-list] li').count(), 'full-screen list matches the slides').toBe(n);
    for (let i = 0; i <= n && (await next.isEnabled()); i++) { await next.click(); await page.waitForTimeout(1000); }
    await expect(next, 'reaches the last project').toBeDisabled();
    const last = await page.locator('#project .pgal_media').last().boundingBox();
    expect(last.x + last.width, 'last project fully visible').toBeLessThanOrEqual((await page.evaluate(() => innerWidth)) + 1);
  });
}
