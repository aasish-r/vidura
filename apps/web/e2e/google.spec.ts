// The calendar at Google in a browser, with Google played (decision 200). Each condition of the security review is a test here or in packages/phone/test/google.test.ts. The page runs under the rules of the real site.
import type { BrowserContext, Page } from '@playwright/test';
import { AT_CALENDAR, HEADERS } from '../../front/policy.ts';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';
import { wire } from './wire.ts';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test.beforeEach(({ look }) => test.skip(look !== 'light' && look !== 'large', 'behaviour does not change with the rest'));
const CLIENT = '1234-abc.apps.googleusercontent.com', TOKEN = 'a-leave-that-only-the-test-knows', SCOPE = 'https://www.googleapis.com/auth/calendar.events.owned.readonly';
const day = (n: number, hour: string) => { const d = new Date(Date.now() + n * 864e5); return `${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d)}T${hour}:00+05:30`; };
const event = (id: string, summary: string, n = 1, attendees?: object[]) => ({ id, status: 'confirmed', summary, start: { dateTime: day(n, '10:00') }, end: { dateTime: day(n, '11:00') }, ...(attendees ? { attendees } : {}) });

interface Played { events: object[]; back: (q: URLSearchParams) => Record<string, string>; status: number; keeps?: boolean }
/** Google as far as this page meets it. `there`: the address the site says Google comes back to. */
async function google(context: BrowserContext, more: Partial<Played> = {}, there: string | null = SITE, whom = 'all') {
  const p: Played = { events: [event('one', 'Dentist')], back: () => ({}), status: 200, ...more }, went = { asked: [] as URLSearchParams[], read: [] as URL[], revoked: 0, else: [] as string[] }; let gone = false;
  await context.route((u) => u.origin !== SITE, (r) => { went.else.push(r.request().url()); return r.abort(); });
  for (const [path, policy] of [['/', HEADERS['Content-Security-Policy']], ['/calendar', AT_CALENDAR]] as const) await context.route((u) => u.origin === SITE && u.pathname === path, async (r) => {
    const got = await r.fetch({ url: `${SITE}/` }), html = (await got.text()).replace('name="google-calendar" content=""', there === null ? '$&' : `name="google-calendar" content="${CLIENT}" data-at="${there}" data-for="${whom}"`); await r.fulfill({ status: 200, headers: { ...HEADERS, 'Content-Security-Policy': policy, 'content-type': 'text/html; charset=utf-8' }, body: html });
  });
  await context.route('https://accounts.google.com/**', async (r) => {
    const q = new URL(r.request().url()).searchParams; went.asked.push(q); gone = false; const back = new URLSearchParams({ access_token: TOKEN, token_type: 'Bearer', expires_in: '3599', scope: q.get('scope')!, state: q.get('state')!, ...p.back(q) });
    await r.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${q.get('redirect_uri')}#${back}`)})</script>` });
  });
  await context.route('https://www.googleapis.com/**', async (r) => {
    const cors = { 'access-control-allow-origin': SITE, 'access-control-allow-headers': 'authorization' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const ok = r.request().headers().authorization === `Bearer ${TOKEN}` && !gone; went.read.push(new URL(r.request().url())); return r.fulfill({ status: ok ? p.status : 401, headers: cors, contentType: 'application/json', body: JSON.stringify(ok && p.status === 200 ? { items: p.events } : {}) });
  });
  await context.route('https://oauth2.googleapis.com/revoke', async (r) => { if (r.request().postData()?.includes(TOKEN)) { went.revoked++; gone = !p.keeps; } await r.fulfill({ status: 200, body: '{}' }); });
  return { p, went };
}
const row = (page: Page) => page.locator('li.list-row').filter({ hasText: /^Calendar/ }), WAIT = { timeout: 20_000 };
async function open(page: Page) { await page.goto('/#/reads'); await expect(row(page)).toBeVisible({ timeout: 15_000 }); }
/** Nothing offers it, also after a moment: the row stands there before its button can come, so whoever looks at once sees no button in either case. */
async function notOffered(page: Page) { await expect(row(page)).toBeVisible(WAIT); await page.evaluate(() => new Promise((yes) => { setTimeout(yes, 1500); })); await expect(row(page).getByRole('button', { name: 'Connect' })).toHaveCount(0); }
async function connect(page: Page) { await open(page); await row(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); }
const held = (page: Page) => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, history.state]));
const speaks = (page: Page, to: string) => page.evaluate((u) => fetch(u).then(() => 'spoke', () => 'refused'), to);
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'nothing is cut off at the side').toBeLessThanOrEqual(0);

test('what comes is said first, no is as easy as yes, then the events stand on their day, and the leave is nowhere', async ({ page, context }, info) => {
  const { went } = await google(context, { events: [event('one', 'Dentist'), event('two', 'Free phones', 1, [{ self: true, responseStatus: 'needsAction' }])] }); await open(page); await row(page).getByRole('button', { name: 'Connect' }).click();
  const asks = page.locator('.google-asks'); await expect(asks).toContainText('Google has not checked Vidura yet, so its page will warn you. “Advanced”, and then the line that begins with “Go to”, lead on.'); await expect(page.locator('main')).toContainText('Here, your calendar at Google, and what you hand over.'); await expect(asks).toContainText('I change nothing there'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-google-asks.png`, fullPage: true });
  await asks.getByRole('button', { name: 'Not now' }).click(); await expect(asks).toHaveCount(0); expect(went.asked).toHaveLength(0);
  await connect(page); await expect(row(page)).toContainText('One event from your calendar.', WAIT); await expect(row(page)).toContainText('Read today'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-google-on.png`, fullPage: true });
  expect(Object.fromEntries(went.asked[0])).toEqual({ client_id: CLIENT, redirect_uri: `${SITE}/calendar`, response_type: 'token', scope: SCOPE, state: expect.stringMatching(/^[\w-]{43}$/) }); expect(went.read.every((u) => u.pathname === '/calendar/v3/calendars/primary/events')).toBe(true); expect(new URL(page.url()).pathname).toBe('/');
  expect(await held(page), 'the leave is kept nowhere').not.toContain(TOKEN); expect(await speaks(page, 'https://www.googleapis.com/calendar/v3/calendars/primary/events'), 'the page can no longer speak to Google').toBe('refused'); expect(went.else).toEqual([]);
  await page.goto('/#/leaves'); await expect(page.getByRole('heading', { name: 'To Google' })).toBeVisible();
  await page.goto(`/#/day/${day(1, '10:00').slice(0, 10)}`); await expect(page.getByText('Dentist')).toBeVisible(); await expect(page.getByText('Free phones')).toHaveCount(0);
});
test('an answer that nobody here asked for reads nothing: no question, another state, two states', async ({ page, context }) => {
  const { p, went } = await google(context), forged = `access_token=${TOKEN}&token_type=Bearer&scope=${encodeURIComponent(SCOPE)}`;
  for (const x of [`${forged}&state=x`, forged, `${forged}&state=`, '']) { await page.goto('/privacy'); await page.goto(`/calendar#${x}`); await expect(row(page), x).toContainText('did not ask for', WAIT); expect(page.url()).not.toContain(TOKEN); }
  p.back = () => ({ state: 'another' }); await connect(page); await expect(row(page)).toContainText('did not ask for', WAIT); expect(went.read).toEqual([]); await expect(row(page).getByRole('button', { name: 'Connect' })).toBeVisible();
});
test('a question is good for one answer, for ten minutes, and in its own window', async ({ page, context }) => {
  const { went } = await google(context); await open(page); const now = await page.evaluate(() => Date.now());      // the page's own clock, which is another one at night (clock.ts)
  const ask = (at: number) => page.evaluate((t) => sessionStorage.setItem('google-asked', JSON.stringify({ how: 'read', state: 'the-right-one', at: t })), at), answer = `/calendar#access_token=${TOKEN}&token_type=Bearer&scope=${encodeURIComponent(SCOPE)}&state=the-right-one`;
  for (const at of [now - 601_000, now + 60_000]) { await ask(at); await page.goto('/privacy'); await page.goto(answer); await expect(row(page)).toContainText('did not ask for', WAIT); } expect(went.read).toEqual([]);
  await ask(now); const other = await context.newPage(); await other.goto(answer); await expect(other.locator('body')).not.toContainText('events from your calendar'); await other.waitForTimeout(1500); expect(went.read, 'another window has no question').toEqual([]); await other.close();
  await page.goto('/privacy'); await page.goto(answer); await expect(row(page)).toContainText('One event from your calendar.', WAIT); const n = went.read.length; await page.goto('/privacy'); await page.goto(answer); await expect(row(page)).toContainText('did not ask for', WAIT); expect(went.read).toHaveLength(n);
});
test('another leave than the one asked for reads nothing: more, less, or none; and a no at Google is a no', async ({ page, context }) => {
  const { p, went } = await google(context);
  for (const [back, line] of [[{ scope: `${SCOPE} https://www.googleapis.com/auth/calendar` }, 'something else'], [{ scope: 'https://www.googleapis.com/auth/calendar.events.readonly' }, 'something else'], [{ scope: '' }, 'something else'], [{ token_type: 'mac' }, 'something else'], [{ access_token: '' }, 'something else'], [{ error: 'access_denied' }, 'Then I read no calendar.']] as const) { p.back = () => ({ ...back }) as Record<string, string>; await connect(page); await expect(row(page), JSON.stringify(back)).toContainText(line, WAIT); }
  expect(went.read).toEqual([]);
});
test('a reading that fails takes nothing away; the newest one takes the place of the one before', async ({ page, context }) => {
  const { p } = await google(context); await connect(page); await expect(row(page)).toContainText('One event', WAIT); const at = `/#/day/${day(1, '10:00').slice(0, 10)}`;
  p.status = 500; await row(page).getByRole('button', { name: 'Read again' }).click(); await expect(row(page)).toContainText('with the number 500, so nothing was changed', WAIT); await page.goto(at); await expect(page.getByText('Dentist')).toBeVisible();
  p.status = 200; p.events = [event('three', 'Haircut')]; await open(page); await row(page).getByRole('button', { name: 'Read again' }).click(); await expect(row(page)).toContainText('One event', WAIT); await page.goto(at); await expect(page.getByText('Haircut')).toBeVisible(); await expect(page.getByText('Dentist')).toHaveCount(0);
});
test('stopping takes everything out here and the leave back at Google, and says so when that could not be seen', async ({ page, context }) => {
  const { p, went } = await google(context); await connect(page); await expect(row(page)).toContainText('One event', WAIT); await row(page).getByRole('button', { name: 'Stop reading it' }).click(); await expect(row(page)).toContainText('Google has taken the leave back.', WAIT); expect(went.revoked).toBe(1); expect(went.asked.at(-1)!.get('prompt')).toBe('none');
  await page.goto(`/#/day/${day(1, '10:00').slice(0, 10)}`); await expect(page.getByText('Dentist')).toHaveCount(0); await connect(page); await expect(row(page)).toContainText('One event', WAIT);
  p.keeps = true; await row(page).getByRole('button', { name: 'Stop reading it' }).click(); await expect(row(page)).toContainText('ends within the hour', { timeout: 30_000 }); await expect(row(page).getByRole('link', { name: 'Your connections at Google' })).toBeVisible(); await connect(page); await expect(row(page)).toContainText('One event', WAIT);
  p.back = () => ({ error: 'interaction_required' }); await row(page).getByRole('button', { name: 'Stop reading it' }).click(); await expect(row(page).getByRole('link', { name: 'Your connections at Google' })).toBeVisible(WAIT); await expect(row(page).getByRole('button', { name: 'Connect' })).toBeVisible();
});
test('while it reads it says so and offers nothing, and what is said waits for the next page', async ({ page, context }) => {
  const { p } = await google(context); await connect(page); await expect(row(page)).toContainText('One event', WAIT); let on: () => void = () => {}; const held = new Promise<void>((y) => { on = y; });
  await context.route('https://www.googleapis.com/**', async (r) => { if (r.request().method() !== 'OPTIONS') await held; await r.fallback(); }); p.events = []; await row(page).getByRole('button', { name: 'Read again' }).click();
  await expect(row(page)).toContainText('Reading your calendar', WAIT); await expect(row(page).getByRole('button')).toHaveCount(0); await page.evaluate(() => { sessionStorage.setItem('google-came', JSON.stringify({ line: 'for the next page' })); location.hash = '#/you'; }); await expect(row(page)).toHaveCount(0); await page.evaluate(() => { location.hash = '#/reads'; }); await expect(row(page)).toContainText('Reading your calendar');
  await page.waitForTimeout(300); expect(await page.evaluate(() => sessionStorage.getItem('google-came') ?? '')).toContain('for the next page'); on(); await expect(row(page)).toContainText('Nothing stands in your calendar', WAIT);
});
test('switched off, or at another address than the one Google comes back to, nothing is offered and /calendar reads nothing', async ({ page, context }) => {
  for (const there of [null, 'https://vidura.day']) { await context.unrouteAll(); const { went } = await google(context, {}, there); await open(page); await notOffered(page); await page.evaluate(() => sessionStorage.setItem('google-asked', JSON.stringify({ how: 'read', state: 's', at: Date.now() })));
    await page.goto('/privacy'); await page.goto(`/calendar#access_token=${TOKEN}&token_type=Bearer&scope=${encodeURIComponent(SCOPE)}&state=s`); await expect(row(page)).toBeVisible(WAIT); expect(page.url()).not.toContain(TOKEN); expect(went.read).toEqual([]); expect(went.asked).toEqual([]); }
});
test('while it is tried it is offered only in a browser that was opened for it, and the page that says so has no wider right left', async ({ page, context }) => {
  const { went } = await google(context, {}, SITE, 'try'); await open(page); await notOffered(page);
  await page.goto('/privacy'); await page.goto('/calendar#try'); await expect(row(page)).toContainText('You can try your Google calendar in this browser now.', WAIT); expect(new URL(page.url()).pathname).toBe('/'); expect(await speaks(page, 'https://www.googleapis.com/calendar/v3/calendars/primary/events')).toBe('refused'); expect(went.asked).toEqual([]);
  await connect(page); await expect(row(page)).toContainText('One event from your calendar.', WAIT); await page.goto('/privacy'); await open(page); await expect(row(page).getByRole('button', { name: 'Read again' })).toBeVisible();
});
test('a calendar that the phone has brought is said to be read by the phone, and no second way stands beside it', async ({ page, context }) => {
  await google(context); await wire(page, { views: { reads: { line: 'Here, your calendar, which your phone reads, and what you hand over.', foot: '', leaves: { id: 'leaves', name: 'What leaves', go: { to: 'leaves' } }, rows: [{ source: 'calendar', name: 'Calendar', note: 'Read by your phone', on: true, came: true, can: false }] } } });
  await open(page); await expect(row(page)).toContainText('Read by your phone'); await notOffered(page);
});
const offers = (page: Page) => page.getByRole('region', { name: 'See the meetings from your Google calendar here too.' }), first = async (page: Page, words: string) => { await page.goto('/'); await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice').first()).toBeVisible(WAIT); await page.evaluate(() => { location.hash = '#/'; }); };
for (const [name, viewport] of [['a phone', { width: 390, height: 844 }], ['a computer', { width: 1280, height: 800 }]] as const) test(`on the week itself, on ${name}: what comes is said on the spot, afterwards one is back on the week with the meetings in it, and it can be read again there`, async ({ page, context }, info) => {
  await page.setViewportSize(viewport); const { p, went } = await google(context, { events: [event('one', 'Dentist', 0)] }); await first(page, 'Dinner tomorrow at 8 pm'); await expect(offers(page)).toHaveCount(1); await fits(page); await offers(page).scrollIntoViewIfNeeded(); await page.screenshot({ path: `pictures/${info.project.name}-week-offer-${viewport.width}.png` });
  await expect(page.getByRole('link', { name: /Bell, \d/ }), 'it is no notice').toHaveCount(0);
  await offers(page).getByRole('button', { name: 'Connect' }).click(); await expect(offers(page)).toContainText('Google has not checked Vidura yet'); expect(went.asked).toHaveLength(0); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-week-asks-${viewport.width}.png` }); await offers(page).getByRole('button', { name: 'Not now' }).click(); await expect(offers(page).getByRole('button', { name: 'Connect' }), 'a no to what is read is no no for ever').toBeVisible();
  await offers(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); const said = page.locator('.calendar-read'); await expect(said).toContainText(/^Calendar read at \d\d:\d\d\. One event from your calendar\./, WAIT); expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/#/'); await expect(offers(page)).toHaveCount(0);
  if (viewport.width > 840) await expect(page.locator('.day-block, .block').filter({ hasText: 'Dentist' }).first()).toBeVisible(); await fits(page); await said.scrollIntoViewIfNeeded(); await page.screenshot({ path: `pictures/${info.project.name}-week-read-${viewport.width}.png` });
  p.events = [event('one', 'Dentist', 0), event('two', 'Budget review')]; await said.getByRole('button', { name: 'Read again' }).click(); await expect(said).toContainText('2 events from your calendar.', WAIT); expect(await held(page)).not.toContain(TOKEN); expect(await speaks(page, 'https://www.googleapis.com/calendar/v3/calendars/primary/events')).toBe('refused');
});
test('"Not now" on the week is for good, and the row on "What Vidura reads" stays; a no at Google leaves the line, with what came of it', async ({ page, context }) => {
  const { p } = await google(context); p.back = () => ({ error: 'access_denied', access_token: '', scope: '' }); await first(page, 'Dinner tomorrow at 8 pm'); await offers(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(offers(page)).toContainText('Then I read no calendar.', WAIT); expect(new URL(page.url()).hash).toBe('#/');
  await offers(page).getByRole('button', { name: 'Not now' }).click(); await expect(offers(page)).toHaveCount(0); await page.goto('/privacy'); await page.goto('/'); await expect(page.locator('.day')).toBeVisible(WAIT); await page.waitForTimeout(1500); await expect(offers(page)).toHaveCount(0); await open(page); await expect(row(page).getByRole('button', { name: 'Connect' })).toBeVisible();
});
test('without a client id the address for a try changes nothing', async ({ page, context }) => { await google(context, {}, null); await page.goto('/calendar#try'); await notOffered(page); expect(await page.evaluate(() => localStorage.getItem('google-try'))).toBeNull(); });
test.describe('with the worker that keeps the files', () => {
  test.use({ serviceWorkers: 'allow' });
  test('it leaves the address alone that Google comes back to: no answer, and nothing of it is kept', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium says who answered'); await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const from = async (at: string) => { const got = page.waitForResponse((r) => new URL(r.url()).pathname === at.split('#')[0] && r.request().isNavigationRequest()); await page.goto('/privacy'); await page.goto(at).catch(() => {}); return (await got).fromServiceWorker(); };
    expect(await from('/i'), 'an invite is answered from the kept files').toBe(true); for (const at of ['/calendar', '/g']) expect(await from(`${at}#access_token=${TOKEN}`), at).toBe(false);
    expect(await page.evaluate(async () => { const all: string[] = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) all.push(r.url); return all.join(' '); })).not.toMatch(/\/(?:calendar|g)(?:[#?\s]|$)|access_token/);
  });
});
