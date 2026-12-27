// A tablet is said, and the next morning it is marked with a finger, on the Day page and in the app as it is built. Only the clock is played: every script begins with one that can be set.
import { createEngine } from '@vidura/engine/host';
import { medicinesOpen } from './opens.ts';
import { expect, type Locator, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow } from './screens.ts';
import { stands } from './track.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.use({ timezoneId: 'Asia/Kolkata', serviceWorkers: 'block' });
/** A script may still be on its way through the clock below when a test has seen all it wants. The page is shut after it, or that would count as a fault of the test (red in WebKit, 25 December). */
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'wait' }));
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
/** The page and its worker both read this clock, and it goes on from where it is put. */
async function clock(page: Page, at: string) {
  await medicinesOpen(page); let by = Date.parse(`${at}${at.length > 16 ? '' : ':00'}+05:30`) - Date.now();
  await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
    const r = await route.fetch(), set = `{ const R = globalThis.__real ??= Date; if (globalThis.__by === undefined) { globalThis.__by = ${by}; (globalThis.__hears = new BroadcastChannel('clock')).onmessage = (e) => { if (typeof e.data !== 'number') return; globalThis.__by = e.data; if (!globalThis.document) globalThis.__hears.postMessage('heard'); }; const now = () => R.now() + globalThis.__by; globalThis.Date = new Proxy(R, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new R(now()).toString(), get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)) }); } }`;
    await route.fulfill({ response: r, body: `${set}\n${await r.text()}` });
  });
  return async (to: string) => { by = Date.parse(`${to}:00+05:30`) - Date.now(); await page.evaluate((by) => new Promise<void>((yes) => { (globalThis as unknown as { __by: number }).__by = by; const all = new BroadcastChannel('clock'); all.onmessage = (e) => { if (e.data === 'heard') { all.close(); yes(); } }; all.postMessage(by); }), by); };   // the worker has it too, or a page asked for at once would be drawn by the old clock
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
  await expect(row).toContainText('not marked'); await expect(taken).toHaveText('Taken: Thyronorm, 06:00'); await roomy(taken); expect(await taken.evaluate((x) => !x.closest('a'))).toBe(true);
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

/** The contrast of every word that can be seen in these, with the grounds as they lie over each other. */
const contrasts = (of: Locator) => of.evaluateAll((all) => {
  const parts = (c: string) => { const n = c.match(/[\d.]+/g)!.map(Number), k = c.startsWith('color(') ? 255 : 1; return [n[0] * k, n[1] * k, n[2] * k, n[3] ?? 1]; }, over = (top: number[], under: number[]) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const light = (c: number[]) => [0.2126, 0.7152, 0.0722].reduce((n, w, i) => { const x = c[i] / 255; return n + w * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); }, 0), out: [string, number][] = [];
  for (const box of all) {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const words = walk.currentNode.textContent!.trim(), el = walk.currentNode.parentElement!, r = el.getBoundingClientRect(); if (!words || r.width < 2 || r.height < 2 || el.closest('.hidden')) continue;
      const up: Element[] = []; for (let e: Element | null = el; e; e = e.parentElement) up.unshift(e);
      const ground = up.reduce((g, e) => over(parts(getComputedStyle(e).backgroundColor), g), [255, 255, 255, 1]), seen = up.reduce((n, e) => n * Number(getComputedStyle(e).opacity), 1), ink = parts(getComputedStyle(el).color); ink[3] *= seen;
      const [a, b] = [light(over(ink, ground)), light(ground)].sort((x, y) => y - x); out.push([words, Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100]);
    }
  }
  return out;
});

test('two tablets that wait: each button shows which one and which hour, Undo comes under the finger, and every word about them is 7 to 1', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look);
  const picture = (name: string) => page.screenshot({ path: `pictures/${info.project.name}/${name}.png` }), set = await clock(page, '2026-12-17T05:00'), rows = page.locator('.day-row'), row = (name: string) => rows.filter({ hasText: name }).first();
  const plain = async (of: Locator, where: string, least = 1) => { const all = await contrasts(of); expect(all.length, where).toBeGreaterThanOrEqual(least); expect(all.filter(([, n]) => n < 7), where).toEqual([]); return all.map(([w]) => w).join(' | '); };
  await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'Thyronorm at 6 am every day', /06:00/); await plain(page.locator('main .about-dose'), 'the first answer', 2); await tell(page, 'Water the plants every day at 7 am', /07:00/); await tell(page, 'BP tablet at 9 am every day', /09:00/); await plain(page.locator('main .about-dose'), 'the answer', 2);
  await set('2026-12-17T09:40'); await day(page, '2026-12-16'); await day(page, '2026-12-17');
  const both = page.getByRole('button', { name: /^Taken/ }); await expect(both).toHaveText(['Taken: Thyronorm, 06:00', 'Taken: BP tablet, 09:00']); await picture('DoseTwo'); await fits(page);
  const above = (of: Locator) => of.evaluate((x) => x.getBoundingClientRect().bottom <= x.ownerDocument.querySelector('[data-now]')!.getBoundingClientRect().top + 1); for (const n of ['Thyronorm', 'BP tablet']) expect(await above(row(n)), `${n} has had its hour, so it stands above now`).toBe(true);
  for (const b of await both.all()) { await roomy(b); expect(await b.evaluate((x) => x.scrollWidth <= x.clientWidth + 1), 'no word of it is cut').toBe(true); }
  const words = await plain(page.locator('.day-row.about-dose'), 'the day', 8); expect(words).toContain('not marked');
  if (look === 'laptop') await plain(page.locator('.block.about-dose'), 'the timetable', 6);
  // What is no medicine looks as it did.
  const [grey, now] = await row('Water the plants').locator('.time').evaluate((e) => { const probe = document.body.appendChild(document.createElement('i')); probe.style.color = 'var(--ink-2)'; const was = getComputedStyle(probe).color; probe.remove(); return [was, getComputedStyle(e).color]; }); expect(now).toBe(grey);

  const first = both.first(); await first.evaluate((b) => { b.scrollIntoView({ block: 'center' }); });   // whoever taps it sees all of it
  const at = (await first.boundingBox())!, x = at.x + at.width / 2, y = at.y + at.height / 2; await first.click(); await expect(row('Thyronorm')).toContainText('taken 09:4'); await expect(row('BP tablet')).toContainText('not marked');
  const undo = button(page, 'Undo: Thyronorm'), there = (await undo.boundingBox())!; await picture('DoseTwoTaken'); expect(there.x <= x && x <= there.x + there.width && there.y <= y && y <= there.y + there.height, `the finger is still on it: ${x}, ${y} in ${JSON.stringify(there)}`).toBe(true); await fits(page);
  await plain(page.locator('.day-row.about-dose'), 'one that is marked', 8); if (look === 'laptop') { await expect(page.locator('.block.done.about-dose')).toHaveCount(1); await plain(page.locator('.block.about-dose'), 'the timetable, with one that is marked', 6); }
  await row('Thyronorm').getByRole('link').click(); await expect(button(page, 'Stop this: Every day at 06:00')).toBeVisible(); await plain(page.locator('main .page-in > :not(.back-bar)'), 'its own page', 6); await fits(page); await picture('DoseTwoPage');
});
test('the page turns with the minute of the clock: a tablet of 20:00 can be marked at 20:00, whenever the page was opened', async ({ page, look }) => {
  test.skip(look !== 'light', 'the clock has no look'); await clock(page, '2026-12-17T19:59:45'); await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'Metformin at 8 pm every day', /20:00/); await day(page, '2026-12-17');
  const now = page.locator('.now .time'), taken = button(page, 'Taken: Metformin, 20:00'); await expect(now).toHaveText('19:59'); await expect(taken).toHaveCount(0); await expect(now).toHaveText('20:00', { timeout: 18_000 }); await expect(taken).toBeVisible({ timeout: 1000 });
});

test('that medicines are still being tested stands under the answer and on the page of the medicine, small and at 7 to 1, and not on the day', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look);
  const line = page.locator('main .still-tested'), picture = (name: string) => page.screenshot({ path: `pictures/${info.project.name}/${name}.png` }), readable = async () => { const all = await contrasts(line); expect(all.length).toBe(1); expect(all[0][1]).toBeGreaterThanOrEqual(7); await fits(page); };
  await clock(page, '2026-12-17T10:00'); await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'Metformin at 8 pm every day', /20:00/); await expect(line).toHaveText('Vidura is still being tested. Do not rely on it alone for medicines yet. Please keep your usual alarm as well.'); await readable(); await picture('TestedFirst');
  await tell(page, 'Did I take the Metformin?', 'Did I take the Metformin?'); await expect(line).toHaveText('Vidura is still being tested. Do not rely on it alone for medicines yet.'); await readable(); await picture('TestedAsked');
  await day(page, '2026-12-17'); await expect(line).toHaveCount(0); await page.locator('.day-row').filter({ hasText: 'Metformin' }).first().getByRole('link').click(); await expect(line).toBeVisible(); await readable(); await picture('TestedPage');
  await tell(page, 'Buy milk', 'Buy milk'); await expect(page.locator('main .turn')).toContainText('Buy milk'); await expect(line).toHaveCount(0);
});

test('where the server has opened no medicines: one calm line under the sentence, the words in Notes, nothing on the day and no example of a tablet', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await page.goto('/'); await button(page, 'Madam').click(); await expect(page.locator('main')).toContainText('Buy milk and eggs'); await expect(page.locator('main')).not.toContainText('tablet');
  await tell(page, 'Remind me to take my BP tablet at 8 every night', 'I am not ready for medicines yet. Please keep the alarm you have for them. Your words are in Notes.'); await expect(page.getByRole('button', { name: /^Taken/ })).toHaveCount(0); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/NotReady.png` });
  await page.evaluate(() => { location.hash = '#/notes'; }); await expect(page.locator('main')).toContainText('Remind me to take my BP tablet'); await page.evaluate(() => { location.hash = '#/'; }); await expect(page.locator('.day')).toBeVisible(); await expect(page.locator('.day')).not.toContainText('tablet');
});
for (const [view, name, says, only] of [['day', 'EndsDay', 'I go on ringing until you tap here', 'phone'], ['bell', 'EndsBell', 'I go on ringing until you tap here'], ['line', 'StillLine', 'It does not ring here'], ['health', 'StillMedicines', 'It does not ring here'], ['bell', 'StillBell', 'Your medicines do not ring here any more']] as [string, string, string, string?][]) test(`a medicine from before, where medicines are not open, ${name}: what will happen is said before it does, and after it the medicine stands there to read`, async ({ page, look }, info) => {
  test.skip(only === 'phone' && look === 'laptop', 'the week stands there, and the bell has the same button');
  if (look === 'large' || look === 'zoomed') await grow(page, look); const still = name.startsWith('Still');
  let now = Date.parse('2026-12-16T10:00:00+05:30'); const o = { clock: () => now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }, before = createEngine(o); await before.say('Metformin at 8 pm every day'); await before.say('Water the plants every day at 7 pm');
  const e = createEngine({ ...o, medicines: false }); e.change(() => e.store.join(before.store.snapshot())); const id = e.store.things('line').find((t) => t.name === 'Metformin')!.id; if (still) await e.run({ do: 'choose', turn: 'stops:medicines', key: 'read' }); now += 864e5; e.tick();
  await stands(page, view, await e.once(view as 'line', (view === 'day' ? { day: '2026-12-17' } : view === 'line' ? { id } : {}) as { id: string })); await page.goto('/?demo=2026-12-17T10:00'); await page.evaluate((at) => { location.hash = at; }, { day: '#/day/2026-12-17', line: `#/line/${id}`, health: '#/health', bell: '#/bell' }[view]!);
  await expect(page.locator('main')).toContainText(says); if (name.startsWith('Ends')) await roomy(button(page, 'I have read it')); if (still) await expect(button(page, /^Taken/)).toHaveCount(0); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}/${name}.png` });
});
