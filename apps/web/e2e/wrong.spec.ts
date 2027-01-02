// "Tell us what went wrong", as a person walks it: from the tap to the explanation, in a browser with records of its own. What the browser noted while no page was open is part of it.
import type { Worker } from '@playwright/test';
import type { Look } from './playwright.config.ts';
import { expect, type Page, test as base, usualWindow } from './errors.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test.beforeEach(({ look }) => test.skip(look !== 'light', 'behaviour does not change with the look'));
const tell = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); };
const box = (page: Page) => page.locator('.went-wrong'), tap = (page: Page, name: string | RegExp) => box(page).getByRole('button', { name }).click();
/** Every request that leaves this page for anything but our own files. */
const sent = (page: Page): string[] => { const all: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET' || /\/v1\//.test(r.url())) all.push(`${r.method()} ${r.url()}`); }); return all; };

test.describe('a ring while no page looks', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the thread that shows it notes the minute and the name of the ring, locked and without a word; and whoever asks hears when it rang', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium lets a test hand over what its maker would send');
    const out = sent(page); await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await tell(page, 'drink water reminder 0 minutes'); await page.goto('/#/tasks'); await page.getByRole('main').getByRole('link', { name: /drink water/i }).first().click(); await expect(page).toHaveURL(/#\/task\//); const id = decodeURIComponent(new URL(page.url()).hash.split('/').at(-1)!);
    await page.evaluate(() => navigator.serviceWorker.ready); const thread: Worker = context.serviceWorkers()[0]; await thread.evaluate(() => { const me = self as unknown as ServiceWorkerGlobalScope; me.registration.showNotification = async () => {}; });
    const cdp = await context.newCDPSession(page), origin = new URL(page.url()).origin; let registrationId = ''; cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => { registrationId = registrations.at(-1)?.registrationId ?? registrationId; }); await cdp.send('ServiceWorker.enable'); await expect.poll(() => registrationId).not.toBe('');
    const wake = (tag: string) => cdp.send('ServiceWorker.deliverPushMessage', { origin, registrationId, data: JSON.stringify({ web_push: 8030, notification: { title: 'A reminder', lang: 'en-IN', tag } }) }); await wake(id);
    const drawer = () => page.evaluate(async () => { const db = await new Promise<IDBDatabase>((y) => { const r = indexedDB.open('vidura-page', 1); r.onsuccess = () => y(r.result); }), s = db.transaction('kept').objectStore('kept'), get = <T>(r: IDBRequest<T>) => new Promise<T>((y) => { r.onsuccess = () => y(r.result); }); const names = (await get(s.getAllKeys())).map(String).filter((n) => n.startsWith('rang:')), rows = await Promise.all(names.map((n) => get(db.transaction('kept').objectStore('kept').get(n)))); db.close(); return rows.map((r: { data: ArrayBuffer }) => new TextDecoder().decode(r.data)); });
    await expect.poll(async () => (await drawer()).length).toBe(1); expect((await drawer())[0], 'locked').not.toContain('rang');
    await page.goto('/#/you'); await tap(page, 'Tell us what went wrong'); await tap(page, 'A reminder did not come, or came late'); await tap(page, /drink water/i); await expect(box(page).locator('.voice')).toHaveText(/^It (rang here at \d|was due at .* and rang here at)/); await expect(box(page)).toContainText('Whether it made a sound');
    expect(out.filter((x) => !/\/v1\/(?:count)/.test(x)), 'nothing left this browser for it').toEqual([]);
  });
});
test('something they said: what became of it, and the tap leads there; nothing to choose from is said too', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await tell(page, 'Call the plumber tomorrow'); await tap(page, 'Tell us what went wrong'); await expect(box(page).getByRole('heading', { name: 'What went wrong?' })).toBeVisible(); await expect(box(page)).toContainText('Nothing leaves it for this.');
  await tap(page, 'Something I told you is not where I expect it'); await tap(page, /^Call the plumber tomorrow/); await expect(box(page).locator('.voice')).toHaveText(/^It became “Call the plumber”/i); await tap(page, 'Open it'); await expect(page).toHaveURL(/#\/task\//);
  await page.goto('/#/you'); await tap(page, 'Tell us what went wrong'); await tap(page, 'Something is missing on another device'); await expect(box(page).locator('.voice')).toHaveText(/^What is here stays on this device/); await expect(box(page).getByRole('button', { name: 'Sign in' })).toBeVisible(); await expect(box(page).getByRole('button', { name: /makers|people who make/ }), 'without an account there is no way to them').toHaveCount(0);
  await tap(page, 'Something else'); await expect(box(page).getByRole('heading', { name: 'What went wrong?' })).toBeVisible(); await tap(page, 'Close'); await expect(box(page).getByRole('button', { name: 'Tell us what went wrong' })).toBeVisible();
});
test('said in the bar by its own name it stands open under the answer, and on the page with people to call it stands nowhere', async ({ page }) => {
  await page.goto('/?demo'); await tell(page, 'Tell us what went wrong'); await expect(box(page).getByRole('heading', { name: 'What went wrong?' })).toBeVisible(); await tap(page, 'A reminder did not come, or came late'); await expect(box(page).getByRole('heading', { name: 'Which one?' })).toBeVisible(); expect(await box(page).getByRole('listitem').count()).toBeGreaterThan(1);
  await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('I want to end my life'); await page.keyboard.press('Enter'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(box(page)).toHaveCount(0);
});
