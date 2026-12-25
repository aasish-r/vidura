// What comes when the browser's maker wakes the thread that keeps our files: it is shown, whatever it is, and a tap leads into the app and nowhere else.
import type { Worker } from '@playwright/test';
import { expect, test as base, usualWindow } from './errors.ts';

const test = base.extend(usualWindow); test.use({ serviceWorkers: 'allow' });
test.beforeEach(({ browserName }, info) => { test.skip(!info.project.name.endsWith('light') || browserName !== 'chromium', 'only Chromium lets a test hand over what its maker would send'); });
interface Shown { title: string; tag: string; to?: string }
/** A browser without a screen shows no notifications at all. So the last step is played: what the thread asks to be shown is written down in it. */
const drawn = (w: Worker) => w.evaluate(() => { const me = self as unknown as ServiceWorkerGlobalScope & { shown: Shown[] }; me.shown = []; me.registration.showNotification = async (title, o) => { me.shown.push({ title, tag: o?.tag ?? '', to: (o?.data as { navigate?: string } | undefined)?.navigate }); }; });
const shown = (w: Worker) => w.evaluate(() => (self as unknown as { shown: Shown[] }).shown);
const tap = (w: Worker, tag: string) => w.evaluate((t) => { const me = self as unknown as ServiceWorkerGlobalScope & { shown: Shown[] }, n = me.shown.find((x) => x.tag === t)!; me.dispatchEvent(Object.assign(new ExtendableEvent('notificationclick'), { notification: { data: { navigate: n.to }, close() { me.shown = me.shown.filter((x) => x !== n); } } })); }, tag);
test('a ring is shown as it was written, one that cannot be read is shown too, and a tap opens what it is about', async ({ page, context }) => {
  await context.addInitScript(() => { try { localStorage.setItem('rings', 'try'); } catch { /* the empty page before ours */ } }); await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }); await bar.fill('Buy a ladder by Friday'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); await page.evaluate(() => navigator.serviceWorker.ready); const thread = context.serviceWorkers()[0]; await drawn(thread);
  const cdp = await context.newCDPSession(page), origin = new URL(page.url()).origin; let registrationId = ''; cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => { registrationId = registrations.at(-1)?.registrationId ?? registrationId; }); await cdp.send('ServiceWorker.enable'); await expect.poll(() => registrationId).not.toBe('');
  const wake = (data: string) => cdp.send('ServiceWorker.deliverPushMessage', { origin, registrationId, data }), ring = (navigate: string, tag: string) => JSON.stringify({ web_push: 8030, notification: { title: 'A reminder, 18:00', lang: 'en-IN', navigate, tag } }), go = encodeURIComponent(JSON.stringify({ to: 'tasks', side: 'personal' }));
  await wake(ring(`${origin}/#ring=${go}`, 'one')); await expect.poll(() => shown(thread)).toEqual([{ title: 'A reminder, 18:00', tag: 'one', to: `${origin}/#ring=${go}` }]); await wake('no JSON at all'); await expect.poll(async () => (await shown(thread)).map((n) => n.title).sort()).toEqual(['A reminder, 18:00', 'Vidura']);
  await wake(ring('https://elsewhere.example/', 'two')); await expect.poll(async () => (await shown(thread)).length).toBe(3);
  await tap(thread, 'two'); await page.waitForTimeout(300); expect(new URL(page.url()).origin).toBe(origin); expect(context.pages().length).toBe(1); await tap(thread, 'one'); await expect(page).toHaveURL(/#\/tasks\/personal/); await expect(page.getByText('Buy a ladder', { exact: true })).toBeVisible(); expect((await shown(thread)).map((n) => n.title)).toEqual(['Vidura']);
  // Where no window is open, one is: at the place that the ring names, or at the app itself when it names any other address.
  await wake(ring('https://elsewhere.example/', 'three')); await wake(ring(`${origin}/#ring=${go}`, 'four')); await expect.poll(async () => (await shown(thread)).length).toBe(3);
  await thread.evaluate(() => { const me = self as unknown as ServiceWorkerGlobalScope & { went: string[] }; me.went = []; me.clients.matchAll = async () => []; me.clients.openWindow = async (to) => { me.went.push(String(to)); return null; }; });
  await tap(thread, 'three'); await tap(thread, 'four'); await expect.poll(() => thread.evaluate(() => (self as unknown as { went: string[] }).went)).toEqual([`${origin}/`, `${origin}/#ring=${go}`]);
  // And when no window was open, the address itself says it, and is made plain again.
  const other = await context.newPage(); await page.close(); await other.goto(`/#ring=${go}`); await expect(other).toHaveURL(/#\/tasks\/personal/); await expect(other.getByText('Buy a ladder', { exact: true })).toBeVisible();
});
