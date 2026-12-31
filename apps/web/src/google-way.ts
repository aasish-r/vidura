// To Google and back, in a browser (issue 171). None of Google's scripts is here. The whole page goes there and comes back to /g with the leave for one hidden folder behind the `#`,
// which no browser sends to a server. /g is the one address of ours whose policy lets it speak to Google's Drive, and once it is done the app is loaded afresh.
// The leave is in no record, no storage, no message to our server and no line of a log. Google is asked for no name and no address, and says none.
import { signal } from '@preact/signals';
import { arrived } from './arrival.ts';
import { COPY } from './copy.ts';
import { type Came, type Folder, type How, withGoogle } from './google-flow.ts';
import { b64 } from './google-key.ts';
import { ASKED, CAME, siteName, way } from './google-on.ts';
import { begins, begun, inviteCode, inviteDone } from './invited.ts';
import { cameBack, comes, shell, step } from './lock.ts';
import { phone } from './phone.ts';

const LEAVE = 'https://www.googleapis.com/auth/drive.appdata', DRIVE = 'https://www.googleapis.com', OLD = 600_000, LONGEST = 300_000, G = COPY.keys.google;
interface Asked { how: How; state: string; at: number; from: string }

/** Off to Google. */
export function toGoogle(how: How): void {
  if (shell) { void overSheet({ how, state: '', at: 0, from: location.hash }); return; }
  const state = b64(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem(ASKED, JSON.stringify({ how, state, at: Date.now(), from: location.hash } satisfies Asked));      // without it no answer would be believed, so where nothing can be kept nobody is sent away
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: way, redirect_uri: `${location.origin}/g`, response_type: 'token', scope: LEAVE, state, prompt: 'select_account' })}`);
}
/** What Google sent back, if this window asked for it a moment ago. An answer that somebody else made up, with a folder of their own, finds no question that fits. A question is good for one answer. */
function answer(): { asked?: Asked; leave?: string; line?: string } {
  const g = new URLSearchParams(arrived.way ?? ''), one = (k: string) => (g.getAll(k).length === 1 ? g.get(k)! : ''); delete arrived.way;
  let asked: Asked | undefined; try { asked = JSON.parse(sessionStorage.getItem(ASKED) ?? 'null') as Asked ?? undefined; sessionStorage.removeItem(ASKED); } catch { /* then nobody asked */ }
  const age = asked ? Date.now() - asked.at : NaN; if (!way || !asked?.state || one('state') !== asked.state || !(age >= 0 && age <= OLD)) return { line: G.notAsked };
  if (g.has('error')) return { asked, line: g.get('error') === 'access_denied' ? G.no : G.noAnswer };
  if (!one('scope').split(' ').includes(LEAVE)) return { asked, line: G.noFolder };                       // the box for the folder was not ticked
  return one('token_type').toLowerCase() === 'bearer' && one('access_token') ? { asked, leave: one('access_token') } : { asked, line: G.noAnswer };
}

/** The folder, over the leave. It is asked for files of this app alone, and the leave reaches no others. */
function folder(leave: string): Folder {
  const ask = async (at: string, more: RequestInit = {}): Promise<Response> => { const r = await fetch(DRIVE + at, { ...more, headers: { ...more.headers, authorization: `Bearer ${leave}` }, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`Google: ${r.status}`); return r; };
  return {
    async all() {
      const { files = [] } = await (await ask(`/drive/v3/files?${new URLSearchParams({ spaces: 'appDataFolder', fields: 'files(id)', orderBy: 'createdTime desc', pageSize: '20' })}`)).json() as { files?: { id: string }[] };
      return Promise.all(files.map(async ({ id }) => ({ id, words: await (await ask(`/drive/v3/files/${encodeURIComponent(id)}?alt=media`)).text() })));
    },
    async put(words) {
      const cut = `key-${b64(crypto.getRandomValues(new Uint8Array(16)))}`, part = (type: string, x: string) => `--${cut}\r\ncontent-type: ${type}\r\n\r\n${x}\r\n`;
      const r = await ask('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${cut}` }, body: `${part('application/json', JSON.stringify({ name: 'vidura-key.json', parents: ['appDataFolder'] }))}${part('application/json', words)}--${cut}--` });
      const { id } = await r.json() as { id?: string }; if (!id) throw new Error('no file'); return id;
    },
    async drop(id) { await ask(`/drive/v3/files/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  };
}

/** What stands on the page while this goes on, in place of every other. `say`: a line, and one button that goes on. */
export type Now = { is: 'busy' } | { is: 'say'; line: string; /** Another account may do it: the same way once more. */ other?: How; /** The phone would give Google's answer to the browser. Its own settings change that, and nothing else does. */ link?: true };
export const now = signal<Now | undefined>(undefined);
const LATER = 'google-later', DAY = 864e5;
/** The server counts days as they are in UTC. Until the next one the first page says so in place of a button that could only fail (issue 193). Somebody who gets in after all, with another account, has no more use for it. */
function enough(x: Came): void { try { if (x.later) localStorage.setItem(LATER, String((Math.floor(Date.now() / DAY) + 1) * DAY)); else if (x.ok) localStorage.removeItem(LATER); } catch { /* then the button is there, and says it again */ } }
export const enoughToday = (): boolean => { try { const left = Number(localStorage.getItem(LATER)) - Date.now(); return left > 0 && left <= DAY; } catch { return false; } };
/** The end of it: the app is loaded afresh and can no longer speak to Google. What came of it is said then. */
function afresh(x: Came, to: string, how?: How): void { enough(x); try { sessionStorage.setItem(CAME, JSON.stringify({ ok: x.ok, line: x.line, ...(x.comes ? { comes: true } : {}), ...(x.other && how ? { other: how } : {}) })); } catch { /* then it is not said */ } history.replaceState(null, '', `/${to}`); location.reload(); }
/** Said once, by the page after that one. */
export function saidThen(): void {
  try { const s = sessionStorage.getItem(CAME); if (!s) return; sessionStorage.removeItem(CAME); const x = JSON.parse(s) as { ok?: unknown; line?: unknown; other?: How; comes?: true }; if (typeof x.line !== 'string' || !x.line || x.line === G.enough) return; if (x.ok && /^(?:#\/?)?$/.test(location.hash)) { cameBack.value = x.line; comes.value = !!x.comes; } else now.value = { is: 'say', line: x.line, ...(x.other ? { other: x.other } : {}) }; } catch { /* nothing was kept */ }
}

/** Google's answer for the app on this phone came to the browser instead. Nothing of it was kept, and here nothing can be done with it. */
export function forTheApp(): void { now.value = { is: 'say', line: G.forTheApp }; }

let back: ReturnType<typeof answer> | undefined;
/** `first`: what the page was fetching already. A load that is cut off is a mistake nobody caught, in Safari. */
export async function turnedAway(first: Promise<unknown>): Promise<void> { back = answer(); if (back.leave) { now.value = { is: 'busy' }; return; } await first.catch(() => {}); afresh({ ok: false, line: back.line!, ...(back.line === G.no ? { other: true as const } : {}) }, back.asked?.from ?? '', back.asked?.how); await new Promise(() => {}); }
export async function fromGoogle(engine: Promise<unknown>): Promise<void> {
  const { asked, leave } = back ?? {}; back = undefined; if (asked && leave) await through(asked, folder(leave), engine);
}
/** In the phone's own app: Google's page asks in the browser, and the phone does what is to be done in the folder. This page never sees the leave (decision 237). */
async function overSheet(asked: Asked): Promise<void> {
  if (now.value?.is === 'busy') return; now.value = { is: 'busy' }; const g = (await phone).google, no = (line: string) => { afresh({ ok: false, line, ...(line === G.no ? { other: true as const } : {}) }, asked.from, asked.how); };
  const got = g ? await g.ask().catch(() => ({ is: 'cannot' as const })) : { is: 'cannot' as const }; if (got.is === 'link') { now.value = { is: 'say', line: G.link(siteName), other: asked.how, link: true }; return; } if (!g || got.is !== 'yes') { no(got.is === 'no' ? G.no : got.is === 'failed' ? G.noAnswer : G.cannot); return; }
  await through(asked, { all: async () => { const out: { id: string; words: string }[] = []; for (const id of (await g.list()).reverse()) out.push({ id, words: await g.read(id) }); return out; }, put: (words) => g.write(words), drop: (id) => g.remove(id) }, Promise.resolve());
}
async function through(asked: Asked, f: Folder, engine: Promise<unknown>): Promise<void> {
  // Whatever becomes of it, this page keeps neither its wider right nor the leave.
  const to = asked.how.how === 'go' ? '' : asked.how.how === 'out' ? '#/devices' : asked.from, end = (x: Came) => { clearTimeout(late); afresh(x, to, asked.how); }, late = setTimeout(() => { end({ ok: false, line: G.late }); }, LONGEST);
  try {
    await engine; end(await withGoogle(f, asked.how, step, { code: inviteCode, done: inviteDone, begins, begun }));
  } catch { end({ ok: false, line: COPY.keys.failed }); }
}
