// An invented Google for the tests of the way in, and what somebody does there: its page where an account is picked, and the hidden folder. Our own servers and pages are the real ones.
import type { BrowserContext } from '@playwright/test';
import { expect, type Page } from '../errors.ts';
import { mayGo } from './may-go.ts';

export const BASE = Number(process.env.WORLD ?? 4170), ONE = BASE + 11, TWO = BASE + 12, THREE = BASE + 13, SLOW = { timeout: Number(process.env.SLOW ?? 60_000) }, APP = '1234-tests.apps.googleusercontent.com', LEAVE = 'https://www.googleapis.com/auth/drive.appdata';
export const world = async <T>(name: string, more = ''): Promise<T> => { const r = await fetch(`http://localhost:${BASE + 10}/${name}/${encodeURIComponent(more)}`); if (!r.ok) throw new Error(await r.text()); return (await r.json()) as T; };
export const at = (door: number, place = '') => `http://localhost:${door}/${place}`;
export interface Folder { files: Map<string, string>; asked: URLSearchParams[]; tokens: string[]; how: 'yes' | 'no' | 'unticked' | 'forged'; down: boolean; else: string[] }
/** One Google account. Everybody whose window has it sees the same folder. */
export async function account(context: BrowserContext): Promise<Folder> {
  const f: Folder = { files: new Map(), asked: [], tokens: [], how: 'yes', down: false, else: [] }; let n = 0; await world('google', APP);
  // What a page made itself (`blob:`) has no host and goes nowhere. In Safari's engine this asks about it too, and a page whose own pictures and streams were stopped here looked like a fault of Safari's.
  await context.route((u) => u.protocol !== 'blob:' && !['localhost', 'accounts.google.com', 'www.googleapis.com'].includes(u.hostname), (r) => { f.else.push(r.request().url()); return r.abort(); });
  await context.route('https://accounts.google.com/**', async (route) => {
    const q = new URL(route.request().url()).searchParams, token = `leave-${++n}-${crypto.randomUUID()}`; f.asked.push(q); f.tokens.push(token);
    const back: Record<string, string> = f.how === 'no' ? { error: 'access_denied', state: q.get('state')! } : { state: f.how === 'forged' ? 'another' : q.get('state')!, access_token: token, token_type: 'Bearer', expires_in: '3599', scope: f.how === 'unticked' ? 'openid' : q.get('scope')! };
    await route.fulfill({ contentType: 'text/html', body: `<button onclick="location.href='${q.get('redirect_uri')}#${new URLSearchParams(back)}'">Meera</button>` });
  });
  await context.route('https://www.googleapis.com/**', async (route) => {
    const r = route.request(), u = new URL(r.url()), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': '*' }; if (r.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return; }
    if (f.down || !f.tokens.includes((r.headers().authorization ?? '').replace('Bearer ', ''))) { await route.fulfill({ status: f.down ? 503 : 401, headers: cors, body: '' }); return; }
    if (r.method() === 'POST') { const body = r.postData()!, id = `file-${crypto.randomUUID()}`; expect(body).toContain('"parents":["appDataFolder"]'); f.files.set(id, /\{"v":1[^}]*\}/.exec(body)![0]); await route.fulfill({ headers: cors, json: { id } }); return; }
    const one = /\/files\/(.+)$/.exec(u.pathname)?.[1]; if (one && r.method() === 'DELETE') { f.files.delete(one); await route.fulfill({ status: 204, headers: cors }); return; } if (one) { await route.fulfill({ headers: cors, contentType: 'application/json', body: f.files.get(one)! }); return; }
    expect(u.searchParams.get('spaces')).toBe('appDataFolder'); await route.fulfill({ headers: cors, json: { files: [...f.files.keys()].reverse().map((id) => ({ id })) } });
  });
  return f;
}
export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }), says = (page: Page, words: string | RegExp) => page.locator('main').getByText(words).first();
export const goes = (page: Page, hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
/** Only the AI reads what is said (#192), so whoever is asked for a yes gives it. */
export const say = async (page: Page, words: string) => { await page.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill(words); await page.keyboard.press('Enter'); await expect(page.locator('.turn .voice, .gutter-card .voice').first()).toBeVisible(SLOW); await mayGo(page, SLOW); };
export const hasTask = async (page: Page, name: string) => { await goes(page, '#/tasks'); await expect(page.getByText(name, { exact: true }).first()).toBeVisible(SLOW); };
export const google = async (page: Page) => { await button(page, 'Continue with Google').click(); await button(page, 'Meera').click(); };
/** And in: the app has been loaded afresh. A step taken before that would be lost with the page it was taken on. */
export const inside = async (page: Page) => { await google(page); await expect(says(page, /^(?:You are in\.|Back\. Everything is here)/)).toBeVisible(SLOW); };
export const seen = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
export const window_ = { locale: 'en-IN', timezoneId: 'Asia/Kolkata', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' as const, serviceWorkers: 'block' as const };
/** The first device: the link of an invite, one button, and in. */
export async function first(context: BrowserContext) { const page = await context.newPage(); await page.goto(at(ONE, `i#${await world<string>('invite')}`)); await expect(button(page, 'Continue with Google')).toBeVisible(SLOW); await seen(page, 'g1-first'); await inside(page); await page.waitForTimeout(1500); await seen(page, 'g2-in'); return page; }
export const seal = async (page: Page) => { await goes(page, '#/sealed'); await page.locator('.to-lock select').selectOption({ label: 'PAN' }); await page.getByLabel('Type it here').fill('ABCPE1234F'); await button(page, 'Seal it').click(); await expect(button(page, 'Show PAN')).toBeVisible(SLOW); };

/** Links into a group that wait for a day, with the one tap, as they go online. DAY_LINK=off, for the build and for the walks, plays the links of ten minutes with the six digits instead. */
export const DAY_ON = process.env.DAY_LINK !== 'off';
const digitsOf = async (p: Page): Promise<string> => (await p.locator('[data-digits] .hidden').textContent(SLOW))!.replace(/\s/g, '');
/** Whoever was invited says who they are and joins. */
export const joinsAs = async (p: Page, name: string): Promise<void> => { await p.getByLabel(DAY_ON ? 'The name they know you by' : 'Your name, if you like').fill(name); await button(p, 'Join').click(); };
/** Both look at the six digits, which are the same. With the tap they stand behind a small button. */
export const sameDigits = async (inviter: Page, other: Page, who: { inviter: string; other: string }): Promise<string> => { if (DAY_ON) { await button(inviter, `Check it is really ${who.other}`).click(SLOW); await button(other, `Check it is really ${who.inviter}`).click(SLOW); } const [x, y] = [await digitsOf(inviter), await digitsOf(other)]; expect(x).toMatch(/^\d{6}$/); expect(y).toBe(x); return x; };
/** And then the other one is let in: with one tap, or with a yes on both sides. */
export const isLetIn = async (inviter: Page, other: Page, name: string): Promise<void> => { if (!DAY_ON) { await digitsOf(inviter); await digitsOf(other); await button(inviter, 'Yes, the same').click(); await button(other, 'Yes, the same').click(); return; } await expect(inviter.getByRole('heading', { level: 1 }).last()).toHaveText(`Somebody opened your link as “${name}”`, SLOW); await inviter.waitForTimeout(800); await inviter.getByRole('button', { name: `Let ${name} in`, exact: true }).click(); await expect(says(inviter, `${name} is in `)).toBeVisible(SLOW); };
