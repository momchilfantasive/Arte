// S20 films: YouTube is contacted only after play; one film at a time.
import { test, expect, open } from '../helpers.js';

test('S20 films load only on play, one at a time', { tag: '@quick' }, async ({ page }) => {
  const calls = [];
  await page.route(/youtube|ytimg|googlevideo|doubleclick/, (r) => { calls.push(r.request().url()); return r.fulfill({ contentType: 'text/html', body: 'film' }); });
  await open(page, '/projects.html');
  // centre the film and let the scroll settle before clicking
  const press = async (id) => {
    const a = page.locator(`#film-${id} .film_play`);
    await a.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(1200);
    await a.click();
  };
  await page.locator('#film-montemayor').scrollIntoViewIfNeeded();
  expect(calls).toEqual([]);
  await press('montemayor');
  await expect(page.locator('[data-film] iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/[\w-]{11}\?/);
  await press('la-quinta');
  await expect(page.locator('#film-la-quinta iframe')).toHaveCount(1);
  await expect(page.locator('[data-film] iframe')).toHaveCount(1);
});
