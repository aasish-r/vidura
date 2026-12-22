// The rules for reading a sentence are a file of their own that comes after the first day (docs/decisions/134). What happens to a sentence that is quicker than they are.
import path from 'node:path';
import { expect, type Page, test as base, usualWindow } from './errors.ts';
import { site } from './site.ts';

const test = base.extend(usualWindow);
test.beforeEach(({ browserName: _ }, info) => { test.skip(!info.project.name.endsWith('light'), 'behaviour does not change with the look'); });
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), ladder = (page: Page) => page.getByText('Buy a ladder', { exact: true });
const reading = (f: string) => /assets\/reading-/.test(f);
test('a sentence said before the rules are there waits for them, and is then read like any other', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    const go = s.hold(/assets\/reading-/); await page.goto(s.at); const madam = page.getByRole('button', { name: 'Madam', exact: true }); await expect(madam).toBeVisible(); expect(s.asked.filter(reading), 'not before the first page stands').toEqual([]);
    await madam.click(); await expect(madam).toHaveCount(0); await bar(page).fill('my card is 4111 1111 1111 1111'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toBeVisible(); await page.waitForTimeout(700); await expect(page.locator('.turn .voice')).toHaveCount(0); expect(s.asked.filter(reading).length).toBeGreaterThan(0);
    go(); await expect(page.locator('.turn .voice').first()).toBeVisible(); await expect(page.getByText('4111')).toHaveCount(0);
  } finally { await s.close(); }
});
test('when the rules do not load, the words stand in the bar again and the page says that they were not read', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    s.breaks(/assets\/reading-/); await page.goto(s.at); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await expect(page.getByRole('button', { name: 'Madam', exact: true })).toHaveCount(0); await bar(page).fill('Buy a ladder by Friday'); await page.keyboard.press('Enter');
    await expect(page.locator('.turn .voice', { hasText: 'I could not read that yet. Your words are in the bar again.' })).toBeVisible(); await expect(bar(page)).toHaveValue('Buy a ladder by Friday');
    // Nothing of it was written down, and it does not go off by itself at the next start. It is still in the bar then, and is read once the file comes.
    s.mend(); await page.reload(); await expect(bar(page)).toHaveValue('Buy a ladder by Friday'); await page.goto(`${s.at}/#/tasks/personal`); await expect(ladder(page)).toHaveCount(0);
    await bar(page).click(); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); await page.goto(`${s.at}/#/tasks/personal`); await expect(ladder(page)).toHaveCount(1); await expect(bar(page)).toHaveValue('');
  } finally { await s.close(); }
});
