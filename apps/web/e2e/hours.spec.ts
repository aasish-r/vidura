// A medicine whose hour is still open: the question stands on top of the day until it is answered, and where nothing can ring that is said at once. The phone is played.
import { medicinesOpen } from './opens.ts';
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell, wire } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const SAID = 'Remind me to take my tablet at 6', OFF = 'Notifications are off, so nothing can ring.', PAGE = 'A page in a browser cannot ring.';

/** A phone where Vidura may ring, or where its notifications are switched off. */
async function phone(page: Page, ring: 'yes' | 'no') {
  await playShell(page);
  await page.addInitScript((ring) => {
    const w = globalThis as unknown as { leave: string; asked: string[]; Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }, before = w.Capacitor.nativePromise; w.leave = ring; w.asked = [];
    w.Capacitor.nativePromise = async (p, m, o) => { if (p === 'Reminders' && m === 'leave') return { ring: w.leave, exact: true }; if (p === 'Shell' && m === 'settings') { w.asked.push(JSON.stringify(o)); return {}; } return before(p, m, o); };
  }, ring);
}
async function begin(page: Page) { await medicinesOpen(page); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await expect(page.getByText('People say things like')).toBeVisible(); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(SAID); await page.keyboard.press('Enter'); await expect(page.getByRole('button', { name: '06:00' }).first()).toBeVisible(); }
const today = async (page: Page, look: Look) => { if (look !== 'laptop') await page.getByRole('button', { name: 'Day' }).click(); await expect(page.locator('.asks')).toBeVisible(); };

// Before six in the evening the answer still offers "Only today", and after it does not. Both say when it rings.
test('the question stands on the day with its hours and "No reminder", and goes with the answer', async ({ page, look, browserName }, info) => {
  await phone(page, 'yes'); await begin(page); await today(page, look); const asks = page.locator('.asks');
  await expect(asks).toContainText(SAID); await expect(asks.getByRole('button')).toHaveText(['06:00', '18:00', 'Another time', 'No reminder']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.screenshot({ path: `pictures/${info.project.name}/OpenHour.png` });
  if (browserName === 'chromium') { await page.reload(); await expect(asks).toBeVisible(); }   // the WebKit of the tests keeps nothing over a reload
  await asks.getByRole('button', { name: '18:00' }).click(); await expect(asks).toHaveCount(0); await expect(page.locator('main')).toContainText(/at 18:00 each evening|every day at 18:00/); await expect(page.locator('main')).not.toContainText('cannot'); await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();
});
test('notifications are off: that stands under the question at once, with the way to the settings', async ({ page, look }, info) => {
  await phone(page, 'no'); await begin(page); await expect(page.getByText(OFF).first()).toBeVisible(); await today(page, look); await expect(page.locator('.asks')).toContainText(OFF);
  await page.screenshot({ path: `pictures/${info.project.name}/OpenHourOff.png` });
  await page.locator('.asks').getByRole('button', { name: 'Open settings' }).click(); expect(await page.evaluate(() => (globalThis as unknown as { asked: string[] }).asked.length)).toBe(1);
  await page.evaluate(() => { (globalThis as unknown as { leave: string }).leave = 'yes'; document.dispatchEvent(new Event('visibilitychange')); }); await expect(page.getByText(OFF)).toHaveCount(0);
});
// On a wide page the day stands beside the answer and asks the same, so the tap is made in the answer.
test('notifications are off: the answer says so itself, with the way to switch them on, and no longer once they are on', async ({ page, look }) => {
  await phone(page, 'no'); await begin(page); await page.locator('main').getByRole('button', { name: '18:00' }).click(); const voice = page.locator('main'); await expect(voice).toContainText('Notifications are off, so I cannot call you then.'); await expect(voice).not.toContainText('I will ask'); void look;
  await page.getByRole('button', { name: 'Open settings' }).click(); expect(await page.evaluate(() => (globalThis as unknown as { asked: string[] }).asked.length)).toBe(1);
  await page.evaluate(() => { (globalThis as unknown as { leave: string }).leave = 'yes'; document.dispatchEvent(new Event('visibilitychange')); }); await expect(voice).not.toContainText('Notifications are off'); await expect(page.getByRole('button', { name: 'Open settings' })).toHaveCount(0);
});
test('a browser says so as well, under the question, and then in the answer itself and nowhere else', async ({ page }) => {
  await begin(page); await expect(page.getByText(PAGE).first()).toBeVisible(); await expect(page.locator('main')).not.toContainText('remind you'); await page.locator('main').getByRole('button', { name: '18:00' }).click(); await expect(page.locator('main')).toContainText('This page cannot ring, so I cannot call you then.'); await expect(page.getByText(PAGE)).toHaveCount(0); await expect(page.locator('main')).not.toContainText('I will ask');
});
/** What the engine answers for a button that only a newer Vidura knows (packages/engine/test/newer.test.ts). */
const NEWER = 'A newer Vidura wrote it. Update this one, and it is shown.';
test('a button that only a newer Vidura knows: the line stands under the question, in the answer and on the day', async ({ page, look }) => {
  await wire(page, { run: { choose: { ok: false, line: NEWER } } }); await begin(page); const six = '18:00', main = page.locator('main');
  await main.getByRole('button', { name: six }).click(); await expect(main.locator('.refused')).toHaveText(NEWER); await expect(main.getByRole('button', { name: six })).toBeVisible();
  await today(page, look); const asks = page.locator('.asks'); await asks.getByRole('button', { name: six }).click(); await expect(asks.locator('.refused')).toHaveText(NEWER); await expect(asks.getByRole('button', { name: six })).toBeVisible();
});
for (const where of ['under the answer', 'on the day'] as const) test(`"Another time" takes the day and the hour in one step ${where}, today chosen, and an hour that is over is said there`, async ({ page, look }, info) => {
  await phone(page, 'yes'); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('Remind me to call Asha'); await page.keyboard.press('Enter'); await expect(page.getByRole('button', { name: 'In 10 minutes' }).first()).toBeVisible();
  if (where === 'on the day') await today(page, look); const asks = page.locator(where === 'on the day' ? '.asks' : 'main .gutter-card').first(), names = await asks.getByRole('button').allInnerTexts(); expect([...names.slice(0, 2), ...names.slice(-2)]).toEqual(['In 10 minutes', 'In 1 hour', 'Another time', 'No reminder']);
  const other = asks.getByRole('button', { name: 'Another time' }); await expect(other).toHaveAttribute('aria-expanded', 'false'); await other.click(); await expect(other).toHaveAttribute('aria-expanded', 'true');
  const day = asks.getByLabel('Day', { exact: true }), time = asks.getByLabel('Time', { exact: true }), now = await day.inputValue(); expect(now).toMatch(/^\d{4}-\d\d-\d\d$/); await expect(time).toBeFocused(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'the layout for large text comes with the next frame').toBe(true); await page.screenshot({ path: `pictures/${info.project.name}/AnotherTimeLarge${where === 'on the day' ? 'Day' : ''}.png` }); await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  await page.screenshot({ path: `pictures/${info.project.name}/AnotherTime${where === 'on the day' ? 'Day' : ''}.png` });
  await time.fill('00:00'); await asks.getByRole('button', { name: 'Set it' }).click(); await expect(asks).toContainText('00:00 has passed today.'); await expect(day).toBeVisible();
  await day.fill(new Date(Date.parse(`${now}T00:00Z`) + 2 * 864e5).toISOString().slice(0, 10)); await time.fill('07:15'); await asks.getByRole('button', { name: 'Set it' }).click(); await expect(page.locator('main')).toContainText(/I will remind you to call Asha .*at 07:15/);
});
