// Choosing a day in the week (issue 80): the week never goes away, the chosen day is plain to see, and today is one step back.
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const on = (look: Look, ...which: Look[]) => test.skip(!which.includes(look), 'about another size');
const filled = (page: Page) => expect(page.locator('[aria-busy=true]')).toHaveCount(0, { timeout: 15_000 });
const open = async (page: Page, at = '') => { await page.goto(`/?demo${at}`); await expect(page.locator('main .page-in > :nth-child(2)').first()).toBeVisible(); await filled(page); };
const letters = (page: Page, day: string) => page.locator(`[data-day="${day}"] a[href]:visible`), pane = (page: Page) => page.locator('.day-side'), name = (page: Page) => pane(page).locator('h1');
const [TUE, THU, FRI, SAT] = ['2026-12-15', '2026-12-17', '2026-12-18', '2026-12-19'], TODAY = 'Thursday 17 December';

/** Whoever asks for a day or for a week is heard that much later, as by an engine that is busy. */
const late = (page: Page, ms: number) => page.addInitScript((ms) => {
  const post = Worker.prototype.postMessage as (this: Worker, m: unknown, ...r: unknown[]) => void;
  Worker.prototype.postMessage = function (this: Worker, m: { k?: string; view?: string }, ...r: unknown[]) { if (m?.k === 'watch' && (m.view === 'day' || m.view === 'week')) setTimeout(() => { post.call(this, m, ...r); }, ms); else post.call(this, m, ...r); } as typeof Worker.prototype.postMessage;
}, ms);
/** Looks at each picture the browser draws from now on. `seen()` gives what stood there, each only when it changed: the week, and the day beside it. */
async function watching(page: Page) {
  await page.evaluate(() => {
    const seen: string[] = [], first = document.querySelector('.week-days'); Object.assign(globalThis, { seen });
    const look = () => {
      const week = document.querySelector<HTMLElement>('main .week-days'), days = [...document.querySelectorAll<HTMLElement>('.day-column')].filter((x) => x.checkVisibility({ opacityProperty: true }) && x.getBoundingClientRect().height > 100).length, side = document.querySelector('.day-side .page-in'), rows = side?.querySelectorAll('.day-row').length;
      const now = `${days === 7 ? week === first ? 'the same week' : 'a week' : `${days} days`} | ${side?.querySelector('h1')?.textContent ?? 'no day'}${rows ? '' : ', empty'}`; if (seen.at(-1) !== now) seen.push(now); requestAnimationFrame(look);
    }; look();
  });
  return () => page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen);
}

test('at no moment is the week missing or the day beside it empty, also while the engine is busy', async ({ page, look }) => {
  on(look, 'laptop'); await late(page, 250); await open(page); const seen = await watching(page);
  await letters(page, SAT).click(); await expect(name(page)).toHaveText('Saturday 19 December, in 2 days'); await letters(page, TUE).click(); await expect(name(page)).toHaveText('Tuesday 15 December, 2 days ago'); await page.goBack(); await expect(name(page)).toHaveText(TODAY); await page.waitForTimeout(400);
  expect(await seen()).toEqual([TODAY, 'Saturday 19 December, in 2 days', 'Tuesday 15 December, 2 days ago', TODAY].map((d) => `the same week | ${d}`));
  // Into another week and back: that one is drawn anew, and the one before stands until it is there.
  await page.evaluate(() => { location.hash = '#/day/2026-12-22'; }); await expect(name(page)).toHaveText('Tuesday 22 December, in 5 days'); await expect(letters(page, '2026-12-22')).toHaveAttribute('aria-current', 'page'); await page.waitForTimeout(400);
  for (const x of await seen()) { expect(x).toMatch(/^(the same|a) week \| /); expect(x).not.toMatch(/no day|empty/); }
});

test('the chosen day is marked in the week and at the left, today keeps its own mark, and neither is a colour alone', async ({ page, look }) => {
  on(look, 'laptop', 'large'); if (look === 'large') await page.setViewportSize({ width: 1360, height: 900 }); await open(page); await expect(page.locator('[data-day] a[aria-current=page]:visible')).toHaveCount(1); await expect(letters(page, THU)).toHaveAttribute('aria-current', 'page');
  await letters(page, SAT).click(); await expect(letters(page, SAT)).toHaveAttribute('aria-current', 'page'); await expect(page.locator('[data-day] a[aria-current]:visible')).toHaveCount(1); await expect(name(page)).toHaveText('Saturday 19 December, in 2 days'); if (look === 'large') return;
  const marks = (day: string) => page.locator(`.day-column:has([data-day="${day}"])`).evaluate((c) => { const l = getComputedStyle(c.querySelector('.letters')!), u = getComputedStyle(c.querySelector('ul')!), h = getComputedStyle(c.querySelector('h2')!); return { ground: l.backgroundColor, frame: u.outlineStyle, line: l.textDecorationLine, bold: Number(h.fontWeight) > 500 }; });
  const [chosen, today, other, left] = [await marks(SAT), await marks(THU), await marks(FRI), await pane(page).locator('.which').evaluate((x) => getComputedStyle(x).backgroundColor)];
  expect([chosen.frame, today.frame, other.frame]).toEqual(['solid', 'none', 'none']); expect([chosen.line, today.line, other.line]).toEqual(['none', 'underline', 'none']); expect([today.bold, other.bold]).toEqual([true, false]); expect(chosen.ground).toBe(left); expect(chosen.ground).not.toBe(other.ground);
});

for (const how of ['Back to today', 'Escape'] as const) test(`"${how}" twice in a row is once: today, and not the page before it`, async ({ page, look }) => {
  on(look, 'laptop'); await open(page); const nav = page.getByRole('navigation').first(); await nav.getByRole('link', { name: 'Tasks' }).click(); await expect(page).toHaveURL(/#\/tasks/); await page.evaluate(() => { location.hash = '#/'; }); await expect(name(page)).toHaveText(TODAY); await letters(page, SAT).click(); await expect(name(page)).toHaveText(/^Saturday/);
  // Both before the browser has gone back once: that is what a quick hand does.
  await pane(page).getByRole('link', { name: 'Back to today' }).evaluate((a: HTMLElement, key) => { for (let i = 0; i < 2; i++) if (key) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); else a.click(); }, how === 'Escape');
  await expect(name(page)).toHaveText(TODAY); await page.waitForTimeout(600); await expect(name(page)).toHaveText(TODAY); await expect(page).not.toHaveURL(/#\/tasks/);
});
for (const how of ['Back to today', 'Escape', 'the back button'] as const) test(`from two days that were chosen one after the other, "${how}" leads to today at once`, async ({ page, look }) => {
  on(look, 'laptop'); await open(page); await expect(pane(page).getByRole('link', { name: 'Back to today' })).toHaveCount(0); await letters(page, SAT).click(); await expect(name(page)).toHaveText(/^Saturday/); await letters(page, TUE).click(); await expect(name(page)).toHaveText(/^Tuesday/);
  if (how === 'Escape') await page.keyboard.press('Escape'); else if (how === 'Back to today') await pane(page).getByRole('link', { name: how }).click(); else await page.goBack();
  await expect(name(page)).toHaveText(TODAY); expect(new URL(page.url()).hash).toMatch(/^#?\/?$/); await expect(letters(page, THU)).toHaveAttribute('aria-current', 'page');
  if (how !== 'the back button') { await expect(letters(page, THU)).toBeFocused(); await page.keyboard.press('Escape'); await expect(name(page)).toHaveText(TODAY); }
});

test('Escape first closes what lies open, and only then goes back to today', async ({ page, look }) => {
  on(look, 'laptop'); await open(page); await letters(page, SAT).click(); await expect(name(page)).toHaveText(/^Saturday/); const say = page.locator('.say');
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).click(); await expect(say).toHaveClass(/open/); await page.keyboard.press('Escape'); await expect(say).not.toHaveClass(/open/); await page.waitForTimeout(200); await expect(name(page)).toHaveText(/^Saturday/);
  // Also from the examples in the open bar, where the bar's own keys do not reach.
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).click(); await expect(say).toHaveClass(/open/); await say.locator('li button').first().focus(); await page.keyboard.press('Escape'); await expect(say).not.toHaveClass(/open/); await page.waitForTimeout(200); await expect(name(page)).toHaveText(/^Saturday/);
  const block = page.locator('.day-column .movable').filter({ hasText: 'Shortlist three flats' }), box = (await block.boundingBox())!; await page.mouse.move(box.x + 20, box.y + 8); await page.mouse.down(); for (const y of [20, 45, 70]) await page.mouse.move(box.x + 24, box.y + y); await expect(page.locator('.lifted')).toHaveCount(1);
  await page.keyboard.press('Escape'); await page.mouse.up(); await expect(page.locator('.lifted')).toHaveCount(0); await page.waitForTimeout(200); await expect(name(page)).toHaveText(/^Saturday/); await expect(page).toHaveURL(new RegExp(`day/${SAT}$`));
  await page.keyboard.press('Escape'); await expect(name(page)).toHaveText(TODAY);
});

test('a week that is changed keeps the old one until the new one is there', async ({ page, look }) => {
  on(look, 'laptop'); await late(page, 400); await open(page); await watching(page); const title = page.locator('main .week-head h1'); await page.evaluate(() => { const all: string[] = []; Object.assign(globalThis, { titles: all }); const look = () => { const now = document.querySelector('main .week-head h1')?.textContent ?? 'none'; if (all.at(-1) !== now) all.push(now); requestAnimationFrame(look); }; look(); });
  await page.evaluate(() => { location.hash = '#/day/2027-01-04'; }); await expect(title).toHaveText('Week of 4 January'); await page.goBack(); await expect(title).toHaveText('Week of 14 December');
  // The page writes a title down with its next frame, and the test can be quicker than that.
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as { titles: string[] }).titles)).toEqual(['Week of 14 December', 'Week of 4 January', 'Week of 14 December']); for (const x of await page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen)) expect(x).toMatch(/^(the same|a) week \| \w+day/);
});

test('a block that is pulled quickly comes along, and the browser does not drag the link of its day instead', async ({ page, look, browserName }) => {
  on(look, 'laptop'); test.skip(browserName !== 'chromium', 'only Chromium takes several moves at once from a test'); await open(page); const block = page.locator('.day-column .movable').filter({ hasText: 'Shortlist three flats' }), box = (await block.boundingBox())!, c = await page.context().newCDPSession(page);
  const mouse = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', y: number) => c.send('Input.dispatchMouseEvent', { type, x: box.x + 20, y: box.y + y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  for (let i = 0; i < 3; i++) { await mouse('mousePressed', 8); await Promise.all([30, 45, 60].map((y) => mouse('mouseMoved', y))); await expect(block).toHaveClass(/lifted/); await page.keyboard.press('Escape'); await mouse('mouseReleased', 60); await expect(block).not.toHaveClass(/lifted/); }
});

test('all of a column can be pressed and at least 44 pixels of its letters, and an entry in it opens the entry', async ({ page, look }) => {
  on(look, 'laptop', 'narrow'); await open(page, look === 'narrow' ? `#/week/${THU}` : ''); const column = page.locator(`.day-column:has([data-day="${SAT}"])`), box = (await column.boundingBox())!, head = (await letters(page, SAT).boundingBox())!;
  expect(head.height).toBeGreaterThanOrEqual(44); expect(Math.round(head.width)).toBe(Math.round(box.width)); if (look === 'narrow') { await letters(page, SAT).click(); await expect(page.locator('main h1.date')).toHaveText('Saturday 19 December, in 2 days'); return; }
  const free = await column.evaluate((c) => { const all = [...c.querySelectorAll('.block')].map((b) => b.getBoundingClientRect()), r = c.querySelector('ul')!.getBoundingClientRect(); for (let y = r.top + 100; y < r.bottom - 20; y += 5) if (!all.some((b) => y > b.top - 4 && y < b.bottom + 4)) return { x: r.left + r.width / 2, y }; throw new Error('no free place'); });
  await page.mouse.click(free.x, free.y); await expect(name(page)).toHaveText(/^Saturday/); expect(await page.evaluate(() => scrollY)).toBe(0);
  await column.getByRole('link', { name: 'Shortlist three flats' }).click(); await expect(page).toHaveURL(/#\/task\//);
});

test('the arrow keys go from day to day and on into the next week, the focus goes with them, and whoever listens hears the day', async ({ page, look }) => {
  on(look, 'laptop'); await late(page, 60); await open(page); await letters(page, THU).focus(); const seen = await watching(page);
  for (const [key, day, says] of [['ArrowRight', FRI, 'Friday 18 December, tomorrow'], ['ArrowRight', SAT, 'Saturday 19 December, in 2 days'], ['ArrowRight', '2026-12-20', 'Sunday 20 December, in 3 days'], ['ArrowRight', '2026-12-21', 'Monday 21 December, in 4 days'], ['ArrowLeft', '2026-12-20', 'Sunday 20 December, in 3 days'], ['ArrowLeft', SAT, 'Saturday 19 December, in 2 days'], ['ArrowLeft', FRI, 'Friday 18 December, tomorrow'], ['ArrowLeft', THU, TODAY], ['ArrowLeft', '2026-12-16', 'Wednesday 16 December, yesterday']] as const) {
    await page.keyboard.press(key); await expect(name(page)).toHaveText(says); await expect(letters(page, day)).toBeFocused(); await expect(letters(page, day)).toHaveAttribute('aria-current', 'page'); await expect(page.getByRole('status').first()).toContainText(day === THU ? `${says}, today.` : `${says}.`);
  }
  for (const x of await seen()) expect(x).toMatch(/^(the same|a) week \| \w+day/);
  // In the bar the arrows and Escape belong to the words.
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('ab'); await page.keyboard.press('ArrowLeft'); await expect(name(page)).toHaveText(/^Wednesday/);
});

test('the day at the left comes with one short movement, and with none for whoever asked for less', async ({ page, look }) => {
  on(look, 'laptop'); const moves = () => page.locator('.one-day').evaluate((x) => { const s = getComputedStyle(x); return [s.animationName, s.animationDuration, s.getPropertyValue('--from').trim()]; });
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await open(page); expect((await moves())[0], 'nothing moves when the page opens').toBe('none');
  await letters(page, SAT).click(); await expect(name(page)).toHaveText(/^Saturday/); expect(await moves()).toEqual(['turn', '0.24s', '10px']); await letters(page, TUE).click(); await expect(name(page)).toHaveText(/^Tuesday/); expect((await moves())[2]).toBe('-10px');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await letters(page, SAT).click(); await expect(name(page)).toHaveText(/^Saturday/); expect((await moves())[0]).toBe('none');
});

test('a day ahead says how something is added to it: a tap puts the words into the bar and files nothing', async ({ page, look }) => {
  on(look, 'laptop', 'light'); await open(page, `#/day/${SAT}`); const day = look === 'laptop' ? pane(page) : page.locator('main'); await expect(day).not.toContainText(/last night/i);
  await day.getByRole('button', { name: 'Lunch on Saturday at one' }).click(); await expect(page.getByRole('textbox', { name: 'Tell Vidura, or ask' })).toHaveValue('Lunch on Saturday at one'); await expect(day.locator('.day-row').filter({ hasText: 'Lunch' })).toHaveCount(0);
});

test('on a phone another day says how far away it is, and the way back to today stands on it', async ({ page, look }) => {
  on(look, 'light', 'large'); await open(page); await page.evaluate((d) => { location.hash = `#/day/${d}`; }, FRI); const head = page.locator('main h1.date'); await expect(head).toHaveText('Friday 18 December, tomorrow');
  await page.getByRole('link', { name: 'Back to today' }).click(); await expect(head).toHaveText(TODAY); await expect(page.getByRole('link', { name: 'Back to today' })).toHaveCount(0); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
