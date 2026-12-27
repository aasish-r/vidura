// Google is the one way in (issue 171), played whole: our own servers, and an invented Google. Its two addresses are played here: the page where somebody picks an account, and the hidden folder.
// The policy of our own page is the real one, so what it refuses never gets this far.
import type { BrowserContext } from '@playwright/test';
import { expect, type Page, test } from '../errors.ts';

const BASE = Number(process.env.WORLD ?? 4170), ONE = BASE + 11, TWO = BASE + 12, THREE = BASE + 13, SLOW = { timeout: 60_000 }, APP = '1234-tests.apps.googleusercontent.com', LEAVE = 'https://www.googleapis.com/auth/drive.appdata';
const world = async <T>(name: string, more = ''): Promise<T> => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return (await r.json()) as T; };
const at = (door: number, place = '') => `http://localhost:${door}/${place}`;
interface Folder { files: Map<string, string>; asked: URLSearchParams[]; tokens: string[]; how: 'yes' | 'no' | 'unticked' | 'forged'; down: boolean; quiet: boolean; else: string[] }
/** One Google account. Everybody whose window has it sees the same folder. */
async function account(context: BrowserContext): Promise<Folder> {
  const f: Folder = { files: new Map(), asked: [], tokens: [], how: 'yes', down: false, quiet: false, else: [] }; let n = 0; await world('google', APP);
  await context.route((u) => !['localhost', 'accounts.google.com', 'www.googleapis.com'].includes(u.hostname), (r) => { f.else.push(r.request().url()); return r.abort(); });
  await context.route('https://accounts.google.com/**', async (route) => {
    const q = new URL(route.request().url()).searchParams, token = `leave-${++n}-${crypto.randomUUID()}`; f.asked.push(q); f.tokens.push(token);
    const back: Record<string, string> = f.how === 'no' ? { error: 'access_denied', state: q.get('state')! } : { state: f.how === 'forged' ? 'another' : q.get('state')!, access_token: token, token_type: 'Bearer', expires_in: '3599', scope: f.how === 'unticked' ? 'openid' : q.get('scope')! };
    // Asked without a page of its own, right after something was cleared away: one account that has said yes already is enough for an answer.
    if (q.get('prompt') === 'none') { const to = `${q.get('redirect_uri')}#${new URLSearchParams(f.quiet ? back : { error: 'interaction_required', state: q.get('state')! })}`; await route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(to)})</script>` }); return; }
    await route.fulfill({ contentType: 'text/html', body: `<button onclick="location.href='${q.get('redirect_uri')}#${new URLSearchParams(back)}'">Meera</button>` });
  });
  await context.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(), u = new URL(r.url()), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': '*' }; if (r.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return; }
    if (f.down || !f.tokens.includes((r.headers().authorization ?? '').replace('Bearer ', ''))) { await route.fulfill({ status: f.down ? 503 : 401, headers: cors, body: '' }); return; }
    if (r.method() === 'POST') { const body = r.postData()!, id = `file${++n}`; expect(body).toContain('"parents":["appDataFolder"]'); f.files.set(id, /\{"v":1[^}]*\}/.exec(body)![0]); await route.fulfill({ headers: cors, json: { id } }); return; }
    const one = /\/files\/(.+)$/.exec(u.pathname)?.[1]; if (one && r.method() === 'DELETE') { f.files.delete(one); await route.fulfill({ status: 204, headers: cors }); return; } if (one) { await route.fulfill({ headers: cors, contentType: 'application/json', body: f.files.get(one)! }); return; }
    expect(u.searchParams.get('spaces')).toBe('appDataFolder'); await route.fulfill({ headers: cors, json: { files: [...f.files.keys()].reverse().map((id) => ({ id })) } });
  });
  return f;
}
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }), says = (page: Page, words: string | RegExp) => page.locator('main').getByText(words).first();
const goes = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
const say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(SLOW); };
const hasTask = async (page: Page, name: string) => { await goes(page, '#/tasks/personal'); await expect(page.getByText(name, { exact: true }).first()).toBeVisible(SLOW); };
const google = async (page: Page) => { await button(page, 'Continue with Google').click(); await button(page, 'Meera').click(); };
/** And in: the app has been loaded afresh. A step taken before that would be lost with the page it was taken on. */
const inside = async (page: Page) => { await google(page); await expect(says(page, /^(?:You are in\.|Back\. Everything is here)/)).toBeVisible(SLOW); };
const seen = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const window_ = { locale: 'en-IN', timezoneId: 'Asia/Kolkata', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' as const, serviceWorkers: 'block' as const };
/** The first device: the link of an invite, one button, and in. */
async function first(context: BrowserContext) { const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await seen(page, 'g1-first'); await inside(page); await page.waitForTimeout(1500); await seen(page, 'g2-in'); return page; }
const seal = async (page: Page) => { await goes(page, '#/sealed'); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); };
test.afterEach(async () => { await world('google'); });

test('Continue with Google: an invite and two taps on the first device, two taps on the second, the same records on both, and the key goes nowhere but to the folder', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), sent: string[] = []; context.on('request', (r) => { if (r.url().includes('/v1/')) sent.push(r.url() + (r.postDataBuffer()?.toString('latin1') ?? '') + JSON.stringify(r.headers())); });
  const page = await first(context); expect(f.files.size).toBe(1); expect(page.url()).toBe(at(ONE)); await say(page, 'Remind me to water the plants');
  expect(Object.fromEntries(['scope', 'response_type', 'redirect_uri'].map((k) => [k, f.asked[0].get(k)]))).toEqual({ scope: LEAVE, response_type: 'token', redirect_uri: at(ONE, 'g') });
  const laptop = await context.newPage(); await laptop.goto(at(TWO)); await inside(laptop); await hasTask(laptop, 'Water the plants'); await seen(laptop, 'g3-second'); expect(f.files.size, 'one key for all').toBe(1);
  const { key, vault } = JSON.parse([...f.files.values()][0]) as { key: string; vault: string }, bytes = Buffer.from(key, 'base64url'); expect(bytes.length).toBe(32); expect(vault).toHaveLength(43); expect(sent.length).toBeGreaterThan(5);
  for (const x of sent) for (const secret of [key, bytes.toString('latin1'), bytes.toString('hex'), ...f.tokens]) expect(x.includes(secret), 'neither the key nor the leave for the folder').toBe(false); for (const x of [key, bytes.toString('hex'), ...f.tokens]) expect(await world('holds', x)).toEqual([]);
  const left = await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }, history.state, location.href])); for (const x of [key, ...f.tokens]) expect(left).not.toContain(x); expect(await page.evaluate(() => fetch('https://www.googleapis.com/drive/v3/files').then(() => 'spoke', () => 'refused')), 'and the page can no longer speak to Google').toBe('refused'); expect(f.else).toEqual([]);
  await context.close();
});
test('whoever came in can tell: a line that did not stand there before the button, on the first device and on the next, and an invite that was used says so', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await context.newPage(), invite = `i#${await world<string>('invite')}`, head = (p: Page) => p.getByRole('heading', { level: 1 }); await page.goto(at(ONE, invite)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await expect(page.locator('main')).not.toContainText('You are in'); const before = await page.locator('main').innerText();
  await google(page); await expect(head(page)).toHaveText('You are in. Tell me the first thing.', SLOW); await expect(page.locator('main')).not.toContainText('18 and over'); for (const line of before.split('\n').filter((x) => x.trim())) await expect(page.locator('main'), line).not.toContainText(line); await seen(page, 'g2-in');
  await say(page, 'Remind me to water the plants'); const laptop = await context.newPage(); await laptop.goto(at(TWO)); await google(laptop); await expect(says(laptop, 'You are in. Your records are here.')).toBeVisible(SLOW); await seen(laptop, 'g3-second'); await context.close();
  // Somebody else, with the same invite and an account of their own.
  const other = await browser.newContext(window_); await account(other); const late = await other.newPage(); await late.goto(at(THREE, invite)); await google(late); await expect(says(late, 'This invite was used already. If that was you, tap Continue with Google with the same account.')).toBeVisible(SLOW); await seen(late, 'g5-used'); await button(late, 'Go on').click(); await expect(button(late, 'Continue with Google')).toBeVisible(SLOW); await other.close();
});
test('what is sealed opens with it too, on both devices, and nobody is asked for a lock', async ({ browser }) => {
  const context = await browser.newContext(window_); await account(context); const page = await first(context); await say(page, 'Remind me to water the plants');
  await seal(page); await seen(page, 'g4-sealed'); await button(page, 'Show PAN').click(); await expect(page.getByText('ABCPE1234F')).toBeVisible();
  const laptop = await context.newPage(); await laptop.goto(at(TWO)); await inside(laptop); await hasTask(laptop, 'Water the plants'); await goes(laptop, '#/sealed'); await button(laptop, 'Show PAN').click(); await expect(laptop.getByText('ABCPE1234F')).toBeVisible(SLOW); await context.close();
});
test('a device that is shut out: Google once, a new key, the lost one can open nothing with the old, and the third goes on', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await say(page, 'Remind me to water the plants'); const [was] = f.files.values(); await seal(page);
  const third = await context.newPage(); await third.goto(at(THREE)); await inside(third); await hasTask(third, 'Water the plants');
  const lost = await context.newPage(); await lost.goto(at(TWO)); await inside(lost); await hasTask(lost, 'Water the plants'); await goes(page, '#/devices'); const row = page.locator('.list-row').locator('a').nth(2);              // in the order they came: this one, the third, the lost one
  await expect(row).toBeVisible(SLOW);
  await row.click(); await button(page, 'Shut it out').click(); await button(page, 'Meera').click(); await expect(page.getByText('Shut out. It can open nothing new.').first()).toBeVisible(SLOW); await seen(page, 'g5-out'); expect(f.files.size).toBe(1); expect([...f.files.values()][0]).not.toBe(was);
  // Whoever has the lost device has its drawer, and the old key in it.
  const stolen = new Map([['old', was]]), now = f.files; f.files = stolen; const far = await browser.newContext(window_), g = await account(far); g.files = stolen; const thief = await far.newPage(); await thief.goto(at(TWO)); await google(thief); await expect(thief.getByText('What this Google account opened was forgotten.').first()).toBeVisible(SLOW); f.files = now; await far.close();
  await goes(third, '#/devices'); await expect(third.locator('.list-row')).toHaveCount(2, SLOW); await goes(third, '#/sealed'); await button(third, 'Show PAN').click(); await expect(third.getByText('This needs your Google account.').first()).toBeVisible(SLOW); await seen(third, 'g7-stale'); await google(third); await button(third, 'Show PAN').click(); await expect(third.getByText('ABCPE1234F')).toBeVisible(SLOW);
  // The lost one says so, and the third asks Google once and then opens what is sealed.
  await lost.reload(); await goes(lost, '#/devices'); await expect(lost.getByText('This device was shut out from another one.').first()).toBeVisible(SLOW); await context.close();
});
test('a no at Google, a box that is not ticked, an answer nobody asked for, Google silent, and an empty folder without an invite: each is said, and somebody stands where they stood', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await context.newPage(); await page.goto(at(ONE));
  for (const [how, line] of [['no', 'You said no at Google.'], ['unticked', 'leave its box ticked'], ['forged', 'does not fit what was asked here'], ['yes', 'Was it another account?']] as const) { f.how = how; await google(page); await expect(page.getByText(line).first()).toBeVisible(SLOW); await seen(page, `g6-${how}`); await button(page, how === 'yes' || how === 'no' ? 'Not now' : 'Go on').click(); await expect(button(page, 'Continue with Google')).toBeVisible(); }
  f.down = true; await google(page); await expect(page.getByText('Google did not answer.').first()).toBeVisible(SLOW); expect(f.files.size).toBe(0); await context.close();
});

/** Records of the old kind, begun while the switch was off, in a browser that holds them still. `lock`: with a lock of their own, which holds the copy on the server. */
async function before(context: BrowserContext, lock = false) {
  await world('google'); const page = await context.newPage(); if (lock) { const cdp = await context.newCDPSession(page); await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } }); }
  await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await expect.poll(() => page.url()).toBe(at(ONE)); await say(page, 'Remind me to paint the fence'); await goes(page, '#/devices'); if (lock) { await button(page, 'Lock it').click(); await expect(page.getByText(/^Locked with this computer’s lock/).first()).toBeVisible(SLOW); } await expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW); return page;
}
for (const lock of [false, true]) test(`records from before Google${lock ? ' with a lock of their own' : ''}: the plain first page, one tap there clears them and begins the new ones, and nothing of the old is left here`, async ({ browser }) => {
  const context = await browser.newContext(window_), page = await before(context, lock), was = Object.keys(await world<object>('changes')); const f = await account(context); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await expect(page.getByText('This begins anew. What this device kept before goes.')).toBeVisible(); await expect(page.getByText('fence')).toHaveCount(0); await seen(page, 'g8-old');
  f.quiet = true; await inside(page); expect(f.asked.map((q) => q.get('prompt'))).toEqual(['select_account', 'none']); expect(f.files.size).toBe(1); await say(page, 'Remind me to water the plants'); await hasTask(page, 'Water the plants'); await expect(page.getByText('Paint the fence')).toHaveCount(0);
  expect(Object.keys(await world<object>('changes')).filter((x) => was.includes(x)).length, 'only its own lock may take a copy off the server').toBe(lock ? was.length : was.length - 1); await context.close();
});
test('a second device that still holds old records: the same tap clears them and brings the ones that Google opens, without an invite', async ({ browser }) => {
  const other = await browser.newContext(window_), context = await browser.newContext(window_), page = await before(context), f = await account(other); await first(other).then((x) => say(x, 'Remind me to water the plants')); const g = await account(context); g.files = f.files; g.quiet = true;
  await page.goto(at(ONE)); await inside(page); await hasTask(page, 'Water the plants'); await expect(page.getByText('Paint the fence')).toHaveCount(0); expect(f.files.size).toBe(1); await other.close(); await context.close();
});
test('old records stay where nothing would come in their place: no invite, a no at Google, Google silent, no connection to us', async ({ browser }) => {
  const context = await browser.newContext(window_), page = await before(context), f = await account(context); await page.goto(at(ONE));
  for (const [how, line] of [['yes', 'Was it another account?'], ['no', 'You said no at Google.']] as const) { f.how = how; await google(page); await expect(page.getByText(line).first()).toBeVisible(SLOW); await button(page, 'Not now').click(); }
  f.how = 'yes'; await page.goto(at(ONE, `i#${await world<string>('invite')}`)); f.down = true; await google(page); await expect(page.getByText('Google did not answer.').first()).toBeVisible(SLOW); await button(page, 'Go on').click(); f.down = false;
  await context.route('**/v1/**', (r) => r.abort()); await google(page); await expect(page.getByText(/^I could not reach|connection/i).first()).toBeVisible(SLOW); await context.unroute('**/v1/**'); await world('google'); await page.goto('about:blank'); await page.goto(at(ONE)); await hasTask(page, 'Paint the fence'); await context.close();
});
test('records that Google opens are never cleared by this road: not by another account, not by an empty folder, not without a connection to us', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await say(page, 'Remind me to water the plants'); await hasTask(page, 'Water the plants'); const key = new Map(f.files);
  // The first page is not shown to them at all, so the road is walked by its address: the question is asked as the button asks it.
  for (const [files, invite, cut] of [[new Map(), true], [new Map([['x', JSON.stringify({ v: 1, vault: 'A'.repeat(43), key: 'B'.repeat(42) + 'A' })]]), true], [new Map(), false], [new Map(), true, true]] as const) {
    f.files = new Map(files); await page.goto('about:blank'); await page.goto(at(ONE, invite ? `i#${await world<string>('invite')}` : '')); await expect(button(page, 'Continue with Google')).toHaveCount(0); await hasTask(page, 'Water the plants');
    if (cut) await context.route('**/v1/**', (r) => r.abort());
    await page.evaluate((app) => { const state = 'A'.repeat(43); sessionStorage.setItem('google-way', JSON.stringify({ how: { how: 'go' }, state, at: Date.now(), from: '' })); location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: app, redirect_uri: `${location.origin}/g`, scope: 'https://www.googleapis.com/auth/drive.appdata', state })}`); }, APP); await button(page, 'Meera').click();
    await expect(page.getByText(/Your key is not in this Google account|Was it another account|What this Google account opened was forgotten|could not reach|connection/i).first()).toBeVisible(SLOW); await button(page, /^(Not now|Go on)$/).click(); await hasTask(page, 'Water the plants'); if (cut) await context.unroute('**/v1/**');
  }
  f.files = key; const again = await context.newPage(); await again.goto(at(TWO)); await inside(again); await hasTask(again, 'Water the plants'); await context.close();
});
test('Forget everything: only an "are you sure", the key at Google opens nothing any more, and a new invite begins anew beside it', async ({ browser }) => {
  const context = await browser.newContext(window_), f = await account(context), page = await first(context); await say(page, 'Remind me to water the plants'); await goes(page, '#/you'); await button(page, 'Forget everything').click(); await page.locator('.turn, .page-in').getByRole('button', { name: /^Forget everything/ }).first().click(); await seen(page, 'g9-forget'); await button(page, 'Yes, forget it all').click(); await expect(page.getByText(/this device is empty|gone from/i).first()).toBeVisible(SLOW);
  const again = await context.newPage(); await again.goto(at(TWO)); await google(again); await expect(again.getByText('What this Google account opened was forgotten.').first()).toBeVisible(SLOW); await again.goto(at(TWO, `i#${await world<string>('invite')}`)); await inside(again); expect(f.files.size).toBe(2); await context.close();
});
