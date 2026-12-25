// Reading bank mail in a browser (docs/decisions/170). None of Google's scripts is here. The whole page goes to Google and comes back to /m with the leave behind the `#`,
// which no browser sends to a server. /m is the one address of ours whose policy lets it speak to Gmail, and when the mail is read the app is loaded afresh without that right.
// The leave is in no record, in no storage and in no message to our server. It stays in this file for as long as one reading takes.
import { signal } from '@preact/signals';
import type { Command, Done, Engine } from '@vidura/engine';
import { arrived } from './arrival.ts';
import { COPY } from './copy.ts';
import { demoAt } from './keep.ts';
import { came } from './mail-said.ts';
import { go } from './router.ts';

const head = demoAt === null && 'document' in globalThis ? document.querySelector<HTMLMetaElement>('meta[name=google-mail]') : null, given = head?.content ?? '', at = head?.dataset.at ?? '', shell = 'Capacitor' in globalThis;
/** Empty: switched off, and nothing offers it. In the phone's own app the phone reads, and not the page. */
export const client: string = !shell && at && at === location.origin ? given : '';
/** Google comes back to one address and no other. At any other of ours the page says where that is, and offers nothing. */
export const elsewhere: string = !shell && given && at && at !== location.origin ? at : '';
/** In the phone's app, once Google knows it. There the phone reads by itself, and the page only shows it. */
export const byPhone = shell && given === 'app';
/** What is going on, for the row of "What Vidura reads". */
export const reading = signal(false);

const ASKED = 'mail-asked', CAME = 'mail-came', OLD = 600_000;
type How = 'read' | 'stop';
interface Asked { how: How; state: string; at: number }
const fresh = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** Off to Google. `stop`: only to give the leave back, and Google shows no page for that. */
export async function toGoogle(how: How): Promise<void> {
  const { LEAVE } = await import('@vidura/money/gmail'), state = fresh(); sessionStorage.setItem(ASKED, JSON.stringify({ how, state, at: Date.now() } satisfies Asked));
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: client, redirect_uri: `${location.origin}/m`, response_type: 'token', scope: LEAVE, state, ...(how === 'stop' ? { prompt: 'none' } : {}) })}`);
}

/** What Google sent back, if this window asked for it. A page that sends somebody here with an answer of its own finds no question that fits. */
function answer(): { how: How; leave?: string; line?: string } | undefined {
  const said = arrived.mail, M = COPY.mail; delete arrived.mail; if (said === undefined) return undefined;
  let asked: Asked | undefined; try { asked = JSON.parse(sessionStorage.getItem(ASKED) ?? 'null') as Asked ?? undefined; sessionStorage.removeItem(ASKED); } catch { /* then nobody asked */ }
  const g = new URLSearchParams(said); if (!asked || !client || g.get('state') !== asked.state || Date.now() - asked.at > OLD) return { how: 'read', line: M.notAsked };
  const { how } = asked, leave = g.get('access_token'); if (g.has('error') || !leave) return { how, line: g.get('error') === 'access_denied' ? M.refused : M.failed };
  if (!(g.get('scope') ?? '').split(' ').some((x) => x.endsWith('/auth/gmail.readonly'))) return { how, line: M.notGiven };                      // the box was not ticked
  return { how, leave };
}

/** The end of it: what came of it is said by an app that was loaded afresh and can no longer speak to Google. */
function afresh(x: NonNullable<typeof came.value>): void { try { sessionStorage.setItem(CAME, JSON.stringify(x)); } catch { /* then it is not said */ } history.replaceState(null, '', '/#/reads'); location.reload(); }
export function after(): void {
  try { const s = sessionStorage.getItem(CAME); if (!s) return; sessionStorage.removeItem(CAME); const m = JSON.parse(s) as Record<string, unknown>; if (typeof m.line === 'string') came.value = { line: m.line, ...(typeof m.change === 'string' ? { change: m.change } : {}), ...(m.revoke ? { revoke: true as const } : {}) }; } catch { /* nothing to say */ }
}

const plain: RequestInit = { credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' };
let back: ReturnType<typeof answer>;
/** Google said no, or nobody had asked. Then this page has nothing to do, and is loaded afresh before the engine has begun. `first`: what the page was fetching already, which must not be cut off. */
export async function turnedAway(first: Promise<unknown>): Promise<void> { back = answer(); if (!back || back.leave) return; await first.catch(() => {}); afresh({ line: back.line!, ...(back.how === 'stop' ? { revoke: true } : {}) }); await new Promise(() => {}); }
/** Back from Google with the leave. `engine`: the records, once they are open. */
export async function fromGoogle(engine: Promise<Engine>): Promise<void> {
  const a = back; back = undefined; if (!a?.leave) return; go({ to: 'reads' }, { replace: true }); let leave: string | undefined = a.leave; delete a.leave;
  // Whatever becomes of it, this page does not keep its wider right.
  const late = setTimeout(() => { leave = undefined; afresh({ line: COPY.mail.late }); }, 900_000);
  try {
    if (a.how === 'stop') { const gone = await giveBack(leave); leave = undefined; afresh({ line: gone ? COPY.mail.gaveBack : COPY.mail.notBack, ...(gone ? {} : { revoke: true }) }); return; }
    reading.value = true; const d = await read(await engine, () => leave); leave = undefined; afresh({ line: d.line ?? COPY.mail.failed, ...(d.change ? { change: d.change } : {}) });
  } catch { leave = undefined; afresh({ line: COPY.mail.failed }); } finally { clearTimeout(late); }
}
async function read(e: Engine, leave: () => string | undefined): Promise<Done> {
  const run = (c: Command) => e.run(c), { GMAIL, gmailReader, readBox } = await import('@vidura/money/gmail'), from = Date.now();
  const on = await run({ do: 'connect', source: 'mail', on: true }); if (!on.ok) return on; const { since } = await run({ do: 'mail' });
  const ask = async (path: string) => {
    const t = leave(); if (!t) return { status: 0 };
    try { const r = await fetch(GMAIL + path, { ...plain, headers: { authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(30_000) }); return { status: r.status, ...(r.ok ? { body: await r.json() as unknown } : {}) }; } catch { return { status: 0 }; }
  };
  const got = await readBox(gmailReader(since ?? {}), ask, (ms) => new Promise((go) => { setTimeout(go, ms); }), () => leave() !== undefined);
  // An hour is all that this leave lasts, so its end says nothing about whether the person still wants this.
  return got ? run({ do: 'mail', read: { ...got, end: got.end === 'ended' ? 'later' : got.end, from } }) : { ok: false };
}
/** Google answers this without a word that a page may read. So it is asked for something afterwards, and only a no to that says that the leave is gone. */
async function giveBack(leave: string): Promise<boolean> {
  const { GMAIL } = await import('@vidura/money/gmail');
  await fetch('https://oauth2.googleapis.com/revoke', { ...plain, redirect: 'follow', method: 'POST', mode: 'no-cors', body: new URLSearchParams({ token: leave }) }).catch(() => {});
  for (let i = 0; i < 4; i++) { await new Promise((go) => { setTimeout(go, 500 * 2 ** i); }); const r = await fetch(`${GMAIL}profile?fields=emailAddress`, { ...plain, headers: { authorization: `Bearer ${leave}` } }).catch(() => undefined); if (r?.status === 401) return true; }
  return false;
}
