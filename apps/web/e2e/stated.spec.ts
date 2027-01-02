// What somebody says they will do, walked from the sentence to the kept plan and back, in a full week and in an empty app (the owner, 2 January 2027: "They need the AI to show them what happens when they choose something and replan around that.").
import type { Page } from '@playwright/test';
import { playedClock } from './clock.ts';
import { expect, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { emptyDay } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.use({ ear: 'remembers' });                                     // what Vidura knows goes along, as it does online: "You work Monday to Friday" was what turned the pickup down
test.beforeEach(async ({ page, look }) => { test.skip(look !== 'light', 'behaviour does not change with the look'); await playedClock(page, '2027-01-13T13:10'); await page.goto('/'); await emptyDay(page); });
const main = (page: Page) => page.locator('main'), say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toHaveText(words); };
const shot = async (page: Page, name: string) => { await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `pictures/stated/${name}.png` }); };
/** Meera's week: her hours of work, work that can move, and what others count on. */
const WEEK = ['I work Monday to Friday, 9 to 5', 'Quarterly review, work, Thursday 09:00, 4 hours', 'Pricing page, work, Friday 10:00, 2 hours', 'Planning with the team, fixed, Friday 14:00, 1 hour', 'Swimming with Divya, fixed, Saturday 10:00, 1 hour'];
const week = async (page: Page) => { for (const x of WEEK) { await say(page, x); await expect(page.locator('.turn .voice').first()).toBeVisible(); } };
const day = async (page: Page, d: string) => { await page.goto(`/#/day/${d}`); await expect(page.locator('.day').first()).toBeVisible(); };

test('"I\'ll do the school pickup this week" in Meera\'s life, where it is always known that she works Monday to Friday: each day until Friday, and Undo takes all of it back', async ({ page }) => {
  await page.goto('/?demo'); await say(page, "I'll do the school pickup this week"); await expect(main(page)).toContainText('School pickup, every day, from today, until Fri 18.'); await expect(main(page)).not.toContainText('only remember'); await shot(page, 'pickup-full');
  await main(page).getByRole('button', { name: 'Undo' }).first().click(); await expect(main(page)).toContainText('Back as it was.');
});
test('the school pickup in an empty app: a pickup each day until Friday, without an hour, and Undo takes all of it back', async ({ page }) => {
  await say(page, "I'll do the school pickup this week"); await expect(main(page)).toContainText('School pickup, every day, from today, until Fri 15.'); await shot(page, 'pickup-empty'); const back = page.url();
  for (const d of ['2027-01-13', '2027-01-14', '2027-01-15']) { await day(page, d); await expect(main(page)).toContainText('School pickup'); } await day(page, '2027-01-16'); await expect(main(page)).not.toContainText('School pickup');
  await page.goto(back); await main(page).getByRole('button', { name: 'Undo' }).first().click(); await expect(main(page).getByRole('button', { name: 'Undo' })).toHaveCount(0); await day(page, '2027-01-14'); await expect(main(page)).not.toContainText('School pickup');
});
const look = (page: Page) => page.locator('.look-ahead'), rowOf = (page: Page, what: string) => look(page).locator('.look-changes li').filter({ hasText: what });
test('"I\'m taking Friday off" in a full week: what moves and what is fixed, one tap keeps it, her days are so, and Undo brings the old plan back', async ({ page }) => {
  await week(page); await say(page, "I'm taking Friday off"); await expect(look(page).locator('.voice')).toHaveText('With Friday 15 off, Pricing page moves to Monday 18. Planning with the team is fixed that day. It stays, unless you leave it out.'); await expect(page.getByText('Nothing is saved yet')).toBeVisible(); await expect(rowOf(page, 'Pricing page')).toContainText('Mon 18'); await shot(page, 'friday-look'); await page.screenshot({ path: 'pictures/stated/friday-look-all.png', fullPage: true }); const back = page.url();
  await day(page, '2027-01-15'); await expect(main(page)).toContainText('Pricing page'); await expect(main(page)).not.toContainText('Day off'); await shot(page, 'friday-before');
  await page.goto(back); await look(page).getByRole('button', { name: 'Keep this plan' }).click(); await expect(page.locator('.look-kept')).toContainText('Kept. Your plan has changed.'); await expect(look(page).locator('.voice')).toHaveText('Kept. Day off on Friday 15, Pricing page on Monday 18.'); await shot(page, 'friday-kept');
  await day(page, '2027-01-15'); await expect(main(page)).toContainText('Day off'); await expect(main(page)).toContainText('Planning with the team'); await expect(main(page)).not.toContainText('Pricing page'); await expect(main(page).getByText('Work', { exact: true })).toHaveCount(0); await shot(page, 'friday-after'); await day(page, '2027-01-18'); await expect(main(page)).toContainText('Pricing page'); await shot(page, 'monday-after');
  await page.goto(back); await look(page).getByRole('button', { name: 'Undo' }).click(); await expect(page.getByText('Nothing is saved yet')).toBeVisible(); await day(page, '2027-01-15'); await expect(main(page)).toContainText('Pricing page'); await expect(main(page)).not.toContainText('Day off');
});
test('"I\'m taking Friday off" in an empty app is written down at once, without a page to answer, and Undo takes it back', async ({ page }) => {
  await say(page, "I'm taking Friday off"); await expect(main(page)).toContainText('Day off'); await expect(look(page)).toHaveCount(0); await shot(page, 'friday-empty'); const back = page.url(); await day(page, '2027-01-15'); await expect(main(page)).toContainText('Day off'); await shot(page, 'friday-empty-day');
  await page.goto(back); await main(page).getByRole('button', { name: 'Undo' }).first().click(); await expect(main(page).getByRole('button', { name: 'Undo' })).toHaveCount(0); await day(page, '2027-01-15'); await expect(main(page)).not.toContainText('Day off');
});
test('"Can I take Friday off?" is answered as before', async ({ page }) => { await week(page); await say(page, 'Can I take Friday off?'); await expect(look(page).locator('.voice')).toContainText('You would have Friday 15 off work. For that, Pricing page moves to Monday 18.'); await shot(page, 'friday-asked'); });
