// A choice that is said as a statement: from the sentence to the kept plan, and back with Undo, in a real browser.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { emptyDay, say } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const button = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true }), to = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);

test('the film is drawn with what it moves, one tap keeps it, and Undo brings the evening back', async ({ page }) => {
  await page.goto('/?demo'); await say(page, 'Film with Asha tonight, 600 rupees'); await expect(page.locator('.future.led')).toContainText('Dinner, moved to today 18:30'); await expect(page.locator('.future.led')).toContainText('Call Amma, moved to Friday 21:00'); await expect(page.locator('.future.led')).toContainText('₹600'); await expect(page.locator('.future').nth(1)).toContainText('Dinner, 19:30'); await expect(page.locator('main')).not.toContainText(/should/i);
  await to(page, '#/bell'); const row = page.getByRole('link', { name: /Film with Asha/ }); await expect(row).toContainText('not in your plan yet'); await row.click(); await button(page, 'Keep this plan').click(); await expect(page.locator('.turn .voice')).toContainText('Done'); await expect(page.locator('main')).toContainText('Film with Asha');
  await button(page, 'Undo').click(); await expect(page.locator('.turn .voice')).toHaveText('Back as it was.'); await to(page, '#/'); await expect(page.locator('.day').first()).toContainText('Call Amma'); await expect(page.locator('.day').first()).not.toContainText('Film with Asha');
});
test('the phone is drawn with what it takes from the goal, and the quiet way leaves the plan as it is', async ({ page }) => {
  await page.goto('/?demo'); await say(page, "I'm buying the new phone, 40,000"); await expect(page.locator('.future')).toHaveCount(1); await expect(page.locator('.future')).toContainText('₹15,000 out of December'); await button(page, 'Leave my plan as it is').click(); await expect(page.locator('.turn .voice')).toHaveText('Nothing changes, and “Buy the new phone” is not in your plan.'); await to(page, '#/tasks'); await expect(page.locator('main')).not.toContainText('new phone');
  await say(page, "I'm buying the new phone, 40,000"); await button(page, 'Keep this plan').click(); await expect(page.locator('.turn .voice')).toContainText('counts as spent once you tick it'); await to(page, '#/tasks'); await expect(page.locator('main')).toContainText('Buy the new phone');
});
test('in an empty app each is written down at once, and Undo takes it out', async ({ page }) => {
  for (const words of ['Film with Asha tonight, 600 rupees', 'Film with Asha tonight at 7:30', "I'm buying the new phone, 40,000"]) { await page.goto('/'); await emptyDay(page); await say(page, words); await expect(page.locator('.future')).toHaveCount(0); await button(page, 'Undo').first().click(); await expect(page.locator('.turn .voice')).toHaveText('Back as it was.'); }
});
