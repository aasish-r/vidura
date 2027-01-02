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

for (const full of [true, false]) test(`"I'll do the school pickup this week": a pickup each day until Friday, without an hour, and Undo takes all of it back, in ${full ? 'a full week' : 'an empty app'}`, async ({ page }) => {
  const at = full ? 'full' : 'empty'; if (full) await week(page); await say(page, "I'll do the school pickup this week"); await expect(main(page)).toContainText('School pickup, every day, from today, until Fri 15.'); await expect(main(page)).not.toContainText('only remember'); await shot(page, `pickup-${at}`); const back = page.url();
  for (const d of ['2027-01-13', '2027-01-14', '2027-01-15']) { await day(page, d); await expect(main(page)).toContainText('School pickup'); } await shot(page, `pickup-${at}-day`); await day(page, '2027-01-16'); await expect(main(page)).not.toContainText('School pickup');
  await page.goto(back); await main(page).getByRole('button', { name: 'Undo' }).first().click(); await expect(main(page).getByRole('button', { name: 'Undo' })).toHaveCount(0); await day(page, '2027-01-14'); await expect(main(page)).not.toContainText('School pickup');
});
