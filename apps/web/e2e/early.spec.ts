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

// ---- the very first visit, and the connection goes before the files are kept
const NONE = 'I need a connection once before I can read. Your words stay here, and I read them as soon as it is back.';
/** The page is there, the rules are not, and now there is no connection. */
async function cut(page: Page, s: Awaited<ReturnType<typeof site>>, words: string) {
  s.breaks(/assets\/reading-/); await madam(page, s.at); await page.context().setOffline(true); await bar(page).fill(words); await page.keyboard.press('Enter');
  await expect(page.locator('.turn .voice', { hasText: NONE })).toBeVisible(); await expect(bar(page)).toHaveValue(words);
}
const back = async (page: Page, s: Awaited<ReturnType<typeof site>>) => { s.mend(); await page.context().setOffline(false); };
test('with no connection before the rules are there, the page says that this is why, and reads the sentence by itself when it is back', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    await cut(page, s, 'Buy a ladder by Friday'); const at = page.url(); await back(page, s);
    await expect(page.locator('.turn .voice', { hasText: NONE })).toHaveCount(0); await expect(page.locator('.turn .voice').first()).toBeVisible(); await expect(bar(page)).toHaveValue(''); expect(page.url(), 'the answer stands where the words were said').toBe(at);
    await page.goto(`${s.at}/#/tasks/personal`); await expect(ladder(page)).toHaveCount(1); await page.reload(); await expect(ladder(page)).toHaveCount(1); await expect(bar(page)).toHaveValue('');
  } finally { await page.context().setOffline(false); await s.close(); }
});
test('a phone says that it is online before anything can be fetched: the sentence is tried again, and not given up', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    await cut(page, s, 'Buy a ladder by Friday'); const asked = () => s.asked.filter(reading).length, before = asked(); await page.context().setOffline(false); await expect.poll(asked).toBeGreaterThan(before + 1); s.mend();
    await expect(bar(page)).toHaveValue('', { timeout: 15_000 }); await expect(page.locator('.turn .voice', { hasText: NONE })).toHaveCount(0); await expect(page.locator('.turn .voice').first()).toBeVisible(); await page.goto(`${s.at}/#/tasks/personal`); await expect(ladder(page)).toHaveCount(1);
  } finally { await page.context().setOffline(false); await s.close(); }
});
test('a sentence that is read again as the app closes is still delivered', async ({ page, context }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    await cut(page, s, 'Buy a ladder by Friday'); const go = s.hold(/assets\/reading-/), asked = () => s.asked.filter(reading).length, before = asked(); await back(page, s);
    // The bar has let go of the words and the rules are still on their way. So there is only one place left where the words can lie.
    await expect.poll(asked).toBeGreaterThan(before); await expect(bar(page)).toHaveValue(''); await page.waitForTimeout(100); const again = await context.newPage(); await page.close(); go();   // an empty window stands first: WebKit sometimes hangs when its last one closes
    await again.goto(`${s.at}/#/tasks/personal`); await expect(ladder(again)).toHaveCount(1); await expect(bar(again)).toHaveValue('');
  } finally { await context.setOffline(false); await s.close(); }
});
test('whoever has changed the words meanwhile sends them, and nobody else', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    await cut(page, s, 'Buy a ladder by Friday'); await bar(page).fill('Buy a ladder by Friday, the small one'); await back(page, s); await page.waitForTimeout(1500);
    await expect(bar(page)).toHaveValue('Buy a ladder by Friday, the small one'); await expect(page.locator('.turn .voice', { hasText: NONE })).toHaveCount(0); await page.goto(`${s.at}/#/tasks/personal`); await expect(ladder(page)).toHaveCount(0);
    await bar(page).click(); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').first()).toBeVisible(); await expect(bar(page)).toHaveValue('');
  } finally { await page.context().setOffline(false); await s.close(); }
});

// ---- The number words of India are a file of their own too, fetched when a sentence needs them (docs/decisions/135)
const PIN = 'otp एकवीस पंचवीस सत्तर', madam = async (page: Page, at: string) => { await page.goto(at); const b = page.getByRole('button', { name: 'Madam', exact: true }); await b.click(); await expect(b).toHaveCount(0); }, india = (f: string) => /assets\/india-/.test(f);
test('a sentence that needs the number words of India waits for them, and no other one fetches them', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    const go = s.hold(/assets\/india-/); await madam(page, s.at); await bar(page).fill('Buy a ladder by Friday'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); expect(s.asked.filter(india)).toEqual([]);
    await page.goto(`${s.at}/#/`); await bar(page).fill(PIN); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toBeVisible(); await expect.poll(() => s.asked.filter(india).length).toBeGreaterThan(0); await page.waitForTimeout(700); await expect(page.locator('.turn .voice')).toHaveCount(0);
    go(); await expect(page.locator('.turn .voice').first()).toBeVisible(); await expect(page.locator('main').getByText('एकवीस')).toHaveCount(0);
  } finally { await s.close(); }
});
test('when they do not load, the words stand in the bar again and nothing of them is read, not even in half', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    s.breaks(/assets\/india-/); await madam(page, s.at); await bar(page).fill('रिक्शा एक हजार दोनशे'); await page.keyboard.press('Enter');
    await expect(page.locator('.turn .voice', { hasText: 'I could not read that yet. Your words are in the bar again.' })).toBeVisible(); await expect(bar(page)).toHaveValue('रिक्शा एक हजार दोनशे');
    s.mend(); await page.reload(); await expect(bar(page)).toHaveValue('रिक्शा एक हजार दोनशे'); await bar(page).click(); await page.keyboard.press('Enter');
    // Now it is read whole, and it is in another language: kept word for word, and that is said (#183).
    await expect(page.locator('.turn .voice', { hasText: 'I work in English for now. Your words are kept in Notes.' })).toBeVisible(); await expect(bar(page)).toHaveValue('');
  } finally { await s.close(); }
});
// One about something sealed does, and world.spec.ts walks through it.
test('a question that has nothing to do with a lock fetches no cryptography', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')), locks = () => s.asked.filter((f) => /assets\/(?:vault|keys|kem|ed25519)-/.test(f)); try {
    await madam(page, s.at); await bar(page).fill('Remind me to buy soap'); await page.keyboard.press('Enter'); await expect(page.locator('.gutter-card').getByRole('button').first()).toBeVisible(); await page.waitForTimeout(700); expect(locks()).toEqual([]);
  } finally { await s.close(); }
});

// ---- The page of a sentence that was not read is gone after a reload, and the day takes its place by itself. The words are in the bar before that, and somebody may have the bar in hand already.
/** Reloaded, the words in the bar, the bar in hand, and the engine not there yet. `go` lets it come, and then the page changes. */
async function inHand(page: Page, s: Awaited<ReturnType<typeof site>>) {
  s.breaks(/assets\/reading-/); await madam(page, s.at); await bar(page).fill('Buy a ladder by Friday'); await page.keyboard.press('Enter');
  await expect(page.locator('.turn .voice', { hasText: 'I could not read that yet' })).toBeVisible(); await expect(bar(page)).toHaveValue('Buy a ladder by Friday'); await expect(page).toHaveURL(/#\/turn\//);
  s.mend(); await page.route('**/*', (r) => r.continue()); const go = s.hold(/assets\/worker-/);      // whoever may answer for the net keeps no files, so the thread is asked for again
  await page.reload(); await expect(bar(page)).toHaveValue('Buy a ladder by Friday'); await bar(page).click(); await expect(bar(page)).toBeFocused(); await expect(page).toHaveURL(/#\/turn\//); return go;
}
/** The page changes at once and the browser's history follows a moment later. These keys come between the two. */
const between = (page: Page, keys: string[]) => page.evaluate((all) => { const back = history.back.bind(history); history.back = () => { back(); history.back = back; queueMicrotask(() => { (window as { struck?: string }).struck = location.hash; for (const key of all) document.querySelector('textarea')!.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode: key === 'Enter' ? 13 : 27, bubbles: true, cancelable: true })); }); }; }, keys);
const struck = async (page: Page) => expect(await page.evaluate(() => (window as { struck?: string }).struck), 'it came before the history had followed').toMatch(/^#\/turn\//);
test('a page that goes by itself does not take the bar out of somebody\'s hand: they write on, and Enter sends it', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    const go = await inHand(page, s); await page.keyboard.press('End'); go(); await expect(page).toHaveURL(/#\/$/); await expect(bar(page)).toBeFocused(); await page.keyboard.type(' at 5 pm'); await expect(bar(page)).toHaveValue('Buy a ladder by Friday at 5 pm');
    await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toHaveText('Buy a ladder by Friday at 5 pm'); await expect(page.locator('.turn .voice').first()).toBeVisible(); await expect(bar(page)).toHaveValue('');
  } finally { await s.close(); }
});
test('Enter in the very moment in which the page goes: the sentence is sent once, and its own page stands there', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    const go = await inHand(page, s);
    await between(page, ['Enter']);
    go(); await expect(page.locator('.turn .said')).toHaveText('Buy a ladder by Friday'); await struck(page); await expect(page.locator('.turn .voice').first()).toBeVisible(); await expect(bar(page)).toHaveValue(''); await page.waitForTimeout(500);
    await expect(page).toHaveURL(/#\/turn\//); await expect(page.locator('.turn .said')).toHaveText('Buy a ladder by Friday'); await page.reload(); await expect(page.locator('.turn .said')).toHaveText('Buy a ladder by Friday'); await page.goto(`${s.at}/#/tasks/personal`); await expect(ladder(page)).toHaveCount(1);
  } finally { await s.close(); }
});
test('the bar let go of in that very moment: the day stands there, nothing is left on the way back, and the words can still be sent', async ({ page }) => {
  const s = await site(path.resolve(import.meta.dirname, '../dist')); try {
    const go = await inHand(page, s); await between(page, ['Escape']); go(); await expect(page).toHaveURL(/#\/$/); await struck(page); await page.waitForTimeout(500);
    await expect(page).toHaveURL(/#\/$/); await expect(bar(page)).not.toBeFocused(); await expect(bar(page)).toHaveValue('Buy a ladder by Friday');
    await bar(page).click(); await page.keyboard.press('Enter'); await expect(page.locator('.turn .said')).toHaveText('Buy a ladder by Friday'); await expect(page).toHaveURL(/#\/turn\//); await page.goBack(); await expect(page).toHaveURL(/#\/$/); await expect(page.locator('.day')).toBeVisible();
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
