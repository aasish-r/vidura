// The last two weeks of focus, for the page of Time (#191): hours, how often something pulled, the reasons counted, and one thing to try. No score, no comparison and no blame.
// A sentence about a pattern needs two weeks and five answers, and one reason that is more than half of them. Not answered is unknown, and is counted as no reason.
import { addDays, focusOf, type Happening, pullOf, pulls, type Rec, type Thing } from '@vidura/core';
import type { Text } from './api.ts';
import { TRIES, TRY, TRY_DAYS, tried, type Why } from './focus-now.ts';
import type { Ctx } from './views/types.ts';

const DAYS = 14, ENOUGH = 5, AGAIN = 28;
const W = {
  title: 'Focus, last two weeks', focused: 'focused', times: (n: number) => (n === 1 ? 'once' : `${n} times`), pulled: 'something pulled you', what: 'What pulled you', one: 'One thing to try', yes: 'Try it for a week', no: 'Not now', said: 'I will remind you of it when you begin a focus, for a week.',
  why: { stuck: 'I got stuck', habit: 'Just habit', break: 'Need a break', need: 'I needed it for this' } as Record<Why, string>,
  line: { stuck: 'You mostly leave when you are stuck.', habit: 'Most of the time it is habit that pulls you.', break: 'You mostly leave when you need a break.', need: 'Mostly you open them for the work itself.' } as Record<Why, string>,
  own: (x: string) => `Mostly it was “${x}”.`,
};
/** The line that somebody tracks for deep work, whatever they wrote large. Nobody is given one. */
export const deepLine = (c: Ctx): Thing | undefined => [...c.s.things('line')].find((t) => t.line?.unit === 'min' && !t.with && !t.sealed && t.state !== 'dropped' && ['deep work', 'focus'].includes(t.name.trim().toLowerCase()));
export interface FocusWeeks { title: Text; hours: Text; focused: Text; times?: Text; pulled?: Text; why?: { title: Text; line?: Text; bars: { label: Text; share: number; text: Text }[] }; try?: { title: Text; text: Text; id: Why; yes: Text; no: Text } }
export function focusWeeks(c: Ctx): FocusWeeks | undefined {
  const from = addDays(c.today, 1 - DAYS), all = [...c.s.haps()].filter((h) => focusOf(h) && h.state === 'done'), own = new Set(all.map((h) => h.id)), here = all.filter((h) => h.when.day >= from && h.when.day <= c.today), minutes = here.reduce((n, h) => n + (h.when.minutes ?? 0), 0); if (!minutes) return undefined;
  const asked = pulls(c.s).filter((h) => h.when.day >= from && own.has(pullOf(h)!.focus)), sums = new Map<string, { label: string; n: number; why?: Why }>();
  for (const h of asked) { const x = reasonOf(h); if (!x) continue; const had = sums.get(x.key); sums.set(x.key, { ...x, n: (had?.n ?? 0) + 1 }); }
  const list = [...sums.values()].sort((a, b) => b.n - a.n || (a.label < b.label ? -1 : 1)), answers = list.reduce((n, x) => n + x.n, 0), top = list[0], old = all.some((h) => h.when.day <= from), sure = old && answers >= ENOUGH && top.n * 2 > answers, t = tried(c), rests = t.day !== undefined && (t.of === top?.why || addDays(t.day, TRY_DAYS) > c.today) && addDays(t.day, AGAIN) > c.today;
  return {
    title: W.title, hours: c.f.minutes(minutes), focused: W.focused, ...(asked.length ? { times: W.times(asked.length), pulled: W.pulled } : {}),
    ...(list.length ? { why: { title: W.what, ...(sure ? { line: top.why ? W.line[top.why] : W.own(top.label) } : {}), bars: list.slice(0, 6).map((x) => ({ label: x.label, share: x.n / top.n, text: `${x.n}` })) } } : {}),
    ...(sure && top.why && !rests ? { try: { title: W.one, text: TRIES[top.why], id: top.why, yes: W.yes, no: W.no } } : {}),
  };
}
/** The same words in their own hand are one reason, whatever was written large. */
function reasonOf(h: Happening): { key: string; label: string; why?: Why } | undefined { const w = pullOf(h)?.why; if (w) return { key: w, label: W.why[w], why: w }; const o = h.pullWords?.trim(); return o ? { key: `own:${o.normalize('NFC').toLowerCase().replace(/[\s.!…]+/gu, ' ').trim()}`, label: o } : undefined; }
export function triedRecs(c: Ctx, of: string, yes: boolean): { recs: Rec[]; line?: Text } {
  if (!(of in TRIES)) return { recs: [] }; const mark: Thing = { ...(c.s.find(TRY) ?? { id: TRY, role: 'service' as const, name: 'focus', by: c.w.me, via: 'worked' as const, made: c.now }), text: `${of} ${c.today} ${yes ? 'yes' : 'no'}` }; return { recs: [mark], ...(yes ? { line: W.said } : {}) };
}
