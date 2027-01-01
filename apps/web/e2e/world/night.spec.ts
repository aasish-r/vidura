// What is done at night reaches the other device, and lies there on the same day: at half past midnight, a minute before four and a minute after it, and at eleven. Browsers, their workers and the server all have that clock.
// On the first night of 2027 these walks were red, and nobody knew whether Vidura was: a page whose script a test has answered had no live line (../clock.ts).
import { expect, type Page, test } from '../errors.ts';
import { LIVE_TOO, movedBy } from '../clock.ts';
import { account, inside } from './google-played.ts';
import { mayGo } from './may-go.ts';

test.use({ launchOptions: LIVE_TOO });
const BASE = Number(process.env.WORLD ?? 4170), ONE = `http://localhost:${BASE + 11}/`, TWO = `http://localhost:${BASE + 12}/`, SLOW = { timeout: 60_000 }, DAY = 86_400_000;
const world = async <T>(name: string, more = ''): Promise<T> => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return (await r.json()) as T; };
const goes = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
const say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(); await mayGo(page, SLOW); };
/** From now to the next time it is that hour in India. */
const until = (hour: string): number => { const day = new Date(Date.now() + 19_800_000).toISOString().slice(0, 10), by = Date.parse(`${day}T${hour}:00+05:30`) - Date.now(); return by < 0 ? by + DAY : by; };
/** The next day, as a row names it, by a clock that is so far ahead. */
const dayAfter = (by: number): string => { const d = new Date(Date.now() + by + 19_800_000 + DAY); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${d.getUTCDate()}`; };
/** A task as its row says it, with its day. */
const stands = async (page: Page, name: string) => (await page.locator('main li, main .list-row').filter({ hasText: name }).first().innerText()).replace(/\s+/g, ' ').trim();

test.afterEach(async () => { await world('ahead', '0'); await world('google'); });
/** `off`: how wrong the clock of both browsers is, beside the server's. */
for (const { hour, off } of [{ hour: '00:30', off: 0 }, { hour: '03:59', off: 0 }, { hour: '04:01', off: 0 }, { hour: '11:00', off: 0 }, { hour: '00:30', off: 9 }, { hour: '11:00', off: -9 }]) {
  test(`at ${hour}${off ? `, with browsers ${Math.abs(off)} hours ${off > 0 ? 'ahead' : 'behind'}` : ''}, what is said in one browser is soon in the other, on the same day, and back again`, async ({ context }) => {
    const ahead = until(hour); await world('ahead', `${ahead}`); await movedBy(context, ahead + off * 3_600_000); await account(context);
    const page = await context.newPage(); await page.goto(`${ONE}i#${await world<string>('invite')}`); await inside(page); await say(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW);
    await page.goto(TWO); await inside(page); await goes(page, '#/tasks'); await expect(page.getByText('Water the plants', { exact: true }).first()).toBeVisible(SLOW);
    const one = await context.newPage(); await one.goto(ONE); await goes(one, '#/tasks'); await expect(one.getByText('Water the plants', { exact: true }).first()).toBeVisible(SLOW);
    // By the live line: nobody touches the other page, and a look that it takes by itself is never this soon.
    await say(one, 'Remind me to call the bank tomorrow at 6 pm'); await expect(page.getByText('Call the bank', { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    await goes(one, '#/tasks'); await expect(one.getByText('Call the bank', { exact: true }).first()).toBeVisible(); const day = await stands(one, 'Call the bank'); expect(day, 'the day after the one that her calendar shows').toBe(`Call the bank ${dayAfter(ahead + off * 3_600_000)}`); expect(await stands(page, 'Call the bank'), 'the same day on both').toBe(day);
    await say(page, 'Remind me to oil the door'); await expect(one.getByText('Oil the door', { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  });
}
