// A focus on an empty app, from a tap to its hours on the day (#191): on top of the day, done, and one that nobody ended.
import { playedClock } from './clock.ts';
import { expect, type Page, test } from './errors.ts';
import { say } from './screens.ts';
import { shows } from './track.ts';

test.use({ timezoneId: 'Asia/Kolkata', serviceWorkers: 'block' });
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'wait' }));

/** From an empty app to a focus: a task, its page, one tap. */
const start = async (page: Page) => { await say(page, 'Finish the Meridian deck by Friday'); await page.goto('/#/tasks/personal'); await page.getByRole('main').getByRole('link', { name: /Meridian deck/ }).or(page.getByRole('main').getByRole('button', { name: /^Finish the Meridian deck/ })).first().click(); await page.getByRole('button', { name: 'Start focus' }).click(); };
test('from the page of a task it stands on top of the day, and is over with one tap', async ({ page }, info) => {
  const set = await playedClock(page, '2026-12-22T10:00'); await page.goto('/'); await start(page); const card = page.locator('.focus-card'), line = page.locator('.day-line');
  await expect(card.getByRole('heading', { name: 'Finish the Meridian deck' })).toBeVisible(); await expect(card).toContainText('Since 10:00.'); await expect(card.locator('.bar')).toHaveCount(0); await expect(line).toContainText('You are on finishing the Meridian deck since 10:00.');
  for (const b of await card.getByRole('button').all()) expect((await b.boundingBox())!.height, 'a finger finds it').toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await set('2026-12-22T10:38'); await page.reload(); await page.screenshot({ path: `pictures/${info.project.name}/FocusOpen.png` }); await card.getByRole('button', { name: 'I am done' }).click(); await expect(card).toHaveCount(0); await expect(page.locator('.day-row').filter({ hasText: 'Meridian deck' }).filter({ hasText: '38m' })).toHaveCount(1);
});
test('one that nobody ended is asked about after three hours, and an hour of their own can be given', async ({ page }, info) => {
  const set = await playedClock(page, '2026-12-22T10:00'); await page.goto('/'); await start(page); const card = page.locator('.focus-card'); await expect(card).toContainText('Since 10:00.');
  await set('2026-12-22T14:00'); await page.reload(); await expect(card).toContainText('Still on it, or did you stop around 13:00?'); await card.getByRole('button', { name: 'Another time' }).click(); await card.getByLabel('Time', { exact: true }).fill('18:00'); await card.getByRole('button', { name: 'Set it' }).click(); await expect(card).toContainText('That hour has not been yet.'); await page.screenshot({ path: `pictures/${info.project.name}/FocusAsks.png` });
  await card.getByLabel('Time', { exact: true }).fill('12:30'); await card.getByRole('button', { name: 'Set it' }).click(); await expect(card).toHaveCount(0); await expect(page.locator('.day-row').filter({ hasText: '2h 30m' })).toHaveCount(1);
});
test('at the hour of a task it is offered once, and a tap starts it', async ({ page }, info) => {
  const set = await playedClock(page, '2026-12-22T09:00'); await page.goto('/'); await say(page, 'Finish the Meridian deck by Friday'); await say(page, 'Plan my week'); await set('2026-12-22T09:12'); await page.goto('/#/'); await page.reload();
  const card = page.locator('.focus-card'); await expect(card).toContainText('Start focus on'); await page.screenshot({ path: `pictures/${info.project.name}/FocusOffer.png` }); await card.getByRole('button', { name: 'Start' }).click(); await expect(card).toContainText('to go'); await page.screenshot({ path: `pictures/${info.project.name}/FocusRuns.png` }); await card.getByRole('button', { name: '15 minutes more' }).click(); await expect(card).toContainText('to go');
});
/** Sixteen days of an invented person: an hour each, seven answers. The day of `shows` is 17 December. */
const days = Array.from({ length: 16 }, (_, i) => new Date(Date.UTC(2026, 11, 17 - i)).toISOString().slice(0, 10)), WHY = ['stuck', 'stuck', 'stuck', 'stuck', 'habit', 'habit', 'break'];
const weeks = [...days.map((d, i) => ({ id: `f${i}`, act: 'do', by: 'me', via: 'said', text: 'Meridian deck', state: 'done', when: { day: d, start: `${d}T08:00`, minutes: 60 }, focus: { art: 'the' }, effects: [] })), ...WHY.map((why, i) => ({ id: `pull:f${i}:x`, act: 'reading', by: 'me', via: 'said', state: 'done', when: { day: days[i], start: `${days[i]}T08:20` }, effects: [], pull: { focus: `f${i}`, app: 'app:insta', why } }))] as never;
test('two weeks of it stand on Time, with the reasons counted and one thing to try', async ({ page }, info) => {
  await shows('time', {}, weeks)(page); await page.goto('/#/track/time'); await expect(page.locator('.focus-weeks')).toContainText('14h'); await expect(page.locator('.focus-weeks')).toContainText('7 times'); await expect(page.getByText('You mostly leave when you are stuck.')).toBeVisible(); await expect(page.getByRole('heading', { name: 'One thing to try' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Try it for a week' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await page.screenshot({ path: `pictures/${info.project.name}/FocusWeeks.png`, fullPage: true });
});
test('a bigger task of a project is asked about once, and its hours stand on the project', async ({ page }, info) => {
  const base = { by: 'me', via: 'said', made: '2026-12-10T09:00' }, done = (id: string, text: string, day: string, n: number) => ({ id, act: 'do', by: 'me', via: 'said', text, state: 'done', when: { day, minutes: n }, effects: [{ thing: 'web', kind: 'serves', n, unit: 'min' }] });
  await shows('goal', { id: 'web' }, [{ ...base, id: 'web', role: 'project', name: 'Meridian website' }, { ...base, id: 'k', role: 'task', name: 'Home page text', parent: 'web', state: 'done', closed: '2026-12-17T10:00' }, done('a', 'First sketch', '2026-12-12', 120), done('b', 'Website', '2026-12-14', 240)] as never)(page); await page.goto('/#/goal/web');
  const q = page.locator('.took'); await expect(q).toContainText('About how long did it take?'); await expect(q.getByRole('button')).toHaveText(['1h', '2h', '4h', 'Skip']); await expect(page.getByRole('main')).toContainText('First sketch'); for (const b of await q.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await page.screenshot({ path: `pictures/${info.project.name}/Took.png`, fullPage: true });
});
test('what is likely left of a project stands beside its hours, with the earlier ones it goes by', async ({ page }, info) => {
  const base = { by: 'me', via: 'said', made: '2026-11-01T09:00' }, one = (id: string, name: string, more: object = {}) => ({ ...base, id, role: 'project', name, ...more }), went = (id: string, thing: string, text: string, day: string, n: number) => ({ id, act: 'do', by: 'me', via: 'said', text, state: 'done', when: { day, minutes: n }, effects: [{ thing, kind: 'serves', n, unit: 'min' }] });
  await shows('goal', { id: 'web' }, [one('web', 'Meridian website'), one('har', 'Harbour website', { state: 'done', closed: '2026-11-20T17:00' }), one('oli', 'Olive website', { state: 'done', closed: '2026-12-02T17:00' }), went('h', 'har', 'All of it', '2026-11-19', 1140), went('o', 'oli', 'All of it', '2026-12-01', 840), went('a', 'web', 'First sketch', '2026-12-12', 300), went('b', 'web', 'Website', '2026-12-14', 240)] as never)(page); await page.goto('/#/goal/web');
  const card = page.getByRole('region', { name: 'Hours so far' }); await expect(card.locator('span')).toHaveText(['9h done', 'about 7h left']); await expect(card).toContainText('Olive website took 14h and Harbour website took 19h, so I went by 16h.'); await expect(page.getByRole('main')).toContainText('9 hours have gone in. About 7 hours are left.');
  for (const x of await card.locator('span').all()) expect(await x.evaluate((el) => el.scrollWidth - el.clientWidth), 'its words fit').toBeLessThanOrEqual(0); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await page.screenshot({ path: `pictures/${info.project.name}/HoursLeft.png`, fullPage: true });
});
