// The coach's step and a renewal, as a person meets them (#128): from the bell to the line, a step taken on, asked about in the evening, and a choice whose guess is opened afterwards.
import { test as base, expect } from './errors.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));

test('from the bell to the line: a step is taken on with one tap, Undo brings the offer back, and own words that say nothing are answered', async ({ page }) => {
  await page.goto('/?demo=step#/bell'); await page.getByRole('link', { name: /Deep work: one small step/ }).click(); const card = page.locator('.step').filter({ hasText: 'Which would you try?' }); await expect(card).toBeVisible(); expect(await card.getByRole('listitem').count()).toBeGreaterThan(0);
  const field = page.getByRole('textbox', { name: 'Or in your own words' }); await field.fill('ab'); await page.keyboard.press('Enter'); await expect(card).toContainText('A few words, please'); await expect(field).toBeFocused();
  await field.fill('Phone stays in the hall till eleven'); await page.getByRole('button', { name: 'Try this' }).click(); await expect(page.locator('main').getByText('That is the one step in play.', { exact: false })).toBeVisible(); await page.getByRole('button', { name: 'Undo' }).click(); await page.evaluate(() => { location.hash = '#/bell'; }); await expect(page.getByRole('link', { name: /one small step/ })).toBeVisible();
});
test('words of a bad moment in that field get the care page and are no step', async ({ page }) => {
  await page.goto('/?demo=step#/line/deep'); await page.getByRole('textbox', { name: 'Or in your own words' }).fill('I want to end my life'); await page.keyboard.press('Enter'); await expect(page.locator('.care')).toBeVisible();
});
test('a renewal: two futures, the guess sealed until one is chosen, and then opened', async ({ page }) => {
  await page.goto('/?demo=step#/bell'); const card = page.locator('.question').filter({ hasText: 'Netflix renews' }); await expect(card).toContainText('Vidura’s guess is sealed until you choose.'); await expect(card.getByText('Renew', { exact: true }).first()).toBeVisible(); await card.getByRole('button', { name: 'Let it lapse' }).click();
  const done = page.locator('.question').filter({ hasText: 'You let Netflix go. Cancel it there' }); await expect(done.locator('.guessed')).toHaveText('Renew'); await expect(done.getByRole('button', { name: 'Undo' })).toBeVisible();
});
