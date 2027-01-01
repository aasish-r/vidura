// What a designer who had never seen Vidura stumbled over on 1 January 2027, walked as they walked it.
import type { Page } from '@playwright/test';
import { test as base, expect } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { say } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const main = (page: Page) => page.locator('main'), backTo = (page: Page) => page.locator('.back-bar button');
test('after Undo the answer says that it is undone, and nothing there says that it is kept', async ({ page }) => {
  await page.goto('/?demo'); await say(page, 'Buy a broom by Friday'); await main(page).getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('.turn .voice')).toHaveText('Back as it was.'); await expect(main(page)).not.toContainText('I will keep');
});
test('the way back names the page it leads to, and the name of the window does not', async ({ page, look }) => {
  await page.goto('/?demo#/track'); await page.locator('.lane figcaption a').first().click(); await expect(page.locator('.back-bar')).toBeVisible(); const name = (await main(page).getByRole('heading', { level: 1 }).textContent())!; expect(name).toBe('Deep work'); expect(await page.title()).not.toContain(name);
  await page.goto('/?demo#/goal/goa'); await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Goa trip'); await main(page).getByRole('link', { name: /Goa fund/ }).first().click(); await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Goa fund'); await expect(backTo(page)).toHaveText('Goa trip'); expect(await page.title()).not.toContain('Goa');
  await page.goto('/?demo#/'); await page.getByRole('link', { name: 'You and Vidura' }).click(); await expect(backTo(page)).toHaveText(look === 'laptop' ? 'Week' : 'Day');
});
test('on another day nothing is called "today"', async ({ page, look }) => {
  test.skip(look === 'laptop', 'the laptop shows the day at its side'); await page.goto('/?demo#/day/2026-12-18'); await expect(main(page)).toContainText('Appraisal self-review'); await expect(main(page).locator('.day')).toContainText('any time'); await expect(main(page).locator('.day li', { hasText: 'Appraisal self-review' })).not.toContainText('today');
});
test('"Add a goal" stands clear of the line of now', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await page.goto('/#/track'); const add = page.locator('.lane-add'), line = (await add.locator('.lane-now').boundingBox())!, plus = (await add.locator('.lane-plus').boundingBox())!, words = (await add.getByText('Add a goal').boundingBox())!, box = (await add.boundingBox())!;
  expect(plus.y - (line.y + line.height)).toBeGreaterThanOrEqual(16); expect(words.y).toBeGreaterThan(plus.y); expect(words.y + words.height).toBeLessThanOrEqual(box.y + box.height);
});
test('whoever asks to be called by name sees that it was chosen', async ({ page }) => {
  await page.goto('/?demo=new'); const by = page.getByRole('button', { name: 'By my name' }); await expect(by).toHaveAttribute('aria-pressed', 'false'); await by.click(); await expect(by).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('textbox', { name: 'Your name' })).toBeFocused();
});
test('a sealed fact has a word that shows it', async ({ page }) => { await page.goto('/?demo#/sealed'); await expect(page.locator('.sealed-value').first()).toContainText('Show'); });
test('the bar grows with letters that grow while the page stands', async ({ page }) => {
  await page.goto('/?demo'); const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }); await expect(bar).toBeVisible(); await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect.poll(() => bar.evaluate((a) => a.scrollHeight - a.clientHeight)).toBeLessThanOrEqual(1);
});
test('"What Vidura reads" has its name on it, as every page under You', async ({ page }) => { await page.goto('/?demo#/reads'); await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('What Vidura reads'); await expect(main(page).getByText('Health Connect').first()).toBeVisible(); });
test('"Find it a place" opens two free times and another time, in its place, and nothing is moved before one is tapped', async ({ page }) => {
  await page.goto('/?demo#/task/passport'); await page.getByRole('button', { name: 'Find it a place' }).click(); const box = page.getByRole('group', { name: 'When?' }); await expect(box).toBeFocused(); await expect(box.getByRole('button')).toHaveCount(4); await expect(page.getByText('No day yet')).toBeVisible();
  await box.getByRole('button', { name: 'Leave it' }).click(); await expect(box).toHaveCount(0); await expect(page.getByRole('button', { name: 'Find it a place' })).toBeFocused();
  await page.getByRole('button', { name: 'Find it a place' }).click(); await box.getByRole('button', { name: 'Another time' }).click(); await expect(page.getByLabel('Day', { exact: true })).toBeVisible();
});
test('the form to move a task can be left: by its button, and by Escape, which does not leave the page', async ({ page }) => {
  await page.goto('/?demo#/task/review'); const move = page.getByRole('button', { name: 'Move', exact: true }), form = page.getByRole('form', { name: 'Move' });
  await move.click(); await form.getByRole('button', { name: 'Leave it' }).click(); await expect(form).toHaveCount(0); await expect(move).toBeFocused();
  await move.click(); await page.keyboard.press('Escape'); await expect(form).toHaveCount(0); await expect(page).toHaveURL(/task\/review$/); await expect(move).toBeFocused();
  await move.click(); await form.locator('input[name=day]').focus(); await page.keyboard.press('Escape'); await expect(form).toHaveCount(0); await expect(page).toHaveURL(/task\/review$/);
});
test('what is put off on its last day says that it was the last day, and what is not says nothing of it', async ({ page }) => {
  await page.goto('/?demo#/task/electricity'); await page.getByRole('button', { name: 'Not today' }).click(); await expect(main(page)).toContainText('It is off today. Today was its last day.');
  await page.goto('/?demo#/task/review'); await page.getByRole('button', { name: 'Not today' }).click(); await expect(main(page)).toContainText('It is off today.'); await expect(main(page)).not.toContainText('last day');
});
