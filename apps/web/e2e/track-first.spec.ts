// Money and Body from the first day (#184): with no records, with one, with two and with months. Each has its picture.
import type { Page } from '@playwright/test';
import { expect, test } from './errors.ts';
import { say } from './screens.ts';
import { shows } from './track.ts';

const PAGES = [['money', 'Money', ['Spending', 'Put away']], ['body', 'Body', ['Weight', 'Sleep', 'Steps']]] as const;
const TOLD = { None: [], One: ['Paid 600 for dinner', 'Weight 72 kg'], Two: ['Paid 600 for dinner', 'Paid 240 for lunch', 'Weight 72 kg', 'Slept 7 hours'] } as const;
const lane = (page: Page, name: string) => page.locator('.lane:not(.add)').filter({ has: page.getByText(name, { exact: true }) });
const frame = async (page: Page, lanes: readonly string[]) => {
  for (const x of ['Goals', 'Money', 'Body', 'Time']) await expect(page.getByRole('main').getByRole('link', { name: x, exact: true }).or(page.getByRole('navigation').getByRole('link', { name: x, exact: true })).first()).toBeVisible();
  for (const x of lanes) await expect(lane(page, x)).toHaveCount(1);
  await expect(page.locator('.lane-scale .is-now').first()).toBeVisible(); expect(await page.locator('.lane-scale').first().locator('span:not(.is-now)').count()).toBeGreaterThan(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0);
};
for (const [many, told] of Object.entries(TOLD)) for (const [key, title, lanes] of PAGES) test(`${title} keeps its frame with ${many.toLowerCase()} on record`, async ({ page }, info) => {
  await page.goto('/'); for (const x of told) await say(page, x); await page.goto(`/#/track/${key}`); await frame(page, lanes);
  const main = page.getByRole('main');
  if (key === 'money') { await expect(main.getByRole('link', { name: 'Every entry' })).toBeVisible(); await expect(main.getByRole('link', { name: 'Have and owe' })).toBeVisible(); await expect(lane(page, 'Spending')).toContainText(told.length ? /₹/ : 'nothing yet'); await expect(lane(page, 'Put away')).toContainText('nothing yet'); }
  else { await expect(main.getByRole('heading', { name: 'Appointments and checks' })).toBeVisible(); await expect(main.getByRole('heading', { name: 'Health record' })).toBeVisible(); await expect(lane(page, 'Weight')).toContainText(told.length ? '72 kg' : 'nothing yet'); await expect(lane(page, 'Sleep')).toContainText(many === 'Two' ? '7h' : 'nothing yet'); await expect(lane(page, 'Cycle')).toHaveCount(0); }
  // A point stands only where somebody told one.
  await expect(page.locator('.lane-box i.dot:not(.ring-dot)')).toHaveCount(!told.length ? 0 : key === 'money' || many === 'One' ? 1 : 2);
  if (!told.length) expect(await main.innerText()).not.toMatch(/\d/);
  await page.screenshot({ path: `pictures/${info.project.name}/${title}${many}.png`, fullPage: true });
});
for (const [key, title, lanes] of PAGES) test(`${title} with months on record is as drawn`, async ({ page }, info) => {
  await page.goto(`/?demo#/track/${key}`); await frame(page, key === 'money' ? ['Spending', 'Put away', 'Car loan'] : [...lanes, 'Cycle']); await page.screenshot({ path: `pictures/${info.project.name}/${title}Months.png`, fullPage: true });
});

const app = (id: string, name: string, word: string, guessed = true) => ({ id: `app:${id}`, role: 'service', name, by: 'me', via: 'measured', parent: `apps:${word}`, ...(guessed ? { guessed: ['parent'] } : {}) });
/** Three days that a phone has read, of the invented person: too few for a whole week, and drawn as such. */
const phone = (guessed: boolean) => [app('insta', 'Instagram', 'takes', guessed), app('chat', 'WhatsApp', 'useful', guessed), app('maps', 'Maps', 'none', guessed), { id: 'hours', role: 'rhythm', name: 'Work', by: 'me', via: 'said', give: 'hold', rule: { freq: 'week', on: [1, 2, 3, 4, 5], from: '2026-12-01', at: '09:30', minutes: 510 } },
  ...['2026-12-14', '2026-12-15', '2026-12-16'].flatMap((d, i) => [{ part: 'free', at: '20:30', n: 40 + i * 20 }, { part: 'work', at: '13:00', n: 20 }].map((x) => ({ id: `apps:${d}:${x.part}`, act: 'reading', by: 'me', via: 'measured', state: 'done', when: { day: d }, effects: [['app:insta', x.n], ['app:chat', 15], ['app:maps', 5]].map(([thing, n]) => ({ thing, kind: 'reads', n, unit: 'min' })), spells: [{ thing: 'app:insta', at: x.at, minutes: x.n }, { thing: 'app:chat', at: '08:30', minutes: 15 }] })))] as never;
const picture = (page: Page, project: string, name: string) => page.screenshot({ path: `pictures/${project}/${name}.png`, fullPage: true });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing runs out of the page').toBeLessThanOrEqual(0);

test('Time with nothing on record keeps its frame, says that the rest is not known, and has no figure of an app', async ({ page }, info) => {
  await page.goto('/#/track/time'); await expect(page.locator('.seven-days li')).toHaveCount(7); await expect(page.locator('.seven-strip b')).toHaveCount(0); await expect(page.locator('.seven-kinds li')).toHaveText(['Not known168h']); await expect(page.getByText('can only be seen by the phone app')).toBeVisible(); await expect(page.locator('.seven-bars')).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'TimeNone');
});
test('on a phone that may not look yet Time has one button', async ({ page }, info) => {
  await shows('time', {}, [])(page); await page.goto('/#/track/time'); await expect(page.getByText('On your phone I can see which apps take your time')).toBeVisible(); await expect(page.locator('.gap-card').getByRole('button')).toHaveCount(1); await picture(page, info.project.name, 'TimeAsk');
});
test('the first look is the list of apps with our guesses, one of three words pressed for each', async ({ page }, info) => {
  await shows('time', {}, phone(true))(page); await page.goto('/#/track/time'); const rows = page.locator('.app-pick li'); await expect(rows).toHaveCount(3); await expect(rows.nth(0).getByRole('button', { name: 'Takes my time' })).toHaveAttribute('aria-pressed', 'true'); await expect(rows.nth(1).getByRole('button', { name: 'Useful' })).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('button', { name: 'That is right' })).toBeVisible(); await fits(page); await picture(page, info.project.name, 'TimeFirst');
});
test('three days of a phone: a day that was not read has no bar of nought, and the week keeps its gaps', async ({ page }, info) => {
  await shows('time', {}, phone(false))(page); await page.goto('/#/track/time'); await expect(page.locator('.seven-bars i.missing')).toHaveCount(4); await expect(page.locator('.seven-strip .is-usual').first()).toBeVisible(); await expect(page.locator('.seven-strip .is-takes').first()).toBeVisible(); await expect(page.getByRole('heading', { name: /Work, as usual\?$/ })).toBeVisible(); await fits(page); await picture(page, info.project.name, 'TimeFew');
});
test('Time with months on record: a word changes the figures, a gap is filled with one tap, and both can be taken back', async ({ page }, info) => {
  await page.goto('/?demo#/track/time'); const main = page.getByRole('main'), took = page.locator('.time-card').first().locator('.card-head .second'); await expect(took).toHaveText('9h 35m, seven days'); await expect(page.getByRole('button', { name: 'Take out' })).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'TimeMonths');
  await page.getByRole('link', { name: 'Which apps count' }).click(); const you = page.locator('.app-pick li').filter({ hasText: 'YouTube' }); await picture(page, info.project.name, 'TimeApps'); await you.getByRole('button', { name: 'Do not count' }).click(); await expect(you.getByRole('button', { name: 'Do not count' })).toHaveAttribute('aria-pressed', 'true'); await page.locator('.back-bar button').click(); await expect(took).toHaveText('6h 40m, seven days');
  const gap = page.locator('.gap-card'); await expect(gap).toContainText('Work, as usual?'); await gap.getByRole('button', { name: 'Yes' }).click(); await expect(gap).toContainText('Work on Wednesday'); await gap.getByRole('button', { name: 'Undo' }).click(); await expect(main.getByRole('button', { name: 'Leave it' }).or(gap.getByText(/Undone|taken back|back/i)).first()).toBeVisible();
});
test('an example on a page without records is no row, has no figure, and only fills the say bar', async ({ page }) => {
  await page.goto('/#/health'); const all = page.getByRole('list', { name: 'You could say' }).getByRole('button'); await expect(all.first()).toBeVisible(); await expect(page.locator('.examples :is(.row, .rows)')).toHaveCount(0); expect(await all.allInnerTexts()).not.toContainEqual(expect.stringMatching(/\d/));
  const words = await all.first().innerText(); await all.first().click(); await expect(page.getByRole('textbox', { name: /Tell Vidura, or ask$/ })).toHaveValue(words); await expect(page).toHaveURL(/#\/health$/);
});

test('the past: Money offers a statement, Body on a phone asks once, and what came has its line with a way out', async ({ page }, info) => {
  await page.goto('/#/track/money'); const card = page.locator('.gap-card'); await expect(card).toContainText('Bring in the past months?'); const window = page.waitForEvent('filechooser'); await card.getByRole('button', { name: 'Choose a statement' }).click(); await window; await picture(page, info.project.name, 'PastMoney'); await card.getByRole('button', { name: 'Not now' }).click(); await expect(card).toHaveCount(0); await page.reload(); await expect(page.locator('.lane').first()).toBeVisible(); await expect(card).toHaveCount(0);
});
test('Body on a phone asks for its last thirty days', async ({ page }, info) => {
  await shows('track', { page: 'body' }, [], undefined, 'phone')(page); await page.goto('/#/track/body'); await expect(page.locator('.gap-card')).toContainText('Bring in the last 30 days?'); await expect(page.getByRole('button', { name: 'Bring them in' })).toBeVisible(); await fits(page); await picture(page, info.project.name, 'PastAsk');
});
test('thirty days that were brought in fill their lanes by weeks, with one line under them', async ({ page }, info) => {
  const day = (i: number) => new Date(Date.UTC(2026, 10, 18 + i)).toISOString().slice(0, 10), came = (mark: string, thing: string, unit: string, n: (i: number) => number, step = 1) => Array.from({ length: Math.floor(29 / step) }, (_, k) => k * step).map((i) => ({ id: `${mark}:${day(i)}`, act: 'do', by: 'me', via: 'measured', state: 'done', text: thing, when: { day: day(i) }, effects: [{ thing, kind: 'reads', n: Math.round(n(i)), unit }] })), line = (id: string, name: string, unit: string, shape: string) => ({ id, role: 'line', name, by: 'me', via: 'measured', page: 'body', line: { unit, shape, kind: 'body' } });
  await shows('track', { page: 'body' }, [line('weight', 'Weight', 'g', 'level'), line('sleep', 'Sleep', 'min', 'mean'), line('steps', 'Steps', 'count', 'mean'), { id: 'reads:health', role: 'service', name: 'health', by: 'me', via: 'said', state: 'open' }, ...came('weight', 'weight', 'g', (i) => 65_800 - i * 60 + (i % 3) * 120, 4), ...came('slept', 'sleep', 'min', (i) => 425 + Math.sin(i) * 35), ...came('steps', 'steps', 'count', (i) => 7800 + Math.cos(i * 1.3) * 1500)] as never, undefined, 'phone')(page);
  await page.goto('/#/track/body'); await expect(page.getByText('From Health Connect, 18 Nov to 16 Dec')).toBeVisible(); await expect(page.getByRole('button', { name: 'Take out' })).toBeVisible(); await expect(page.locator('.lane-scale')).toContainText('Nov'); await expect(page.locator('.lane .lived')).toHaveCount(3); await fits(page); await picture(page, info.project.name, 'PastCame');
});
test('payments that a statement brought have one line under Money, with a way out', async ({ page }, info) => {
  const day = (i: number) => new Date(Date.UTC(2026, 10, 18 + i)).toISOString().slice(0, 10), paid = Array.from({ length: 14 }, (_, i) => ({ id: `pay:${i}`, act: 'do', by: 'me', via: 'read', state: 'done', text: `Shop Sample ${i}`, from: [{ id: 'paper', as: 'statement', n: 40_000 }], when: { day: day(i * 2) }, effects: [{ thing: 'acc', kind: 'moves', n: -40_000 - i * 900, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 40_000 + i * 900, unit: 'INR' }] })), line = (id: string, name: string, kind: string) => ({ id, role: 'line', name, by: 'me', via: 'read', page: 'money', line: { unit: 'INR', shape: kind === 'account' ? 'level' : 'sum', kind } });
  await shows('track', { page: 'money' }, [line('acc', 'Sample savings', 'account'), line('food', 'Food', 'spend'), ...paid] as never)(page);
  await page.goto('/#/track/money'); await expect(page.getByText('From a statement, 18 Nov to 14 Dec')).toBeVisible(); await expect(page.getByRole('button', { name: 'Take out' })).toBeVisible(); await fits(page); await picture(page, info.project.name, 'PastPapers');
});
