// Google and Gmail played, in a browser and in the phone's app: for every test about bank mail. No real mailbox is ever asked. The page runs under the rules of the real site.
import type { BrowserContext, Page } from '@playwright/test';
import { mail, ME, playGmail } from '@vidura/money/fixtures';
import { type Asked, gmailReader, readBox } from '@vidura/money';
import { AT_MAIL, HEADERS } from '../../front/policy.ts';
import { SITE } from './port.ts';
import { playShell } from './wire.ts';

export const CLIENT = '1234-abc.apps.googleusercontent.com', TOKEN = 'a-leave-that-only-the-test-knows';
export const spent = (n: string, shop: string, ends = '4321') => mail('hdfc', `Rs.${n} is debited from your HDFC Bank Credit Card ending ${ends} towards ${shop} on ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(Date.now()).replace(/ (?=\d{4}$)/, ', ')} at 00:10:00.`);

/** Google as far as this page meets it. `says`: what its page answers. */
export async function google(context: BrowserContext, mails: Parameters<typeof playGmail>[0]['mails'], says: 'yes' | 'no' | 'unticked' | 'forged' = 'yes', there = SITE, trouble?: (path: string, nth: number) => Asked | undefined) {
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
/** What Mail.kt does with its leave, played: `given` is this phone's memory of having had one. `outcome`: what becomes of Google's page. `mail` was switched on before, on another device, where `on` is set. */
export async function playLeave(page: Page, context: BrowserContext, o: { leave: 'yes' | 'ask' | 'cannot'; given?: true; outcome?: string }, mails: Parameters<typeof playGmail>[0]['mails'] = []) {
  await playApp(page, context, o.leave, mails);
  await page.addInitScript((o) => {
    const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<Record<string, unknown>> } }).Capacitor, before = c.nativePromise, g = { leave: o.leave as string, given: !!o.given, outcome: o.outcome ?? 'closed', offline: false, went: [] as string[] }; Object.assign(globalThis, { google: g, mailWent: g.went }); if (g.leave === 'yes') g.given = true;
    c.nativePromise = async (p, m, x) => {
      const got = await before(p, m, x); if (p !== 'Sources' || m === 'past' || m === 'follow') return got; const mine = ((x as { names?: string[] })?.names ?? []).includes('mail');
      if (m === 'read') { if (!mine) return got; g.went.push('read'); const raw = JSON.parse(got.raw as string) as Record<string, unknown>, mail = (globalThis as unknown as { inventedRead(): Promise<string> }).inventedRead; if (g.leave === 'cannot' || g.offline) delete raw.mail; else raw.mail = g.leave === 'yes' ? JSON.parse(await mail()) : { from: Date.now(), facts: [], seen: [], opened: 0, others: 0, end: g.given ? 'ended' : 'none' }; return { raw: JSON.stringify(raw) }; }
      if (m === 'ask' && mine) { g.went.push('ask'); if (g.outcome === 'yes') { g.leave = 'yes'; g.given = true; } if (g.outcome === 'cannot') g.leave = 'cannot'; return { ...got, mail: g.leave, mailAsked: g.outcome }; }
      return { ...got, mail: g.leave };
    };
  }, o);
  await page.exposeFunction('inventedRead', async () => { const g = playGmail({ me: ME, mails }); return JSON.stringify({ ...(await readBox(gmailReader(), (p) => g.ask(p), async () => {}))!, from: Date.now() }); });
}
/** The app on a phone whose Google says this about mail. While `mailHeld` stands on the page, the phone is still reading. */
export async function playApp(page: Page, context: BrowserContext, leave: string, mails: Parameters<typeof playGmail>[0]['mails'] = []) {
  await context.route((u) => u.origin === SITE && u.pathname === '/', async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: (await got.text()).replace('name="google-mail" content=""', 'name="google-mail" content="app" data-at="https://vidura.day"') }); }); await playShell(page);
  await page.exposeFunction('inventedPast', async (since: string) => { const g = playGmail({ me: ME, mails }); return JSON.stringify({ ...(await readBox(gmailReader(JSON.parse(since) as object), (p) => g.ask(p), async () => {}))!, from: Date.now() }); });
  const now = await (async () => { const g = playGmail({ me: ME, mails }); return { ...(await readBox(gmailReader(), (p) => g.ask(p), async () => {}))!, from: Date.now() }; })();
  await page.addInitScript(({ leave, mail }) => { const c = (globalThis as unknown as { Capacitor: { nativePromise(p: string, m: string, o?: object): Promise<unknown> } }).Capacitor, before = c.nativePromise, went: string[] = []; Object.assign(globalThis, { mailWent: went });
    c.nativePromise = async (p, m, o) => { if (p !== 'Sources') return before(p, m, o); const mine = ((o as { names?: string[] })?.names ?? []).includes('mail'); if (m === 'ask' && mine) went.push('asked'); if (m === 'follow') return {}; if (m === 'past') { went.push('past'); return { body: await (globalThis as unknown as { inventedPast(s: string): Promise<string> }).inventedPast((o as { since: string }).since) }; }
      if (m === 'read' && mine) while ((globalThis as { mailHeld?: true }).mailHeld) await new Promise((go) => { setTimeout(go, 50); });
      if (m === 'read') return { raw: JSON.stringify({ now: Date.now(), days: [], refused: [], ...(mine && leave === 'yes' ? { mail } : {}) }) }; return { calendar: 'ask', sleep: 'ask', steps: 'ask', weight: 'ask', cycle: 'ask', exercise: 'ask', screen: 'ask', mail: leave }; }; }, { leave, mail: now });
}
