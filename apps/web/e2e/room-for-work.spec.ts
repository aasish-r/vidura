// Away in a full week: her own things are asked about once, the fixed call is joined on the way or left out, and the work is ready before she goes (the owner, 2 January 2027).
import type { Page } from '@playwright/test';
import { playedClock } from './clock.ts';
import { expect, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { emptyDay, grow, isBig } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.use({ ear: 'remembers' });
test.beforeEach(async ({ page, look }) => { if (isBig(look)) await grow(page, look); await playedClock(page, '2027-02-08T08:40'); await page.goto('/'); await emptyDay(page); });
const SAID = "Asha is getting married in Jaipur on Friday. I'm going, Thursday to Saturday, 40,000.";
const main = (page: Page) => page.locator('main'), look = (page: Page) => page.locator('.look-ahead'), row = (page: Page, what: string) => look(page).locator('.look-lines li').filter({ hasText: what }), box = (page: Page) => look(page).getByRole('group', { name: /^Team call/ });
const say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toHaveText(words); await expect(page.locator('main .voice').first()).toBeVisible(); };
const WEEK = ['I work Monday to Friday, 9 to 5', 'Launch page, Thursday 12:00, 3 hours, promised for Friday', 'Team call, fixed, Thursday 11:00, 1 hour', 'Run, every Thursday at 07:00', 'Call with Amma, every Sunday at 11:00', 'I want 1,20,000 for Goa by 31 May', 'There is 1,00,000 in the Goa fund', 'I put 20,000 into Goa on the 1st of every month'];
const shot = async (page: Page, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/room-for-work/${test.info().project.name}-${name}.png`, fullPage: true }); }, day = async (page: Page, d: string) => { await page.goto(`/#/day/${d}`); await expect(page.locator('.day').first()).toBeVisible(); };
/** What stands on that day, and what does not. A laptop shows the whole week, so only its own column is read there. */
const stands = async (page: Page, d: number, yes: string, no?: string): Promise<void> => {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], from = `${names[d - 8]} ${d} February`, to = `${names[d - 7]} ${d + 1} February`; await day(page, `2027-02-${d}`);
  await expect.poll(async () => { const all = (await main(page).textContent()) ?? '', at = all.indexOf(from), end = all.indexOf(to, at), own = at < 0 ? '' : all.slice(at, end < 0 ? undefined : end); return own.includes(yes) && !(no && own.includes(no)); }, `${from}: ${yes}, and not ${no}`).toBe(true);
};

test('the run is asked about and finds another morning, the call is joined on the way, one tap keeps both, and one Undo brings the old week back', async ({ page }) => {
  for (const x of WEEK) await say(page, x); await say(page, SAID); await expect(row(page, 'Run')).toContainText('Run, stays, Thu 11.'); await expect(box(page).getByRole('button')).toHaveText(['Join on the way', 'Leave it out']); await shot(page, 'asked'); const back = page.url();
  await row(page, 'Run').getByRole('button', { name: 'Move to Wed 10' }).click(); await expect(row(page, 'Run')).toContainText('Run, from Thu 11 to Wed 10.'); const join = box(page).getByRole('button', { name: 'Join on the way' }), out = box(page).getByRole('button', { name: 'Leave it out' });
  await out.click(); await expect(box(page)).toContainText('left out'); await expect(out).toHaveAttribute('aria-pressed', 'true'); await join.click(); await expect(join).toHaveAttribute('aria-pressed', 'true'); await expect(out).toHaveAttribute('aria-pressed', 'false'); await expect(box(page)).toContainText('you join on the way'); await shot(page, 'decided');
  await look(page).getByRole('button', { name: 'Keep this plan' }).click(); await expect(page.locator('.look-kept')).toContainText('Kept.'); await shot(page, 'kept'); await stands(page, 10, 'Run'); await stands(page, 11, 'Team call', 'Run');
  await page.goto(back); await look(page).getByRole('button', { name: 'Undo' }).click(); await expect(look(page).getByText('Nothing is saved yet')).toBeVisible(); await stands(page, 11, 'Run'); await stands(page, 10, 'Work', 'Run');
});
