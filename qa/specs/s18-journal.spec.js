// S18 journal: every imported article has a page, the filter and "show more" work, internal links resolve.
import fs from 'node:fs';
import { test, expect, open } from '../helpers.js';

const index = JSON.parse(fs.readFileSync(new URL('../../content/blog/index.json', import.meta.url), 'utf-8')).en;

test('S18 journal listing filters and loads more', { tag: '@quick' }, async ({ page }) => {
  await open(page, '/journal.html');
  const cards = page.locator('[data-journal] .jcard:visible');
  await expect(cards).toHaveCount(13);
  await page.locator('[data-journal-more]').click();
  await expect(cards).toHaveCount(25);
  await page.locator('[data-journal-filter] [data-topic="blinds"]').click();
  await expect(cards).toHaveCount(Math.min(13, index.filter((a) => a.topic === 'blinds').length));
  await cards.first().click();
  await page.waitForURL(/journal-/);
  await expect(page.locator('main h1')).not.toBeEmpty();
});

test('S18 every article page exists and its internal links resolve', { tag: '@quick' }, async ({ request }, testInfo) => {
  test.skip(!testInfo.project.name.includes('ipad-1180'), 'content check, one viewport is enough');
  const seen = new Set();
  for (const { slug, title } of index) {
    const r = await request.get(`/journal-${slug}.html`);
    const html = await r.text();
    expect.soft(r.status(), slug).toBe(200);
    expect.soft(html.includes('{{'), `${slug}: template fully filled`).toBe(false);
    JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    expect.soft(title.length).toBeGreaterThan(5);
    for (const [, h] of html.matchAll(/href="([\w-]+\.html)/g)) seen.add(h);
  }
  // vite preview answers unknown addresses with the home page, so compare content, not status
  const home = await (await request.get('/index.html')).text();
  for (const h of seen) if (h !== 'index.html') expect.soft((await (await request.get(`/${h}`)).text()) !== home, `link target ${h} exists`).toBe(true);
});
