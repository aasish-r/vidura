// "Ability to remove notifications I asked for but does not seem to exist" (the owner, 1 January 2027). Everything behind the bell has one and the same button, and one more clears it all.
import { playedClock } from './clock.ts';
import { expect, type Page, test as base, usualWindow } from './errors.ts';
import { fullBell } from './full-bell.ts';
import { medicinesOpen } from './opens.ts';
import type { Look } from './playwright.config.ts';
import { grow } from './screens.ts';
import { stands } from './track.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test.use({ timezoneId: 'Asia/Kolkata', serviceWorkers: 'block' });
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'wait' }));
const button = (page: Page, name: string | RegExp) => page.getByRole('main').getByRole('button', { name, exact: true });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const to = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
const say = async (page: Page, words: string, answer: string | RegExp) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.getByRole('main')).toContainText(answer); };

for (const medicines of [true, false]) test(`every kind of thing in the bell has the same button, ${medicines ? 'and one clears them all' : 'also the line that medicines end here'}`, async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); const e = await fullBell(medicines ? {} : { medicines: false }), v = await e.once('bell', {}), n = (v.notice ? 1 : 0) + v.told!.rows.length + v.questions.length + v.tasks.length; expect(n).toBeGreaterThanOrEqual(9);
  await stands(page, 'bell', v); await page.goto('/?demo=2026-12-17T10:00#/bell'); const all = button(page, /^Dismiss: /); await expect(all).toHaveCount(n); await expect(button(page, 'Clear all')).toBeVisible(); await expect(page.getByRole('main')).toContainText('Your records and reminders stay as they are. Who can open your records also stands under You, Your devices.');
  for (const b of [...await all.all(), button(page, 'Clear all')]) { const box = (await b.boundingBox())!; expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); }
  expect(new Set(await all.evaluateAll((bs) => bs.map((b) => `${b.textContent} ${b.className}`))).size, 'one look').toBe(1); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/BellFull${medicines ? '' : 'Ends'}.png`, fullPage: true }); e.stop();
});

test('from an empty app to an empty bell: what was said comes in, goes in one press, comes back with one Undo, and stays away after loading again', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await medicinesOpen(page); await playedClock(page, '2026-12-17T10:00'); const picture = (name: string) => page.screenshot({ path: `pictures/${info.project.name}/${name}.png`, fullPage: true }), main = page.getByRole('main'), all = button(page, /^Dismiss: /), empty = main.getByText('Nothing needs you today.');
  await page.goto('/'); await button(page, 'Madam').click(); await to(page, '#/bell'); await expect(empty).toBeVisible(); await expect(button(page, 'Clear all')).toHaveCount(0); await to(page, '#/');
  await say(page, 'Metformin at 8 pm every day', /your day at 20:00/); await say(page, 'Buy a broom by Friday', /broom/i); await to(page, '#/bell'); await expect(all).toHaveCount(1); await expect(button(page, 'Clear all'), 'one alone needs no second button').toHaveCount(0);
  await say(page, 'Buy a ladder by Friday', /ladder/i); await say(page, 'Take on the Meridian website, 44 hours, due the 24th', /Meridian/); await to(page, '#/bell'); await expect(all).toHaveCount(3); await fits(page); await picture('BellThree');
  await button(page, 'Clear all').click(); await expect(all).toHaveCount(0); await expect(empty).toBeVisible(); await expect(main.getByText('Off the list: 3 things')).toBeVisible(); await fits(page); await picture('BellCleared');
  await button(page, 'Undo').click(); await expect(all).toHaveCount(3); await expect(main.getByText(/^Off the list/)).toHaveCount(0); await button(page, 'Clear all').click(); await expect(empty).toBeVisible();
  await to(page, '#/'); await expect(page.getByRole('link', { name: 'Bell, nothing waiting' }).first()).toBeVisible(); await page.reload(); await expect(page.getByRole('link', { name: 'Bell, nothing waiting' }).first()).toBeVisible(); await to(page, '#/bell'); await expect(empty).toBeVisible(); await expect(all).toHaveCount(0); await expect(button(page, 'Undo')).toHaveCount(0);
  await to(page, '#/tasks'); for (const x of ['Buy a broom', 'Buy a ladder']) await expect(page.getByRole('checkbox', { name: `Done: ${x}` })).toBeVisible(); await to(page, '#/day/2026-12-17'); await expect(main).toContainText('Metformin');
});

test('an open question that was put away waits in a closed list, and can be answered there', async ({ page }, info) => {
  await page.goto('/?demo#/bell'); const off = button(page, /^Dismiss: /), list = page.locator('.put-away'); await expect(off.first()).toBeVisible(); const before = await off.count(); await expect(list).toHaveCount(0); await page.locator('.question').first().getByRole('button', { name: /^Dismiss: / }).click(); await expect(off).toHaveCount(before - 1);
  await expect(list.locator('summary')).toHaveText('Dismissed, without an answer: 1'); await expect(list.locator('.question')).toBeHidden(); await list.locator('summary').click(); await expect(list.locator('.question')).toBeVisible(); await expect(list.getByRole('button', { name: /^Dismiss: / })).toHaveCount(0); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/BellPutAway.png`, fullPage: true });
  await list.locator('.question button').first().click(); await expect(list).toHaveCount(0); await expect(page.locator('.question').getByText('Decided').first()).toBeVisible();
});
