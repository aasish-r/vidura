// Money and Body from the first day (#184): with no records, with one, with two and with months. Each has its picture.
import type { Page } from '@playwright/test';
import { atEleven } from './clock.ts';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow, isBig, say } from './screens.ts';
import { shows } from './track.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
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
  if (key === 'money') { await expect(main.getByRole('link', { name: 'Every entry' })).toBeVisible(); await expect(main.getByRole('link', { name: 'What you have and what you owe' })).toBeVisible(); await expect(lane(page, 'Spending')).toContainText(told.length ? /₹/ : 'nothing yet'); await expect(lane(page, 'Put away')).toContainText('nothing yet'); }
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

/** Today of the drawing of 31 December: a night, a run, deep work, meetings and two looks at an app. The day of `shows` is Thursday 17 December, 16:42. */
const at = (day: string, clock: string) => Date.parse(`${day}T${clock}:00+05:30`), TODAY = '2026-12-17', back = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const lived = (id: string, text: string, day: string, start: string, minutes: number, more: object = {}) => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', text, when: { day, start: `${day}T${start}`, minutes }, effects: [], ...more }), night = (day: string) => lived(`slept@${day}`, 'Slept', day, '00:00', 390, { effects: [{ thing: 'sleep', kind: 'reads', n: 390, unit: 'min' }] });
const deep = (day: string, minutes: number) => lived(`deep@${day}`, 'Deep work', day, '09:30', minutes, { effects: [{ thing: 'deep', kind: 'reads', n: minutes, unit: 'min' }] });
const LINES = [{ id: 'address', role: 'service', name: 'address', by: 'me', via: 'said', text: 'madam' }, { id: 'sleep', role: 'line', name: 'Sleep', by: 'me', via: 'said', page: 'body', line: { unit: 'min', shape: 'mean', kind: 'body' } }, { id: 'deep', role: 'line', name: 'Deep work', by: 'me', via: 'said', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' }, target: { value: 180, by: '2027-01-31', since: '2026-11-01', start: 110 } }, app('insta', 'Instagram', 'takes', false), app('tube', 'YouTube', 'takes', false), app('chat', 'WhatsApp', 'useful', false)];
const read = (day: string, insta: number, tube: number) => ({ id: `apps:${day}:free`, act: 'reading', by: 'me', via: 'measured', state: 'done', when: { day }, effects: [['app:insta', insta], ['app:tube', tube], ['app:chat', 25]].map(([thing, n]) => ({ thing, kind: 'reads', n, unit: 'min' })), spells: [{ thing: 'app:insta', at: '20:30', minutes: insta }, { thing: 'app:tube', at: '22:00', minutes: tube }] });
const WEEKS = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'], DEEP = [125, 130, 125, 145, 160, 170], TOOK = [115, 100, 110, undefined, 85, 82];
/** Six weeks on record, with one that no phone read and one of which only four days were. */
const MONTHS = [...LINES, night('2026-12-15'), night('2026-12-16'), night(TODAY), lived('run', 'Run', TODAY, '07:00', 45), deep(TODAY, 170), lived('meet', 'Meetings', TODAY, '14:00', 150), read('2026-12-15', 50, 20), read('2026-12-16', 40, 30),
  ...WEEKS.flatMap((m, w) => [...[0, 1, 2, 3, 4].map((i) => deep(back(m, i), DEEP[w])), ...Array.from({ length: TOOK[w] === undefined ? 0 : w === 4 ? 4 : 7 }, (_, i) => read(back(m, i), TOOK[w]! - 30, 30))])] as never;
const half = (...of: [string, string][]) => [{ id: 'half', at: at(TODAY, '16:42'), source: 'screen', kind: 'day', body: { day: TODAY, minutes: 35, whole: false, apps: [{ id: 'insta', name: 'Instagram', kind: 'social', minutes: 35, at: of.map(([a, b]) => [at(TODAY, a), at(TODAY, b)]) }] } }] as never;

test('Time as it is drawn: today first, until now, then two trends of whole weeks, and no figure of sleep', async ({ page, look }, info) => {
  if (isBig(look)) await grow(page, look);
  await shows('time', {}, MONTHS, undefined, 'phone', half(['08:30', '08:45'], ['13:05', '13:25']))(page); await page.goto('/#/track/time'); const main = page.getByRole('main');
  await expect(main.getByRole('heading')).toHaveText(['Deep work has had 2h 50m so far, madam. Instagram had 35 minutes.', 'Today', 'The last six weeks', 'Deep work', 'Took your time']); await expect(page.locator('.today-card .seven-kinds li')).toHaveText(['Asleep', 'Run45m', 'Deep work2h 50m', 'Meetings2h 30m', /^Instagram took your time\s*35m$/, 'Not known3h 32m']);
  // Nothing is drawn after now, and the block of the night says what it is.
  const strip = (await page.locator('.today-strip').boundingBox())!, now = (await page.locator('.today-now').boundingBox())!; for (const b of await page.locator('.today-strip b').all()) { const x = (await b.boundingBox())!; expect(x.x + x.width).toBeLessThanOrEqual(now.x + 2); } expect(Math.abs((now.x + 1 - strip.x) / strip.width - 0.6958)).toBeLessThan(0.01); await expect(page.locator('.today-strip .is-asleep')).toHaveText('Asleep');
  await expect(page.locator('.of-takes .six li')).toHaveCount(6); await expect(page.locator('.of-takes .six i.missing')).toHaveText('no data'); await expect(page.locator('.of-takes .six li').nth(4)).toContainText('4 days'); await expect(page.locator('.six-row')).toHaveCount(2); await expect(page.locator('.of-deep .second').first()).toHaveText('goal: 3h');
  // Its line has its six weeks here, and is not drawn a second time.
  await expect(page.locator('.spark-card')).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'TimeDrawn');
  await main.getByRole('link', { name: /^Your week, hour by hour/ }).click(); await expect(page.getByRole('heading', { name: 'Your week, hour by hour' })).toBeVisible();
});
test('the second day: a little of today, and the day on which the first whole week stands there', async ({ page, look }, info) => {
  if (isBig(look)) await grow(page, look);
  await shows('time', {}, [LINES[0], LINES[1], night(TODAY)] as never, undefined, 'phone', half(['13:05', '13:40']))(page); await page.goto('/#/track/time'); await expect(page.getByText('I know a little of today, madam. The rest comes as I see it, or as you tell me.')).toBeVisible(); await expect(page.locator('.weeks-card')).toContainText('Your first whole week stands here on Monday 28 December.'); await expect(page.locator('.six li')).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'TimeSecond');
});
test('Time with nothing on record says that today is not known, draws no week, and has no figure of an app', async ({ page }, info) => {
  await page.goto('/#/track/time'); await expect(page.locator('.today-card .seven-kinds li')).toHaveText([/^Not known/]); await expect(page.locator('.today-strip b')).toHaveCount(0); await expect(page.locator('.six li')).toHaveCount(0); await expect(page.getByText('can only be seen by the phone app')).toBeVisible(); await expect(page.getByRole('link', { name: /^Which apps count/ })).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'TimeNone');
  await page.getByRole('link', { name: /^Your week, hour by hour/ }).click(); await expect(page.locator('.seven-days li')).toHaveCount(7); await expect(page.locator('.seven-strip b')).toHaveCount(0); await expect(page.locator('.seven-kinds li')).toHaveText(['Not known168h']); await expect(page.locator('.seven-bars')).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'TimeWeekNone'); await page.locator('.back-bar button').click(); await expect(page.locator('.today-card')).toBeVisible();
});
test('from an empty app: what is said stands in today, and a night has its place and no figure', async ({ page }) => {
  await atEleven(page); await page.goto('/#/track/body'); await lane(page, 'Sleep').getByRole('link').click(); await page.locator('input[name=figure]').fill('7'); await page.getByRole('button', { name: 'Keep' }).click(); await expect(page.getByText(/I will draw your sleep/).first()).toBeVisible(); await page.goto('/#/track/time'); const kinds = page.locator('.today-card .seven-kinds li'); await expect(kinds.filter({ hasText: 'Asleep' })).toHaveText('Asleep'); await expect(page.locator('.track-time')).not.toContainText('7h'); await page.goto('/#/track/body'); await expect(lane(page, 'Sleep')).toContainText('7h');
});
test('on a phone that may not look yet Time has one button', async ({ page }, info) => {
  await shows('time', {}, [])(page); await page.goto('/#/track/time'); await expect(page.getByText('On your phone I can see which apps take your time')).toBeVisible(); await expect(page.locator('.gap-card').getByRole('button')).toHaveCount(1); await picture(page, info.project.name, 'TimeAsk');
});
test('the list of apps opens with our guesses, one of three words pressed for each', async ({ page }, info) => {
  await shows('time', {}, phone(true))(page); await shows('timeWeek', {}, phone(true))(page); await page.goto('/#/track/time'); await expect(page.getByText('I made a first guess. One tap changes it.')).toBeVisible(); await page.getByRole('link', { name: /^Which apps count/ }).click();
  const rows = page.locator('.app-pick li'); await expect(rows).toHaveCount(3); await expect(rows.nth(0).getByRole('button', { name: 'Takes my time' })).toHaveAttribute('aria-pressed', 'true'); await expect(rows.nth(1).getByRole('button', { name: 'Useful' })).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('button', { name: 'That is right' })).toBeVisible(); await fits(page); await picture(page, info.project.name, 'TimeFirst');
});
test('three days of a phone: no trend is drawn, and in the week a day that was not read has no bar of nought', async ({ page }, info) => {
  await shows('time', {}, phone(false))(page); await shows('timeWeek', {}, phone(false))(page); await page.goto('/#/track/time'); await expect(page.locator('.weeks-card')).toContainText('Your first whole week stands here on Monday 21 December.'); await expect(page.locator('.six li')).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'TimeFew');
  await page.goto('/#/track/time/week'); await expect(page.locator('.seven-bars i.missing')).toHaveCount(4); await expect(page.locator('.seven-strip .is-usual').first()).toBeVisible(); await expect(page.locator('.seven-strip .is-takes').first()).toBeVisible(); await expect(page.getByRole('heading', { name: /Work, as usual\?$/ })).toBeVisible(); await fits(page); await picture(page, info.project.name, 'TimeWeekFew');
});
test('Time with months on record: a word changes the figures, a gap is filled with one tap, and both can be taken back', async ({ page, look }, info) => {
  if (isBig(look)) await grow(page, look);
  await page.goto('/?demo#/track/time'); const main = page.getByRole('main'), took = page.locator('.time-card', { has: page.locator('.seven-bars') }).locator('.card-head .second'), way = (name: RegExp) => main.getByRole('link', { name }).click(); await expect(page.locator('.of-takes')).toContainText('1h 08m a day'); await expect(page.getByRole('button', { name: 'Take out' })).toHaveCount(0); await expect(main).not.toContainText(/\bsleep/i); await fits(page); await picture(page, info.project.name, 'TimeMonths');
  await way(/^Your week, hour by hour/); await expect(took).toHaveText('9h 35m, seven days'); await expect(page.locator('.seven-kinds li').first()).toHaveText('Asleep'); await expect(page.locator('.seven-strip .is-asleep span').first()).toHaveText('Asleep'); await fits(page); await picture(page, info.project.name, 'TimeWeek'); await page.locator('.back-bar button').click();
  await way(/^Which apps count/); const you = page.locator('.app-pick li').filter({ hasText: 'YouTube' }); await picture(page, info.project.name, 'TimeApps'); await you.getByRole('button', { name: 'Do not count' }).click(); await expect(you.getByRole('button', { name: 'Do not count' })).toHaveAttribute('aria-pressed', 'true'); await page.locator('.back-bar button').click(); await expect(page.getByRole('link', { name: /^Which apps count/ })).toContainText('One takes your time'); await way(/^Your week, hour by hour/); await expect(took).toHaveText('6h 40m, seven days');
  const gap = page.locator('.gap-card'); await expect(gap).toContainText('Work, as usual?'); await gap.getByRole('button', { name: 'Yes' }).click(); await expect(gap).toContainText('Work on Wednesday'); await gap.getByRole('button', { name: 'Undo' }).click(); await expect(main.getByRole('button', { name: 'Leave it' }).or(gap.getByText(/Undone|taken back|back/i)).first()).toBeVisible();
});
test('an example on a page without records is no row, has no figure, and only fills the say bar', async ({ page }) => {
  await page.goto('/#/health'); const all = page.getByRole('list', { name: 'You could say' }).getByRole('button'); await expect(all.first()).toBeVisible(); await expect(page.locator('.examples :is(.row, .rows)')).toHaveCount(0); expect(await all.allInnerTexts()).not.toContainEqual(expect.stringMatching(/\d/));
  const words = await all.first().innerText(); await all.first().click(); await expect(page.getByRole('textbox', { name: /Tell Vidura, or ask$/ })).toHaveValue(words); await expect(page).toHaveURL(/#\/health$/);
});

// It is opened twice, and a private window of WebKit would keep nothing in between.
test.extend(usualWindow)('the past: Money offers a statement, Body on a phone asks once', async ({ page }, info) => {
  await page.goto('/#/track/money'); const card = page.locator('.gap-card'); await expect(card).toContainText('Bring in the past months?'); const window = page.waitForEvent('filechooser'); await card.getByRole('button', { name: 'Choose a statement' }).click(); await window; await picture(page, info.project.name, 'PastMoney'); await card.getByRole('button', { name: 'Not now' }).click(); await expect(card).toHaveCount(0); await page.reload(); await expect(page.locator('.lane').first()).toBeVisible(); await expect(card).toHaveCount(0);
});
test('Body on a phone asks for its last thirty days', async ({ page }, info) => {
  await shows('track', { page: 'body' }, [], undefined, 'phone')(page); await page.goto('/#/track/body'); await expect(page.locator('.gap-card')).toContainText('Bring in the last 30 days?'); await expect(page.getByRole('button', { name: 'Bring them in' })).toBeVisible(); await fits(page); await picture(page, info.project.name, 'PastAsk');
});
test('thirty days that were brought in fill their lanes by weeks, and the page says nothing of a way out', async ({ page }, info) => {
  const day = (i: number) => new Date(Date.UTC(2026, 10, 18 + i)).toISOString().slice(0, 10), came = (mark: string, thing: string, unit: string, n: (i: number) => number, step = 1) => Array.from({ length: Math.floor(29 / step) }, (_, k) => k * step).map((i) => ({ id: `${mark}:${day(i)}`, act: 'do', by: 'me', via: 'measured', state: 'done', text: thing, when: { day: day(i) }, effects: [{ thing, kind: 'reads', n: Math.round(n(i)), unit }] })), line = (id: string, name: string, unit: string, shape: string) => ({ id, role: 'line', name, by: 'me', via: 'measured', page: 'body', line: { unit, shape, kind: 'body' } });
  await shows('track', { page: 'body' }, [line('weight', 'Weight', 'g', 'level'), line('sleep', 'Sleep', 'min', 'mean'), line('steps', 'Steps', 'count', 'mean'), { id: 'reads:health', role: 'service', name: 'health', by: 'me', via: 'said', state: 'open' }, ...came('weight', 'weight', 'g', (i) => 65_800 - i * 60 + (i % 3) * 120, 4), ...came('slept', 'sleep', 'min', (i) => 425 + Math.sin(i) * 35), ...came('steps', 'steps', 'count', (i) => 7800 + Math.cos(i * 1.3) * 1500)] as never, undefined, 'phone')(page);
  await page.goto('/#/track/body'); await expect(page.locator('.lane-scale')).toContainText('Nov'); await expect(page.locator('.lane .lived')).toHaveCount(3); await expect(page.getByText('From Health Connect')).toHaveCount(0); await expect(page.getByRole('button', { name: /take .*out/i })).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'PastCame');
});
test('payments that a statement brought stand on Money, and nothing there takes them out', async ({ page }, info) => {
  const day = (i: number) => new Date(Date.UTC(2026, 10, 18 + i)).toISOString().slice(0, 10), paid = Array.from({ length: 14 }, (_, i) => ({ id: `pay:${i}`, act: 'do', by: 'me', via: 'read', state: 'done', text: `Shop Sample ${i}`, from: [{ id: 'paper', as: 'statement', n: 40_000 }], when: { day: day(i * 2) }, effects: [{ thing: 'acc', kind: 'moves', n: -40_000 - i * 900, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 40_000 + i * 900, unit: 'INR' }] })), line = (id: string, name: string, kind: string) => ({ id, role: 'line', name, by: 'me', via: 'read', page: 'money', line: { unit: 'INR', shape: kind === 'account' ? 'level' : 'sum', kind } });
  await shows('track', { page: 'money' }, [line('acc', 'Sample savings', 'account'), line('food', 'Food', 'spend'), ...paid] as never)(page);
  await page.goto('/#/track/money'); await expect(lane(page, 'Spending')).toContainText('₹'); await expect(page.getByText('From a statement')).toHaveCount(0); await expect(page.getByRole('button', { name: /take .*out/i })).toHaveCount(0); await fits(page); await picture(page, info.project.name, 'PastPapers');
});
