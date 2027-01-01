// What comes when the browser's maker wakes the thread that keeps our files: it is shown, whatever it is, and a tap leads into the app and nowhere else.
import type { Page, Worker } from '@playwright/test';
import { expect, test as base, usualWindow } from './errors.ts';

const test = base.extend(usualWindow); test.use({ serviceWorkers: 'allow' });
test.beforeEach(({ browserName }, info) => { test.skip(!info.project.name.endsWith('light') || browserName !== 'chromium', 'only Chromium lets a test hand over what its maker would send'); });
interface Shown { title: string; tag: string; to?: string; body?: string; again?: boolean }
/** A browser without a screen shows no notifications at all. So the last step is played: what the thread asks to be shown is written down in it. */
const drawn = (w: Worker) => w.evaluate(() => { const me = self as unknown as ServiceWorkerGlobalScope & { shown: Shown[] }; me.shown = []; const on = new Map<string, unknown>(); me.registration.getNotifications = async (q) => (q?.tag && on.has(q.tag) ? [{ tag: q.tag, data: on.get(q.tag) } as Notification] : []); me.registration.showNotification = async (title, o) => { on.set(o?.tag ?? '', o?.data); me.shown.push({ title, tag: o?.tag ?? '', to: (o?.data as { navigate?: string } | undefined)?.navigate, ...(o?.body ? { body: o.body } : {}), ...((o as { renotify?: boolean } | undefined)?.renotify ? { again: true } : {}) }); }; });
const shown = (w: Worker) => w.evaluate(() => (self as unknown as { shown: Shown[] }).shown);
const tap = (w: Worker, tag: string) => w.evaluate((t) => { const me = self as unknown as ServiceWorkerGlobalScope & { shown: Shown[] }, n = me.shown.find((x) => x.tag === t)!; me.dispatchEvent(Object.assign(new ExtendableEvent('notificationclick'), { notification: { data: { navigate: n.to }, close() { me.shown = me.shown.filter((x) => x !== n); } } })); }, tag);
test('a ring is shown as it was written, one that cannot be read is shown too, and a tap opens what it is about', async ({ page, context }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }); await bar.fill('Buy a ladder by Friday'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); await page.goto('/#/tasks'); await page.getByRole('main').getByRole('link', { name: /Buy a ladder/ }).first().click(); await page.locator('.tags .add').click(); await page.locator('.could-tag').getByRole('button', { name: 'Work', exact: true }).click(); await page.evaluate(() => navigator.serviceWorker.ready); const thread = context.serviceWorkers()[0]; await drawn(thread);
  const cdp = await context.newCDPSession(page), origin = new URL(page.url()).origin; let registrationId = ''; cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => { registrationId = registrations.at(-1)?.registrationId ?? registrationId; }); await cdp.send('ServiceWorker.enable'); await expect.poll(() => registrationId).not.toBe('');
  const wake = (data: string) => cdp.send('ServiceWorker.deliverPushMessage', { origin, registrationId, data }), ring = (navigate: string, tag: string) => JSON.stringify({ web_push: 8030, notification: { title: 'A reminder, 18:00', lang: 'en-IN', navigate, tag } }), go = encodeURIComponent(JSON.stringify({ to: 'tasks', filter: 'tag:work' }));
  await wake(ring(`${origin}/#ring=${go}`, 'one')); await expect.poll(() => shown(thread)).toEqual([{ title: 'A reminder, 18:00', tag: 'one', to: `${origin}/#ring=${go}`, again: true }]); await wake('no JSON at all'); await expect.poll(async () => (await shown(thread)).map((n) => n.title).sort()).toEqual(['A reminder, 18:00', 'Vidura']);
  await wake(ring('https://elsewhere.example/', 'two')); await expect.poll(async () => (await shown(thread)).length).toBe(3);
  await tap(thread, 'two'); await page.waitForTimeout(300); expect(new URL(page.url()).origin).toBe(origin); expect(context.pages().length).toBe(1); await tap(thread, 'one'); await expect(page).toHaveURL(/#\/tasks\/tag%3Awork/); await expect(page.getByText('Buy a ladder', { exact: true })).toBeVisible(); expect((await shown(thread)).map((n) => n.title)).toEqual(['Vidura']);
  // Where no window is open, one is: at the place that the ring names, or at the app itself when it names any other address.
  await wake(ring('https://elsewhere.example/', 'three')); await wake(ring(`${origin}/#ring=${go}`, 'four')); await expect.poll(async () => (await shown(thread)).length).toBe(3);
  await thread.evaluate(() => { const me = self as unknown as ServiceWorkerGlobalScope & { went: string[] }; me.went = []; me.clients.matchAll = async () => []; me.clients.openWindow = async (to) => { me.went.push(String(to)); return null; }; });
  await tap(thread, 'three'); await tap(thread, 'four'); await expect.poll(() => thread.evaluate(() => (self as unknown as { went: string[] }).went)).toEqual([`${origin}/`, `${origin}/#ring=${go}`]);
  // And when no window was open, the address itself says it, and is made plain again.
  const other = await context.newPage(); await page.close(); await other.goto(`/#ring=${go}`); await expect(other).toHaveURL(/#\/tasks\/tag%3Awork/); await expect(other.getByText('Buy a ladder', { exact: true })).toBeVisible();
});
/** The page, the thread that is woken, and the way to wake it as its maker would. */
async function woken(page: Page) {
  await page.goto('/'); await page.getByRole('button', { name: 'Madam', exact: true }).click(); await page.evaluate(() => navigator.serviceWorker.ready); const context = page.context(), thread = context.serviceWorkers()[0], cdp = await context.newCDPSession(page), origin = new URL(page.url()).origin; let registrationId = '';
  cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => { registrationId = registrations.at(-1)?.registrationId ?? registrationId; }); await cdp.send('ServiceWorker.enable'); await expect.poll(() => registrationId).not.toBe('');
  return { thread, wake: (data: string) => cdp.send('ServiceWorker.deliverPushMessage', { origin, registrationId, data }) };
}
test('the second ring of a tablet is heard although it takes the place of the first, and one that comes long after its hour says that it is late', async ({ page }) => {
  const { thread, wake } = await woken(page), words = 'This comes late. Look here first whether you have taken it.', ring = (after: number, until: number) => JSON.stringify({ web_push: 8030, notification: { title: 'Tablet, 08:00', lang: 'en-IN', tag: 'dose', data: { until, late: { after, words } } } }); await drawn(thread);
  await wake(ring(Date.now() + 60_000, 1)); await expect.poll(() => shown(thread)).toEqual([{ title: 'Tablet, 08:00', tag: 'dose', again: true }]); await wake(ring(Date.now() - 1000, 2)); await expect.poll(async () => (await shown(thread))[1]).toEqual({ title: 'Tablet, 08:00', tag: 'dose', again: true, body: words });
  // The same ring once more: the open page has rung by itself meanwhile. It stands there, and makes no second sound.
  await wake(ring(Date.now() + 60_000, 2)); await expect.poll(async () => (await shown(thread))[2]).toEqual({ title: 'Tablet, 08:00', tag: 'dose' });
});
/** What the page plays, counted where it hands a sound to the browser: nobody hears a browser without a screen. */
const hears = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { on: Set<object>; begun: number }, n = AudioBufferSourceNode.prototype, start = n.start, close = AudioContext.prototype.close, of = new Map<object, object>(); w.on = new Set(); w.begun = 0;
  n.start = function (this: AudioBufferSourceNode, ...a) { w.begun++; w.on.add(this); of.set(this.context, this); this.addEventListener('ended', () => w.on.delete(this)); return start.apply(this, a as []); }; AudioContext.prototype.close = function (this: AudioContext) { const s = of.get(this); if (s) w.on.delete(s); return close.call(this); };
});
const tone = (page: Page) => page.evaluate(() => { const w = window as unknown as { on: Set<object>; begun: number }; return [w.on.size, w.begun]; });
const noted = (until: number, tag: string, more: object = {}) => JSON.stringify({ web_push: 8030, notification: { title: 'A reminder, 18:00', lang: 'en-IN', tag, data: { until, ...more } } });
/** The last step is played, as above, and what is asked of the browser about staying is written down. */
const stays = (w: Worker) => w.evaluate(() => { const me = self as unknown as ServiceWorkerGlobalScope & { stay: Record<string, boolean> }; me.stay = {}; const was = me.registration.showNotification; me.registration.showNotification = async (t, o) => { me.stay[o?.tag ?? ''] = o?.requireInteraction === true; await was.call(me.registration, t, o); }; });
const gone = (w: Worker, tag: string, how: 'notificationclose' | 'notificationclick') => w.evaluate(([t, h]) => { const me = self as unknown as ServiceWorkerGlobalScope; me.clients.openWindow = async () => null; me.dispatchEvent(Object.assign(new ExtendableEvent(h), { notification: { tag: t, data: {}, close() {} } })); }, [tag, how] as const);
test('an open page plays the gentle tone beside the notice, two are one sound, and it is quiet once one is swiped away or pressed', async ({ page }) => {
  await hears(page); const { thread, wake } = await woken(page); await drawn(thread); await stays(thread);
  for (const how of ['notificationclose', 'notificationclick'] as const) { const was = (await tone(page))[1]; await wake(noted(1, `a-${how}`)); await wake(noted(1, `b-${how}`)); await expect.poll(() => tone(page)).toEqual([1, was + 1]); await expect.poll(async () => (await shown(thread)).filter((n) => n.tag.endsWith(how)).length).toBe(2); expect((await tone(page))[0]).toBe(1); await gone(thread, `a-${how}`, how); await expect.poll(() => tone(page)).toEqual([0, was + 1]); }
  // What is no reminder: no tone, and the browser may let it go by itself.
  const begun = (await tone(page))[1]; await wake(noted(1, 'last', { quiet: true })); await expect.poll(async () => (await shown(thread)).at(-1)?.tag).toBe('last'); await page.waitForTimeout(700); expect(await tone(page)).toEqual([0, begun]);
  expect(await thread.evaluate(() => (self as unknown as { stay: object }).stay)).toMatchObject({ 'a-notificationclose': true, last: false });
});
test('a page that nobody has touched plays nothing, now or later, and the notice stands there', async ({ page }) => {
  const { thread, wake } = await woken(page); await drawn(thread); await hears(page); await page.reload(); await page.evaluate(() => navigator.serviceWorker.ready); await page.evaluate(() => { Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' }); AudioContext.prototype.resume = () => new Promise(() => {}); });
  await wake(noted(1, 'early')); await expect.poll(async () => (await shown(thread)).map((n) => n.tag)).toEqual(['early']); await page.waitForTimeout(1200); expect(await tone(page)).toEqual([0, 0]);
});
test('a reminder has "Done" and "In 1 hour" in Chrome, also with no page open: the press is kept, a page opens and files it, and a tablet has neither', async ({ page }) => {
  const { thread, wake } = await woken(page), origin = new URL(page.url()).origin;
  const bar = page.getByRole('textbox', { name: 'Tell Vidura, or ask' }); await bar.fill('Buy a ladder by Friday'); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice')).toBeVisible(); await page.goto('/#/tasks'); await page.getByRole('main').getByRole('link', { name: /Buy a ladder/ }).first().click(); await expect(page.locator('main .title h1')).toHaveText(/ladder/); const task = decodeURIComponent(page.url().split('/').at(-1)!);
  // It is given an hour that has just gone by, as if it had rung there a moment ago.
  const there = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(0, 16), [day, clock] = there(Date.now() - 60_000).split('T'), main = page.getByRole('main');
  await main.getByRole('button', { name: 'Move', exact: true }).click(); await main.getByLabel('Day').fill(day); await main.getByLabel('Time').fill(clock); await main.getByRole('button', { name: 'Move it' }).click(); await expect(main.getByText(clock, { exact: false }).first()).toBeVisible();
  await thread.evaluate(() => { const me = self as unknown as ServiceWorkerGlobalScope & { all: { title: string; tag: string; actions: string[]; data: unknown }[] }; me.all = []; me.registration.getNotifications = async () => []; me.registration.showNotification = async (title, o) => { me.all.push({ title, tag: o?.tag ?? '', actions: ((o as { actions?: { title: string }[] }).actions ?? []).map((a) => a.title), data: o?.data }); }; });
  const ring = (tag: string, data: object) => JSON.stringify({ web_push: 8030, notification: { title: 'A reminder', lang: 'en-IN', tag, navigate: `${origin}/#ring=${encodeURIComponent(JSON.stringify({ to: 'task', id: task }))}`, data } }), shownNow = () => thread.evaluate(() => (self as unknown as { all: { tag: string; actions: string[] }[] }).all.map((n) => [n.tag, n.actions]));
  await wake(ring(task, { until: Date.now() + 9e6, entry: `${task}/${day}T${clock}`, buttons: [{ key: 'done', label: 'Done' }, { key: 'hour', label: 'In 1 hour' }] })); await wake(ring('dose@x', { until: Date.now() + 9e6 })); await expect.poll(async () => (await shownNow()).sort()).toEqual([[task, ['Done', 'In 1 hour']], ['dose@x', []]].sort());
  // The page is closed, and only then the button is pressed.
  const context = page.context(); await page.close(); const at = Date.now(), press = (action: string) => thread.evaluate(async ([a, tag]) => { const me = self as unknown as ServiceWorkerGlobalScope & { all: { tag: string; data: unknown }[]; went: string[] }, n = me.all.find((x) => x.tag === tag)!; me.went = []; me.clients.matchAll = async () => []; me.clients.openWindow = async (to) => { me.went.push(String(to)); return null; }; me.dispatchEvent(Object.assign(new ExtendableEvent('notificationclick'), { action: a, notification: { tag: n.tag, data: n.data, close() {} } })); }, [action, task] as const);
  await press('hour'); await expect.poll(() => thread.evaluate(() => (self as unknown as { went: string[] }).went.length)).toBe(1);
  const next = await context.newPage(); await next.goto(`/#ring=${encodeURIComponent(JSON.stringify({ to: 'task', id: task }))}`); const due = (n: number) => there(at + 3_600_000 + n * 60_000).slice(11); await expect(next.locator('main .facts')).toContainText(new RegExp(`${due(0)}|${due(1)}`));
  // It was filed once: opened again, it stands where it stood.
  const text = (await next.locator('main .facts').textContent())!; await next.reload(); await expect(next.locator('main .facts')).toHaveText(text);
});
