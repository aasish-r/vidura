// Bank mail in a browser, with Google and Gmail played: what is said before Google's page opens, one reading, its undo, and the end of it. The page runs under the rules of the real site.
import type { BrowserContext, Page } from '@playwright/test';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import { AT_MAIL, HEADERS } from '../../front/policy.ts';
import { atEleven } from './clock.ts';
import { expect, test as base, usualWindow } from './errors.ts';
import type { Look } from './playwright.config.ts';
import { SITE } from './port.ts';
import { playShell } from './wire.ts';
import { type Asked, gmailReader, readBox } from '@vidura/money';

const test = base.extend<object, { look: Look }>({ look: ['light', { option: true, scope: 'worker' }] }).extend(usualWindow);
test.beforeEach(({ look }) => test.skip(look === 'laptop' || look === 'zoomed', 'behaviour does not change with the rest'));
const CLIENT = '1234-abc.apps.googleusercontent.com', TOKEN = 'a-leave-that-only-the-test-knows';
const spent = (n: string, shop: string, ends = '4321') => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending ${ends} towards ${shop} on ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(Date.now()).replace(/ (?=\d{4}$)/, ', ')} at 00:10:00.`);

/** Google as far as this page meets it. `says`: what its page answers. */
async function google(context: BrowserContext, mails: Parameters<typeof playGmail>[0]['mails'], says: 'yes' | 'no' | 'unticked' | 'forged' = 'yes', there = SITE, trouble?: (path: string, nth: number) => Asked | undefined) {
  const g = playGmail({ me: ME, mails }, trouble ? { trouble } : {}), went = { asked: [] as URLSearchParams[], revoked: 0, else: [] as string[], says };
  await context.route((u) => u.origin !== SITE, (r) => { went.else.push(r.request().url()); return r.abort(); });
  for (const [path, policy] of [['/', HEADERS['Content-Security-Policy']], ['/m', AT_MAIL]] as const) await context.route((u) => u.origin === SITE && u.pathname === path, async (r) => {
    const got = await r.fetch({ url: `${SITE}/` }), html = (await got.text()).replace('name="google-mail" content=""', `name="google-mail" content="${CLIENT}" data-at="${there}"`); await r.fulfill({ status: 200, headers: { ...HEADERS, 'Content-Security-Policy': policy, 'content-type': 'text/html; charset=utf-8' }, body: html });
  });
  await context.route('https://accounts.google.com/**', async (r) => {
    const q = new URL(r.request().url()).searchParams; went.asked.push(q); const back = new URLSearchParams(went.says === 'no' ? { error: 'access_denied' } : { access_token: TOKEN, token_type: 'Bearer', expires_in: '3599', scope: went.says === 'unticked' ? '' : q.get('scope')! }); back.set('state', went.says === 'forged' ? 'another' : q.get('state')!);
    await r.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${q.get('redirect_uri')}#${back}`)})</script>` });
  });
  await context.route('https://gmail.googleapis.com/**', async (r) => {
    const cors = { 'access-control-allow-origin': SITE, 'access-control-allow-headers': 'authorization' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (r.request().headers().authorization !== `Bearer ${TOKEN}`) return r.fulfill({ status: 401, headers: cors }); const a = await g.ask(r.request().url().split('/users/me/')[1]); return r.fulfill({ status: a.status, headers: cors, contentType: 'application/json', body: JSON.stringify(a.body ?? {}) });
  });
  await context.route('https://oauth2.googleapis.com/revoke', async (r) => { if (r.request().postData()?.includes(TOKEN)) { went.revoked++; g.revoke(); } await r.fulfill({ status: 200, body: '{}' }); });
  return { g, went };
}
const row = (page: Page) => page.locator('li.list-row').filter({ hasText: /^Mail/ });
async function open(page: Page) { await page.goto('/#/reads'); await expect(row(page)).toBeVisible({ timeout: 15_000 }); }
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'nothing is cut off at the side').toBeLessThanOrEqual(0);
const held = (page: Page) => page.evaluate(async () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, history.state]));

test('before Google\'s page opens it is said what comes, no is as easy as yes, and then mail is read, said and taken back', async ({ page, context }, info) => {
  await atEleven(page);
  const { g, went } = await google(context, [spent('612.40', 'SAMPLE BISTRO'), spent('90.00', 'TEA SAMPLE')]); await open(page); await row(page).getByRole('button', { name: 'Connect' }).click();
  const said = page.locator('.mail-asks'), yes = said.getByRole('button', { name: 'Go on to Google' }), no = said.getByRole('button', { name: 'Not now' }); await expect(said).toContainText('has not checked this app'); await expect(said).toContainText('I may see all your mail'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-asks.png`, fullPage: true });
  const wide = page.viewportSize()!; await page.setViewportSize({ width: 320, height: 640 }); await fits(page); await no.scrollIntoViewIfNeeded(); await expect(no).toBeInViewport({ ratio: 1 }); await expect(yes).toBeInViewport({ ratio: 0.9 }); await page.screenshot({ path: `pictures/${info.project.name}-mail-asks-320.png`, fullPage: true }); await page.setViewportSize(wide);
  const [a, b] = [await yes.boundingBox(), await no.boundingBox()]; expect(Math.abs(a!.height - b!.height)).toBeLessThan(2); await no.click(); await expect(said).toHaveCount(0); expect(went.asked).toHaveLength(0);
  await row(page).getByRole('button', { name: 'Connect' }).click(); await yes.click(); await expect(row(page)).toContainText('Is the card ending 4321 yours?', { timeout: 1 }).catch(() => {});
  await expect(row(page)).toContainText('One account I do not know yet', { timeout: 20_000 }); expect(new URL(page.url()).pathname).toBe('/'); const [q] = went.asked; expect(Object.fromEntries(q)).toMatchObject({ client_id: CLIENT, redirect_uri: `${SITE}/m`, response_type: 'token', scope: 'https://www.googleapis.com/auth/gmail.readonly' });
  expect(await held(page), 'the leave is kept nowhere').not.toContain(TOKEN); expect(await page.evaluate((u) => fetch(u).then(() => 'spoke', () => 'refused'), 'https://gmail.googleapis.com/gmail/v1/users/me/profile'), 'the page can no longer speak to Gmail').toBe('refused');
  await page.goto('/#/bell'); await expect(page.getByText('HDFC wrote to you.')).toBeVisible(); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-bell.png`, fullPage: true }); await page.getByRole('button', { name: 'Yes, mine' }).click(); await expect(page.getByText('2 entries from your mail.').first()).toBeVisible();
  await page.goto('/#/entries'); const entry = page.locator('.entry').filter({ hasText: 'Sample Bistro' }); await entry.getByText('Why do you think this?').click(); await expect(entry).toContainText('Rs.612.40 is debited from your HDFC Bank Credit Card ending 4321'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-why.png`, fullPage: true });
  await open(page); await row(page).getByRole('button', { name: 'Read new mail' }).click(); await expect(row(page)).toContainText('Nothing new from your bank.', { timeout: 20_000 }); expect(g.asked.filter((p) => p.includes('format=full'))).toHaveLength(2); expect(went.else).toEqual([]); await page.screenshot({ path: `pictures/${info.project.name}-mail-on.png`, fullPage: true });
});
// Google's limit is kept by waiting. The page's own clock is moved on here, so that minutes of waiting take seconds.
const lot = (n: number) => Array.from({ length: n }, (_, i) => spent(`${i + 1}.00`, `SHOP SAMPLE ${String.fromCharCode(65 + (i % 26))}`));
const connect = async (page: Page) => { await open(page); await row(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); };
/** Moves the page's clock on, some seconds at a time, until this stands on the row. */
const until = (page: Page, what: RegExp, by = 4000) => expect.poll(async () => { await page.clock.fastForward(by).catch(() => { /* it is being loaded afresh */ }); return row(page).innerText({ timeout: 2000 }).catch(() => ''); }, { timeout: 60_000, intervals: [120] }).toMatch(what);
test('a long mailbox: the row says how far it is, Google\'s limit is waited out, and it reads to the end', async ({ page, context }, info) => {
  let refused = 0; const { g } = await google(context, lot(70), 'yes', SITE, (_, n) => { if (n < 60 || n > 63) return undefined; refused++; return { status: 403, body: { error: { code: 403, errors: [{ domain: 'usageLimits', reason: 'rateLimitExceeded' }] } } }; }); await page.clock.install(); await connect(page);
  await expect(row(page)).toContainText(/Reading, \d+ of 70 read\. You can use the other pages meanwhile\. Keep this window open\./, { timeout: 20_000 }); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-far.png`, fullPage: true }); await until(page, /I have read to the end\./); expect(refused).toBeGreaterThan(0); expect(g.opened.size).toBe(70); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-end.png`, fullPage: true });
  await page.goto('/#/bell'); await page.getByRole('button', { name: 'Yes, mine' }).click(); await expect(page.getByText('70 entries from your mail.').first()).toBeVisible({ timeout: 15_000 }); expect(await held(page)).not.toContain(TOKEN);
});
test('the page is loaded anew in the middle: what was read stays, the row says that it is not the end, and the next reading goes on from there', async ({ page, context }) => {
  const { g } = await google(context, lot(75)); await page.clock.install(); await connect(page); await until(page, /(?:5\d|6\d) of 75 read/, 1500); const n = g.opened.size, asked = g.asked.length; await page.reload(); await page.goto('/#/reads'); await expect(row(page)).toContainText('and not to the end yet', { timeout: 15_000 }); expect(n).toBeGreaterThanOrEqual(50);
  await row(page).getByRole('button', { name: 'Read new mail' }).click(); await until(page, /I have read to the end\./); expect(g.asked.slice(asked).filter((p) => p.includes('format=full')).length, 'what was filed is not opened again').toBeLessThanOrEqual(25); await page.goto('/#/bell'); await page.getByRole('button', { name: 'Yes, mine' }).click(); await expect(page.getByText('75 entries from your mail.').first()).toBeVisible({ timeout: 15_000 });
});
test('two windows at once: the records go with the one that is looked at, so the reading waits in the first, the second says so, and nothing is read twice', async ({ page, context }) => {
  const { g } = await google(context, lot(18)); await connect(page); await expect(row(page)).toContainText(/of 18 read/, { timeout: 20_000 }); const other = await context.newPage(); await open(other); await row(other).getByRole('button', { name: 'Read new mail' }).click(); await expect(row(other)).toContainText('Another window is reading your mail already. Go back to that one', { timeout: 20_000 }); await other.close(); await page.bringToFront();
  await expect(row(page)).toContainText('One account I do not know yet', { timeout: 40_000 }); expect(g.asked.filter((p) => p.includes('format=full'))).toHaveLength(18);
});
test('while it reads the other pages work, and its end throws nobody out: words that stand in a field are left alone, and afterwards the page is where they were and may no longer speak to Gmail', async ({ page, context }) => {
  const { g } = await google(context, lot(20)); await page.clock.install(); await connect(page); await expect(row(page)).toContainText(/of 20 read/, { timeout: 20_000 }); await page.evaluate(() => { location.hash = '#/tasks'; Object.assign(globalThis, { same: true }); });
  const bar = page.locator('textarea').first(); await bar.fill('Call Asha'); await expect.poll(async () => { await page.clock.fastForward(3000); return g.opened.size; }, { timeout: 40_000 }).toBe(20); for (let i = 0; i < 12; i++) await page.clock.fastForward(5000);
  const same = () => page.evaluate(() => (globalThis as { same?: true }).same === true).catch(() => true); expect(await same(), 'somebody is writing').toBe(true); await expect(bar).toHaveValue('Call Asha'); await bar.fill(''); await expect.poll(async () => { await page.clock.fastForward(5000).catch(() => {}); return same(); }, { timeout: 30_000 }).toBe(false);
  expect(new URL(page.url()).hash).toBe('#/tasks'); expect(await page.evaluate((u) => fetch(u).then(() => 'spoke', () => 'refused'), 'https://gmail.googleapis.com/gmail/v1/users/me/profile')).toBe('refused'); await page.evaluate(() => { location.hash = '#/reads'; }); await expect(row(page)).toContainText('One account I do not know yet', { timeout: 15_000 });
});
test('the leave runs out in the middle: that is said, and not that it was the limit', async ({ page, context }) => {
  await google(context, lot(30), 'yes', SITE, (_, n) => (n > 30 ? { status: 401 } : undefined)); await page.clock.install(); await connect(page); await until(page, /Google’s leave ran out before the end\. What I read is kept/);
});
test('stopping: one tap, what becomes of the entries, and Google takes the leave back', async ({ page, context }, info) => {
  const { went } = await google(context, [spent('50.00', 'A SAMPLE')]); await open(page); await row(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(row(page)).toContainText('One account', { timeout: 20_000 });
  await page.goto('/#/bell'); await page.getByRole('button', { name: 'Yes, mine' }).click(); await expect(page.getByText('1 entry from your mail.').first()).toBeVisible(); await open(page);
  await row(page).getByRole('button', { name: 'Stop reading mail' }).click(); await expect(row(page)).toContainText('What shall become of the entries I read there?'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-stop.png`, fullPage: true }); await row(page).getByRole('button', { name: 'Take them out' }).click();
  await expect(row(page)).toContainText('Google has taken the leave back.', { timeout: 20_000 }); expect(went.revoked).toBe(1); expect(went.asked.at(-1)!.get('prompt')).toBe('none'); await expect(row(page).getByRole('button', { name: 'Connect' })).toBeVisible(); await page.goto('/#/entries'); await expect(page.getByText('A Sample')).toHaveCount(0);
});
test('a no at Google, a box that was not ticked, and an answer nobody asked for: nothing is read, and that is said', async ({ page, context }) => {
  const { g, went } = await google(context, [spent('50.00', 'A SAMPLE')]);
  for (const [says, line] of [['no', 'Then I read no mail.'], ['unticked', 'was not ticked'], ['forged', 'did not ask for']] as const) { went.says = says; await open(page); await row(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect(row(page)).toContainText(line, { timeout: 20_000 }); await expect(row(page).getByRole('button', { name: 'Connect' })).toBeVisible(); }
  await page.goto(`/m#access_token=${TOKEN}&state=x&scope=https://www.googleapis.com/auth/gmail.readonly`); await expect(row(page)).toContainText('did not ask for', { timeout: 20_000 }); expect(g.asked).toEqual([]);
});
test('a mailbox without a word from a bank: that is said, with what helps, and never as if nothing was spent', async ({ page, context }, info) => {
  await google(context, []); await open(page); await row(page).getByRole('button', { name: 'Connect' }).click(); await expect(page.locator('.mail-asks')).toContainText('Only Gmail can be read.'); await page.getByRole('button', { name: 'Go on to Google' }).click();
  const help = page.locator('.mail-missing'); await expect(row(page)).toContainText('I found no mail from a bank, a card or a payment app in the last 90 days.', { timeout: 20_000 }); await expect(help).toContainText('Give your bank your Gmail address'); await expect(help.getByText('hand over a statement')).toBeHidden();
  const none = page.getByText('I found no mail from a bank'); await expect(none, 'said once').toHaveCount(1);
  await help.getByText('What else helps').click(); await expect(help.getByText('hand over a statement')).toBeVisible(); await expect(help.getByText('Paid 600 for dinner')).toBeVisible(); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-missing.png`, fullPage: true });
  await page.setViewportSize({ width: 320, height: 640 }); await fits(page); await open(page); await expect(none, 'and it stands there later too').toHaveCount(1);
});
test('in the phone\'s app the same is said first; then the phone asks Google and reads, and gives the leave back at the end', async ({ page, context }) => {
  await context.route((u) => u.origin === SITE && u.pathname === '/', async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: (await got.text()).replace('name="google-mail" content=""', 'name="google-mail" content="app"') }); }); await playShell(page);
  const fact = await (async () => { const g = playGmail({ me: ME, mails: [spent('75.00', 'PHONE SAMPLE')] }); return { ...(await readBox(gmailReader(), (p) => g.ask(p), async () => {}))!, from: Date.now() }; })();
  await page.addInitScript((mail) => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, before = c.nativePromise, went: string[] = []; let leave = 'ask', on = false; Object.assign(globalThis, { mailWent: went });
    c.nativePromise = async (p, m, o) => { if (p !== 'Sources') return before(p, m, o); const names = (o as { names?: string[] })?.names ?? [], mine = names.includes('mail'); if (m === 'ask' && mine) { went.push('asked'); leave = 'yes'; } if (m === 'follow') { const was = on; on = mine; if (was && !mine) { went.push('gave back'); return { mailGone: true }; } return {}; }
      if (m === 'read') { if (mine) went.push('read'); return { raw: JSON.stringify({ now: Date.now(), days: [], refused: [], ...(mine && leave === 'yes' ? { mail } : {}) }) }; } return { calendar: 'ask', sleep: 'ask', steps: 'ask', weight: 'ask', cycle: 'ask', exercise: 'ask', screen: 'ask', mail: leave }; }; }, fact);
  const went = () => page.evaluate(() => (globalThis as unknown as { mailWent: string[] }).mailWent); await open(page); await row(page).getByRole('button', { name: 'Connect' }).click(); await expect(page.locator('.mail-asks')).toContainText('has not checked this app'); expect(await went()).toEqual([]);
  await page.getByRole('button', { name: 'Go on to Google' }).click(); await expect.poll(went).toEqual(['asked', 'read']); await page.goto('/#/bell'); await page.getByRole('button', { name: 'Yes, mine' }).click(); await expect(page.getByText('1 entry from your mail.').first()).toBeVisible();
  await page.goto('/#/reads'); await row(page).getByRole('button', { name: 'Stop reading mail' }).click(); await row(page).getByRole('button', { name: 'Keep them' }).click(); await expect(row(page)).toContainText('Google has taken the leave back.'); expect((await went()).at(-1)).toBe('gave back');
});
/** The app on a phone whose Google says this about mail. `years`: what the phone hands over for each stretch of the past. */
async function app(page: Page, context: BrowserContext, leave: string, mails: Parameters<typeof playGmail>[0]['mails'] = []) {
  await context.route((u) => u.origin === SITE && u.pathname === '/', async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: (await got.text()).replace('name="google-mail" content=""', 'name="google-mail" content="app"') }); }); await playShell(page);
  await page.exposeFunction('inventedPast', async (since: string) => { const g = playGmail({ me: ME, mails }); return JSON.stringify({ ...(await readBox(gmailReader(JSON.parse(since) as object), (p) => g.ask(p), async () => {}))!, from: Date.now() }); });
  const now = await (async () => { const g = playGmail({ me: ME, mails }); return { ...(await readBox(gmailReader(), (p) => g.ask(p), async () => {}))!, from: Date.now() }; })();
  await page.addInitScript(({ leave, mail }) => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, before = c.nativePromise, went: string[] = []; Object.assign(globalThis, { mailWent: went });
    c.nativePromise = async (p, m, o) => { if (p !== 'Sources') return before(p, m, o); const mine = ((o as { names?: string[] })?.names ?? []).includes('mail'); if (m === 'ask' && mine) went.push('asked'); if (m === 'follow') return {}; if (m === 'past') { went.push('past'); return { body: await (globalThis as unknown as { inventedPast(s: string): Promise<string> }).inventedPast((o as { since: string }).since) }; }
      if (m === 'read') return { raw: JSON.stringify({ now: Date.now(), days: [], refused: [], ...(mine && leave === 'yes' ? { mail } : {}) }) }; return { calendar: 'ask', sleep: 'ask', steps: 'ask', weight: 'ask', cycle: 'ask', exercise: 'ask', screen: 'ask', mail: leave }; }; }, { leave, mail: now });
  await open(page); await row(page).getByRole('button', { name: 'Connect' }).click(); await page.getByRole('button', { name: 'Go on to Google' }).click();
}
test('in the phone\'s app, before Google knows it for mail: that is said plainly, nothing is read, and it can be tried again or stopped', async ({ page, context }, info) => {
  await app(page, context, 'cannot'); await expect(row(page)).toContainText('Google does not know this app for mail yet, so I read none.', { timeout: 15_000 }); await expect(row(page)).toContainText('you stay signed in'); await fits(page); await page.screenshot({ path: `pictures/${info.project.name}-mail-app-unknown.png`, fullPage: true });
  await expect(row(page).getByRole('button', { name: 'Go back a year' })).toHaveCount(0); await row(page).getByRole('button', { name: 'Read new mail' }).click(); await expect(row(page)).toContainText('Google does not know this app for mail yet'); await row(page).getByRole('button', { name: 'Stop reading mail' }).click(); await expect(row(page).getByRole('button', { name: 'Connect' })).toBeVisible();
});
test('in the phone\'s app the past year is read too, stretch by stretch, by the phone', async ({ page, context }) => {
  await app(page, context, 'yes', [spent('75.00', 'PHONE SAMPLE')]); const year = row(page).getByRole('button', { name: 'Go back a year' }); await expect(year).toBeVisible({ timeout: 15_000 }); await year.click();
  await expect(page.locator('.mail-said')).toContainText('One account I do not know yet. I ask about it under the bell.', { timeout: 20_000 }); expect((await page.evaluate(() => (globalThis as unknown as { mailWent: string[] }).mailWent)).filter((x) => x === 'past').length).toBeGreaterThan(2);
});
test('at another address of ours nothing is offered, one line leads to the one that Google comes back to, and /m reads nothing', async ({ page, context }, info) => {
  const { g, went } = await google(context, [spent('50.00', 'A SAMPLE')], 'yes', 'https://vidura.day'); await page.goto('/#/reads'); const line = page.locator('.mail-elsewhere'); await expect(line).toHaveText('Bank mail can be read at vidura.day.', { timeout: 15_000 }); await expect(row(page)).toHaveCount(0);
  await expect(line.getByRole('link', { name: 'vidura.day' })).toHaveAttribute('href', 'https://vidura.day/#/reads'); await fits(page); await line.scrollIntoViewIfNeeded(); await page.screenshot({ path: `pictures/${info.project.name}-mail-elsewhere.png`, fullPage: true });
  await page.goto(`/m#access_token=${TOKEN}&state=x&scope=https://www.googleapis.com/auth/gmail.readonly`); await expect(line).toBeVisible({ timeout: 20_000 }); expect(g.asked).toEqual([]); expect(went.asked).toEqual([]);
});
test('without a client id there is no mail anywhere, and /m reads nothing', async ({ page }) => { for (const at of ['/#/reads', '/m#x']) { await page.goto('/privacy'); await page.goto(at); if (at !== '/#/reads') await page.waitForURL(/#\/reads$/); await expect(page.locator('li.list-row').filter({ hasText: /^Statements/ })).toBeVisible({ timeout: 15_000 }); await expect(row(page)).toHaveCount(0); } });
test.describe('with the worker that keeps the files', () => {
  test.use({ serviceWorkers: 'allow' });
  test('it leaves the address of the mail alone, or the page there never gets its right to speak to Gmail; nothing of it is kept', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium says who answered'); await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const got = page.waitForResponse((r) => new URL(r.url()).pathname === '/m' && r.request().isNavigationRequest()); await page.goto('/privacy'); await page.goto(`/m#access_token=${TOKEN}`).catch(() => {}); expect((await got).fromServiceWorker()).toBe(false);
    await expect(page).toHaveURL(/\/#\/reads$/); await page.goto('/privacy'); expect(await page.evaluate(async () => { const all: string[] = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) all.push(r.url); return all.join(' '); })).not.toMatch(/\/m(?:[#?\s]|$)|access_token/);
  });
});
