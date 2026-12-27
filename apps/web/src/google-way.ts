// To Google and back, in a browser (issue 171). None of Google's scripts is here. The whole page goes there and comes back to /g with the leave for one hidden folder behind the `#`,
// which no browser sends to a server. /g is the one address of ours whose policy lets it speak to Google's Drive, and once it is done the app is loaded afresh.
// The leave is in no record, no storage, no message to our server and no line of a log. Google is asked for no name and no address, and says none.
import { signal } from '@preact/signals';
import { arrived } from './arrival.ts';
import { COPY } from './copy.ts';
import { type Came, type Folder, type How, withGoogle } from './google-flow.ts';
import { b64 } from './google-key.ts';
import { ASKED, CAME, way } from './google-on.ts';
import { begins, begun, inviteCode, inviteDone } from './invited.ts';
import { clearOld } from './engine.ts';
import { keep } from './keep.ts';
import { cameBack, shell, step } from './lock.ts';
import { phone } from './phone.ts';

const LEAVE = 'https://www.googleapis.com/auth/drive.appdata', DRIVE = 'https://www.googleapis.com', OLD = 600_000, LONGEST = 300_000, G = COPY.keys.google;
/** `quiet`: right after something was cleared away. Google is asked without a page of its own, if it can answer so. */
interface Asked { how: How; state: string; at: number; quiet?: true; from: string }
const AGAIN = 'google-way-again';

/** Off to Google. */
export function toGoogle(how: How, quiet?: true): void {
  if (shell) { void overSheet({ how, state: '', at: 0, from: location.hash, ...(quiet ? { quiet } : {}) }); return; }
  const state = b64(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem(ASKED, JSON.stringify({ how, state, at: Date.now(), from: location.hash, ...(quiet ? { quiet } : {}) } satisfies Asked));      // without it no answer would be believed, so where nothing can be kept nobody is sent away
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: way, redirect_uri: `${location.origin}/g`, response_type: 'token', scope: LEAVE, state, prompt: quiet ? 'none' : 'select_account' })}`);
}
/** What Google sent back, if this window asked for it a moment ago. An answer that somebody else made up, with a folder of their own, finds no question that fits. A question is good for one answer. */
function answer(): { asked?: Asked; leave?: string; line?: string; again?: true } {
  const g = new URLSearchParams(arrived.way ?? ''), one = (k: string) => (g.getAll(k).length === 1 ? g.get(k)! : ''); delete arrived.way;
  let asked: Asked | undefined; try { asked = JSON.parse(sessionStorage.getItem(ASKED) ?? 'null') as Asked ?? undefined; sessionStorage.removeItem(ASKED); } catch { /* then nobody asked */ }
  const age = asked ? Date.now() - asked.at : NaN; if (!way || !asked?.state || one('state') !== asked.state || !(age >= 0 && age <= OLD)) return { line: G.notAsked };
  // It would have had to show a page: two accounts, or none signed in. Then it does.
  if (g.has('error') && asked.quiet) return { asked, again: true };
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
export type Now = { is: 'busy' } | { is: 'say'; line: string; /** Another account may do it: the same way once more. */ other?: How };
export const now = signal<Now | undefined>(undefined);
/** The end of it: the app is loaded afresh and can no longer speak to Google. What came of it is said then. */
function afresh(x: Came, to: string, how?: How): void { try { sessionStorage.setItem(CAME, JSON.stringify({ ok: x.ok, line: x.line, ...(x.other && how ? { other: how } : {}) })); } catch { /* then it is not said */ } history.replaceState(null, '', `/${to}`); location.reload(); }
/** Said once, by the page after that one. */
export function saidThen(): void {
  try { if (sessionStorage.getItem(AGAIN)) { sessionStorage.removeItem(AGAIN); now.value = { is: 'busy' }; toGoogle({ how: 'go' }, true); return; } } catch { /* nothing was kept */ }
  try { const s = sessionStorage.getItem(CAME); if (!s) return; sessionStorage.removeItem(CAME); const x = JSON.parse(s) as { ok?: unknown; line?: unknown; other?: How }; if (typeof x.line !== 'string' || !x.line) return; if (x.ok && /^(?:#\/?)?$/.test(location.hash)) cameBack.value = x.line; else now.value = { is: 'say', line: x.line, ...(x.other ? { other: x.other } : {}) }; } catch { /* nothing was kept */ }
}

let back: ReturnType<typeof answer> | undefined;
/** `first`: what the page was fetching already. A load that is cut off is a mistake nobody caught, in Safari. */
export async function turnedAway(first: Promise<unknown>): Promise<void> { back = answer(); if (back.leave) { now.value = { is: 'busy' }; return; } await first.catch(() => {}); if (back.again) { toGoogle(back.asked!.how); await new Promise(() => {}); } afresh({ ok: false, line: back.line!, ...(back.line === G.no ? { other: true as const } : {}) }, back.asked?.from ?? '', back.asked?.how); await new Promise(() => {}); }
export async function fromGoogle(engine: Promise<unknown>): Promise<void> {
  const { asked, leave } = back ?? {}; back = undefined; if (asked && leave) await through(asked, folder(leave), engine);
}
/** In the phone's own app: Google's sheet asks, and the phone does what is to be done in the folder. The page never sees the leave (decision 208). */
async function overSheet(asked: Asked): Promise<void> {
  if (now.value?.is === 'busy') return; now.value = { is: 'busy' }; const g = (await phone).google, no = (line: string) => { afresh({ ok: false, line, ...(line === G.no ? { other: true as const } : {}) }, asked.from, asked.how); };
  const got = g ? await g.ask(asked.quiet).catch(() => ({ is: 'cannot' as const, code: undefined })) : { is: 'cannot' as const, code: undefined }; if (!g || got.is !== 'yes') { no(got.is === 'no' ? G.no : got.is === 'offline' ? G.noAnswer : G.cannot(got.code)); return; }
  await through(asked, { all: async () => { const out: { id: string; words: string }[] = []; for (const id of (await g.list()).reverse()) out.push({ id, words: await g.read(id) }); return out; }, put: (words) => g.write(words), drop: (id) => g.remove(id) }, Promise.resolve());
}
async function through(asked: Asked, f: Folder, engine: Promise<unknown>): Promise<void> {
  // Whatever becomes of it, this page keeps neither its wider right nor the leave.
  const to = asked.how.how === 'go' ? '' : asked.how.how === 'out' ? '#/devices' : asked.from, end = (x: Came) => { clearTimeout(late); afresh(x, to, asked.how); }, late = setTimeout(() => { end({ ok: false, line: G.late }); }, LONGEST);
  try {
    await engine; let code: string | undefined; const here = { code: async () => code ??= await inviteCode(), done: inviteDone, begins, begun, clear: clearOld };
    const got = await withGoogle(f, asked.how, step, here); if (!got.anew) { end(got); return; }
    // This window has nothing left. The invite goes on with it, and so does the way: Google is asked again, because its leave is kept nowhere.
    if (code) await keep('invite', code); sessionStorage.setItem(AGAIN, '1'); clearTimeout(late); history.replaceState(null, '', '/'); location.reload();
  } catch { end({ ok: false, line: COPY.keys.failed }); }
}
