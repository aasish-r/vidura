// One person with one Google account (#171): she begins in a browser, and the phone's own app opens the same records, with one button and nothing typed. The server is ours in every line. Google and the phone are invented,
// and both reach the same hidden folder, which only the real Google can promise (decision 208).
import { mayGo } from './may-go.ts';
import type { BrowserContext, Page } from '@playwright/test';
import { AT_WAY } from '../../../front/policy.ts';
import { expect, test } from '../errors.ts';
import { playShell } from '../wire.ts';

const BASE = Number(process.env.WORLD ?? 4170), WEB = `http://localhost:${BASE + 11}`, APP = `http://localhost:${BASE + 12}`, SLOW = { timeout: 20_000 }, CLIENT = '1-a.apps.googleusercontent.com', DRIVE = 'https://www.googleapis.com';
const world = async <T>(name: string, more = ''): Promise<T> => (await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`)).json() as Promise<T>;
const go = (page: Page) => page.getByRole('button', { name: 'Continue with Google', exact: true }), bar = (page: Page) => page.getByRole('textbox', { name: 'Tell Vidura, or ask' });
/** Only the AI reads what is said (#192), so whoever is asked for a yes gives it. */
const say = async (page: Page, words: string) => { await bar(page).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(SLOW); await mayGo(page, SLOW); };
/** She is in, and the page has loaded itself afresh. The bar stands there a moment before that, and what is typed then goes with the page. */
const isIn = async (page: Page) => { await expect(page.locator('main').getByText(/^(?:You are in\.|Back\. Everything is here)/).first()).toBeVisible(SLOW); await expect(bar(page)).toBeVisible(SLOW); };
const meta = (html: string, at: string) => html.replace('<meta name="google-way" content="" />', `<meta name="google-way" content="${CLIENT}" data-at="${at}" />`);
type Files = Map<string, string>;

/** Google, as a browser meets it: its page, which says yes at once, and the folder behind the leave. */
async function googleOnTheWeb(context: BrowserContext, files: Files) {
  await context.route((u) => u.origin === WEB && ['/', '/i', '/g'].includes(u.pathname), async (r) => { const got = await r.fetch({ url: `${WEB}/` }), way = new URL(r.request().url()).pathname === '/g'; await r.fulfill({ response: got, headers: { ...got.headers(), ...(way ? { 'content-security-policy': AT_WAY } : {}) }, body: meta(await got.text(), WEB) }); });
  // The page goes back by itself: a redirect would go past the stand-ins above.
  await context.route('https://accounts.google.com/**', async (r) => { const q = new URL(r.request().url()).searchParams; const back = `${q.get('redirect_uri')}#${new URLSearchParams({ access_token: 'invented', token_type: 'Bearer', scope: q.get('scope')!, state: q.get('state')! })}`; await r.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(back)})</script>` }); });
  await context.route(`${DRIVE}/**`, async (r) => {
    const u = new URL(r.request().url()), how = r.request().method(), id = decodeURIComponent(u.pathname.split('/').at(-1)!), open = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }; if (how === 'OPTIONS') { await r.fulfill({ status: 204, headers: open }); return; }
    const json = (x: object) => r.fulfill({ json: x, headers: open });
    if (how === 'POST') { const parts = r.request().postData()!.split('\r\n\r\n'), made = `web-${crypto.randomUUID()}`; expect(parts[1]).toContain('"vidura-key.json"'); files.set(made, parts[2].split('\r\n--')[0]); await json({ id: made }); }
    else if (how === 'DELETE') { files.delete(id); await r.fulfill({ status: 204, headers: open }); } else if (id === 'files') await json({ files: [...files.keys()].reverse().map((x) => ({ id: x })) }); else await r.fulfill({ body: files.get(id)!, headers: open });
  });
}
/** The app on her phone: the same built files, with the phone behind them. Inside it the page may speak to Vidura's own address, and that is the server of this test. */
async function phoneApp(page: Page, files: Files) {
  await page.exposeFunction('inventedGoogle', (m: string, o: { id?: string; text?: string }) => { if (m === 'write') { const id = `app-${crypto.randomUUID()}`; files.set(id, o.text!); return { id }; } if (m === 'remove') { files.delete(o.id!); return {}; } return m === 'ask' ? { is: 'yes' } : m === 'list' ? { ids: [...files.keys()] } : { text: files.get(o.id!) }; });
  await playShell(page); await page.addInitScript(() => {
    const g = globalThis as unknown as { inventedGoogle(m: string, o: object): Promise<unknown>; Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }, was = g.Capacitor.nativePromise;
    g.Capacitor.nativePromise = async (p, m, o = {}) => { const x = o as { which: string; seed: string }; if (p === 'Google') return g.inventedGoogle(m, o); if (p === 'Keys' && m === 'save') { localStorage.setItem(`seed-${x.which}`, x.seed); return {}; } if (p === 'Keys' && m === 'load') { const seed = localStorage.getItem(`seed-${x.which}`); return seed ? { seed } : {}; } return was(p, m, o); };
  });
  // The page loads itself afresh on the way in, and what it was still fetching then is dropped.
  const dropped = (e: Error) => { if (!/disposed|closed|already handled|not found/i.test(e.message)) throw e; };
  await page.route((u) => u.origin === APP, async (r) => { try {
    const got = await r.fetch(), type = got.headers()['content-type'] ?? '', headers = { ...got.headers() }; delete headers['content-security-policy']; delete headers['content-length'];
    if (/html/.test(type)) await r.fulfill({ response: got, headers, body: meta(await got.text(), 'https://localhost') }); else if (/javascript/.test(type)) await r.fulfill({ response: got, headers, body: (await got.text()).replaceAll('vidura.day', 'localhost') }); else await r.fulfill({ response: got, headers });
  } catch (e) { dropped(e as Error); } });
  await page.route('https://localhost/**', async (r) => { const open = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') { await r.fulfill({ status: 204, headers: open }); return; } const got = await r.fetch({ url: r.request().url().replace('https://localhost', APP) }); await r.fulfill({ response: got, headers: { ...got.headers(), ...open } }); });
}

test('she begins in a browser, and the app on her phone opens the same records with the same button', async ({ context, page }) => {
  const files: Files = new Map(); await googleOnTheWeb(context, files);
  await page.goto(`${WEB}/i#${await world<string>('invite')}`); await go(page).click(); await isIn(page); expect([...files.keys()], 'one key in the folder').toHaveLength(1); const [mine] = files.keys();
  await say(page, 'Remind me to water the plants'); await page.evaluate(() => { location.hash = '#/devices'; }); await expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW);
  const app = await context.newPage(); await phoneApp(app, files); await app.goto(APP); await go(app).click(); await isIn(app); expect(new URL(app.url()).origin).toBe(APP);
  await app.evaluate(() => { location.hash = '#/tasks'; }); await expect(app.getByText('Water the plants', { exact: true }).first()).toBeVisible(SLOW); expect([...files.keys()], 'and it is still the one key').toEqual([mine]);
  // No part of the key went to our server.
  const key = (JSON.parse([...files.values()][0]) as { key: string }).key; expect(await world('holds', key)).toEqual([]); await app.unrouteAll({ behavior: 'ignoreErrors' });
});
test('she begins in the app with an invite, and a browser opens the same records; what is said there comes to the phone', async ({ context, page }) => {
  const files: Files = new Map(), app = await context.newPage(); await phoneApp(app, files); await app.goto(`${APP}/i#${await world<string>('invite')}`); await go(app).click(); await isIn(app); expect([...files.keys()]).toEqual([expect.stringMatching(/^app-/)]); const [mine] = files.keys();
  await say(app, 'Remind me to water the plants'); await app.evaluate(() => { location.hash = '#/devices'; }); await expect(app.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW);
  await googleOnTheWeb(context, files); await page.goto(WEB); await go(page).click(); await isIn(page); await page.evaluate(() => { location.hash = '#/tasks'; }); await expect(page.getByText('Water the plants', { exact: true }).first()).toBeVisible(SLOW);
  await page.evaluate(() => { location.hash = '#/'; }); await say(page, 'Remind me to oil the gate'); await page.evaluate(() => { location.hash = '#/devices'; }); await expect(page.locator('.title p')).toHaveText(/^Last locked copy: /, SLOW);
  await app.reload(); await app.evaluate(() => { location.hash = '#/tasks'; }); await expect(app.getByText('Oil the gate', { exact: true }).first()).toBeVisible(SLOW); expect([...files.keys()]).toEqual([mine]); await app.unrouteAll({ behavior: 'ignoreErrors' });
});
