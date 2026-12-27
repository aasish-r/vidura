// "I want to use you to track my health", on the page: one question, a beginning, and one question more (decision 164). Here also in the narrow and in the large look, because six answers stand under it.
import { test as base, expect, type Page } from './errors.ts';
import { medicinesOpen } from './opens.ts';
import { grow } from './screens.ts';
import type { Look } from './playwright.config.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const tell = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); };
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'nothing stands beside the page').toBeLessThanOrEqual(0);

test('a wish, a tap and an answer: a medicine stands on record, and "That is all" ends it', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look);
  await medicinesOpen(page); await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'I want to use you to track my health');
  await expect(page.getByText('What shall we begin with?')).toBeVisible(); for (const way of ['A medicine I take', 'Something I feel', 'My weight', 'My sleep', 'Moving more', 'Not now']) await expect(button(page, way)).toBeVisible(); await fits(page); await page.screenshot({ path: info.outputPath('wish-1.png'), fullPage: true });
  await button(page, 'A medicine I take').click(); await expect(page.getByText('Which one, and at what time?', { exact: false })).toBeVisible(); await fits(page); await page.screenshot({ path: info.outputPath('wish-2.png'), fullPage: true });
  await tell(page, 'BP tablet at 8 in the evening'); await expect(page.getByText('BP tablet, every day at 20:00', { exact: false }).first()).toBeVisible(); await expect(page.getByText('Anything else for your health?')).toBeVisible(); await fits(page); await page.screenshot({ path: info.outputPath('wish-3.png'), fullPage: true });
  await button(page, 'That is all').click(); await expect(page.getByText('Anything else for your health?')).toHaveCount(0);
});
test('"Not now" ends it with one line', async ({ page, look }) => {
  test.skip(look !== 'light', 'behaviour does not change with the look'); await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'help me with money'); await button(page, 'Not now').click();
  await expect(page.getByRole('heading', { name: 'All right. Say it whenever you like.' })).toBeVisible(); await expect(page.getByText('What shall we begin with?')).toHaveCount(0);
});
test('what was said stands on Track with its day', async ({ page, look }, info) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look);
  await page.goto('/'); await button(page, 'Madam').click(); await tell(page, 'I want to track my health'); await button(page, 'My weight').click(); await expect(page.getByText('What was it last?', { exact: false })).toBeVisible(); await tell(page, '72 kg');
  await expect(page.getByText('Shall I ask you for it once a week?')).toBeVisible(); await expect(page.locator('ul.arriving > li')).toHaveCount(1); await fits(page); await page.screenshot({ path: info.outputPath('ask.png'), fullPage: true });
  await button(page, 'Ask me on Sundays').click(); await expect(page.getByText('Anything else for your health?')).toBeVisible(); await button(page, 'That is all').click(); await expect(page.getByText('Anything else for your health?')).toHaveCount(0);
  const track = button(page, 'Track').or(page.getByRole('link', { name: 'Track', exact: true })); if (!(await track.count())) await button(page, 'Day').click(); await track.first().click(); const lane = page.locator('.lane').filter({ has: page.getByText('Weight', { exact: true }) }); await expect(lane.locator('figcaption')).toContainText('72 kg'); await expect(lane.locator('figcaption .hidden')).toContainText(/72 kg.* today/); await expect(lane.locator('.dot')).toHaveCount(1);   // a dot on Now, and its day for whoever hears the page
  await fits(page); await page.screenshot({ path: info.outputPath('track.png'), fullPage: true });
});
