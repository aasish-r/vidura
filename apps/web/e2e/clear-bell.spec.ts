// "Ability to remove notifications I asked for but does not seem to exist" (the owner, 1 January 2027). Everything behind the bell has one and the same button, and one more clears it all.
import { playedClock } from './clock.ts';
import { expect, type Page, test as base, usualWindow } from './errors.ts';
import { fullBell } from './full-bell.ts';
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

test('every kind of thing in the bell has the same button, and one clears them all', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); const e = await fullBell(), v = await e.once('bell', {}), n = (v.notice ? 1 : 0) + v.told!.rows.length + v.questions.length + v.tasks.length; expect(n).toBe(10);
  await stands(page, 'bell', v); await page.goto('/?demo=2026-12-17T10:00#/bell'); const all = button(page, /^Dismiss: /); await expect(all).toHaveCount(n); await expect(button(page, /^Clear all: /)).toBeVisible(); await expect(page.getByRole('main')).toContainText('Your records, reminders and devices stay as they are.');
  for (const b of [...await all.all(), button(page, /^Clear all: /)]) { const box = (await b.boundingBox())!; expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); }
  expect(new Set(await all.evaluateAll((bs) => bs.map((b) => `${b.textContent} ${b.className}`))).size, 'one look').toBe(1); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/BellFull.png`, fullPage: true }); e.stop();
});

test('from an empty app to an empty bell: what was said comes in, goes in one press, comes back with one Undo, and stays away after loading again', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await playedClock(page, '2026-12-17T10:00'); const picture = (name: string) => page.screenshot({ path: `pictures/${info.project.name}/${name}.png`, fullPage: true }), main = page.getByRole('main'), all = button(page, /^Dismiss: /), empty = main.getByText('Nothing needs you today.');
  await page.goto('/'); await button(page, 'Madam').click(); await to(page, '#/bell'); await expect(empty).toBeVisible(); await expect(button(page, /^Clear all: /)).toHaveCount(0); await to(page, '#/');
  await say(page, 'Metformin at 8 pm every day', /your day at 20:00/); await say(page, 'Buy a broom by Friday', /broom/i); await to(page, '#/bell'); await expect(all).toHaveCount(1); await expect(button(page, /^Clear all: /), 'one alone needs no second button').toHaveCount(0);
  await say(page, 'Buy a ladder by Friday', /ladder/i); await say(page, 'Take on the Meridian website, 44 hours, due the 24th', /Meridian/); await to(page, '#/bell'); await expect(all).toHaveCount(3); await fits(page); await picture('BellThree');
  await button(page, /^Clear all: /).click(); await expect(all).toHaveCount(0); await expect(empty).toBeVisible(); await expect(main.getByText('Off the list: 3 things')).toBeVisible(); await fits(page); await picture('BellCleared');
  await button(page, 'Undo').click(); await expect(all).toHaveCount(3); await expect(main.getByText(/^Off the list/)).toHaveCount(0); await button(page, /^Clear all: /).click(); await expect(empty).toBeVisible();
  await to(page, '#/'); await expect(page.getByRole('link', { name: 'Bell, nothing waiting' }).first()).toBeVisible(); await page.reload(); await expect(page.getByRole('link', { name: 'Bell, nothing waiting' }).first()).toBeVisible(); await to(page, '#/bell'); await expect(empty).toBeVisible(); await expect(all).toHaveCount(0); await expect(button(page, 'Undo')).toHaveCount(0);
  await to(page, '#/tasks'); for (const x of ['Buy a broom', 'Buy a ladder']) await expect(page.getByRole('checkbox', { name: `Done: ${x}` })).toBeVisible(); await to(page, '#/day/2026-12-17'); await expect(main).toContainText('Metformin');
});

test('an open question that was put away waits in a closed list, and can be answered there', async ({ page }, info) => {
  await page.goto('/?demo#/bell'); const off = button(page, /^Dismiss: /), list = page.locator('.put-away'); await expect(off.first()).toBeVisible(); const before = await off.count(); await expect(list).toHaveCount(0); await page.locator('.question').first().getByRole('button', { name: /^Dismiss: / }).click(); await expect(off).toHaveCount(before - 1);
  await expect(list.locator('summary')).toHaveText('Dismissed, without an answer: 1'); await expect(list.locator('.question')).toBeHidden(); await list.locator('summary').click(); await expect(list.locator('.question')).toBeVisible(); await expect(list.getByRole('button', { name: /^Dismiss: / })).toHaveCount(0); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/BellPutAway.png`, fullPage: true });
  await list.locator('.question button').first().click(); await expect(list).toHaveCount(0); await expect(page.locator('.question').getByText('Decided').first()).toBeVisible();
});

/** A real finger, as Chromium takes it from a phone: with its own ideas about scrolling. `wait`: how long it takes for each step. */
const finger = async (page: Page, from: [number, number], to: [number, number], wait = 8) => {
  const c = await page.context().newCDPSession(page), at = (x: number, y: number) => [{ x, y, id: 1 }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(...from) });
  for (let i = 1; i <= 12; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from[0] + ((to[0] - from[0]) * i) / 12, from[1] + ((to[1] - from[1]) * i) / 12) }); await page.waitForTimeout(wait); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach();
};
test('on a phone a line is swiped away to either side, with the same Undo; let go early, scrolled or begun at the edge it stays', async ({ page, look, browserName }, info) => {
  test.skip(look === 'laptop' || browserName !== 'chromium', 'only Chromium takes a finger from a test'); if (look === 'large' || look === 'zoomed') await grow(page, look);
  await playedClock(page, '2026-12-17T10:00'); const main = page.getByRole('main'), all = button(page, /^Dismiss: /); await page.goto('/'); await button(page, 'Madam').click(); for (const x of ['Buy a broom by Friday', 'Buy a ladder by Friday']) await say(page, x, new RegExp(x.slice(6, 12), 'i')); await to(page, '#/bell'); await expect(all).toHaveCount(2); await page.waitForLoadState('networkidle');
  const row = main.locator('.with-end').first(), mid = async () => { const b = (await row.boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2, b.x] as const; }, name = (await row.locator('.name').innerText()).split('\n')[0], stays = async (why: string) => { await page.waitForTimeout(400); await expect(all, why).toHaveCount(2); const [, , x] = await mid(); expect(x, why).toBe(x0); expect(new URL(page.url()).hash, why).toBe('#/bell'); }; const [x, y, x0] = await mid();
  await finger(page, [x, y], [x + 70, y + 4], 25); await stays('let go early'); await finger(page, [x, y], [x + 30, y + 160]); await stays('scrolled'); expect(x0, 'the line begins where Android takes a finger for the way back').toBeLessThan(20); await finger(page, [20, y], [260, y]); await stays('from the edge, as Android goes back');
  for (const way of [-1, 1]) {
    await finger(page, [x, y], [x + way * 170, y + 6]); await expect(all).toHaveCount(1); await expect(main.getByText(`Off the list: ${name}`)).toBeVisible(); expect(new URL(page.url()).hash, 'and nothing was opened').toBe('#/bell'); if (way < 0) await page.screenshot({ path: `pictures/${info.project.name}/BellSwiped.png` });
    await button(page, 'Undo').click(); await expect(all).toHaveCount(2); await stays('back with Undo');
  }
  await finger(page, [x, y], [x - 170, y]); await expect(all).toHaveCount(1); await to(page, '#/tasks'); await expect(page.getByRole('checkbox', { name: `Done: ${name}` }), 'the task itself stays').toBeVisible();
});
test('a question that is swiped away waits in the closed list, and there it cannot be swiped', async ({ page, look, browserName }) => {
  test.skip(look === 'laptop' || browserName !== 'chromium', 'only Chromium takes a finger from a test'); await page.goto('/?demo#/bell'); const card = page.locator('.question').first(), list = page.locator('.put-away'); await expect(card).toBeVisible(); await page.waitForLoadState('networkidle'); let b = (await card.locator('h2').boundingBox())!;
  await finger(page, [200, b.y + b.height / 2], [30, b.y + b.height / 2]); await expect(list).toBeVisible(); await list.locator('summary').click(); await expect(list.locator('.question')).toBeVisible(); b = (await list.locator('h2').boundingBox())!; await finger(page, [200, b.y + b.height / 2], [30, b.y + b.height / 2]); await page.waitForTimeout(400); await expect(list.locator('.question')).toBeVisible();
});
