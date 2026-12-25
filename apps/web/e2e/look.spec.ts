// A look ahead, from the sentence to Undo, in a real browser: by touch, by keyboard, and as a screen reader hears it.
import { test as base, expect, type Page } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { ahead } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const line = (page: Page) => page.locator('.look-ahead .voice'), button = (page: Page, name: string | RegExp) => page.locator('.look-ahead').getByRole('button', { name }), bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });

test('nothing is saved until "Keep this plan", and Undo opens the picture again with nothing kept', async ({ page }) => {
  await page.goto('/?demo'); await ahead(page); await expect(page.getByText('Nothing is saved yet')).toBeVisible(); const said = await line(page).textContent(); expect(said).toMatch(/Meridian website would be ready on/); await expect(page.locator('h1')).toHaveCount(1);
  await button(page, 'Keep this plan').click(); await expect(page.locator('.look-kept')).toContainText('Kept. Your plan has changed.'); await expect(page.locator('.look-kept')).toBeFocused(); await expect(page.getByText('Saved', { exact: true })).toBeVisible(); await expect(line(page)).toHaveText(/^Kept\. The Meridian website is ready on /);
  await button(page, 'Undo').click(); await expect(page.getByText('Nothing is saved yet')).toBeVisible(); await expect(button(page, 'Keep this plan')).toBeVisible(); await expect(line(page)).toHaveText(said!);
});
test('the three answers are one choice for the arrow keys, and the picture follows', async ({ page }) => {
  await page.goto('/?demo'); await ahead(page); const asked = page.getByRole('radio', { name: 'As asked' }); await expect(page.getByRole('group', { name: 'Your answer' })).toBeVisible(); await expect(asked).toBeChecked(); await asked.focus(); await page.keyboard.press('ArrowRight'); await expect(page.getByRole('radio', { name: /^By the/ })).toBeChecked(); await expect(line(page)).toContainText('it fits'); await page.keyboard.press('ArrowRight'); await expect(page.getByRole('radio', { name: 'Not now' })).toBeChecked(); await expect(line(page)).toContainText('Then everything stays as it is');
  await button(page, 'Leave my plan as it is').click(); await expect(page.locator('.look-kept')).toContainText('Nothing was added.'); await button(page, 'Undo').click(); await expect(button(page, 'Leave my plan as it is')).toBeVisible();
});
test('one tap opens the hours, a wrong number is said and stays to be put right, and a right one works the days out anew', async ({ page }) => {
  await page.goto('/?demo'); await ahead(page); const was = await line(page).textContent(); await button(page, 'Change the hours').click(); const field = page.getByRole('textbox', { name: 'Hours of work' }); await expect(field).toBeFocused(); await expect(field).toHaveValue('44');
  await field.fill('many'); await button(page, 'Work it out').click(); await expect(page.locator('.look-ahead .refused')).toContainText('quarter'); await expect(field).toHaveAttribute('aria-invalid', 'true'); await expect(field).toBeFocused();
  await field.fill('3'); await page.keyboard.press('Enter'); await expect(page.getByText('3 hours of work, as you said.')).toBeVisible(); await expect(line(page)).not.toHaveText(was!); await expect(page.locator('.look-ahead .refused')).toHaveCount(0);
});
test('a change is pressed and pressed again, and each day is one sentence for whoever hears the page', async ({ page }) => {
  await page.goto('/?demo'); await ahead(page, 'Paint the balcony, 6 hours, due the 24th'); const home = page.getByRole('button', { name: 'Outside work hours' }), was = await line(page).textContent(); await expect(home).toHaveAttribute('aria-pressed', 'true'); await home.click(); await expect(home).toHaveAttribute('aria-pressed', 'false'); await expect(line(page)).not.toHaveText(was!); await home.click(); await expect(home).toHaveAttribute('aria-pressed', 'true'); await expect(line(page)).toHaveText(was!);
  const days = page.locator('.look-days').getByRole('listitem'); expect(await days.count()).toBeGreaterThan(4); for (const d of await days.all()) expect(await d.evaluate((e) => [...e.children].filter((x) => x.getAttribute('aria-hidden') !== 'true').map((x) => x.textContent).join('|'))).toMatch(/^\w+day \d+( \w+)?\. Before: .+\. After: .+\.$/);
});
test('what is said in the bar changes the picture on a page of its own, and what is not understood leaves it as it is', async ({ page }) => {
  await page.goto('/?demo'); await ahead(page); await bar(page).fill('It takes 3 hours'); await page.keyboard.press('Enter'); await expect(page.locator('main').getByText('That is in the picture now.')).toBeVisible(); await expect(page.getByText('3 hours of work, as you said.')).toBeVisible(); await expect(page.locator('h1')).toHaveCount(1); const was = await line(page).textContent();
  await bar(page).fill('Keep it on Friday'); await page.keyboard.press('Enter'); await expect(page.locator('main').getByText('I did not understand that, so the picture stays as it is.', { exact: false })).toBeVisible(); await expect(line(page)).toHaveText(was!); await page.goBack(); await expect(line(page)).toHaveText(was!);
});
test('kept, the work stands on the list, and it is gone after Undo', async ({ page }) => {
  await page.goto('/?demo'); await ahead(page); await button(page, 'Keep this plan').click(); await expect(page.locator('.look-kept')).toBeVisible(); await page.evaluate(() => { location.hash = '#/tasks/work'; }); await expect(page.locator('main').getByText('Meridian website').first()).toBeVisible();
  await page.goBack(); await button(page, 'Undo').click(); await expect(button(page, 'Keep this plan')).toBeVisible(); await page.evaluate(() => { location.hash = '#/tasks/work'; }); await expect(page.locator('main')).toBeVisible(); await expect(page.locator('main').getByText('Meridian website')).toHaveCount(0);
});

test('on a wide page the bar stands under its column', async ({ page }) => { for (const width of [1100, 1360, 1700]) { await page.setViewportSize({ width, height: 900 }); await page.goto('/?demo'); await ahead(page); const [column, form] = await Promise.all([page.locator('.look-ahead').boundingBox(), page.locator('.say form').boundingBox()]); expect(Math.abs(column!.x - form!.x), `left at ${width}`).toBeLessThan(2); expect(Math.abs(column!.x + column!.width - form!.x - form!.width), `right at ${width}`).toBeLessThan(2); } });

test('work that was kept is ticked off on the list, and the tick can be taken off again', async ({ page }) => { await page.goto('/?demo'); await ahead(page, 'Take on the Meridian website, 14 hours, due the 24th'); await button(page, 'Keep this plan').click(); await expect(page.locator('.look-kept')).toBeVisible(); await page.evaluate(() => { location.hash = '#/tasks/work'; }); const circle = page.getByRole('checkbox', { name: /Meridian website/ }); await expect(circle).not.toBeChecked(); await circle.click(); await expect(circle).toBeChecked(); await expect(page.getByText('I could not write that down')).toHaveCount(0); await circle.click(); await expect(circle).not.toBeChecked(); });
