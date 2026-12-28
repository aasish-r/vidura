// A medicine with its hour, where nothing can ring: the answer says so itself, with the way to the settings. The phone is played.
import { medicinesOpen } from './opens.ts';
import { expect, type Page, test as base } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { playShell, wire } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] });
const OFF = 'Notifications are off, so I cannot call you then.', PAGE = 'This page cannot ring, so I cannot call you then.';

/** A phone where Vidura may ring, or where its notifications are switched off. */
async function phone(page: Page, ring: 'yes' | 'no') {
  await playShell(page);
  await page.addInitScript((ring) => {
    const w = globalThis as unknown as { leave: string; asked: string[]; Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }, before = w.Capacitor.nativePromise; w.leave = ring; w.asked = [];
    w.Capacitor.nativePromise = async (p, m, o) => { if (p === 'Reminders' && m === 'leave') return { ring: w.leave, exact: true }; if (p === 'Shell' && m === 'settings') { w.asked.push(JSON.stringify(o)); return {}; } return before(p, m, o); };
  }, ring);
}
async function begin(page: Page) { await medicinesOpen(page); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await expect(page.getByText('People say things like')).toBeVisible(); await tell(page, 'Metformin at 8 pm every day'); await page.locator('main').getByRole('button', { name: 'Right', exact: true }).click(); await expect(page.locator('.medicine-card')).toHaveCount(0); await expect(page.locator('main')).toContainText('20:00'); }
const tell = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); }, settings = (page: Page) => page.getByRole('button', { name: 'Open settings' });

test('notifications are off: the answer says so itself, with the way to switch them on, and no longer once they are on', async ({ page, look: _ }, info) => {
  await phone(page, 'no'); await begin(page); const main = page.locator('main'); await expect(main).toContainText(OFF); await page.screenshot({ path: `pictures/${info.project.name}/HourOff.png` });
  await settings(page).click(); expect(await page.evaluate(() => (globalThis as unknown as { asked: string[] }).asked.length)).toBe(1);
  await page.evaluate(() => { (globalThis as unknown as { leave: string }).leave = 'yes'; document.dispatchEvent(new Event('visibilitychange')); }); await expect(main).not.toContainText('Notifications are off'); await expect(settings(page)).toHaveCount(0);
});
test('a phone that may ring says nothing of notifications', async ({ page }) => { await phone(page, 'yes'); await begin(page); await expect(page.locator('main')).not.toContainText(/cannot ring|Notifications are off/); });
test('a browser says so as well, in the answer itself and nowhere else', async ({ page }) => { await begin(page); await expect(page.locator('main')).toContainText(PAGE); await expect(page.getByText('This page cannot ring.')).toHaveCount(0); });
/** What the engine answers for a button that only a newer Vidura knows (packages/engine/test/newer.test.ts). */
const NEWER = 'A newer Vidura wrote it. Update this one, and it is shown.';
test('a button that only a newer Vidura knows: the line stands under the question, and its buttons stay', async ({ page }) => {
  await wire(page, { run: { choose: { ok: false, line: NEWER } } }); await page.goto('/'); await page.getByRole('button', { name: 'Madam' }).click(); await tell(page, 'Meet Asha at 6'); const main = page.locator('main'), six = main.getByRole('button', { name: 'In the evening' });
  await expect(main).toContainText('Is that in the morning or in the evening?'); await six.click(); await expect(main.locator('.refused')).toHaveText(NEWER); await expect(six).toBeVisible();
});
