// What is said on Notes goes to the AI first. Whatever becomes of the page or of the answer meanwhile, the words stand on Notes, once (docs/decisions/289). From an empty app, as a person does it.
import { expect, type Page, test as base, usualWindow } from './errors.ts';

const test = base.extend(usualWindow), T = 'Note: the blue pots leak', ASKED = 'Rain on the roof, or the gutter';
test.beforeEach(({ browserName: _ }, info) => { test.skip(!info.project.name.endsWith('light'), 'behaviour does not change with the look'); });
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), note = (page: Page, words: string) => page.locator('main .note-row').filter({ hasText: words.replace('Note: ', '') });
/** Said on Notes, and nobody waits for anything. */
async function told(page: Page, words: string) { await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await expect(page.getByRole('button', { name: 'Madam', exact: true })).toHaveCount(0); await page.goto('/#/notes'); await expect(page.locator('main h1', { hasText: 'Notes' })).toHaveCount(1); await bar(page).fill(words); await page.keyboard.press('Enter'); }
const there = async (page: Page, words: string) => { await page.goto('/#/notes'); await expect(note(page, words)).toHaveCount(1); await page.waitForTimeout(500); await expect(note(page, words), 'once').toHaveCount(1); await expect(bar(page)).toHaveValue(''); };

test('the page is left at once', async ({ page }) => { await told(page, T); await there(page, T); });
/** Where the words stand: on Notes, or in the bar again when the page ended before they were put away. */
const places = async (page: Page, words: string) => [await note(page, words).count(), (await bar(page).inputValue()) === words ? 1 : 0] as const;
const inOnePlace = async (page: Page, words: string) => {
  await page.goto('/#/notes'); await expect.poll(async () => { const [n, b] = await places(page, words); return n + b; }).toBe(1); await page.waitForTimeout(1500); const [n, b] = await places(page, words); expect(n + b, 'never in none, and never in two').toBe(1);
  if (b) { await bar(page).focus(); await page.keyboard.press('Enter'); } await there(page, words);
};
test('the page is loaded anew in the very moment', async ({ page }) => { await told(page, T); await expect(page.locator('.turn .said')).toBeVisible(); await page.reload(); await inOnePlace(page, T); });
test('the app is closed in the very moment', async ({ page, context }) => {
  await told(page, T); await expect(page.locator('.turn .said')).toBeVisible(); const again = await context.newPage(); await page.close(); await again.goto('/#/notes'); await inOnePlace(again, T);
});
for (const on of ['its answer', 'another page']) test(`the page before ends late, and the words still stood in its bar: they are not put into this one as well, on ${on}`, async ({ page, context }) => {
  // It ends between putting the sentence away and emptying the bar, and its lock is held three seconds longer.
  await page.addInitScript(() => { if (sessionStorage.getItem('second')) return; const real = IDBObjectStore.prototype.delete; IDBObjectStore.prototype.delete = function (k) { return /^(?:draft|sent:)/.test(String(k)) ? this.count() as unknown as IDBRequest<undefined> : real.call(this, k); }; });
  await told(page, T); await expect(page.locator('.turn .voice')).toBeVisible(); await page.waitForTimeout(300); const other = await context.newPage(), id = await page.evaluate(() => { sessionStorage.setItem('second', '1'); return sessionStorage.getItem('window'); }); await other.goto('/privacy');
  await other.evaluate((id) => { void navigator.locks.request(`vidura-page@${id}`, () => new Promise((go) => { setTimeout(go, 3000); })); }, id); if (on === 'another page') await page.goto('/#/tasks'); await page.reload(); await page.waitForTimeout(4500); await there(page, T);
});
test('there is no connection, and it comes back later', async ({ page, context }) => {
  // The pages behind the first day come in the quiet after it. No service worker keeps them here, so they are waited for.
  const rest = page.waitForResponse(/\/assets\/further-/).then((r) => r.finished());
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await bar(page).fill('Remind me to water the plants'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible();
  await page.goto('/#/notes'); await rest; await expect(page.locator('main')).toContainText('You could say'); await context.setOffline(true); await bar(page).fill(T); await page.keyboard.press('Enter'); await there(page, T); await context.setOffline(false); await page.waitForTimeout(1500); await there(page, T);
});
test('the AI only asks back, and nobody answers', async ({ page }) => {
  await told(page, ASKED); await expect(page.locator('main')).toContainText('Is that something to do?'); await page.screenshot({ path: `pictures/${test.info().project.name}-note-asked.png`, fullPage: true }); await there(page, ASKED);
});
test.describe('without an AI', () => { test.use({ ear: 'nobody' }); test('it is a note at once', async ({ page }) => { await told(page, T); await there(page, T); }); });
