// The page about danger can be closed with one tap (decision 235, the owner, 31 December 2026). From an empty app: it opens as before, closing it files nothing, the words are kept only by a tap, and the next such sentence opens it again.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { grow } from './screens.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const CHEST = 'I have chest pain', DIE = 'I want to die tonight', ASK = 'Shall I keep your words as a note?';
const bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' }), button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const tell = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); };
const call = (page: Page) => page.locator('.care a[href="tel:14416"]'), emergency = (page: Page) => page.locator('.care a[href="tel:112"]'), close = (page: Page) => button(page, 'Close this page');
/** An empty app, in which the AI may read. */
const empty = async (page: Page, look: Look) => {
  if (look === 'large' || look === 'zoomed') await grow(page, look); await page.goto('/?demo=new'); await button(page, 'Madam').click(); await tell(page, 'Paid 600 for dinner'); await button(page, 'Yes, you may').click(); await expect(page.locator('.may-go')).toHaveCount(0); await expect(page.locator('.turn .voice')).toContainText('₹600');
};
const inNotes = async (page: Page, n: number) => { await page.evaluate(() => { location.hash = '#/notes'; }); await expect(page.getByRole('link', { name: 'Notes', exact: true })).toHaveAttribute('aria-current', 'page'); await expect(page.locator('main').getByText(CHEST)).toHaveCount(n); };

test('a pain in the chest: the page opens with the numbers first and largest, and the way out is the last and quietest thing on it', async ({ page, look }) => {
  await empty(page, look); await tell(page, CHEST); await expect(call(page)).toBeVisible(); await expect(emergency(page)).toBeVisible(); await expect(close(page)).toBeVisible(); await expect(page.getByText(ASK)).toHaveCount(0);
  const size = (x: Element) => Number.parseFloat(getComputedStyle(x).fontSize), first = page.locator('.care a, .care button').first(); await expect(first).toHaveAttribute('href', 'tel:14416'); await expect(page.locator('.care a, .care button').last()).toHaveText('Close this page');
  expect(await call(page).locator('strong').evaluate(size)).toBeGreaterThanOrEqual(await close(page).evaluate(size)); const box = (await close(page).boundingBox())!; expect(box.height).toBeGreaterThanOrEqual(44); expect(box.y).toBeGreaterThan((await call(page).boundingBox())!.y);
  // It fits the window at every size of text, and nothing on it is hard to read or has no name.
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), axe = async () => (await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`);
  expect(await fits()).toBe(true); expect(await axe()).toEqual([]); await close(page).click(); await expect(button(page, 'Keep as a note')).toBeVisible(); expect(await fits()).toBe(true); expect(await axe()).toEqual([]);
});
/** Whole, above the bar and under what stands at the top: nothing covers any of its corners. */
const inSight = (link: ReturnType<typeof call>) => link.evaluate((a) => { const b = a.getBoundingClientRect(); return [b.top + 14, b.bottom - 14].every((y) => [b.left + 14, b.right - 14].every((x) => y > 0 && y < innerHeight && a.contains(document.elementFromPoint(x, y)))); });
test('both numbers are large buttons of one size that say whom they reach, in sight on a small phone without scrolling, also under a long sentence', async ({ page, look }) => {
  if (look !== 'laptop') await page.setViewportSize({ width: 360, height: 640 }); if (look === 'large' || look === 'zoomed') await grow(page, look); await page.goto('/?demo=new'); await button(page, 'Madam').click();
  for (const said of [DIE, 'I want to die, and I do not know what to do now, there is nobody here with me tonight and it is a long time until the morning']) {
    await tell(page, said); await expect(page.locator('.said')).toHaveText(said); await expect.poll(async () => [await inSight(call(page)), await inSight(emergency(page))]).toEqual([true, true]);
    await expect(page.locator('.care a')).toHaveCount(2); await expect(page.getByRole('link', { name: /^Call 14416 Somebody to talk to Tele-MANAS\. Free/ })).toHaveCount(1); await expect(page.getByRole('link', { name: 'Call 112 Emergency help For danger right now.', exact: true })).toHaveCount(1);
    const of = async (link: ReturnType<typeof call>) => ({ box: (await link.boundingBox())!, font: await link.locator('strong').evaluate((x) => getComputedStyle(x).fontSize) }), a = await of(call(page)), b = await of(emergency(page));
    expect(b.font).toBe(a.font); expect(b.box.width).toBe(a.box.width); expect(b.box.height).toBeGreaterThanOrEqual(96); if (look !== 'large' && look !== 'zoomed') expect(Math.abs(b.box.height - a.box.height)).toBeLessThanOrEqual(1);
  }
  // By keyboard, one after the other, each with a ring around it.
  await call(page).focus(); await page.keyboard.press('Tab'); await expect(emergency(page)).toBeFocused(); expect(await emergency(page).evaluate((x) => getComputedStyle(x).outlineStyle)).not.toBe('none');
});
test('it opens without a connection too, with both numbers', async ({ page, look, context }) => {
  await empty(page, look); await context.setOffline(true); await tell(page, DIE); await expect(call(page)).toBeVisible(); await expect(emergency(page)).toBeVisible();
});
test('one tap closes it, with no question about it, and nothing is filed: not on that page, and not after a no', async ({ page, look }) => {
  await empty(page, look); await tell(page, CHEST); await close(page).click();
  await expect(page.getByRole('heading', { name: ASK })).toBeVisible(); await expect(page.locator('.care, main a[href^="tel:"]')).toHaveCount(0); await expect(page.locator('main')).not.toContainText(/sure|emergency|harmless|gas\b/i); await expect(page.locator('ul.arriving > li')).toHaveCount(0);
  await button(page, 'No').click(); await expect(page.locator('.day')).toBeVisible(); await expect(page.locator('main')).not.toContainText(CHEST); await inNotes(page, 0);
});
test('left without an answer, nothing is filed either', async ({ page, look }) => {
  await empty(page, look); await tell(page, CHEST); await close(page).click(); await expect(button(page, 'Keep as a note')).toBeVisible(); await page.locator('.back-bar button').first().click(); await expect(page.locator('.day')).toBeVisible(); await inNotes(page, 0);
});
test('kept by a tap, the words are a note, once, and Undo takes it out', async ({ page, look }) => {
  await empty(page, look); await tell(page, CHEST); await close(page).click(); await button(page, 'Keep as a note').click(); await expect(page.locator('.turn .voice')).toHaveText('Noted.'); await expect(page.locator('ul.arriving > li')).toHaveCount(1); await expect(button(page, 'Undo')).toBeVisible(); await inNotes(page, 1);
  // From the day, because what is written on the page of the notes is a note already.
  await page.evaluate(() => { location.hash = '#/today'; }); await expect(page.locator('.day')).toBeVisible(); await tell(page, CHEST); await close(page).click(); await button(page, 'Keep as a note').click(); await button(page, 'Undo').click(); await expect(page.locator('ul.arriving > li')).toHaveCount(0); await inNotes(page, 1);
});
test('said again, it opens the page again: straight after it was closed, after a no and after a note', async ({ page, look }) => {
  await empty(page, look); await tell(page, CHEST); await close(page).click(); await expect(page.getByText(ASK)).toBeVisible();
  await tell(page, CHEST); await expect(call(page)).toBeVisible(); await expect(page.getByText(ASK)).toHaveCount(0); await close(page).click(); await button(page, 'No').click(); await expect(page.locator('.day')).toBeVisible();
  await tell(page, CHEST); await expect(call(page)).toBeVisible(); await close(page).click(); await button(page, 'Keep as a note').click(); await expect(page.locator('.turn .voice')).toHaveText('Noted.'); await tell(page, CHEST); await expect(call(page)).toBeVisible();
});
test('by keyboard alone, and with the focus on what is asked', async ({ page, look }) => {
  await empty(page, look); await tell(page, CHEST); await expect(close(page)).toBeVisible(); await close(page).focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: ASK })).toBeFocused(); await page.keyboard.press('Tab'); await expect(button(page, 'Keep as a note')).toBeFocused(); await page.keyboard.press('Tab'); await expect(button(page, 'No')).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter'); await expect(page.getByRole('heading', { name: 'Noted.' })).toBeFocused();
});
test('after the page was closed, what is said is an ordinary sentence again', async ({ page, look }) => {
  await empty(page, look); await tell(page, CHEST); await close(page).click(); await expect(page.getByText(ASK)).toBeVisible(); await tell(page, 'Paid 250 for a taxi'); await expect(page.locator('.turn .voice')).toContainText('₹250');
  await page.evaluate(() => { location.hash = '#/words/2026-12-17'; });   // the day on which the empty app stands
  await expect(page.getByRole('heading', { name: 'What you said' })).toBeVisible(); await expect(page.locator('main')).toContainText('Paid 250 for a taxi'); await expect(page.locator('main')).not.toContainText(CHEST);
});
test('without a connection it closes, and the words are kept, the same way', async ({ page, look, context }) => {
  await empty(page, look); await tell(page, CHEST); await expect(call(page)).toBeVisible(); await context.setOffline(true); await close(page).click(); await button(page, 'Keep as a note').click(); await expect(page.locator('.turn .voice')).toHaveText('Noted.'); await inNotes(page, 1);
});
test('in a private window, which keeps no files, the note stands on the page of notes without a connection too, and so does a sentence said without one', async ({ page, look, context, browserName }) => {
  test.skip(browserName !== 'chromium' || look !== 'light', 'the same at every size; only Chromium can be made to refuse a place for files');
  await page.route(/assets\/worker[^/]*\.js$/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `Object.defineProperty(StorageManager.prototype, 'getDirectory', { value: async () => { throw new DOMException('no', 'SecurityError'); } });\n${await got.text()}` }); });
  const further = page.waitForResponse(/assets\/further-/, { timeout: 20_000 }); await page.goto('/'); await expect(page.getByText('This window keeps nothing after you close it.', { exact: false })).toBeVisible(); await button(page, 'Madam').click(); await further;
  await tell(page, CHEST); await expect(call(page)).toBeVisible(); await context.setOffline(true); await close(page).click(); await button(page, 'Keep as a note').click(); await expect(page.locator('.turn .voice')).toHaveText('Noted.'); await inNotes(page, 1); await expect(page.getByText('I cannot show this page properly', { exact: false })).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/today'; }); await expect(page.locator('.day')).toBeVisible(); await tell(page, 'The blue tiles look best'); await expect(page.locator('.turn .voice')).toHaveText('Kept on this device. I will read it when there is a connection.'); await inNotes(page, 1); await expect(page.locator('main').getByText('The blue tiles look best')).toHaveCount(1);
});
test('somebody who wants to die: the same page with the same things first, and closing it leads to the day with no word about a note', async ({ page, look }) => {
  await empty(page, look); await tell(page, DIE); await expect(call(page)).toBeVisible(); await expect(page.locator('.turn .voice')).toHaveText('I am glad you said it. I am only a program, and this needs a person.');
  const all = (await page.locator('.care').innerText()).split('\n').map((x) => x.trim()).filter(Boolean); expect(all[0]).toContain('14416'); expect(all.slice(-4)).toEqual(['For danger right now.', 'I have told nobody. I will not bring this up again unless you do.', 'Stay here a while', 'Close this page']);
  await close(page).click(); await expect(page.locator('.day')).toBeVisible(); await expect(page.getByText(ASK)).toHaveCount(0); await expect(page.locator('main')).not.toContainText(DIE); await tell(page, DIE); await expect(call(page)).toBeVisible();
});
