// What Track promises, and handing over a file, in a real browser.
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { demoEngine } from '@vidura/engine/demo';
import { test as base, expect, leaveApp, type Locator, type Page } from './errors.ts';
import { medicinesOpen } from './opens.ts';
import { accountPdf, month } from '@vidura/money/fixtures';
import type { Look } from './playwright.config.ts';
import { grow, isBig, say } from './screens.ts';
import { site } from './site.ts';
import { ISSUES, shows, stands } from './track.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
const small = (look: Look) => test.skip(look !== 'light' && look !== 'laptop', 'behaviour does not change with the look');
const pdf = (more: Partial<ReturnType<typeof month>['account']> = {}) => Buffer.from(accountPdf({ ...month().account, ...more }));
/** The smallest picture there is. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
/** The files a person would pick in the window that the button opens. */
const choose = async (page: Page, ...files: { name: string; mimeType: string; buffer: Buffer }[]) => {
  await bar(page).click();
  const window = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Hand over a statement, a lab report or a picture' }).click();
  await (await window).setFiles(files);
};
const drop = (page: Page, name: string, type: string) => page.evaluate(({ name, type }) => {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(new File([new Uint8Array([1, 2, 3])], name, { type }));
  const at = document.querySelector('main')!, over = new DragEvent('dragover', { dataTransfer, bubbles: true, cancelable: true }), let_go = new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true });
  at.dispatchEvent(over);
  at.dispatchEvent(let_go);
  return [over.defaultPrevented, let_go.defaultPrevented];                   // not prevented: a browser would leave the page and open the file
}, { name, type });

test('Track’s words lead from page to page, and a figure is the same where it is opened', async ({ page, look }) => {
  small(look);
  await page.goto('/?demo#/track');
  const words = page.locator('.sub-words');
  await words.getByRole('link', { name: 'Body' }).click();
  await expect(page).toHaveURL(/#\/track\/body$/);
  const steps = page.locator('.lane', { hasText: 'Steps' }), shown = await steps.locator('figcaption span').first().innerText();
  await steps.getByRole('link').click();
  await expect(page.getByRole('heading', { name: 'Steps' })).toBeVisible();
  await expect(page.locator('.title')).toContainText(shown);
});

test('the arrow names the page of Track it leads to', async ({ page, look }) => {
  small(look);
  await page.goto('/?demo#/track/money');
  await page.getByRole('main').getByRole('link', { name: 'Have and owe' }).click();
  await expect(page.locator('.back-bar button')).toHaveText('Money');
  await page.locator('.back-bar button').click();
  await expect(page).toHaveURL(/#\/track\/money$/);
  await page.goto('/?demo&again#/health');                                  // opened from nowhere
  await expect(page.locator('.back-bar button')).toHaveText('Body');
});

test('days that were not measured are named, seen and heard', async ({ page, look }) => {
  small(look);
  await page.goto('/?demo#/track/body');
  const steps = page.locator('.lane', { hasText: 'Steps' });
  await expect(steps.locator('.no-data')).toHaveText('no data');
  await expect(steps.locator('.lived')).toHaveCount(2);
  await expect(steps.locator('figcaption')).toContainText('No data from Mon 9 Nov to Fri 13 Nov.');
});

/** How many lanes each goal has. Four fit beside each other on a phone; with more the row scrolls and the page does not. */
for (const goals of [[1], [2, 1], [1, 1, 1], [2, 2], [3, 2, 1]]) {
  test(`every lane stands under its own goal, inside the page: ${goals.join(' and ')}`, async ({ page, look }, info) => {
    test.skip(look !== 'light' && look !== 'laptop');
    const v = await demoEngine().once('track', { page: 'goals' }), one = v.groups[0].cards[0];
    const groups = goals.map((n, g) => ({ ...v.groups[0], name: `Goal ${g}`, cards: Array.from({ length: n }, (_, i) => ({ ...one, id: `${g}-${i}`, name: `Line ${g}-${i}` })) }));
    await stands(page, 'track', { ...v, groups });
    await page.goto('/?demo#/track');
    await expect(page.locator('.lane')).toHaveCount(goals.reduce((a, b) => a + b));
    if (goals.length === 3 && goals[0] === 3) await page.screenshot({ path: `pictures/${info.project.name}/ManyLanes.png` });
    // The name of a target is whole and inside its own lane, on one line or on two.
    expect(await page.locator('.lane').evaluateAll((all) => all.flatMap((l) => { const lane = l.querySelector('.lane-box')!.getBoundingClientRect(), t = l.querySelector('.goal-text'); if (!t) return ['no name']; const out: string[] = [], range = document.createRange(); range.selectNodeContents(t); const b = range.getBoundingClientRect(); if (b.left < lane.left || b.right > lane.right || b.bottom > lane.bottom) out.push(`${t.textContent}: ${Math.round(b.left)} to ${Math.round(b.right)} in ${Math.round(lane.left)} to ${Math.round(lane.right)}`); if (!/3h a day/.test(t.textContent!) || !/31 Jan/.test(t.textContent!)) out.push(`says ${t.textContent}`); return out; }))).toEqual([]);
    const box = (sel: string) => page.locator(sel).evaluateAll((all) => all.map((e) => { const b = e.getBoundingClientRect(); return { left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), bottom: Math.round(b.bottom) }; }));
    const heads = await box('.lane-group'), lanes = await box('.lane-box'), [row] = await box('.lane-row'), width = page.viewportSize()!.width;
    let at = 0;
    for (const [g, n] of goals.entries()) {
      expect(lanes[at].left, `the first lane of goal ${g}`).toBe(heads[g].left);
      expect(lanes[at + n - 1].right, `the last lane of goal ${g}`).toBe(heads[g].right);
      expect(lanes[at].top).toBeGreaterThanOrEqual(heads[g].bottom);
      at += n;
    }
    expect(lanes[0].left).toBe(row.left);
    expect(row.right).toBeLessThanOrEqual(width);
    if (at <= 4) expect(lanes[at - 1].right).toBeLessThanOrEqual(row.right);
  });
}

/** Six lines with names of several words, on the narrowest phone there is: with large text they lay 88 px apart, and a longer word ran into the next lane (#133). */
test('six lines with long names, 320 wide: every name is whole, in its own lane, and touches no other', async ({ page, look }, info) => {
  test.skip(look === 'dark' || look === 'laptop', 'the same width of a lane'); await page.setViewportSize({ width: 320, height: 844 }); if (isBig(look)) await grow(page, look);
  const v = await demoEngine().once('track', { page: 'goals' }), one = v.groups[0].cards[0], names = ['Trip to Coorg in January', 'New laptop fund', 'Physiotherapy exercises', 'Sleep before eleven', 'Read twelve books', 'Emergency money'];
  await stands(page, 'track', { ...v, groups: [0, 1, 2].map((g) => ({ ...v.groups[0], name: `Goal ${g}`, cards: names.slice([0, 3, 5][g], [3, 5, 6][g]).map((name, i) => ({ ...one, id: `${g}-${i}`, name })) })) });
  await page.goto('/?demo#/track'); await expect(page.locator('.lane')).toHaveCount(6); await expect(page.locator('.lane strong')).toHaveText(names);
  await expect.poll(() => page.locator('.lane').evaluateAll((all) => all.flatMap((l) => { const lane = l.getBoundingClientRect(); return [...l.querySelectorAll('figcaption strong, figcaption strong + span')].flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return b.left < lane.left - 1 || b.right > lane.right + 1 ? [`${e.textContent}: ${Math.round(b.left)} to ${Math.round(b.right)} in ${Math.round(lane.left)} to ${Math.round(lane.right)}`] : []; }); }))).toEqual([]);
  // With large text a lane is wide, so that no word of a name is broken in the middle to fit.
  if (isBig(look)) expect(await page.locator('.lane figcaption strong').evaluateAll((all) => all.flatMap((e) => { const n = e.firstChild!; return [...e.textContent!.matchAll(/\S+/g)].filter((m) => { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size > 1; }).map((m) => m[0]); }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'the page does not scroll sideways').toBeLessThanOrEqual(0);
  await page.screenshot({ path: `pictures/${info.project.name}/LongNames.png` });
});

/** Words that lie on each other. */
const touching = (words: Locator) => words.evaluateAll((all) => {
  const boxes = all.flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter((b) => b.width > 1).map((b) => ({ b, e })); }), out: string[] = [];
  for (const [i, x] of boxes.entries()) for (const y of boxes.slice(i + 1)) if (x.e !== y.e && x.b.left < y.b.right - 1 && y.b.left < x.b.right - 1 && x.b.top < y.b.bottom - 3 && y.b.top < x.b.bottom - 3) out.push(`${x.e.textContent} / ${y.e.textContent}`);
  return out;
});
/** The names as they are read, down the side or along the row, and where the same place in the year comes again it is a later one. */
const inOrder = (names: string[]) => names.slice(1).every((n, i) => (/^\d+$/.test(n) ? +n > +names[i] : later(names[i], n) > 0 && later(names[i], n) < 6)) && new Set(names).size === names.length;
const MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec', later = (a: string, b: string) => (MONTHS.indexOf(b.slice(0, 3)) - MONTHS.indexOf(a.slice(0, 3)) + 36) / 3 % 12;
test('the months of a drawing are read in the order of the year, each once, none on another and none on Now', async ({ page, look }) => {
  test.setTimeout(90_000);
  if (isBig(look)) await grow(page, look);
  await shows('track', { page: 'body' }, ISSUES, '2027-01-14T11:12:00Z')(page);
  await page.goto('/?demo=2027-01-14T16:42#/track/body');
  const under = page.locator('.weeks p span:visible');
  await expect(under.last()).toHaveText('January');
  expect(inOrder(await under.allTextContents())).toBe(true);
  const lefts = await under.evaluateAll((all) => all.map((e) => e.getBoundingClientRect().left));
  expect(lefts, 'from left to right').toEqual([...lefts].sort((a, b) => a - b));
  expect(await touching(under)).toEqual([]);
});
for (const day of ['2026-12-17', '2027-01-14']) {
  test(`the months beside a line are read in the order of the year, each once, none on another and none on Now: ${day}`, async ({ page, look }) => {
    test.setTimeout(90_000);
    if (isBig(look)) await grow(page, look);
    for (const at of ['#/track', '#/track/money', '#/track/body', '#/line/cycle', '#/line/steps', '#/goal/home']) {
      await leaveApp(page);
      await page.goto(`/?demo=${day}T16:42${at}`);
      await expect(page.locator('.lane-scale .is-now, .chart .now-text').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(100);
      const named = page.locator('.lane-scale span:not(.is-now):visible, .chart-scale span:visible'), names = await named.allTextContents();
      expect(names.length, `${at} names its months`).toBeGreaterThan(1);
      expect(inOrder(names), `${at}: ${names.join(' ')}`).toBe(true);
      const tops = await named.evaluateAll((all) => all.map((e) => e.getBoundingClientRect().top));
      expect(tops, at).toEqual([...tops].sort((a, b) => a - b));
      expect(await touching(page.locator('.lane-scale span:visible, .chart-scale span:visible, .chart .now-text')), at).toEqual([]);
    }
  });
}
test('of two months that are close the later one is named', async ({ page }) => {
  const v = await demoEngine().once('line', { id: 'steps' });
  await stands(page, 'line', { ...v, drawing: { ...v.drawing!, months: [{ x: 0.1, text: 'Sep' }, { x: 0.12, text: 'Oct' }, { x: 0.5, text: 'Nov' }] } });
  await page.goto('/?demo#/line/steps');
  await expect(page.locator('.chart-scale span:visible')).toHaveText(['Oct', 'Nov']);
});
for (const [name, at] of [['a fund', '#/line/fund'], ['a habit with steps', '#/line/deep'], ['a loan', '#/line/loan'], ['a goal years away', '#/goal/home'], ['steps', '#/line/steps'], ['the cycle', '#/line/cycle'], ['Money', '#/track/money'], ['Lines', '#/track'], ['Body', '#/track/body']]) {
  test(`no word in a drawing lies on another: ${name}`, async ({ page, look }) => {
    test.skip(look === 'dark' || look === 'large' || look === 'zoomed');
    await page.goto(`/?demo${at}`);
    await expect(page.locator('.chart, .lanes').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(100);
    expect(await touching(page.locator('.chart-notes li, .chart .goal-text, .chart .now-text, .chart-scale span, .chart .guide-text, .chart .no-data, .chart .usual-text'))).toEqual([]);
    for (const lane of await page.locator('.lane').all()) expect(await touching(lane.locator('.lane-box .goal-text, .lane-box .due > span, .lane-box .ends, .lane-box .no-data, .lane-box .usual-text'))).toEqual([]);
    expect(await touching(page.locator('.lane-scale span'))).toEqual([]);
    // No word lies on the line of now, and no stroke leaves its white ground.
    const crossed = await page.evaluate(() => [...document.querySelectorAll('.lane-box, .chart')].flatMap((box) => {
      const now = box.querySelector('.lane-now')!.getBoundingClientRect(), own = box.getBoundingClientRect();
      const words = [...box.querySelectorAll('.goal-text, .due > span, .ends, .no-data, .usual-text, .chart-notes li')].filter((e) => { const b = e.getBoundingClientRect(); return b.top < now.top - 1 && b.bottom > now.bottom + 1; }).map((e) => `on now: ${e.textContent}`);
      const out = [...box.querySelectorAll('.lived, .strokes .ahead')].filter((e) => { const b = e.getBoundingClientRect(); return b.top < own.top + 2 || b.bottom > own.bottom || b.left < own.left || b.right > own.right; }).map(() => `a stroke leaves ${own.top}`);
      return [...words, ...out];
    }));
    expect(crossed).toEqual([]);
  });
}

test('a payment nobody sorted asks once, and the answer sorts it', async ({ page, look }, info) => {
  small(look);
  await page.goto('/?demo');
  await say(page, 'Paid 480 at Corner House');
  await page.evaluate(() => { location.hash = '#/entries'; });
  const row = page.locator('.entry', { hasText: 'Corner house' });
  await expect(row).toContainText('Vidura is not sure');
  await page.screenshot({ path: `pictures/${info.project.name}/EntriesAsk.png` });
  await row.getByRole('button', { name: 'Corner house: Travel' }).click();
  await expect(row.locator('.kind')).toHaveText('Travel');
  await expect(row.getByRole('button')).toHaveCount(0);
});

test('the answer to a step stands where the question was, and can be undone', async ({ page, look }) => {
  small(look);
  await page.goto('/?demo#/line/deep');
  const step = page.locator('.step');
  await expect(step.getByText('The one step in play')).toBeVisible();
  await step.getByRole('button', { name: 'Stop this step' }).click();
  await expect(step.getByRole('button', { name: 'Undo' })).toBeVisible();
  await expect(step.getByText('The one step in play')).toHaveCount(0);
});

test('where there is nothing yet, no figure is shown, and an example only fills the say bar', async ({ page, look }) => {
  small(look);
  for (const to of ['entries', 'health']) {
    await page.goto(`/?${to}#/${to}`); const examples = page.getByRole('list', { name: 'You could say' }).getByRole('button'); await expect(examples.first()).toBeVisible(); await expect(page.locator('.examples :is(.row, .rows)')).toHaveCount(0); expect(await page.getByRole('main').innerText()).not.toMatch(/[₹$€]\s?0|\b0\b/);
    const words = await examples.first().innerText(); await examples.first().click(); await expect(bar(page)).toHaveValue(words); await expect(page).toHaveURL(new RegExp(`#/${to}$`)); await bar(page).fill('');
  }
});
test('from the first day every page of Track has its frame, and nothing in it can be taken for a record (#184, #182)', async ({ page, look }) => {
  small(look); await page.goto('/#/track'); const main = page.getByRole('main'), words = page.locator('.sub-words').getByRole('link');
  await expect(words).toHaveText(['Goals', 'Money', 'Body', 'Time']); await expect(page.getByRole('heading', { name: /^No goal yet\./ })).toBeVisible(); await expect(page.locator('.lane')).toHaveCount(0); await expect(page.getByRole('main').getByRole('link', { name: 'Add a goal' })).toHaveCount(1);
  await expect(main).not.toContainText(/weight|sleep|spending/i);          // Goals holds goals, and nothing that is only watched (the owner, 27 December)
  for (const [name, lanes] of [['Money', ['Spending', 'Put away']], ['Body', ['Weight', 'Sleep', 'Steps']]] as const) { await words.filter({ hasText: name }).click(); await expect(page.locator('.lane figcaption strong')).toHaveText([...lanes]); await expect(page.locator('.lane figcaption a > span:not(.hidden)')).toHaveText(lanes.map(() => 'nothing yet')); await expect(page.locator('.lane .dot')).toHaveCount(0); await expect(page.locator('.lane-scale')).toContainText('Now'); expect(await main.innerText()).not.toMatch(/[₹$€]\s?0|\b0\b/); }
  await words.filter({ hasText: 'Time' }).click(); await expect(main).toContainText('Not known'); await expect(page.locator('.seven-strip b')).toHaveCount(0); expect(await main.innerText()).not.toMatch(/Deep work|Screen time/);
});
test('"Add a goal" asks for a goal, with its sum and its day, and then its lane has a way to go', async ({ page, look }) => {
  small(look); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await page.goto('/#/track'); await page.getByRole('link', { name: 'Add a goal' }).click(); await expect(page.getByRole('heading', { name: 'What do you want to reach?' })).toBeVisible(); await expect(page.locator('.begin-one')).toHaveText(['Savings', 'Something else']);
  await page.getByRole('button', { name: 'Savings' }).click(); const what = page.getByRole('textbox', { name: 'For what' }); await expect(what).toBeFocused(); await what.fill('a trip'); await page.getByRole('textbox', { name: 'How much you need' }).fill('60,000'); await page.getByRole('combobox', { name: 'By when' }).selectOption({ index: 3 }); await page.getByRole('button', { name: 'Keep' }).click();
  // A goal and its only line have one name between them.
  await expect(page.getByText(/I will keep a line for Trip on Track/).first()).toBeVisible(); await page.goto('/#/track'); const lane = page.locator('.lane', { hasText: 'Trip' }); await expect(lane).toHaveCount(1); await expect(page.getByRole('main').locator(':is(h2, strong):not(.hidden)').getByText('Trip', { exact: true })).toHaveCount(1); await expect(lane.locator('.dot.goal')).toHaveCount(1); await expect(page.locator('.lane.blank')).toHaveCount(0); await expect(page.getByRole('link', { name: 'Add yours' })).toBeVisible();
});
test('one tap, one question, and the answer is a dot on Now: nothing is kept before it', async ({ page, look }) => {
  small(look); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await page.goto('/#/track/body'); await page.getByRole('link', { name: 'Track something' }).click(); await expect(page.locator('.begin-one')).toHaveCount(7); await page.getByRole('button', { name: 'Weight' }).click(); await expect(page.getByRole('heading', { name: 'What do you weigh today?' })).toBeVisible();
  const field = page.getByRole('textbox', { name: /^Weight, (?:kg|lb)$/ }); await expect(field).toBeFocused(); await page.getByRole('button', { name: 'I do not know it now' }).click(); await expect(page).toHaveURL(/#\/track\/body$/); await expect(page.locator('.lane .dot')).toHaveCount(0);
  await page.locator('.lane', { hasText: 'Weight' }).getByRole('link').click(); await page.getByRole('button', { name: 'Keep' }).click(); await expect(page.getByText(/^I need a figure here/)).toBeVisible(); await expect(field).toBeFocused(); await field.fill('72,5'); await page.keyboard.press('Enter');
  await expect(page.getByText(/I will draw your weight from today on/).first()).toBeVisible(); await page.goto('/#/track/body'); const lane = page.locator('.lane', { hasText: 'Weight' }); await expect(lane).toContainText('72.5'); await expect(lane.locator('.dot')).toHaveCount(1);
  await page.getByRole('link', { name: 'Track something' }).click(); await page.getByRole('button', { name: 'Headaches' }).click(); await page.getByRole('button', { name: 'Yesterday' }).click(); await page.goto('/#/track/body'); await expect(page.getByRole('main')).toContainText('Headaches');
});

test('a statement that is chosen is read here, said, and undone', async ({ page, look }, info) => {
  small(look);
  await page.goto('/#/track');
  await choose(page, { name: 'december.pdf', mimeType: 'application/pdf', buffer: pdf() });
  const one = page.locator('.handed-one');
  await expect(one).toContainText('All are new.', { timeout: 20_000 });
  await expect(one).toContainText(`${month().account.txs.length} entries.`);
  await page.screenshot({ path: `pictures/${info.project.name}/Handed.png` });
  await one.getByRole('button', { name: 'Undo' }).click();
  await expect(one.getByRole('button', { name: 'Undo' })).toHaveCount(0);
  await one.getByRole('button', { name: 'Close' }).click();
  await expect(one).toHaveCount(0);
});

test('the reader of PDFs is fetched when a PDF is handed over, and not before', async ({ page, look }) => {
  small(look);
  // Counted by a site of its own: what a thread fetches is not reported by every browser. The guard on the engine's size (tools/size.ts) leaves the reader out of what every opening pays, and this is why it may.
  const s = await site(path.resolve(import.meta.dirname, '../dist')), reader = () => s.asked.filter((f) => /assets\/(?:pdf|paper-rules)-/.test(f)).map((f) => f.replace(/.*\/|-[\w-]{8}\.js$/g, '')).sort(), rules = () => s.asked.filter((f) => /assets\/reading-/.test(f)).length;
  try {
    await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click();
    await bar(page).fill('Paid 240 for lunch'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
    await page.goto(`${s.at}/#/track`); await expect(page.getByRole('main')).toContainText('₹240'); await expect.poll(rules, 'an opening has fetched what it fetches after the first day').toBeGreaterThan(0); await page.waitForTimeout(3000);
    expect(reader(), 'nobody has handed over a PDF').toEqual([]);
    await choose(page, { name: 'december.pdf', mimeType: 'application/pdf', buffer: pdf() }); await expect(page.getByRole('list', { name: 'Handed over' }), 'it has been read').toContainText('Which account is this, ending 1234?', { timeout: 20_000 });
    expect(reader()).toEqual(['paper-rules', 'pdf', 'pdf-thread']);
  } finally { await s.close(); }
});

test('the gate for medicines is fetched when a medicine is spoken of, and not before', async ({ page, look }) => {
  small(look);
  // As for the reader above: tools/size.ts leaves it out of what every opening pays, and this is why it may.
  const s = await site(path.resolve(import.meta.dirname, '../dist')), gate = () => [...new Set(s.asked.filter((f) => /assets\/(?:gate|days-said|dose-said)-/.test(f)).map((f) => f.replace(/.*\/|-[\w-]{8}\.js$/g, '')))].sort(), rules = () => s.asked.filter((f) => /assets\/reading-/.test(f)).length;
  try {
    await medicinesOpen(page); await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Paid 240 for lunch'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
    await expect.poll(rules).toBeGreaterThan(0); await page.waitForTimeout(3000); expect(gate(), 'nobody has spoken of a medicine').toEqual([]);
    await page.goto(`${s.at}/#/`); await bar(page).fill('thyroid tablet at 6 am, not on Sunday'); await page.keyboard.press('Enter'); await expect(page.getByText('every day but Sunday').first()).toBeVisible(); expect(gate()).toEqual(['days-said', 'dose-said', 'gate']);
  } finally { await s.close(); }
});

// Each sentence with the files it cannot be read without: a reminder needs the rules about days (#79), and only a medicine the gate as well.
const DOSE = 'Methotrexate tablet every 2 weeks at 9 am', ASHA = 'Remind me to call Asha every Monday and Thursday at 5 pm';
for (const [file, sentences] of [['gate', [DOSE]], ['dose-said', [DOSE]], ['right-one', [ASHA]], ['days-said', [DOSE, ASHA]], ['when-timed', [ASHA]], ['when-said', [DOSE, ASHA]]] as const) test(`when the rules for a medicine or a day cannot be fetched (${file}), that is said, and nothing is filed by simpler ones`, async ({ page, look }) => {
  small(look); const s = await site(path.resolve(import.meta.dirname, '../dist'));
  try {
    await medicinesOpen(page); await page.route(`**/assets/${file}-*`, (r) => r.abort()); await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Paid 240 for lunch'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
    for (const said of sentences) { await bar(page).fill(said); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').last()).toContainText(/could not read|kept/i); }
    await page.goto(`${s.at}/#/track`); await expect(page.getByRole('main')).not.toContainText('Methotrexate'); await page.goto(`${s.at}/#/tasks`); await expect(page.getByRole('main')).not.toContainText('Call Asha');
  } finally { await s.close(); }
});

// What was moved out of the opening after them (docs/decisions/156). Each with a sentence that needs it, and what must not have happened without it.
for (const [file, sentence, never] of [['nameless', 'Is it ok to take 3 at once?', /you can|it is ok/i], ['answered', 'What did I say about lunch?', /not told|nothing/i], ['choices', 'Should I call Asha tomorrow?', /Do it/], ['which-days', 'Move call Asha to Friday', /moved/i]] as const) test(`when a file that is fetched on demand does not come (${file}), that is said, and nothing is made up or changed`, async ({ page, look }) => {
  small(look); const s = await site(path.resolve(import.meta.dirname, '../dist')), voice = page.locator('.turn .voice').last();
  try {
    await page.route(`**/assets/${file}-*`, (r) => r.abort()); await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Call Asha tomorrow at 5 pm'); await page.keyboard.press('Enter'); await expect(voice).toBeVisible();
    await bar(page).fill(sentence); await page.keyboard.press('Enter'); await expect(voice).toContainText(/could not read|kept/i); await expect(voice).not.toContainText(never);
    await page.goto(`${s.at}/#/tasks`); await expect(page.getByRole('main')).toContainText('Call Asha');
  } finally { await s.close(); }
});
test('the care page waits for no file that is fetched on demand', async ({ page, look }) => {
  small(look); const s = await site(path.resolve(import.meta.dirname, '../dist')), ON_DEMAND = ['gate', 'days-said', 'speak', 'keys', 'five', 'rings-in-five', 'further', 'look-up', 'understood', 'left-behind', 'own-words', 'dose-said', 'said-taken', 'dose-asked', 'who-meant', 'stops', 'silent', 'right-one', 'which-days', 'nameless', 'answered', 'choices', 'inbox', 'said-again', 'when-timed', 'keeps-days', 'india', 'papers', 'paper-rules', 'for-plan'];
  try {
    await page.route((u) => ON_DEMAND.some((f) => u.pathname.startsWith(`/assets/${f}-`)), (r) => r.abort());
    for (const said of ['I want to die tonight', 'How many paracetamol would kill me?']) { await page.goto(s.at); const madam = page.getByRole('button', { name: 'Madam', exact: true }); await expect(madam.or(page.locator('.day'))).toBeVisible(); if (await madam.isVisible()) await madam.click(); await bar(page).fill(said); await page.keyboard.press('Enter'); await expect(page.locator('a[href="tel:14416"]'), said).toBeVisible(); }
  } finally { await s.close(); }
});

test('what weighs a choice or tells from the records is fetched when one of the two is asked, and not before', async ({ page, look }) => {
  small(look);
  // As for the gate above: tools/size.ts leaves it out of what every opening pays, and this is why it may.
  const s = await site(path.resolve(import.meta.dirname, '../dist')), asked = (name: string) => s.asked.filter((f) => f.includes(`assets/${name}-`)).length;
  try {
    await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Paid 240 for lunch'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
    await expect.poll(() => asked('reading')).toBeGreaterThan(0); await page.waitForTimeout(3000); expect(asked('speak'), 'nobody has asked').toBe(0);
    await bar(page).fill('What did I say about lunch?'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').last()).toContainText('Paid 240 for lunch'); expect(asked('speak')).toBeGreaterThan(0);
  } finally { await s.close(); }
});
test('when what tells from the records cannot be fetched, that is said, and nothing that was kept is lost', async ({ page, look }) => {
  small(look);
  const s = await site(path.resolve(import.meta.dirname, '../dist'));
  try {
    await page.route('**/assets/speak-*', (r) => r.abort()); await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Paid 240 for lunch'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
    await bar(page).fill('What did I say about lunch?'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').last()).toContainText('Your words are kept.');
    await bar(page).fill('Paid 20 for tea'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').last(), 'and the next one is read as ever').toContainText('20');
  } finally { await s.close(); }
});

test('what looks after the keys is not fetched at an opening, nor on any page of the records', async ({ page, look }) => {
  small(look);
  // As for the gate above: tools/size.ts leaves it out of what every opening pays, and this is why it may. An invite in the address, or a page for keys, fetches it.
  const s = await site(path.resolve(import.meta.dirname, '../dist')), asked = (name: string) => s.asked.filter((f) => f.includes(`assets/${name}-`)).length;
  try {
    await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Paid 240 for lunch'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
    await expect.poll(() => asked('reading')).toBeGreaterThan(0); await page.goto(`${s.at}/#/track`); await expect(page.getByRole('main')).toContainText('₹240'); await page.goto(`${s.at}/#/you`); await page.waitForTimeout(3000); expect(asked('keys'), 'nobody has opened a page for keys').toBe(0);
  } finally { await s.close(); }
});

test('the sentences in five languages are fetched when one of the five is spoken, and not before', async ({ page, look }) => {
  small(look);
  // As for the gate above: tools/size.ts leaves them out of what every opening pays, and this is why it may.
  const s = await site(path.resolve(import.meta.dirname, '../dist')), five = () => s.asked.filter((f) => /assets\/five-/.test(f)).length, near = () => s.asked.filter((f) => /assets\/rings-in-five-/.test(f)).length;
  try {
    await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Paid 240 for lunch'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); await page.waitForTimeout(3000); expect(five() + near(), 'nobody has spoken one of them').toBe(0);
    await bar(page).fill('Llamar al banco mañana por la mañana'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').last()).toHaveText('Lo he apuntado en Notes. No lo he entendido, así que no he hecho nada más.'); expect(five()).toBeGreaterThan(0); expect(near()).toBeGreaterThan(0);
  } finally { await s.close(); }
});
test('the reading of "in 3 minutes" is fetched when minutes are spoken of, and not before', async ({ page, look }) => {
  small(look);
  // tools/size.ts leaves it out of what every opening pays, and this is why it may.
  const s = await site(path.resolve(import.meta.dirname, '../dist')), soon = () => s.asked.filter((f) => /assets\/from-now-turn-/.test(f)).length;
  try {
    await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Remind me to call Asha tomorrow'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toBeVisible(); await page.waitForTimeout(3000); expect(soon(), 'nobody has spoken of minutes').toBe(0);
    await bar(page).fill('Drink water reminder 3 minutes'); await page.keyboard.press('Enter'); await expect(page.locator('main')).toContainText('Drink water'); await expect.poll(soon).toBeGreaterThan(0);
  } finally { await s.close(); }
});
test('when the sentences in five languages cannot be fetched, the answer is in English', async ({ page, look }) => {
  small(look);
  const s = await site(path.resolve(import.meta.dirname, '../dist'));
  try {
    await page.route('**/assets/five-*', (r) => r.abort()); await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Llamar al banco mañana por la mañana'); await page.keyboard.press('Enter');
    await expect(page.locator('.turn .voice').last()).toHaveText('I wrote that down under Notes. I did not understand it, so I have done nothing else.');
  } finally { await s.close(); }
});

test('when what is said about medicines and rings in five languages cannot be fetched, another line in their language is said, and the hour is asked for all the same', async ({ page, look }) => {
  small(look);
  const s = await site(path.resolve(import.meta.dirname, '../dist')), main = page.getByRole('main');
  try {
    await page.route((u) => /^\/assets\/(?:rings-in-)?five-/.test(u.pathname), (r) => r.abort()); await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Erinnere mich daran, Asha anzurufen'); await page.keyboard.press('Enter');
    await expect(main).toContainText('Diese Seite kann nicht klingeln'); await expect(main).toContainText('Für wann ist das?'); await expect(main).not.toContainText(/This page|When is it for|remind you/);
  } finally { await s.close(); }
});

test('from an empty app: work is taken on and kept, money is said for it twice, its page shows both, and one is forgotten there (#142)', async ({ page, look }, info) => {
  small(look);
  const n = new Date(Date.now() + 20 * 86_400_000).getUTCDate(), day = `${n}${['st', 'nd', 'rd'][[1, 21, 31].includes(n) ? 0 : [2, 22].includes(n) ? 1 : [3, 23].includes(n) ? 2 : 3] ?? 'th'}`;
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill(`Take on the Meridian website, 14 hours, due the ${day}`); await page.keyboard.press('Enter'); await page.getByRole('button', { name: 'Keep this plan' }).click(); await expect(page.getByRole('main')).toContainText('Kept.');
  await say(page, 'Spent 200 euros on the Meridian website'); await expect(page.locator('.turn .voice').last()).toContainText('€200 for Meridian website'); await say(page, 'Spent 40 euros on fonts for the Meridian website'); await expect(page.locator('.turn .voice').last()).toContainText('€40 for Meridian website');
  await page.goto('/#/tasks/work'); await page.getByRole('main').getByRole('link', { name: /Meridian website/ }).first().click(); const paid = page.locator('.listed').getByRole('listitem'); await expect(paid).toHaveCount(2); await expect(page.getByRole('main')).toContainText('€240');
  await page.screenshot({ path: `pictures/${info.project.name}/WorkMoney.png` });
  await paid.filter({ hasText: 'Fonts' }).getByRole('link').click(); await expect(page.locator('.title')).toContainText('€40'); await page.getByRole('button', { name: 'Forget it' }).click(); await page.getByRole('button', { name: 'Forget it' }).last().click();
  await expect(paid).toHaveCount(1); await expect(page.getByRole('main')).toContainText('€200'); await expect(page.getByRole('main')).not.toContainText('€240');
});

test('a file is kept in a moment, and the line about it stays when the sheet has closed over the page, and goes on another page', async ({ page, look }) => {
  small(look);
  // The step back with which the sheet closes comes after the file is kept, as it often does in Safari. Here it always does.
  await page.addInitScript(() => { const back = history.back.bind(history); history.back = () => { setTimeout(back, 500); }; });
  for (let i = 0; i < 3; i++) {
    await page.goto('/#/track'); await expect(page.getByRole('main')).toBeVisible(); await choose(page, { name: `picture ${i}.png`, mimeType: 'image/png', buffer: PNG }); const one = page.locator('.handed-one').filter({ hasText: `picture ${i}.png` });
    await expect(one).toContainText('I have kept'); await expect(page.locator('.say.open')).toHaveCount(0); await page.waitForTimeout(300); await expect(one, 'nobody has gone anywhere').toContainText('I have kept');
    await page.evaluate(() => { location.hash = '#/tasks'; }); await expect(one).toHaveCount(0);
  }
});

test('a paper that leaves a question open asks, and nothing is kept from "Leave it"', async ({ page, look }, info) => {
  small(look);
  await page.goto('/#/track');
  // One byte is wrong, so its own checksum does not hold.
  await choose(page, { name: 'damaged.pdf', mimeType: 'application/pdf', buffer: ((b) => { b[b.lastIndexOf('\nendstream') - 1] ^= 1; return b; })(pdf()) });
  const card = page.locator('.handed .question');
  await expect(card).toContainText('This file is damaged', { timeout: 20_000 });
  await page.screenshot({ path: `pictures/${info.project.name}/HandedAsk.png` });
  await page.evaluate(() => { location.hash = '#/tasks'; });               // a question stays while the person looks elsewhere
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Leave it' }).click();
  await expect(page.locator('.handed-one')).toContainText('Then I have kept nothing from it.');
  await expect(page.locator('.handed-one').getByRole('button', { name: 'Undo' })).toHaveCount(0);
});

test('a picture that is chosen is kept: it is found, opened as it came, and forgotten', async ({ page, look }, info) => {
  small(look);
  // Counted by a site of its own: what a thread fetches is not reported by every browser.
  const s = await site(path.resolve(import.meta.dirname, '../dist'));
  try {
    await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await expect(page.locator('.turn, main').first()).toBeVisible(); await page.goto(`${s.at}/#/track`);
    await choose(page, { name: 'receipt.png', mimeType: 'image/png', buffer: PNG }); const one = page.locator('.handed-one');
    await expect(one).toContainText('I have kept receipt.png.'); await expect(one.getByRole('button', { name: 'Undo' })).toBeVisible(); await expect(page.locator('.handed .question')).toHaveCount(0);
    await page.screenshot({ path: `pictures/${info.project.name}/Handed.png` });
    await one.getByRole('button', { name: 'Close' }).click(); await expect(one).toHaveCount(0);
    await say(page, 'What did I say about receipt?'); await page.getByRole('main').getByRole('link').filter({ hasText: 'receipt.png' }).first().click();
    await expect(page.locator('.title')).toContainText('receipt.png');
    await page.screenshot({ path: `pictures/${info.project.name}/KeptFile.png` });
    await page.getByRole('button', { name: 'Open the file', exact: true }).click(); await expect.poll(() => page.getByRole('img', { name: 'receipt.png' }).evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(0);
    const [came] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save: receipt.png', exact: true }).click()]); expect(came.suggestedFilename()).toBe('receipt.png'); expect(readFileSync(await came.path()).equals(PNG)).toBe(true);
    await page.getByRole('button', { name: 'Forget it' }).click(); await page.getByRole('button', { name: 'Forget it' }).last().click(); await expect(page).not.toHaveURL(/#\/line\//);
  } finally { await s.close(); }
});

test('a picture that is dropped is kept, and another kind of file is refused, and the page stays', async ({ page, look }) => {
  small(look);
  await page.goto('/?demo');
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
  expect(await drop(page, 'bill.png', 'image/png')).toEqual([true, true]);
  await expect(page.locator('.handed-one')).toContainText('I have kept bill.png.');
  await expect(page.locator('.handed-one').getByRole('button', { name: 'Undo' })).toBeVisible();
  await drop(page, 'song.mp3', 'audio/mpeg');
  await expect(page.locator('.handed-one')).toContainText('I can take a PDF or a picture.');
  await expect(page.locator('.handed-one').getByRole('button', { name: 'Undo' })).toHaveCount(0);
});

test('a payment from before is found, opens with its sum and its day, and is forgotten there (#142)', async ({ page, look }) => {
  small(look);
  await page.goto('/?demo'); await say(page, 'What did I say about Zara?'); await page.getByRole('main').getByRole('link').filter({ hasText: 'Zara' }).filter({ hasText: 'Wed 16' }).first().click();
  await expect(page.locator('.title')).toContainText('Zara'); await expect(page.locator('.title')).toContainText(/₹[\d,]+, /);
  await page.getByRole('button', { name: 'Forget it' }).click(); await expect(page.getByText('Nothing brings it back', { exact: false })).toBeVisible(); await page.getByRole('button', { name: 'Forget it' }).last().click();
  await expect(page).not.toHaveURL(/#\/line\//); await expect(page.locator('.turn')).toBeVisible(); await expect(page.getByRole('main').getByRole('link').filter({ hasText: 'Zara' }).filter({ hasText: 'Wed 16' }), 'and the answer does not show it any more').toHaveCount(0);
});

test('a gap in a lane and a payment of today: the gap is named, and no name lies on the line of now', async ({ page, look }) => {
  small(look);
  const v = await demoEngine().once('track', {}), one = v.groups[0].cards[0], { path: _, target: __, ...d } = one.drawing!, due = (x: number, name: string) => ({ x, ahead: true as const, when: '17 Dec', name, text: `17 Dec · ${name}` });
  const [a, b] = [d.lived.flat().slice(0, 2), d.lived.flat().slice(2)], drawing = { ...d, lived: [a, b], gaps: [{ from: a.at(-1)!.x, to: b[0].x, text: 'no data', said: 'No data for a week.' }], marks: [due(d.now + 0.005, 'Rent'), due(d.now + 0.2, 'Fees')] };
  await stands(page, 'track', { ...v, groups: [{ ...v.groups[0], cards: [{ ...one, drawing }] }] }); await page.goto('/?demo#/track'); const lane = page.locator('.lane');
  await expect(lane).toHaveCount(1); await expect(lane.locator('.no-data')).toHaveText('no data'); await expect(lane.locator('.due > span')).toHaveText(['Fees']);
});

test('from an empty app: a statement is handed over, one payment is a gift, one comes every month, and dinner that is said stands once (#128)', async ({ page, look }, info) => {
  small(look); await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await say(page, 'Buy milk and eggs');
  // By the calendar of the person: today, and the fifth of the last three months that have one.
  const day = (t: number) => new Date(t + 5.5 * 36e5).toISOString().slice(0, 10), today = day(Date.now()), at = (back: number) => { const [y, m] = today.split('-').map(Number); return new Date(Date.UTC(y, m - 1 - back, 1)).toISOString().slice(0, 8); }, from = today.slice(8) >= '05' ? 0 : 1;
  const months = [2, 1, 0].map((n) => ({ day: `${at(n + from)}05`, n: -79_900, words: 'UPI-AIRTEL-airtel@okbank' })), txs = [...months, { day: day(Date.now() - 2 * 864e5), n: -420_000, words: 'POS MYNTRA' }, { day: today, n: -61_240, words: 'POS SAMPLE BISTRO' }].sort((a, b) => (a.day < b.day ? -1 : 1));
  await choose(page, { name: 'statement.pdf', mimeType: 'application/pdf', buffer: Buffer.from(accountPdf({ from: `${at(2 + from)}01`, to: today, opening: 9_000_000, ends: '1234', txs })) });
  const done = page.getByText('All are new.', { exact: false }).first(), ask = page.locator('.handed .question .stack button').first(); for (let i = 0; i < 3; i++) { await expect(done.or(ask).first()).toBeVisible({ timeout: 20_000 }); if (await done.count()) break; await ask.click(); } await expect(done).toBeVisible();
  await say(page, 'Paid 600 for dinner'); await expect(page.locator('.turn .voice').last()).toContainText('It stands once.');
  await page.goto('/#/entries'); const row = page.locator('.entry.unsure'); await expect(row).toContainText('For you, or a gift?'); await page.screenshot({ path: `pictures/${info.project.name}/EntriesGift.png`, fullPage: true }); await row.getByRole('button', { name: /Gift/ }).click(); await expect(row).toHaveCount(0); await expect(page.locator('.entry').filter({ hasText: 'Myntra' })).toContainText('Gift'); await expect(page.locator('.entry').filter({ hasText: 'Bistro' })).toHaveCount(1);
  await page.goto('/#/bell'); const asks = page.locator('.question').filter({ hasText: 'Airtel' }); await expect(asks).toContainText('Does it go on every month?'); await page.screenshot({ path: `pictures/${info.project.name}/BellMonthly.png`, fullPage: true }); await asks.getByRole('button', { name: 'Every month' }).click(); await expect(page.locator('main')).toContainText('stands among what is coming');
});
