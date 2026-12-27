// Reading a Google calendar in a browser (docs/decisions/200). None of Google's scripts is here. The whole page goes to Google and comes back to /calendar with the leave behind the `#`,
// which no browser sends to a server. /calendar is the one address of ours whose policy lets it ask Google for events, and when they are read the app is loaded afresh without that right.
// The leave is in no record, in no storage, in no message to our server and in no line of a log. It stays in this file for as long as one reading takes.
import type { Engine } from '@vidura/engine';
import { type Answer, EVENTS, LEAVE, readGoogle } from '@vidura/phone/google';
import { arrived } from './arrival.ts';
import { COPY } from './copy.ts';
import { client, given, mayTry, passing, SAID } from './google-on.ts';
import { go, place } from './router.ts';
import { address, type Place, placeAt } from './routes.ts';

const ASKED = 'google-asked', CAME = SAID, OLD = 600_000, LONGEST = 900_000, M = COPY.google;
type How = 'read' | 'stop';
/** `from`: the page it was asked on, and the one to come back to: the day or the week. From anywhere else it is "What Vidura reads". */
interface Asked { how: How; state: string; at: number; from?: string }
const home = (from: unknown): Place => { const p = typeof from === 'string' ? placeAt(from) : undefined; return p && (p.to === 'today' || p.to === 'day' || p.to === 'week') ? p : { to: 'reads' }; };
let to: Place = { to: 'reads' };
/** What is said when the app is back. `there`: the leave still stands at Google, with the way to its page. */
export interface Came { line: string; there?: true }
const fresh = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** Off to Google. `stop`: only to give the leave back, and Google shows no page for that. */
export function toGoogle(how: How): void {
  const state = fresh(); sessionStorage.setItem(ASKED, JSON.stringify({ how, state, at: Date.now(), from: address(place.value) } satisfies Asked));          // without it no answer would be believed, so where nothing can be kept nobody is sent away
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: client, redirect_uri: `${location.origin}/calendar`, response_type: 'token', scope: LEAVE, state, ...(how === 'stop' ? { prompt: 'none' } : {}) })}`);
}

/** What Google sent back, if this window asked for it a moment ago. Anybody can send somebody here with an answer of their own, and with it a calendar of their own: that one finds no question that fits. A question is good for one answer. */
function answer(): { how: How; leave?: string; line?: string } {
  const said = arrived.google ?? ''; delete arrived.google;
  let asked: Asked | undefined; try { asked = JSON.parse(sessionStorage.getItem(ASKED) ?? 'null') as Asked ?? undefined; sessionStorage.removeItem(ASKED); } catch { /* then nobody asked */ }
  const g = new URLSearchParams(said), one = (k: string) => (g.getAll(k).length === 1 ? g.get(k)! : ''), age = asked ? Date.now() - asked.at : NaN;
  if (!client || !asked?.state || one('state') !== asked.state || !(age >= 0 && age <= OLD)) return { how: 'read', line: M.notAsked };
  const { how } = asked; to = home(asked.from); if (g.has('error')) return { how, line: g.get('error') === 'access_denied' ? M.refused : M.failed() };
  // The leave is the one that was asked for: no less, no more and no other.
  if (one('scope') !== LEAVE || one('token_type').toLowerCase() !== 'bearer' || !one('access_token')) return { how, line: M.otherLeave };
  return { how, leave: one('access_token') };
}

/** The end of it: what came of it is said by an app that was loaded afresh and can no longer speak to Google. */
function afresh(x?: Came): void { try { if (x) sessionStorage.setItem(CAME, JSON.stringify(x)); } catch { /* then it is not said */ } history.replaceState(null, '', `/${address(to)}`); location.reload(); }
/** Once, for the row. */
export function cameBack(): Came | undefined { if (passing.value) return undefined; try { const s = sessionStorage.getItem(CAME); sessionStorage.removeItem(CAME); const m = s ? JSON.parse(s) as Record<string, unknown> : {}; return typeof m.line === 'string' ? { line: m.line, ...(m.there ? { there: true as const } : {}) } : undefined; } catch { return undefined; } }

let back: ReturnType<typeof answer> | undefined;
/** `first`: what the page was fetching already. A load that is cut off is a mistake nobody caught, in Safari. */
export async function turnedAway(first: Promise<unknown>): Promise<void> {
  passing.value = true; if (arrived.google === 'try') { delete arrived.google; if (given) mayTry(); await first.catch(() => {}); afresh(given ? { line: M.mayTry } : undefined); await new Promise(() => {}); }
  back = answer(); if (back.leave) return; await first.catch(() => {}); afresh({ line: back.line!, ...(back.how === 'stop' ? { there: true } : {}) }); await new Promise(() => {}); }
/** Back from Google with the leave. `engine`: the records, once they are open. */
export async function fromGoogle(engine: Promise<Engine>): Promise<void> {
  const how = back?.how; let leave = back?.leave; back = undefined; if (!leave) return; go(to, { replace: true });
  // Whatever becomes of it, this page does not keep its wider right, nor the leave.
  const late = setTimeout(() => { leave = undefined; afresh({ line: M.late, there: true }); }, LONGEST);
  const ask = async (query: string): Promise<Answer> => {
    if (!leave) return { status: 0 }; const r = await fetch(EVENTS + query, { ...plain, headers: { authorization: `Bearer ${leave}` }, signal: AbortSignal.timeout(30_000) }); return { status: r.status, ...(r.ok ? { body: await r.json() as unknown } : {}) };
  };
  try {
    if (how === 'stop') { const gone = await giveBack(leave, ask); leave = undefined; afresh(gone ? { line: M.gaveBack } : { line: M.notBack, there: true }); return; }
    const e = await engine, now = Date.now(), got = await readGoogle(ask, now, new Date(now).setHours(0, 0, 0, 0)), fact = 'no' in got ? undefined : got; leave = undefined;
    // Switched on only now that something has come. A reading that failed changes nothing.
    const was = (await e.once('reads', {})).rows.some((x) => x.source === 'calendar' && x.on), on = !!fact && (was || (await e.run({ do: 'connect', source: 'calendar', on: true })).ok), filed = on && (await e.take([fact], async () => null)).length === 1, n = fact?.source === 'calendar' ? fact.body.events.length : 0;
    if (on && !was && !filed) await e.run({ do: 'connect', source: 'calendar', on: false });
    afresh({ line: filed ? M.read(n, fact.source === 'calendar' && !!fact.body.cut) : M.failed('no' in got ? got.no : undefined) });
  } catch { leave = undefined; afresh({ line: M.failed() }); } finally { clearTimeout(late); }
}
const plain: RequestInit = { credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' };
/** Google answers this without a word that a page may read. So it is asked for an event afterwards, and only a no to that says that the leave is gone. */
async function giveBack(leave: string, ask: (query: string) => Promise<Answer>): Promise<boolean> {
  await fetch('https://oauth2.googleapis.com/revoke', { ...plain, redirect: 'follow', method: 'POST', mode: 'no-cors', body: new URLSearchParams({ token: leave }) }).catch(() => {});
  for (let i = 0; i < 4; i++) { await new Promise((next) => { setTimeout(next, 500 * 2 ** i); }); if ((await ask('?maxResults=1&fields=kind').catch(() => ({ status: 0 }))).status === 401) return true; }
  return false;
}
