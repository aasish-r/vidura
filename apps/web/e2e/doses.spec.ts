// A tablet is said, and the next morning it is marked with a finger, on the Day page and in the app as it is built. Only the clock is played: every script begins with one that can be set.
import { createEngine } from '@vidura/engine/host';
import { expect, type Locator, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow } from './screens.ts';
import { stands } from './track.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.use({ timezoneId: 'Asia/Kolkata', serviceWorkers: 'block' });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
/** The page and its worker both read this clock, and it goes on from where it is put. */
async function clock(page: Page, at: string) {
  let by = Date.parse(`${at}${at.length > 16 ? '' : ':00'}+05:30`) - Date.now();
  await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
    const r = await route.fetch(), set = `{ const R = globalThis.__real ??= Date; if (globalThis.__by === undefined) { globalThis.__by = ${by}; (globalThis.__hears = new BroadcastChannel('clock')).onmessage = (e) => { globalThis.__by = e.data; }; const now = () => R.now() + globalThis.__by; globalThis.Date = new Proxy(R, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new R(now()).toString(), get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)) }); } }`;
    await route.fulfill({ response: r, body: `${set}\n${await r.text()}` });
  });
  return async (to: string) => { by = Date.parse(`${to}:00+05:30`) - Date.now(); await page.evaluate((by) => { (globalThis as unknown as { __by: number }).__by = by; new BroadcastChannel('clock').postMessage(by); }, by); };
}
const tell = async (page: Page, words: string, answer: string | RegExp) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('main')).toContainText(answer); };
const day = async (page: Page, of: string) => { await page.evaluate((of) => { location.hash = `#/day/${of}`; }, of); };
const roomy = async (x: Locator) => { const b = (await x.boundingBox())!; expect(Math.round(b.height)).toBeGreaterThanOrEqual(44); expect(Math.round(b.width)).toBeGreaterThanOrEqual(44); };
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

test('a tablet that was said is marked the next morning on the Day page, with one tap, and Undo stands in its place', async ({ page, browserName, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look);
  const picture = (name: string) => page.screenshot({ path: `pictures/${info.project.name}/${name}.png` }), set = await clock(page, '2026-12-17T10:00');
  await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'Thyronorm at 6 am every day', /06:00/); await tell(page, 'Water the plants every day at 7 am', /07:00/); await tell(page, 'Metformin at 8 pm every day', /20:00/);
  await set('2026-12-18T09:40'); if (browserName === 'chromium') await page.reload();                 // the WebKit of the tests keeps nothing over a reload
  await day(page, '2026-12-17'); await day(page, '2026-12-18');
  const row = page.locator('.day-row').filter({ hasText: 'Thyronorm' }), taken = button(page, 'Taken: Thyronorm, 06:00');
  await expect(row).toContainText('not marked'); await expect(taken).toHaveText('Taken'); await roomy(taken); expect(await taken.evaluate((x) => !x.closest('a'))).toBe(true);
  await expect(page.getByRole('button', { name: /^Taken/ })).toHaveCount(1);                          // the one of this evening has none yet
  await expect(page.locator('.day-row').filter({ hasText: 'Metformin' }).first()).toBeVisible(); await fits(page); await picture('DoseDay');
  await taken.click(); await expect(row).toContainText('taken 09:4'); await expect(row).toContainText('06:00'); const undo = button(page, 'Undo: Thyronorm'); await expect(undo).toBeVisible(); await roomy(undo); await expect(undo).toBeFocused(); await fits(page); await picture('DoseTaken');
  await undo.click(); await expect(row).toContainText('not marked'); await expect(taken).toBeFocused(); await page.keyboard.press('Enter'); await expect(row).toContainText('taken 09:4');
  const plants = page.getByRole('checkbox', { name: 'Done: Water the plants' }); await roomy(plants); await plants.click(); await expect(button(page, 'Undo: Water the plants')).toBeVisible(); await expect(plants).toHaveCount(0);

  // Its own page: today's dose with the same control, what it repeats by, and the way to end it.
  await row.getByRole('link').click(); const main = page.locator('main'), its = (name: string) => main.getByRole('button', { name, exact: true }); await expect(its('Open it again: Thyronorm, 06:00')).toBeVisible(); await expect(page.locator('.repeats')).toContainText('Every day at 06:00'); await its('Open it again: Thyronorm, 06:00').click();
  await expect(its('Taken: Thyronorm, 06:00')).toBeVisible(); await fits(page); await picture('DosePage');
  await button(page, 'Stop this: Every day at 06:00').click(); await expect(page.locator('main')).toContainText('Thyronorm is stopped. It will not ring again.'); await expect(button(page, /^Stop this/)).toHaveCount(0); await fits(page); await picture('DoseStopped');
  await its('Undo').click(); await expect(button(page, 'Stop this: Every day at 06:00')).toBeVisible();

  // What repeats and is no medicine: its row leads to its page, and it ends there.
  await day(page, '2026-12-18'); await page.locator('.day-row').filter({ hasText: 'Water the plants' }).getByRole('link').click(); await expect(button(page, 'Stop this')).toBeVisible(); await fits(page); await picture('Repeats');
  await button(page, 'Stop this').click(); await expect(page.locator('main')).toContainText('Stopped. It will not ring again.'); await expect(button(page, 'Move')).toHaveCount(0); await picture('Stopped'); await its('Undo').click(); await expect(button(page, 'Stop this')).toBeVisible();
  // And a day later it is open again, and yesterday's stays as it was left.
  await set('2026-12-19T06:05'); await day(page, '2026-12-19'); await expect(taken.first()).toBeVisible(); await day(page, '2026-12-18'); await expect(button(page, 'Taken: Metformin, 20:00').first()).toBeVisible();
});

for (const [at, name, words, early] of [['17T18:00', 'DoseNext', 'Next at 20:00', 1], ['17T20:05', 'DoseDue', 'Taken: 20:00', 0], ['18T00:40', 'DoseLate', 'Taken: yesterday 20:00', 0]] as const) test(`the page that a ring leads to, ${name}: the button names its hour, and before the hour the next one stands there`, async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look);
  let now = Date.parse('2026-12-17T10:00:00+05:30'); const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
  await e.say('Metformin at 8 pm every day'); const { id } = e.store.things('rhythm')[0]; now = Date.parse(`2026-12-${at}:00+05:30`); await stands(page, 'task', await e.once('task', { id })); await page.goto(`/?demo#/task/${id}`);
  await expect(page.locator('main')).toContainText(words); await expect(button(page, 'Taken: 20:00')).toHaveCount(name === 'DoseDue' ? 1 : 0); await expect(button(page, 'I took it already')).toHaveCount(early); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/${name}.png` }); e.stop();
});

test('a tablet is taken before its hour: said on its own page and on the page of the ring, with the way back', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look);
  const set = await clock(page, '2026-12-17T10:00'), main = page.locator('main'), its = (name: string | RegExp) => main.getByRole('button', { name, exact: true }); await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'Metformin at 8 pm every day', /20:00/);
  await page.getByRole('link', { name: /Metformin/ }).first().click(); await set('2026-12-17T19:25'); await day(page, '2026-12-17'); await page.locator('.day-row').filter({ hasText: 'Metformin' }).first().getByRole('link').click();
  await expect(its(/^Taken/)).toHaveCount(0); const early = its('I took it already: Metformin, 20:00'); await roomy(early); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/DoseEarly.png` }); await early.click();
  await expect(main).toContainText('The one of 20:00, taken at 19:2'); await expect(main).toContainText('taken 19:2'); await expect(its('Undo: Metformin')).toBeFocused(); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/DoseEarlyTaken.png` });
  await its('Undo: Metformin').click(); await expect(its('I took it already: Metformin, 20:00')).toBeVisible();
});

test('the page turns with the minute of the clock: a tablet of 20:00 can be marked at 20:00, whenever the page was opened', async ({ page, look }) => {
  test.skip(look !== 'light', 'the clock has no look'); await clock(page, '2026-12-17T19:59:45'); await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'Metformin at 8 pm every day', /20:00/); await day(page, '2026-12-17');
  const now = page.locator('.now .time'), taken = button(page, 'Taken: Metformin, 20:00'); await expect(now).toHaveText('19:59'); await expect(taken).toHaveCount(0); await expect(now).toHaveText('20:00', { timeout: 18_000 }); await expect(taken).toBeVisible({ timeout: 1000 });
});
