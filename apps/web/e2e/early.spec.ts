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
    const go = s.hold(/assets\/reading-/); await page.goto(s.at); const madam = page.getByRole('button', { name: 'Madam', exact: true }); await expect(madam).toBeVisible();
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

/** The engine's thread starts before the page's own script is there (src/early.ts), so that a slow page does not hold up the records. */
test('the engine is on its way while the page has not even been read, and the page then opens as always', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    const go = s.hold(/assets\/index-[\w-]+\.js/); await page.goto(s.at, { waitUntil: 'commit' }); await expect.poll(() => s.asked.some((f) => /assets\/worker-/.test(f)) && s.asked.some((f) => /sqlite3-.*\.wasm/.test(f))).toBe(true);
    go(); await expect(page.getByRole('button', { name: 'Madam', exact: true })).toBeVisible(); expect(s.asked.filter((f) => /assets\/worker-/.test(f)).length, 'one thread, and no second one').toBe(1);
  } finally { await s.close(); }
});
test('when the page cannot make SQLite ready, the thread fetches it itself', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    s.breaks(/sqlite3-.*\.wasm/); const go = s.hold(/assets\/worker-/); await page.goto(s.at); await expect.poll(() => s.asked.filter((f) => /sqlite3-.*\.wasm/.test(f)).length).toBe(1); await page.waitForTimeout(300);
    s.mend(); go(); await expect(page.getByRole('button', { name: 'Madam', exact: true })).toBeVisible(); expect(s.asked.filter((f) => /sqlite3-.*\.wasm/.test(f)).length).toBe(2);
  } finally { await s.close(); }
});
/** Something is broken on purpose here, so an error that nobody caught is what is asked for. */
const broken = test.extend({ uncaught: async ({ browserName: _ }, use) => { await use(undefined); } });
broken('a thread that does not load before the page is there is asked for once more, and then the page says so', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    s.breaks(/assets\/worker-/); const go = s.hold(/assets\/index-[\w-]+\.js/); await page.goto(s.at, { waitUntil: 'commit' }); await expect.poll(() => s.asked.filter((f) => /assets\/worker-/.test(f)).length).toBe(1); await page.waitForTimeout(300);
    go(); await expect(page.getByRole('main').getByText('I could not open your records just now. They are safe where they are.')).toBeVisible(); expect(s.asked.filter((f) => /assets\/worker-/.test(f)).length).toBe(2);
    s.mend(); await page.reload(); await expect(page.getByRole('button', { name: 'Madam', exact: true })).toBeVisible();
  } finally { await s.close(); }
});
