// A focus on an empty app, from the bar to its hours on the day (#191): said, on top of the day, fifteen minutes more, done, and one that nobody ended.
import { playedClock } from './clock.ts';
import { expect, test } from './errors.ts';
import { say } from './screens.ts';
import { shows } from './track.ts';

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
test('at the hour of a task it is offered once, and a tap starts it', async ({ page }, info) => {
  const set = await playedClock(page, '2026-12-22T09:00'); await page.goto('/'); await say(page, 'Finish the Meridian deck by Friday'); await say(page, 'Plan my week'); await set('2026-12-22T09:12'); await page.goto('/#/'); await page.reload();
  const card = page.locator('.focus-card'); await expect(card).toContainText('Start focus on'); await page.screenshot({ path: `pictures/${info.project.name}/FocusOffer.png` }); await card.getByRole('button', { name: 'Start' }).click(); await expect(card).toContainText('to go');
});
/** Sixteen days of an invented person: an hour each, seven answers. The day of `shows` is 17 December. */
const days = Array.from({ length: 16 }, (_, i) => new Date(Date.UTC(2026, 11, 17 - i)).toISOString().slice(0, 10)), WHY = ['stuck', 'stuck', 'stuck', 'stuck', 'habit', 'habit', 'break'];
const weeks = [...days.map((d, i) => ({ id: `f${i}`, act: 'do', by: 'me', via: 'said', text: 'Meridian deck', state: 'done', when: { day: d, start: `${d}T08:00`, minutes: 60 }, focus: { art: 'the' }, effects: [] })), ...WHY.map((why, i) => ({ id: `pull:f${i}:x`, act: 'reading', by: 'me', via: 'said', state: 'done', when: { day: days[i], start: `${days[i]}T08:20` }, effects: [], pull: { focus: `f${i}`, app: 'app:insta', why } }))] as never;
test('two weeks of it stand on Time, with the reasons counted and one thing to try', async ({ page }, info) => {
  await shows('time', {}, weeks)(page); await page.goto('/#/track/time'); await expect(page.locator('.focus-weeks')).toContainText('14h'); await expect(page.locator('.focus-weeks')).toContainText('7 times'); await expect(page.getByText('You mostly leave when you are stuck.')).toBeVisible(); await expect(page.getByRole('heading', { name: 'One thing to try' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Try it for a week' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await page.screenshot({ path: `pictures/${info.project.name}/FocusWeeks.png`, fullPage: true });
});
