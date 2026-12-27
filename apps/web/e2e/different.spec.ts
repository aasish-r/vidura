// What was different in a week that is over (#187): on the week, as an answer, and never on Track.
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { stands } from './track.ts';
import { say } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const WEEK = '2026-11-09', row = (id: string, name: string, value: string, usual?: string) => ({ id, name, value, ...(usual ? { usual: `usually ${usual}` } : {}) });
const THREE = [row('sleep', 'Sleep', '5h 50m', '7h 05m'), row('spending', 'Spending', '₹11,900', '₹7,900'), row('apps', 'Took your time', '14h 20m', '9h 50m')];
/** As drawn. What the engine says for such a week is held by packages/engine/test/different.test.ts. */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n, i) => { const day = `2026-11-${String(9 + i).padStart(2, '0')}`, end = [16.6, 17.8, 17.8, 18.4, 15.6, 0, 0][i]; return { day, name: `${n} ${9 + i}`, said: `${n}: as drawn.`, go: { to: 'day', day },
  parts: [[0.4, [6, 6.4, 6.4, 6.2, 7, 7, 8.2][i], 'sleep'], ...(end ? [[8.9, end, 'usual']] : []), ...(i > 3 ? [[[0, 0, 0, 0, 19, 11, 12][i], [0, 0, 0, 0, 20.8, 13, 15][i], 'told']] : []), [[21.5, 22, 22.5, 22, 21.5, 14, 20][i], [23.9, 23.9, 23.9, 23.9, 23.9, 15.9, 21.9][i], 'takes']].map(([a, b, is]) => ({ from: +a / 24, to: +b / 24, is })) }; });
const DRAWN = { days: DAYS, line: 'Short nights, more spending and more time in apps fell into one week.', rows: THREE, words: [{ id: 'said1', intro: 'You wrote on Wednesday:', text: 'Kiran wants the draft by Friday.', go: { to: 'said', id: 'said1' } }], foot: 'They fell together. Why, only you know.' };
const MANY = { ...DRAWN, rows: [...THREE, row('guitar', 'Practising the guitar in the evening', '1h 05m a day', '25m a day'), row('steps', 'Steps', 'no data', '8,100 a day')], words: [...DRAWN.words, { id: 'said2', intro: 'You wrote on Friday:', text: 'The long run felt easy for the first time, and then it rained all the way home from the lake.', go: { to: 'said', id: 'said2' } }] };
const FEW = { days: DAYS, line: 'The week had shorter nights than usual.', rows: [THREE[0], row('spending', 'Spending', '₹11,900')], words: [] };
const card = (page: Page) => page.locator('.card.different'), week = (page: Page, look: string, day = WEEK) => page.goto(look === 'laptop' ? `/?demo#/day/${day}` : `/?demo#/week/${day}`);
/** Nothing is cut, and nothing goes over the side. */
const fits = async (page: Page) => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(await card(page).evaluate((c) => [...c.querySelectorAll('*')].filter((e) => !e.closest('.hidden') && e.getBoundingClientRect().right > c.getBoundingClientRect().right - 8).map((e) => e.textContent))).toEqual([]); };

for (const [name, out, rows] of [['many', MANY, 5], ['drawn', DRAWN, 3], ['few', FEW, 2]] as const) test(`under a past week stands what was different, with ${name} records`, async ({ page, look }) => {
  await stands(page, 'different', out); await week(page, look); await expect(card(page)).toBeVisible(); await expect(card(page).getByRole('heading', { name: 'What was different' })).toBeVisible();
  await expect(card(page).locator('tbody tr')).toHaveCount(rows); await expect(page.locator('main .week-head .voice')).toHaveText(out.line); await fits(page);
  await expect(card(page).locator('.together')).toHaveCount('foot' in out ? 1 : 0); await expect(card(page)).not.toContainText(/because/i);
  expect(await card(page).evaluate((c) => c.getBoundingClientRect().top >= document.querySelector('.week-days')!.getBoundingClientRect().bottom), 'under the days').toBe(true);
});
test('on a phone a week that is over is seven strips with their gaps, each opens its day; this week stays the timetable', async ({ page, look }) => {
  test.skip(look === 'laptop', 'there the days stand beside the chosen one'); const strips = page.locator('.past-days .seven-days li'); await page.goto('/?demo#/week/2026-12-17'); await expect(page.locator('.week-days')).toBeVisible(); await expect(strips).toHaveCount(0);
  await page.getByRole('button', { name: 'The week before' }).click(); await expect(strips).toHaveCount(7); await expect(page.locator('.timetable')).toHaveCount(0); await expect(strips.first()).toContainText(/Monday: .*sleep/); await expect(page.locator('.past-days .is-sleep').first()).toBeVisible();
  for (const b of await strips.evaluateAll((all) => all.map((x) => x.getBoundingClientRect().height))) expect(b).toBeGreaterThanOrEqual(44);
  await strips.nth(2).click();   // on the strip as well as on the name
  await expect(page).toHaveURL(/#\/day\/2026-12-09$/);
});
test('while the next week is on its way the one before stands whole, and no days stand under another week’s name', async ({ page, look }) => {
  test.skip(look === 'laptop'); await page.addInitScript(() => { const post = Worker.prototype.postMessage as (this: Worker, m: unknown, ...r: unknown[]) => void; Worker.prototype.postMessage = function (this: Worker, m: { view?: string }, ...r: unknown[]) { if (m?.view === 'different') setTimeout(() => { post.call(this, m, ...r); }, 400); else post.call(this, m, ...r); }; });
  await page.goto('/?demo#/week/2026-12-07'); await expect(page.locator('.past-days')).toBeVisible();
  await page.evaluate(() => { const seen: string[] = []; Object.assign(globalThis, { seen }); const look = () => { const n = `${document.querySelector('.week-head h1')?.textContent} | ${document.querySelector('.past-days li span')?.textContent}`; if (seen.at(-1) !== n) seen.push(n); requestAnimationFrame(look); }; look(); });
  await page.getByRole('button', { name: 'The week before' }).click(); await expect(page.locator('main .week-head h1')).toHaveText('Week of 30 November');
  expect(await page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen)).toEqual(['Week of 7 December | Mon 7', 'Week of 30 November | Mon 30']);
});
test('back to any past week and forward again, with the arrows; the arrow keeps the focus', async ({ page, look }) => {
  if (look !== 'laptop') await page.goto('/?demo'); await week(page, look, '2026-12-17'); const title = page.locator('main .week-head h1'), back = page.getByRole('button', { name: 'The week before' }), on = page.getByRole('button', { name: 'The week after' });
  await expect(title).toHaveText('Week of 14 December'); await expect(card(page)).toHaveCount(0);
  for (const w of ['7 December', '30 November', '23 November', '16 November', '9 November']) { await back.click(); await expect(title).toHaveText(`Week of ${w}`); }
  await expect(card(page), 'the example has such a week').toBeVisible(); await expect(back).toBeFocused();
  await on.click(); await expect(title).toHaveText('Week of 16 November'); await expect(card(page), 'nothing stood out, so there is no card and no sentence').toHaveCount(0); await expect(page.locator('main')).not.toContainText('stood out');
  const box = (await back.boundingBox())!; expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  if (look !== 'laptop') { await page.goBack(); await expect(title).toHaveCount(0); }   // ten weeks back is one step for the back button
});
test('asked about it, the same card comes and opens its week', async ({ page, look }) => {
  await page.goto('/?demo'); await say(page, 'What was going on in early November?'); await expect(page.locator('.turn .voice')).toHaveText('The week of 9 November stands out.');
  await expect(card(page)).toBeVisible(); await expect(card(page).getByRole('heading')).toHaveCount(0); const rows = await card(page).locator('tbody').innerText(); await fits(page);
  await page.getByRole('link', { name: 'Open that week' }).click(); await expect(page.locator('main .week-head h1')).toHaveText('Week of 9 November'); await expect(card(page).getByRole('heading', { name: 'What was different' })).toBeVisible();
  expect(await card(page).locator('tbody').innerText()).toBe(rows); expect(new URL(page.url()).hash).toBe(look === 'laptop' ? `#/day/${WEEK}` : `#/week/${WEEK}`);
});
test('asked about a week with nothing unusual, it says that nothing stood out, and shows no card', async ({ page }) => {
  await page.goto('/?demo'); await say(page, 'What was different two weeks ago?'); await expect(page.locator('.turn .voice')).toHaveText('Nothing stood out two weeks ago.'); await expect(card(page)).toHaveCount(0); await expect(page.getByRole('link', { name: 'Open that week' })).toHaveCount(0);
});
test('nothing of it stands on Track', async ({ page }) => { for (const at of ['track', 'track/time', 'track/body', 'track/money']) { await page.goto(`/?demo#/${at}`); await expect(page.locator('main h1, main h2').first()).toBeVisible(); await expect(page.getByText('What was different')).toHaveCount(0); } });
/** For whoever wants to look: SHOTS=folder. As tall as the page, so that the bar lies over nothing. */
if (process.env.SHOTS) for (const dark of [false, true]) test(`pictures, ${dark ? 'dark' : 'light'}`, async ({ browser, look }) => {
  const page = await browser.newPage({ deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', viewport: look === 'laptop' ? { width: 1360, height: 1060 } : { width: 390, height: 1040 } }), to = (n: string) => `${process.env.SHOTS}/${n}-${look === 'laptop' ? 'computer' : 'phone'}-${dark ? 'dark' : 'light'}.png`;
  await stands(page, 'different', DRAWN); await week(page, look); await expect(card(page)).toBeVisible(); await page.screenshot({ path: to('week') }); await page.goto('/?demo'); await say(page, 'What was going on in early November?'); await expect(card(page)).toBeVisible(); await page.screenshot({ path: to('answer') }); await page.close();
});
