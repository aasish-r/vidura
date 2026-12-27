// A focus on an empty app, from the bar to its hours on the day (#191): said, on top of the day, fifteen minutes more, done, and one that nobody ended.
import { playedClock } from './clock.ts';
import { expect, test } from './errors.ts';
import { say } from './screens.ts';

test.use({ timezoneId: 'Asia/Kolkata', serviceWorkers: 'block' });
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'wait' }));

test('said in the bar, it stands on top of the day, gets more time, and is over with one tap', async ({ page }, info) => {
  const set = await playedClock(page, '2026-12-22T10:00'); await page.goto('/'); await say(page, 'Focus on the Meridian deck till 11:30'); await page.goto('/#/');
  const card = page.locator('.focus-card'), line = page.locator('.day-line'); await expect(card.getByRole('heading', { name: 'Meridian deck' })).toBeVisible(); await expect(card).toContainText('Since 10:00.'); await expect(line).toContainText('You are on the Meridian deck until 11:30.');
  await set('2026-12-22T10:38'); await page.reload(); await expect(card).toContainText(/5[12] minutes to go/); await page.screenshot({ path: `pictures/${info.project.name}/FocusRuns.png` });
  for (const b of await card.getByRole('button').all()) expect((await b.boundingBox())!.height, 'a finger finds it').toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await card.getByRole('button', { name: '15 minutes more' }).click(); await expect(line).toContainText('until 11:45'); await card.getByRole('button', { name: 'I am done' }).click(); await expect(card).toHaveCount(0); await expect(page.getByRole('main')).toContainText('Meridian deck');
});
test('one that nobody ended is asked about after three hours, and is over at the hour of the button', async ({ page }, info) => {
  const set = await playedClock(page, '2026-12-22T10:00'); await page.goto('/'); await say(page, 'Focus on my thesis'); await page.goto('/#/'); const card = page.locator('.focus-card'); await expect(card).toContainText('Since 10:00.'); await expect(card.locator('.bar')).toHaveCount(0);
  await set('2026-12-22T14:00'); await page.reload(); await expect(card).toContainText('Still on it, or did you stop around 13:00?'); await page.screenshot({ path: `pictures/${info.project.name}/FocusAsks.png` });
  await card.getByRole('button', { name: 'Stopped around 13:00' }).click(); await expect(card).toHaveCount(0); await expect(page.getByRole('main')).toContainText('Thesis'); await expect(page.locator('.day-row').filter({ hasText: 'Thesis' })).toContainText('3h');
});
