// Groups (issue 169), walked by two people with an app of their own each and our own server between them: from the tap on "Make a group" to a thing that both see, and out again.
import { mayGo, taken } from './may-go.ts';
import AxeBuilder from '@axe-core/playwright';
import type { Browser, BrowserContext } from '@playwright/test';
import { decode, encode } from '../../../../packages/sync/src/cbor.ts';
import { expect, type Page, test } from '../errors.ts';

const BASE = Number(process.env.WORLD ?? 4170), ONE = BASE + 11, SLOW = { timeout: 60_000 };
const world = async <T>(name: string, more = ''): Promise<T> => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return (await r.json()) as T; };
const at = (place = '') => `http://localhost:${ONE}/${place}`, goes = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }), says = (page: Page, words: string | RegExp) => page.locator('main').getByText(words).first();
const say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(SLOW); await mayGo(page, SLOW); };
/** Every page somebody meets on the way is also looked over: by the rules for people who hear it or go by keyboard, and for something cut off at the side, as it stands and with letters twice as large. */
async function wellMade(page: Page, name: string) {
  const all = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); expect.soft(all.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), name).toEqual([]);
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); expect.soft(await over(), `${name}: cut off`).toBeLessThanOrEqual(0);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); expect.soft(await over(), `${name}, twice as large: cut off`).toBeLessThanOrEqual(0); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-large.png` }); await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
}
const seen = async (page: Page, name: string) => { await wellMade(page, name); if (process.env.SHOTS) { await page.waitForTimeout(300); await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); } };
const usual = { locale: 'en-IN', timezoneId: 'Asia/Kolkata', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' as const, serviceWorkers: 'block' as const };
/** Everything a page keeps where somebody could find it later: its address, its history, and what it has stored outside the locked records. */
const left = (page: Page) => page.evaluate(() => JSON.stringify([location.href, history.state, { ...sessionStorage }, { ...localStorage }]));

/** Somebody with a browser of their own, an invite and a lock, for whom groups are switched on. */
async function person(browser: Browser): Promise<{ page: Page; context: BrowserContext }> {
  const context = await browser.newContext(usual); const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable'); await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true, hasPrf: true } });
  await page.goto(at(`i#${await world<string>('invite')}`)); await taken(page, () => button(page, 'I am 18 or over. Use my invite').click()); await say(page, 'Remind me to water the plants'); await goes(page, '#/devices'); await button(page, 'Lock it').click(); await expect(says(page, /^Locked with/)).toBeVisible(SLOW); return { page, context };
}
async function makes(page: Page, name: string, from: string) { await goes(page, '#/groups'); await button(page, 'Make a group').click(); await page.getByLabel('What it is called').fill(name); await page.getByLabel('Your name, if you like').fill(from); await button(page, 'Make it').click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(name, SLOW); }
/** The link as the other phone's camera would read it. The page has it only in its memory, so it is taken where it is sent. */
async function linkOf(page: Page): Promise<string> { await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (x: { url: string }) => { (window as unknown as { sent: string }).sent = x.url; } }); }); await button(page, 'Send the link').click(); return page.evaluate(() => (window as unknown as { sent: string }).sent); }
const digits = async (page: Page) => (await page.locator('[data-digits] .hidden').textContent(SLOW))!.replace(/\s/g, '');

test('from an empty app: a group is made, somebody comes in by the link and the same six digits, and what one says the other ticks; then one goes', async ({ browser }) => {
  const a = await person(browser), b = await person(browser), meera = a.page, arjun = b.page;
  await goes(meera, '#/you'); await meera.getByRole('link', { name: /Your groups/ }).click(); await expect(says(meera, 'Each one is separate.')).toBeVisible(); await makes(meera, 'Flat 402', 'Meera'); await seen(meera, 'r1-empty');
  await button(meera, 'Add milk to the Flat 402 list').click(); await expect(meera.getByRole('textbox', { name: 'Tell Vidura, or ask' })).toHaveValue('Add milk to the Flat 402 list'); await meera.keyboard.press('Enter'); await expect(meera.locator('.turn .voice').first()).toContainText('Flat 402', SLOW); await expect(meera.locator('.shared-row')).toContainText('Milk'); await seen(meera, 'r2-said');
  // Letting somebody in.
  await goes(meera, '#/groups'); await meera.getByRole('link', { name: /Flat 402/ }).click(); await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); await seen(meera, 'r3-invite'); const link = await linkOf(meera), secret = link.split('#')[1]; expect(link).toMatch(/^http:\/\/localhost:\d+\/with#/); expect(await left(meera)).not.toContain(secret.slice(0, 20));
  await arjun.goto('about:blank'); await arjun.goto(link); await expect(arjun.getByRole('heading', { level: 1 })).toHaveText('Meera wants to share Flat 402 with you', SLOW); expect(await left(arjun)).not.toContain(secret.slice(0, 20)); await seen(arjun, 'r4-join');
  // Whoever looks at something else first finds the invitation again, and nothing of it lies on the device meanwhile.
  await goes(arjun, '#/groups'); await expect(arjun.getByRole('heading', { level: 1 })).not.toContainText('wants to share'); expect(await left(arjun)).not.toContain(secret.slice(0, 20)); await goes(arjun, '#/join'); await expect(arjun.getByRole('heading', { level: 1 })).toHaveText('Meera wants to share Flat 402 with you', SLOW);
  await arjun.getByLabel('Your name, if you like').fill('Arjun'); await button(arjun, 'Join').click(); const [x, y] = [await digits(meera), await digits(arjun)]; expect(x).toMatch(/^\d{6}$/); expect(y).toBe(x); await seen(meera, 'r5-digits'); await seen(arjun, 'r5-digits-new');
  for (const p of [meera, arjun]) expect(await left(p)).not.toContain(x); await button(meera, 'Yes, the same').click(); await button(arjun, 'Yes, the same').click();
  await expect(arjun.getByRole('heading', { level: 1 })).toHaveText('Flat 402', SLOW); await expect(says(arjun, 'Milk')).toBeVisible(SLOW); await seen(arjun, 'r6-in'); await expect(says(meera, /Flat 402/)).toBeVisible(SLOW); await seen(meera, 'r6-in-old');
  // He takes it and ticks it, on Tasks; she sees both.
  await goes(arjun, '#/tasks'); await arjun.getByRole('link', { name: /Shared/ }).click(); await expect(says(arjun, 'One shared')).toBeVisible(); await seen(arjun, 'r7-shared'); await arjun.locator('.shared-row .row-in').click(); await button(arjun, 'I’ll take it').click(); await expect(arjun.locator('.shared-row .right')).toHaveText('you have it');
  await goes(meera, '#/groups'); await meera.getByRole('link', { name: /Flat 402/ }).click(); await expect(meera.locator('.shared-row .right')).toHaveText('Arjun has it', SLOW); await arjun.getByRole('checkbox', { name: 'Done: Milk' }).click(); await expect(says(arjun, 'Nothing is open in your groups.')).toBeVisible(SLOW);
  await expect(says(meera, 'Done: 1')).toBeVisible(SLOW); await button(arjun, 'Undo').click(); await expect(arjun.locator('.shared-row')).toContainText('Milk'); await expect(meera.locator('.shared-list .shared-row')).toContainText('Milk', SLOW); await seen(meera, 'r8-group');
  // Nobody at the server can read any of it.
  // The four letters of "Milk" stand in locked bytes by chance now and then, so the sentence is looked for, and "Oat milk" once it is called that.
  for (const w of ['milk to the', 'Flat 402', 'Arjun']) expect(await world('holds', w), w).toEqual([]);
  await meera.locator('.shared-list .row-in').click(); await button(meera, 'Change it').click(); await seen(meera, 'r9-edit'); await meera.getByLabel('What', { exact: true }).fill('Oat milk'); await button(meera, 'Keep it so').click(); await goes(arjun, '#/groups'); await arjun.getByRole('link', { name: /Flat 402/ }).click(); await expect(says(arjun, 'Oat milk')).toBeVisible(SLOW); expect(await world('holds', 'Oat milk')).toEqual([]);
  await meera.locator('.group-row').getByRole('button', { name: /Arjun/ }).click(); await meera.getByRole('link', { name: 'Take Arjun out of the group', exact: true }).click(); await expect(meera.getByRole('heading', { level: 1 })).toHaveText('Take Arjun out of Flat 402?'); await seen(meera, 'r10-out'); await button(meera, 'Take Arjun out').click(); await expect(says(meera, 'Arjun gets nothing new from Flat 402 now.')).toBeVisible(SLOW);
  await expect(says(arjun, /Nothing new comes here any more/)).toBeVisible(SLOW); await expect(says(arjun, 'Oat milk')).toBeVisible(); await seen(arjun, 'r11-over'); await button(arjun, 'Clear it away').click(); await expect(says(arjun, 'Each one is separate.')).toBeVisible(); await expect(arjun.getByRole('link', { name: /Flat 402/ })).toHaveCount(0);
  await a.context.close(); await b.context.close();
});
test('"assign it to sister": who that is is asked once, and the name is theirs alone', async ({ browser }) => {
  const a = await person(browser), b = await person(browser), meera = a.page, arjun = b.page; await makes(meera, 'Flat 402', 'Meera'); await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); const link = await linkOf(meera);
  await arjun.goto('about:blank'); await arjun.goto(link); await arjun.getByLabel('Your name, if you like').fill('Arjun'); await button(arjun, 'Join').click(); await digits(meera); await digits(arjun); await button(meera, 'Yes, the same').click(); await button(arjun, 'Yes, the same').click(); await expect(arjun.getByRole('heading', { level: 1 })).toHaveText('Flat 402', SLOW);
  // By its page: a tap on one of the others opens what she calls him.
  await goes(meera, '#/groups'); await meera.getByRole('link', { name: /Flat 402/ }).click(); await button(meera, /Arjun/).click(); await seen(meera, 'g1-call'); await meera.getByLabel('What you call them').fill('brother'); await button(meera, 'Save').click(); await expect(button(meera, /brother/)).toContainText('Calls themselves Arjun'); await seen(meera, 'g2-called');
  // By a sentence: nobody there is called so, and the answer is kept.
  await say(meera, 'Add milk to the Flat 402 list'); await say(meera, 'Assign it to sister'); await expect(says(meera, /Nobody in Flat 402 is called “sister”/)).toBeVisible(SLOW); await seen(meera, 'g3-who'); await button(meera, /brother/).click(); await expect(says(meera, /as “sister” now/)).toBeVisible(SLOW);
  await expect(says(arjun, 'Milk')).toBeVisible(SLOW); for (const w of ['sister', 'brother']) { await expect(arjun.locator('body')).not.toContainText(w); expect(await world('holds', w), w).toEqual([]); } await a.context.close(); await b.context.close();
});
test('whoever leaves the page of an invite takes the link back, and a no on either side lets nobody in', async ({ browser }) => {
  const a = await person(browser), b = await person(browser), meera = a.page, arjun = b.page; await makes(meera, 'Flat 402', 'Meera');
  await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); const first = await linkOf(meera); await goes(meera, '#/groups'); await expect(says(meera, 'Each one is separate.')).toBeVisible();
  const goesIn = async (link: string) => { await arjun.goto('about:blank'); await arjun.goto(link); await arjun.getByLabel('Your name, if you like').fill('Arjun'); await button(arjun, 'Join').click(); };
  await goesIn(first); await arjun.waitForTimeout(4000); await expect(arjun.locator('[data-digits]'), 'nobody stands behind the first link any more').toHaveCount(0); await expect(meera.locator('[data-digits]')).toHaveCount(0);
  await meera.getByRole('link', { name: /Flat 402/ }).click(); await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); await goesIn(await linkOf(meera)); await digits(meera); await digits(arjun); await button(meera, 'No, stop').click(); await expect(says(meera, 'Stopped. Nobody was let in.')).toBeVisible(SLOW);
  await button(arjun, 'Yes, the same').click(); await expect(says(arjun, /said no|did not find each other/)).toBeVisible(SLOW); await seen(arjun, 'r12-no'); await goes(arjun, '#/groups'); await expect(says(arjun, 'Each one is separate.')).toBeVisible(); await expect(arjun.getByRole('link', { name: /Flat 402/ })).toHaveCount(0);
  await a.context.close(); await b.context.close();
});
test('with two groups a sentence that names none is asked about, and nothing is shared before; an answer says which group it is from, and whose words they are', async ({ browser }) => {
  const a = await person(browser), page = a.page; await makes(page, 'Flat 402', 'Meera'); await makes(page, 'Parents', 'Meera'); await goes(page, '#/groups'); await seen(page, 's1-list'); await expect(page.locator('.group-row')).toHaveCount(2);
  await say(page, 'Add milk to our list'); for (const x of ['Flat 402', 'Parents', 'Only mine']) await expect(button(page, x)).toBeVisible(); await seen(page, 's2-whose'); await goes(page, '#/tasks/shared'); await expect(says(page, 'Nothing is open in your groups.')).toBeVisible();
  await say(page, 'Add eggs to our list'); await button(page, 'Parents').click(); await expect(page.locator('.shared-row')).toContainText('Eggs', SLOW); await seen(page, 's3-chosen'); await goes(page, '#/tasks/shared'); await expect(page.locator('.group-head')).toHaveText(/Parents/); await expect(page.locator('.shared-row')).toHaveCount(1);
  await say(page, 'Tell Parents Mr Rao came for the geyser'); await say(page, 'What did Parents say about the geyser?'); await expect(page.locator('.from-group')).toContainText('geyser', SLOW); await expect(page.locator('main')).toContainText('From Parents'); await expect(page.locator('main')).toContainText('Only the people in Parents see this.'); await seen(page, 's4-answer');
  await a.context.close();
});
/** Everybody has a Google account of their own here, so everybody a folder of their own. Only as much of Google as the way in meets (google-way.spec.ts plays the rest). */
async function withGoogle(browser: Browser): Promise<{ page: Page; context: BrowserContext }> {
  await world('google', '1234-tests.apps.googleusercontent.com'); const context = await browser.newContext(usual), files = new Map<string, string>();
  await context.route('https://accounts.google.com/**', async (r) => { const q = new URL(r.request().url()).searchParams, back = new URLSearchParams({ state: q.get('state')!, access_token: 'a-leave', token_type: 'Bearer', expires_in: '3599', scope: q.get('scope')! }); await r.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${q.get('redirect_uri')}#${back}`)})</script>` }); });
  await context.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': '*' }, one = /\/files\/(.+)$/.exec(new URL(r.url()).pathname)?.[1]; if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (r.method() === 'POST') { const id = `file${files.size + 1}`; files.set(id, /\{"v":1[^}]*\}/.exec(r.postData()!)![0]); return route.fulfill({ headers: cors, json: { id } }); }
    return one ? route.fulfill({ headers: cors, contentType: 'application/json', body: files.get(one)! }) : route.fulfill({ headers: cors, json: { files: [...files.keys()].map((id) => ({ id })) } });
  });
  const page = await context.newPage(); await page.goto(at(`i#${await world<string>('invite')}`)); await button(page, 'Continue with Google').click(); await expect(says(page, 'You are in.')).toBeVisible(SLOW); await say(page, 'Remind me to water the plants'); return { page, context };
}
test('with Google as the way in nobody is asked for a lock on the way into a group, and whoever has no records yet is told that signing in comes first', async ({ browser }) => {
  try {
    const a = await withGoogle(browser), b = await withGoogle(browser), meera = a.page, arjun = b.page; await makes(meera, 'Flat 402', 'Meera'); await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); const link = await linkOf(meera);
    const c = await browser.newContext(usual), stranger = await c.newPage(); await stranger.goto(link); await expect(button(stranger, 'Continue with Google')).toBeVisible(SLOW); await expect(says(stranger, 'Then the group you were invited to opens.')).toBeVisible(); expect(await left(stranger)).not.toContain(link.split('#')[1].slice(0, 20)); await c.close();
    await arjun.goto('about:blank'); await arjun.goto(link); await arjun.getByLabel('Your name, if you like').fill('Arjun'); await button(arjun, 'Join').click(); expect(await digits(arjun)).toBe(await digits(meera)); await button(meera, 'Yes, the same').click(); await button(arjun, 'Yes, the same').click(); await expect(arjun.getByRole('heading', { level: 1 })).toHaveText('Flat 402', SLOW);
    await goes(meera, '#/groups'); await meera.getByRole('link', { name: /Flat 402/ }).click(); await meera.locator('.group-row').getByRole('button', { name: /Arjun/ }).click(); await meera.getByRole('link', { name: 'Take Arjun out of the group', exact: true }).click(); await button(meera, 'Take Arjun out').click(); await expect(says(meera, 'Arjun gets nothing new from Flat 402 now.')).toBeVisible(SLOW); await a.context.close(); await b.context.close();
  } finally { await world('google'); }
});
test('one piece of a group does not open: the page says so in place of "no connection", and one tap goes on', async ({ browser }) => {
  const a = await person(browser), b = await person(browser), meera = a.page, arjun = b.page; await makes(meera, 'Flat 402', 'Meera'); await button(meera, 'Invite somebody').click(); await expect(meera.locator('.code')).toBeVisible(SLOW); const link = await linkOf(meera);
  await arjun.goto('about:blank'); await arjun.goto(link); await arjun.getByLabel('Your name, if you like').fill('Arjun'); await button(arjun, 'Join').click(); await digits(meera); await digits(arjun); await button(meera, 'Yes, the same').click(); await button(arjun, 'Yes, the same').click(); await expect(arjun.getByRole('heading', { level: 1 })).toHaveText('Flat 402', SLOW); await arjun.waitForTimeout(4000);
  // What comes to her from now on is changed on its way. His page has the group open and writes one more thing there.
  await goes(meera, '#/groups'); await a.context.route('**/v1/pull', async (r) => { const got = await r.fetch(), body = await got.body(); let out = body; try { const x = decode(new Uint8Array(body)) as { rows?: { box?: Uint8Array }[] }; for (const row of x.rows ?? []) if (row.box) row.box[row.box.length - 9] ^= 255; out = Buffer.from(encode(x as never)); } catch { /* not of ours */ } await r.fulfill({ response: got, body: out }); });
  await say(arjun, 'Add milk to the Flat 402 list'); await meera.getByRole('link', { name: /Flat 402/ }).click(); await expect(meera.locator('[data-stuck]')).toContainText('does not open here', SLOW); await seen(meera, 's1-stuck');
  // Only that one piece was bad. She goes on, and his device, which has what was in it, writes it down afresh.
  await a.context.unroute('**/v1/pull'); await button(meera, 'Go on without it').click(); await expect(meera.locator('[data-stuck]')).toHaveCount(0, SLOW); await expect(meera.locator('.shared-list')).toContainText('Milk', SLOW); await a.context.close(); await b.context.close();
});
