// Reading bank mail in a browser (docs/decisions/170). None of Google's scripts is here. The whole page goes to Google and comes back to /m with the leave behind the `#`,
// which no browser sends to a server. /m is the one address of ours whose policy lets it speak to Gmail, and when the mail is read the app is loaded afresh without that right.
// The leave is in no record, in no storage and in no message to our server. It stays in this file for as long as one reading takes.
import { signal } from '@preact/signals';
import type { Command, Done, Engine } from '@vidura/engine';
type MailBody = NonNullable<Extract<Command, { do: 'mail' }>['read']>;
import { arrived } from './arrival.ts';
import { M } from './mail-copy.ts';
import { mailClient as client } from './google-on.ts';
import { came } from './mail-said.ts';
import { go } from './router.ts';

/** What is going on, for the row of "What Vidura reads". */
export const reading = signal(false);

const ASKED = 'mail-asked', CAME = 'mail-came', OLD = 600_000;
type How = 'read' | 'year' | 'stop';
interface Asked { how: How; state: string; at: number }
const fresh = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** Off to Google. `year`: for what the bank wrote before that. `stop`: only to give the leave back, and Google shows no page for that. */
export async function toGoogle(how: How): Promise<void> {
  const { LEAVE } = await import('@vidura/money/gmail'), state = fresh(); sessionStorage.setItem(ASKED, JSON.stringify({ how, state, at: Date.now() } satisfies Asked));
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: client, redirect_uri: `${location.origin}/m`, response_type: 'token', scope: LEAVE, state, ...(how === 'stop' ? { prompt: 'none' } : {}) })}`);
}

/** What Google sent back, if this window asked for it a moment ago. A page that sends somebody here with an answer of its own finds no question that fits. A question is good for one answer. */
async function answer(): Promise<{ how: How; leave?: string; line?: string } | undefined> {
  const said = arrived.mail; delete arrived.mail; if (said === undefined) return undefined;
  let asked: Asked | undefined; try { asked = JSON.parse(sessionStorage.getItem(ASKED) ?? 'null') as Asked ?? undefined; sessionStorage.removeItem(ASKED); } catch { /* then nobody asked */ }
  const g = new URLSearchParams(said), one = (k: string) => (g.getAll(k).length === 1 ? g.get(k)! : ''), age = asked ? Date.now() - asked.at : NaN;
  if (!client || !asked?.state || one('state') !== asked.state || !(age >= 0 && age <= OLD)) return { how: 'read', line: M.notAsked };
  const { how } = asked, { LEAVE } = await import('@vidura/money/gmail'); if (g.has('error') || !one('access_token')) return { how, line: g.get('error') === 'access_denied' ? M.refused : M.failed };
  // The leave is the one that was asked for: no less, no more and no other. Less is a box that was not ticked.
  if (one('scope') !== LEAVE || one('token_type').toLowerCase() !== 'bearer') return { how, line: M.notGiven };
  return { how, leave: one('access_token') };
}

/** The end of it: what came of it is said by an app that was loaded afresh and can no longer speak to Google. */
function afresh(x: NonNullable<typeof came.value>): void { try { sessionStorage.setItem(CAME, JSON.stringify(x)); } catch { /* then it is not said */ } history.replaceState(null, '', '/#/reads'); location.reload(); }
export function after(): void {
  try { const s = sessionStorage.getItem(CAME); if (!s) return; sessionStorage.removeItem(CAME); const m = JSON.parse(s) as Record<string, unknown>; if (typeof m.line === 'string') came.value = { line: m.line, ...(typeof m.change === 'string' ? { change: m.change } : {}), ...(m.revoke ? { revoke: true as const } : {}) }; } catch { /* nothing to say */ }
}

const plain: RequestInit = { credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' };
let back: Awaited<ReturnType<typeof answer>>;
/** Google said no, or nobody had asked. Then this page has nothing to do, and is loaded afresh before the engine has begun. `first`: what the page was fetching already, which must not be cut off. */
export async function turnedAway(first: Promise<unknown>): Promise<void> {
  back = await answer(); if (!back || back.leave) return; await first.catch(() => {}); afresh({ line: back.line!, ...(back.how === 'stop' ? { revoke: true } : {}) }); await new Promise(() => {}); }
/** Back from Google with the leave. `engine`: the records, once they are open. */
export async function fromGoogle(engine: Promise<Engine>): Promise<void> {
  const a = back; back = undefined; if (!a?.leave) return; go({ to: 'reads' }, { replace: true }); let leave: string | undefined = a.leave; delete a.leave;
  // Whatever becomes of it, this page does not keep its wider right.
  const late = setTimeout(() => { leave = undefined; afresh({ line: M.late }); }, 900_000);
  try {
    if (a.how === 'stop') { const gone = await giveBack(leave); leave = undefined; afresh({ line: gone ? M.gaveBack : M.notBack, ...(gone ? {} : { revoke: true }) }); return; }
    reading.value = true; const d = await (a.how === 'year' ? readYear : read)(await engine, () => leave); leave = undefined; afresh({ line: d.line ?? M.failed, ...(d.change ? { change: d.change } : {}) });
  } catch { leave = undefined; afresh({ line: M.failed }); } finally { clearTimeout(late); }
}
type Leave = () => string | undefined;
/** One question to the mailbox, and all that comes of it. An hour is all that this leave lasts, so its end says nothing about whether the person still wants this. */
async function ask(since: NonNullable<Done['since']>, leave: Leave): Promise<MailBody | undefined> {
  const { GMAIL, gmailReader, readBox } = await import('@vidura/money/gmail'), from = Date.now();
  const get = async (path: string) => {
    const t = leave(); if (!t) return { status: 0 };
    try { const r = await fetch(GMAIL + path, { ...plain, headers: { authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(30_000) }); return { status: r.status, ...(r.ok ? { body: await r.json() as unknown } : {}) }; } catch { return { status: 0 }; }
  };
  const got = await readBox(gmailReader(since), get, (ms) => new Promise((go) => { setTimeout(go, ms); }), () => leave() !== undefined);
  return got && { ...got, end: got.end === 'ended' ? 'later' : got.end, from };
}
async function read(e: Engine, leave: Leave): Promise<Done> {
  const on = await e.run({ do: 'connect', source: 'mail', on: true }); if (!on.ok) return on;
  const { since } = await e.run({ do: 'mail' }), got = await ask(since ?? { have: [] }, leave); return got ? e.run({ do: 'mail', read: got }) : { ok: false };
}
/** The year before, stretch by stretch, the newest first (#186). Each is filed when it is read, so whatever ends this leaves what was read until then, and the next time goes on from there. */
async function readYear(e: Engine, leave: Leave): Promise<Done> {
  let d: Done = { ok: false }; do {
    const { since } = await e.run({ do: 'mail', older: true }); if (!since) return d; const got = await ask(since, leave); if (!got) return d;
    d = await e.run({ do: 'mail', read: { ...got, back: since.after! } });
  } while (d.more && leave()); return d;
}
/** Google answers this without a word that a page may read. So it is asked for something afterwards, and only a no to that says that the leave is gone. */
async function giveBack(leave: string): Promise<boolean> {
  const { GMAIL } = await import('@vidura/money/gmail');
  await fetch('https://oauth2.googleapis.com/revoke', { ...plain, redirect: 'follow', method: 'POST', mode: 'no-cors', body: new URLSearchParams({ token: leave }) }).catch(() => {});
  for (let i = 0; i < 4; i++) { await new Promise((go) => { setTimeout(go, 500 * 2 ** i); }); const r = await fetch(`${GMAIL}profile?fields=emailAddress`, { ...plain, headers: { authorization: `Bearer ${leave}` } }).catch(() => undefined); if (r?.status === 401) return true; }
  return false;
}
