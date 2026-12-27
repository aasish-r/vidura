// What the phone and the extension get of a focus that runs, with every word ready, and what they hand back (#191, docs/decisions/222). Fetched when there is one.
import { focusOf, type Happening, isThing, pullId, pullOf, type Rec, type Wall, wallAt } from '@vidura/core';
import { inSentence } from '@vidura/assistant/phrase';
import { APP, isApp, wordOf } from './apps.ts';
import { focusHere, focusName } from './focus-now.ts';
import { effectsOf, focusRecs } from './focus-record.ts';
import { upper } from './format.ts';
import type { Fact, Focusing } from './phone.ts';
import type { Ctx } from './views/types.ts';

/** Their own words may be as long as this. What is longer was no answer to a question of one line. */
const WORDS = 200, OWN = 'own:', WHYS = ['stuck', 'habit', 'break', 'need'] as const, alike = (s: string): string => s.normalize('NFC').toLowerCase().replace(/[\s.!…]+/gu, ' ').trim();
const P = { ask: 'What pulled you here?', stuck: 'I got stuck', habit: 'Just habit', break: 'Need a break', need: 'I need it for this', own: 'Or in your own words', left: '{n} minutes to go', none: 'Focus', done: 'I am done' };
/** Reasons in their own words that were given twice, the newest first: the same words count together, whatever was written large. Two at the most. */
export function ownReasons(c: Ctx): string[] {
  const all = new Map<string, { words: string; n: number; at: string }>();
  for (const h of c.s.haps()) { if (!pullOf(h) || !h.pullWords) continue; const k = alike(h.pullWords), x = all.get(k), at = h.when.start ?? h.when.day; if (k) all.set(k, { words: !x || at > x.at ? h.pullWords : x.words, n: (x?.n ?? 0) + 1, at: x && x.at > at ? x.at : at }); }
  return [...all.values()].filter((x) => x.n > 1).sort((a, b) => (a.at > b.at ? -1 : a.at < b.at ? 1 : a.words < b.words ? -1 : 1)).slice(0, 2).map((x) => x.words);
}
/** The one that runs now. One that nobody ended for three hours is a question of ours, and nothing is asked over an app for it. */
export function focusing(c: Ctx): Focusing | undefined {
  const r = focusHere(c); if (r?.is !== 'runs') return undefined; const name = focusName(r), art = r.h.focus?.art, ms = 60_000, clock = (n: number) => c.f.clock(wallAt(n, c.w.zone));
  return {
    id: r.h.id, from: r.from * ms, ...(r.until === undefined ? {} : { until: r.until * ms }), last: r.last * ms, about: name ? upper(name) : P.none, left: P.left,
    apps: [...c.s.things('service')].filter((t) => isApp(t) && t.state !== 'dropped' && wordOf(t) === 'takes').map((t) => ({ id: t.id.slice(APP.length), name: t.name, ask: P.ask, open: `Open ${t.name} for 5 min`, free: `Open ${t.name}` })),
    why: [...WHYS.map((k) => ({ key: k as string, label: P[k], ...(k === 'need' ? { needs: true as const } : {}) })), ...ownReasons(c).map((w) => ({ key: `${OWN}${w}`, label: w }))],
    own: P.own, back: name ? `Back to ${art ? `${art} ${name}` : inSentence(name)}` : 'Back to focus', running: r.until === undefined ? `Focus since ${clock(r.from)}` : `Focus until ${clock(r.until)}`, locked: P.none, done: P.done,
  };
}

type Handed = Extract<Fact, { source: 'focus' }>;
/** What one fact writes. `c` is the life at the minute it happened. A focus that was forgotten meanwhile, or that is none, writes nothing: what somebody forgot does not come back by its answers. */
export function handed(c: Ctx, f: Handed): Rec[] {
  const x = c.s.get(f.body.focus), h = x && !isThing(x) && focusOf(x) ? x : undefined;
  if (f.kind === 'begun') {
    if (h || x || c.s.forgotten.has(f.body.focus) || !/^focus:[\w-]{8,64}$/.test(f.body.focus)) return [];
    const until = f.body.until === undefined ? undefined : wallAt(Math.floor(f.body.until / 60_000), c.w.zone); return focusRecs(c, { do: 'begin', name: (f.body.about ?? '').trim().slice(0, 80), from: c.now as Wall, ...(until ? { until } : {}) }, () => f.body.focus)?.recs ?? [];
  }
  if (!h) return [];
  if (f.kind === 'pulled') {
    const app = f.body.app.startsWith(APP) ? f.body.app : `${APP}${f.body.app}`, why = WHYS.find((w) => w === f.body.why), own = (f.body.own ?? (f.body.why?.startsWith(OWN) ? f.body.why.slice(OWN.length) : '')).trim().slice(0, WORDS).toWellFormed(), went = f.body.went, at = c.now as Wall, id = `${pullId(h.id, at)}:${`${Math.floor(f.at / 1000) % 60}`.padStart(2, '0')}`;   // to the second: whoever goes back and tries again at once has answered twice
    if (c.s.recs.has(id) || c.s.forgotten.has(id)) return [];
    return [{ id, act: 'reading', by: c.w.me, via: 'said', state: 'done', when: { day: c.today, start: at }, effects: [], pull: { focus: h.id, app, ...(why ? { why } : {}), ...(went === 'back' || went === 'open' ? { went } : {}) }, ...(own ? { pullWords: own } : {}) }];
  }
  const away = minutes(f.body.away), marked: Happening = away === undefined ? h : { ...h, focus: { ...h.focus, away } };
  // How long they were away ends nothing by itself. One that is over already gets its hours for deep work put right.
  if (h.state === 'done') return away === undefined ? [] : [{ ...marked, effects: effectsOf(c, marked, h.when.minutes ?? 0) }]; if (h.state !== 'planned') return [];
  if (f.kind === 'away') return away === undefined ? [] : [marked];
  const did = focusRecs(c, { do: 'end', id: h.id, at: c.now as Wall }, () => h.id)?.recs[0] as Happening | undefined; if (!did) return away === undefined ? [] : [marked];
  const over: Happening = { ...did, focus: marked.focus! }; return [over.state === 'done' ? { ...over, effects: effectsOf(c, over, over.when.minutes ?? 0) } : over];
}
const minutes = (n: number | undefined): number | undefined => (typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1440 ? Math.round(n) : undefined);
