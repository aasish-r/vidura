// A medicine whose hour is still open: the question stands on top of the day until it is answered, and where nothing can ring that is said at once. The phone is played.
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell } from './wire.ts';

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
async function begin(page: Page) { await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await expect(page.getByText('People say things like')).toBeVisible(); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(SAID); await page.keyboard.press('Enter'); await expect(page.getByRole('button', { name: '06:00' }).first()).toBeVisible(); }
const today = async (page: Page, look: Look) => { if (look !== 'laptop') await page.getByRole('button', { name: 'Day' }).click(); await expect(page.locator('.asks')).toBeVisible(); };

// Before six in the evening the answer still offers "Only today", and after it does not. Both say when it rings.
test('the question stands on the day with its hours and "No reminder", and goes with the answer', async ({ page, look, browserName }, info) => {
  await phone(page, 'yes'); await begin(page); await today(page, look); const asks = page.locator('.asks');
  await expect(asks).toContainText(SAID); await expect(asks.getByRole('button')).toHaveText(['06:00', '18:00', 'Another time', 'No reminder']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.screenshot({ path: `pictures/${info.project.name}/OpenHour.png` });
  if (browserName === 'chromium') { await page.reload(); await expect(asks).toBeVisible(); }   // the WebKit of the tests keeps nothing over a reload
  await asks.getByRole('button', { name: '18:00' }).click(); await expect(asks).toHaveCount(0); await expect(page.locator('main')).toContainText(/at 18:00 each evening|every day at 18:00/); await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();
});
test('notifications are off: that stands under the question at once, with the way to the settings', async ({ page, look }, info) => {
  await phone(page, 'no'); await begin(page); await expect(page.getByText(OFF).first()).toBeVisible(); await today(page, look); await expect(page.locator('.asks')).toContainText(OFF);
  await page.screenshot({ path: `pictures/${info.project.name}/OpenHourOff.png` });
  await page.locator('.asks').getByRole('button', { name: 'Open settings' }).click(); expect(await page.evaluate(() => (globalThis as unknown as { asked: string[] }).asked.length)).toBe(1);
  await page.evaluate(() => { (globalThis as unknown as { leave: string }).leave = 'yes'; document.dispatchEvent(new Event('visibilitychange')); }); await expect(page.getByText(OFF)).toHaveCount(0);
});
test('a browser says so as well', async ({ page }) => { await begin(page); await expect(page.getByText(PAGE).first()).toBeVisible(); });
