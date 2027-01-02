// One sentence about a trip, walked from the sentence to the kept plan and back: a line for each thing it moves, one Keep and one Undo (the owner, 2 January 2027).
import type { Page } from '@playwright/test';
import { playedClock } from './clock.ts';
import { expect, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { emptyDay, grow, isBig } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.use({ ear: 'remembers' });
test.beforeEach(async ({ page, look }) => { await playedClock(page, '2027-02-08T08:40'); if (isBig(look)) await grow(page, look); await page.goto('/'); await emptyDay(page); });
const SAID = "Asha is getting married in Jaipur on Friday. I'm going, Thursday to Saturday, 40,000.";
const main = (page: Page) => page.locator('main'), look = (page: Page) => page.locator('.look-ahead'), row = (page: Page, what: string) => look(page).locator('.look-lines li').filter({ hasText: what }), say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toHaveText(words); await expect(page.locator('main .voice').first()).toBeVisible(); };
/** Her week, said line by line, as a person would tell it. */
const WEEK = ['I work Monday to Friday, 9 to 5', 'I want 1,20,000 for Goa by 31 May', 'There is 1,00,000 in the Goa fund', 'I put 20,000 into Goa on the 1st of every month', 'Launch page, Thursday 12:00, 3 hours, promised for Friday', 'Team call, fixed, Thursday 11:00, 1 hour'];
/** The rest of it, for the pictures: what nobody waits for on Tuesday and Wednesday, the pickup, the run and a call on Sunday. */
const FULL = ['Meetings today from nine to five', 'Invoices, Tuesday 13:00, 3 hours', 'Pricing notes, Wednesday 13:00, 3 hours', 'Planning, fixed, Tuesday 09:00, 4 hours', 'Numbers, fixed, Wednesday 09:00, 4 hours', 'School pickup, every Thursday and Friday at 15:30', 'Run, every Thursday at 07:00', 'Call with Amma, every Sunday at 11:00'];
const week = async (page: Page) => { for (const x of WEEK) await say(page, x); };
const shot = async (page: Page, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/wedding/${test.info().project.name}-${name}.png`, fullPage: true }); };
const day = async (page: Page, d: string) => { await page.goto(`/#/day/${d}`); await expect(page.locator('.day').first()).toBeVisible(); };

test('the sentence opens one view, a tap opens a line, one tap keeps all of it, the wedding stands on Friday, and Undo brings the old week back', async ({ page }) => {
  await week(page); await say(page, SAID); await expect(look(page).getByText('Nothing is saved yet')).toBeVisible(); await expect(row(page, 'Launch page')).toContainText('Work: Launch page, from Thu 11 to'); await expect(row(page, 'Goa reached')).toContainText('Money: Goa reached, from 1 Mar to 1 May.'); await shot(page, 'shown');
  const goa = row(page, 'Goa reached').getByRole('button').first(); await expect(goa).toHaveAttribute('aria-expanded', 'false'); await goa.click(); await expect(goa).toHaveAttribute('aria-expanded', 'true'); await expect(row(page, 'Goa reached')).toContainText('₹20,000 on 1 Mar and ₹20,000 on 1 Apr'); await shot(page, 'opened'); const back = page.url();
  await day(page, '2027-02-12'); await expect(main(page)).not.toContainText('wedding'); await page.goto(back); await look(page).getByRole('button', { name: 'Keep this plan' }).click(); await expect(page.locator('.look-kept')).toContainText('Kept. Your plan has changed.'); await shot(page, 'kept');
  await day(page, '2027-02-12'); await expect(main(page)).toContainText("Asha's wedding in Jaipur"); await shot(page, 'friday'); await page.goto(back); await look(page).getByRole('button', { name: 'Undo' }).click(); await expect(look(page).getByText('Nothing is saved yet')).toBeVisible(); await day(page, '2027-02-12'); await expect(main(page)).not.toContainText('wedding');
});
test('"Leave my plan as it is" writes nothing', async ({ page, look: how }) => {
  test.skip(how !== 'light', 'behaviour does not change with the look'); await week(page); await say(page, SAID); await look(page).getByRole('button', { name: 'Leave my plan as it is' }).click(); await expect(page.locator('.look-kept')).toContainText('Nothing was added.'); await day(page, '2027-02-12'); await expect(main(page)).not.toContainText('Jaipur');
});
test('in an empty app it is written down at once, with the money once and the wedding on Friday, and Undo takes it back', async ({ page, look: how }) => {
  test.skip(how !== 'light', 'behaviour does not change with the look'); await say(page, SAID); await expect(main(page)).toContainText("Jaipur, ₹40,000, Thu 11 to Sat 13. Asha's wedding in Jaipur, Fri 12."); await expect(look(page)).toHaveCount(0); await shot(page, 'empty'); const back = page.url(); await day(page, '2027-02-12'); await expect(main(page)).toContainText("Asha's wedding in Jaipur");
  await page.goto(back); await main(page).getByRole('button', { name: 'Undo' }).first().click(); await expect(main(page).getByRole('button', { name: 'Undo' })).toHaveCount(0); await day(page, '2027-02-12'); await expect(main(page)).not.toContainText('wedding');
});
test('the whole week as it was drawn: work, home, money and her own things in one view', async ({ page }) => {
  await week(page); for (const x of FULL) await say(page, x); await say(page, SAID); for (const x of ['Launch page', 'Goa reached', 'Run', 'Call with Amma']) await expect(row(page, x)).toHaveCount(1); await expect(look(page).locator('.look-decide').first()).toContainText('Team call'); await shot(page, 'full');
  await look(page).getByRole('button', { name: 'Join on the way' }).first().click(); await expect(look(page).getByRole('button', { name: 'Join on the way' }).first()).toHaveAttribute('aria-pressed', 'true'); await look(page).getByRole('button', { name: 'Keep this plan' }).click(); await expect(page.locator('.look-kept')).toBeVisible(); await shot(page, 'full-kept'); if (/laptop/.test(test.info().project.name)) { await page.goto('/#/week/2027-02-08'); await expect(page.locator('.timetable')).toContainText("Asha's wedding"); await shot(page, 'week'); }
});
