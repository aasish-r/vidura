// Reading bank mail in a browser (docs/decisions/170). None of Google's scripts is here. The whole page goes to Google and comes back to /m with the leave behind the `#`,
// which no browser sends to a server. /m is the one address of ours whose policy lets it speak to Gmail, and when the mail is read the app is loaded afresh without that right.
// The leave is in no record, in no storage and in no message to our server. It stays in this file for as long as one reading takes.
import type { Command, Done, Engine, Go } from '@vidura/engine';
import type { Pace, ReadBox } from '@vidura/money/gmail';
type MailBody = NonNullable<Extract<Command, { do: 'mail' }>['read']>;
import { arrived } from './arrival.ts';
import { M } from './mail-copy.ts';
import { mailClient as client } from './google-on.ts';
import { came, far, reading } from './mail-said.ts';
import { go, place } from './router.ts';
import { placeAt } from './routes.ts';
import { hearing } from './say/draft.ts';

const ASKED = 'mail-asked', CAME = 'mail-came', OLD = 600_000, MINUTE = 60_000, STILL = 20_000;
type How = 'read' | 'year' | 'stop' | 'one';
/** The page on which it was begun, and to which the person comes back. One of these two: what a page kept is never followed anywhere else. */
export type From = 'reads' | 'money';
const AT: Record<From, { go: Go; hash: string }> = { reads: { go: { to: 'reads' }, hash: '#/reads' }, money: { go: { to: 'track', page: 'money' }, hash: '#/track/money' } };
let begun: From = 'reads';
/** They look at a place that says what came of it. */
const looksOn = (): boolean => { const p = place.value; return p.to === 'reads' || (begun === 'money' && p.to === 'track' && p.page === 'money'); };
interface Asked { how: How; state: string; at: number; from?: From; /** One mail that is to be looked at, and the page it was opened from. `quiet`: Google was asked to show no page. */ one?: { id: string; hash: string; box?: string; quiet?: true } }
const fresh = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** Off to Google. `year`: for what the bank wrote before that. `stop`: only to give the leave back, and Google shows no page for that. */
export async function toGoogle(how: How, from: From = 'reads'): Promise<void> {
  const { LEAVE } = await import('@vidura/money/gmail'), state = fresh(); sessionStorage.setItem(ASKED, JSON.stringify({ how, state, at: Date.now(), from } satisfies Asked));
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: client, redirect_uri: `${location.origin}/m`, response_type: 'token', scope: LEAVE, state, ...(how === 'stop' ? { prompt: 'none' } : {}) })}`);
}

/** To look at one mail. First without a page of Google's, which is enough while its yes still stands. Only when Google says that it needs one is it asked again with its page. */
export async function toOne(one: NonNullable<Asked['one']>): Promise<void> {
  const { LEAVE } = await import('@vidura/money/gmail'), state = fresh(); sessionStorage.setItem(ASKED, JSON.stringify({ how: 'one', state, at: Date.now(), one } satisfies Asked));
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: client, redirect_uri: `${location.origin}/m`, response_type: 'token', scope: LEAVE, state, ...(one.box ? { login_hint: one.box } : {}), ...(one.quiet ? { prompt: 'none' } : {}) })}`);
}
/** Google needs a page of its own for this. Any other no is a no. */
const NEEDS = ['interaction_required', 'login_required', 'consent_required', 'account_selection_required'];
/** The mail is fetched at this page, which may speak to Gmail, and the leave is forgotten at once. The page lets go of that right when the mail is closed, or after a quarter of an hour. */
async function showOne(one: NonNullable<Asked['one']>, leave: string): Promise<void> {
  const { fromPage, looking } = await import('./parts/one-mail.tsx'), { GMAIL, LARGEST, pathOf } = await import('@vidura/money/gmail'); go(placeAt(one.hash), { replace: true }); looking.value = { id: one.id, is: 'asks' };
  let status = 0, body: unknown; try { const r = await fetch(GMAIL + pathOf(one.id), { ...plain, headers: { authorization: `Bearer ${leave}` }, signal: AbortSignal.timeout(30_000) }); status = r.status; const text = await r.text(); if (r.ok && text.length <= LARGEST) body = JSON.parse(text) as unknown; } catch { status = 0; }
  const end = Date.now() + 15 * MINUTE, touched = touches(), goes = () => { looking.value = undefined; location.reload(); };
  // Somebody who has just answered may still want to undo that, so it waits until nobody touches anything.
  if (await fromPage(one.id, status, body, (now) => { if (now) goes(); else void still(end, touched).then(goes); })) setTimeout(goes, 15 * MINUTE); else location.reload();
}

/** What Google sent back, if this window asked for it a moment ago. A page that sends somebody here with an answer of its own finds no question that fits. A question is good for one answer. */
async function answer(): Promise<{ how: How; leave?: string; line?: string; one?: Asked['one'] } | undefined> {
  const said = arrived.mail; delete arrived.mail; if (said === undefined) return undefined;
  let asked: Asked | undefined; try { asked = JSON.parse(sessionStorage.getItem(ASKED) ?? 'null') as Asked ?? undefined; sessionStorage.removeItem(ASKED); } catch { /* then nobody asked */ }
  const g = new URLSearchParams(said), said1 = (k: string) => (g.getAll(k).length === 1 ? g.get(k)! : ''), age = asked ? Date.now() - asked.at : NaN;
  if (!client || !asked?.state || said1('state') !== asked.state || !(age >= 0 && age <= OLD)) return { how: 'read', line: M.notAsked };
  if (asked.how === 'one') {
    const { IS_ID, LEAVE } = await import('@vidura/money/gmail'), { one } = asked; if (!one || !IS_ID.test(one.id) || !one.hash.startsWith('#/')) return undefined;
    if (one.quiet && NEEDS.includes(g.get('error') ?? '')) { const { quiet: _, ...page } = one; await toOne(page); return await new Promise(() => {}); }
    return { how: 'one', one, ...(said1('scope') === LEAVE && said1('token_type').toLowerCase() === 'bearer' && said1('access_token') ? { leave: said1('access_token') } : {}) };
  }
  if (asked.from === 'money') begun = 'money';
  const { how } = asked, { LEAVE } = await import('@vidura/money/gmail'); if (g.has('error') || !said1('access_token')) return { how, line: g.get('error') === 'access_denied' ? M.refused : M.failed };
  // The leave is the one that was asked for: no less, no more and no other. Less is a box that was not ticked.
  if (said1('scope') !== LEAVE || said1('token_type').toLowerCase() !== 'bearer') return { how, line: M.notGiven };
  return { how, leave: said1('access_token') };
}

/** The end of it: what came of it is said by an app that was loaded afresh and can no longer speak to Google. */
function afresh(x: NonNullable<typeof came.value>): void { try { sessionStorage.setItem(CAME, JSON.stringify(x)); } catch { /* then it is not said */ } history.replaceState(null, '', `/${location.hash.startsWith('#/') ? location.hash : AT[begun].hash}`); location.reload(); }
/** While it reads, somebody may be on any other page of ours. The page has to be loaded afresh at the end, because only that takes away its right to speak to Google; the leave itself is forgotten before. So that waits for a moment in which
 *  nobody loses anything: they look at the mail again, or they put the app away or touch nothing for a while, and write and say nothing. Not beyond `end`: the wider right has its limit. They come back to the place where they were. */
const quiet = (end: number, touched: () => number): Promise<void> => still(end, touched, looksOn);
/** `goes`: a reason to wait no longer, though somebody is there. */
async function still(end: number, touched: () => number, goes: () => boolean = () => false): Promise<void> {
  const writes = () => { const at = document.activeElement; return hearing.value || (at instanceof HTMLElement && (at.isContentEditable || ((at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement) && !!at.value))); };
  while (Date.now() < end && (writes() || (!goes() && !document.hidden && Date.now() - touched() < STILL))) await new Promise((go) => { setTimeout(go, 500); });
}
/** When somebody last touched this page. */
function touches(): () => number { let at = Date.now(); const now = () => { at = Date.now(); }; for (const x of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll']) addEventListener(x, now, { capture: true, passive: true }); return () => at; }
export function after(): void {
  try { const s = sessionStorage.getItem(CAME); if (!s) return; sessionStorage.removeItem(CAME); const m = JSON.parse(s) as Record<string, unknown>; if (typeof m.line === 'string') came.value = { line: m.line, ...(typeof m.change === 'string' ? { change: m.change } : {}), ...(m.revoke ? { revoke: true as const } : {}) }; } catch { /* nothing to say */ }
}

const plain: RequestInit = { credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' };
let back: Awaited<ReturnType<typeof answer>>;
/** Google said no, or nobody had asked. Then this page has nothing to do, and is loaded afresh before the engine has begun. `first`: what the page was fetching already, which must not be cut off. */
export async function turnedAway(first: Promise<unknown>): Promise<void> {
  back = await answer(); if (!back || back.leave) return; if (back.one) { const { notOpened } = await import('./parts/one-mail.tsx'); await first.catch(() => {}); notOpened(back.one.id, 'no'); history.replaceState(null, '', `/${back.one.hash}`); location.reload(); await new Promise(() => {}); } await first.catch(() => {}); afresh({ line: back.line!, ...(back.how === 'stop' ? { revoke: true } : {}) }); await new Promise(() => {}); }
/** Back from Google with the leave. `engine`: the records, once they are open. */
export async function fromGoogle(engine: Promise<Engine>): Promise<void> {
  const a = back; back = undefined; if (!a?.leave) return; if (a.one) { const { one, leave } = a; delete a.leave; await showOne(one, leave); return; } go(AT[begun].go, { replace: true }); let leave: string | undefined = a.leave; delete a.leave;
  // Whatever becomes of it, this page does not keep its wider right. A minute before that the reading ends by itself, and says how far it came.
  const began = Date.now(), until = began + 14 * MINUTE, touched = touches();
  const late = setTimeout(() => { leave = undefined; afresh({ line: M.late }); }, 15 * MINUTE);
  try {
    if (a.how === 'stop') { const gone = await giveBack(leave); leave = undefined; afresh({ line: gone ? M.gaveBack : M.notBack, ...(gone ? {} : { revoke: true }) }); return; }
    reading.value = true; const e = await engine, d = await alone(() => (a.how === 'year' ? readYear : read)(e, () => leave, until)); leave = undefined; clearTimeout(late); await quiet(began + 15 * MINUTE, touched); afresh({ line: d.line ?? M.failed, ...(d.change ? { change: d.change } : {}) });
  } catch { leave = undefined; afresh({ line: M.failed }); } finally { clearTimeout(late); }
}
type Leave = () => string | undefined;
type Since = NonNullable<Done['since']>;
/** One window at a time: two would ask for the same mails and use up what Google allows for both. */
async function alone(work: () => Promise<Done>): Promise<Done> { const locks = navigator.locks as LockManager | undefined; return locks ? locks.request('mail', { ifAvailable: true }, (mine) => (mine ? work() : { ok: true, line: M.elsewhere })) : work(); }
/** One question to the mailbox, and all that comes of it. `file` keeps a piece as soon as it is read, so a page that is closed loses a minute at most. */
async function ask(since: Since, leave: Leave, o: { until: number; from: number; pace: Pace; file: (got: MailBody) => Promise<Done>; far: (read: number, of?: number) => void }): Promise<Done | undefined> {
  const { GMAIL, gmailReader, LARGEST, PIECE, readBox } = await import('@vidura/money/gmail');
  const get = async (path: string) => {
    const t = leave(); if (!t) return { status: 0 };
    try {
      const r = await fetch(GMAIL + path, { ...plain, headers: { authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(30_000) }), text = await r.text(); if (r.status === 204) return { status: 204 }; if (r.ok && text.length > LARGEST) return { status: 413 };
      // Of a no only Google's one word for it is looked at (gmail-pace.ts). One without a body we can read is a no all the same.
      let body: unknown; try { body = JSON.parse(text) as unknown; } catch { if (r.ok) return { status: 0 }; } return { status: r.status, body };
    } catch { return { status: 0 }; }
  };
  // An hour is all that this leave lasts, so its end says nothing about whether the person still wants this.
  const kept = (got: ReadBox) => o.file({ ...got, end: got.end === 'ended' ? 'later' : got.end, from: o.from });
  const got = await readBox(gmailReader({ ...since, now: Date.now() / 1000, most: Infinity, piece: PIECE, pace: o.pace }), get, (ms) => new Promise((go) => { setTimeout(go, ms); }), () => leave() !== undefined, { now: Date.now, until: o.until, piece: async (x) => (await kept(x)).ok, far: o.far });
  return got && kept(got);
}
async function read(e: Engine, leave: Leave, until: number): Promise<Done> {
  const on = await e.run({ do: 'connect', source: 'mail', on: true }); if (!on.ok) return on; const { pace } = await import('@vidura/money/gmail');
  const { since } = await e.run({ do: 'mail' }); return await ask(since ?? { have: [] }, leave, { until, from: Date.now(), pace: pace(), file: (got) => e.run({ do: 'mail', read: got }), far: (read, of) => { far.value = { read, ...(of === undefined ? {} : { of }) }; } }) ?? { ok: false };
}
/** The year before, stretch by stretch, the newest first (#186). Whatever ends this leaves what was read until then, and the next time goes on from there. How many there are in all of it is not known before the last stretch, so only what was read is said. */
async function readYear(e: Engine, leave: Leave, until: number): Promise<Done> {
  const { pace } = await import('@vidura/money/gmail'), one = pace(), from = Date.now(); let d: Done = { ok: false }, before = 0, now = 0; do {
    const { since } = await e.run({ do: 'mail', older: true }); if (!since) return d;
    // A piece that says that enough waits for an answer ends it here: `more` is missing then.
    const got = await ask(since, leave, { until, from, pace: one, file: async (x) => { d = await e.run({ do: 'mail', read: { ...x, back: since.after! } }); return x.more && !d.more ? { ...d, ok: false } : d; }, far: (read) => { now = read; far.value = { read: before + read }; } }); if (!got) return d; before += now; now = 0;
  } while (d.more && leave()); return d;      // a stretch that is begun when the time is over ends at once, and says that there is more
}
/** The same in the phone's app, where the phone asks Google and this page files what comes. No leave is in here. */
export async function yearByPhone(run: Engine['run'], past: (since: string) => Promise<{ body?: string }>): Promise<Done> {
  const from = Date.now(); let d: Done = { ok: false }; do {
    const { since } = await run({ do: 'mail', older: true }); if (!since) return d; const { body } = await past(JSON.stringify(since)), got = body && JSON.parse(body) as MailBody; if (!got) return d.ok ? { ...d, line: M.yearBroke } : { ok: false, line: M.failed };
    d = await run({ do: 'mail', read: { ...got, end: got.end === 'ended' ? 'later' : got.end, from, back: since.after! } });
  } while (d.more); return d;
}
/** Google answers this without a word that a page may read. So it is asked for something afterwards, and only a no to that says that the leave is gone. */
async function giveBack(leave: string): Promise<boolean> {
  const { GMAIL } = await import('@vidura/money/gmail');
  await fetch('https://oauth2.googleapis.com/revoke', { ...plain, redirect: 'follow', method: 'POST', mode: 'no-cors', body: new URLSearchParams({ token: leave }) }).catch(() => {});
  for (let i = 0; i < 4; i++) { await new Promise((go) => { setTimeout(go, 500 * 2 ** i); }); const r = await fetch(`${GMAIL}profile?fields=emailAddress`, { ...plain, headers: { authorization: `Bearer ${leave}` } }).catch(() => undefined); if (r?.status === 401) return true; }
  return false;
}
