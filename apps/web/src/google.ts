// A Google account as a second way in (docs/decisions/140). None of Google's scripts is here. The whole page goes to Google and comes back to /g with the answer
// behind the `#`, which no browser sends to a server. /g is the one address of ours whose policy lets it speak to Google's Drive, and once it is done the app is loaded afresh.
// The word on who signed in goes to our server. The leave for the folder never does: it stays in this file, for as long as one question takes.
import type { KeyBack, KeyStep } from '@vidura/engine';
import { arrived } from './arrival.ts';
import { COPY } from './copy.ts';
import { go } from './router.ts';

const LEAVE = 'https://www.googleapis.com/auth/drive.appdata', DRIVE = 'https://www.googleapis.com', KEPT = 'google', AFTER = 'after-google', OLD = 600_000;
/** Empty: this is switched off, and no button stands anywhere. The phone's own app has no way back from there yet. */
export const client: string = 'Capacitor' in globalThis ? '' : document.querySelector<HTMLMetaElement>('meta[name=google-client]')?.content ?? '';
type How = 'add' | 'enter';
interface Kept { how: How; seed: string; state: string; at: number }
type Sign = Extract<KeyStep, { step: 'accountIn' }>['sign'];

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const fresh = () => crypto.getRandomValues(new Uint8Array(32));

/** Off to Google. What this window has to know again when it comes back waits in the window's own drawer. It opens nothing. */
export async function toGoogle(how: How): Promise<void> {
  const seed = fresh(), state = b64(fresh()), nonce = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', seed)));
  sessionStorage.setItem(KEPT, JSON.stringify({ how, seed: b64(seed), state, at: Date.now() } satisfies Kept));
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: client, redirect_uri: `${location.origin}/g`, response_type: 'id_token token', scope: `openid ${LEAVE}`, state, nonce, prompt: 'select_account' })}`);
}

/** What Google sent back, if this window asked for it. A page that sends somebody here with an answer of its own finds no question that fits. */
function answer(): { how: How; sign?: Sign; leave?: string; line?: string } | undefined {
  const said = arrived.google; delete arrived.google; if (said === undefined) return undefined;
  let kept: Kept | undefined; try { kept = JSON.parse(sessionStorage.getItem(KEPT) ?? 'null') as Kept ?? undefined; sessionStorage.removeItem(KEPT); } catch { /* then nobody asked */ }
  const g = new URLSearchParams(said), G = COPY.keys.google; if (!kept) return { how: 'enter', line: G.notAsked };
  const { how } = kept; if (g.get('state') !== kept.state || Date.now() - kept.at > OLD) return { how, line: G.notAsked };
  if (g.has('error')) return { how, line: g.get('error') === 'access_denied' ? G.no : G.failed };
  const token = g.get('id_token'), leave = g.get('access_token'); if (!token || !leave) return { how, line: G.failed };
  if (!(g.get('scope') ?? '').split(' ').includes(LEAVE)) return { how, line: G.noFolder };                       // the box for the folder was not ticked
  return { how, sign: { token, seed: unb64(kept.seed) }, leave };
}

const ask = (leave: string, at: string, more: RequestInit = {}) => fetch(DRIVE + at, { ...more, headers: { ...more.headers, authorization: `Bearer ${leave}` }, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15_000) });
const NAME = /^[\w-]{22}$/;
async function put(leave: string, file: string, half: Uint8Array): Promise<void> {
  const cut = `half-${b64(fresh())}`, part = (type: string, words: string) => `--${cut}\r\ncontent-type: ${type}\r\n\r\n${words}\r\n`;
  const r = await ask(leave, '/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${cut}` }, body: `${part('application/json', JSON.stringify({ name: file, parents: ['appDataFolder'] }))}${part('text/plain', b64(half))}--${cut}--` });
  if (!r.ok) throw new Error('not put');
}
/** undefined: it is not there. */
async function take(leave: string, file: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
  if (!NAME.test(file)) return undefined;
  const found = await ask(leave, `/drive/v3/files?${new URLSearchParams({ spaces: 'appDataFolder', q: `name = '${file}'`, fields: 'files(id)', pageSize: '1' })}`); if (!found.ok) throw new Error('not asked');
  const id = (await found.json() as { files?: { id?: string }[] }).files?.[0]?.id; if (!id) return undefined;
  const r = await ask(leave, `/drive/v3/files/${encodeURIComponent(id)}?alt=media`); if (!r.ok) throw new Error('not read');
  const words = (await r.text()).trim(); return /^[\w-]{43}$/.test(words) ? unb64(words) : undefined;
}

/** The end of it: what came of it is said on the page `to`, in an app that was loaded afresh and can no longer speak to Google. */
export function afresh(to: 'today' | 'devices' | 'enter', line: string): void { sessionStorage.setItem(AFTER, JSON.stringify({ to, line })); history.replaceState(null, '', to === 'today' ? '/' : `/#/${to}`); location.reload(); }
export function after(): { to: string; line: string } | undefined {
  try { const s = sessionStorage.getItem(AFTER); if (!s) return undefined; sessionStorage.removeItem(AFTER); const m = JSON.parse(s) as { to?: unknown; line?: unknown }; return typeof m.to === 'string' && typeof m.line === 'string' ? { to: m.to, line: m.line } : undefined; } catch { return undefined; }
}

/** Which page an answer of Google's belongs to. Asked before the first page is drawn. */
export const google: { back?: NonNullable<ReturnType<typeof answer>> } = {};
export function fromGoogle(): void { const a = answer(); if (!a) return; google.back = a; const to = a.how === 'add' ? 'devices' as const : 'enter' as const; go({ to }, { replace: true });
  // Whatever becomes of it, this page does not keep its wider leave: the end loads the app afresh, and that stops this clock.
  setTimeout(() => { delete a.leave; afresh(to, COPY.keys.google.late); }, 300_000);
}

/** Half of a new key into the folder, and then the new way in. The answer may ask for the lock: then `again` goes on without going back to Google. */
export async function addWay(step: (s: KeyStep) => Promise<KeyBack>, a: NonNullable<typeof google.back>): Promise<{ back: KeyBack; again?: () => Promise<KeyBack> }> {
  if (!a.sign || !a.leave) return { back: { ok: false, line: a.line } };
  const made = await step({ step: 'account' }), { sign } = a; if (!made.half || !made.file) return { back: made };
  try { await put(a.leave, made.file, made.half); } catch { return { back: { ok: false, line: COPY.keys.google.noPut } }; } finally { made.half.fill(0); delete a.leave; }
  const again = () => step({ step: 'accountIn', sign }); return { back: await again(), again };
}
export async function enterBy(step: (s: KeyStep) => Promise<KeyBack>, a: NonNullable<typeof google.back>): Promise<KeyBack> {
  if (!a.sign || !a.leave) return { ok: false, line: a.line };
  const at = await step({ step: 'accountFind', sign: a.sign }); if (!at.ok || !at.file) return at;
  let half: Uint8Array<ArrayBuffer> | undefined; try { half = await take(a.leave, at.file); } catch { return { ok: false, line: COPY.keys.google.noTake }; } finally { delete a.leave; }
  try { return await step({ step: 'accountEnter', half: half ?? new Uint8Array() }); } finally { half?.fill(0); }
}
