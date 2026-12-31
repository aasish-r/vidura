// Today on the page of Time, counted until now (docs/decisions/235): what was seen or told, by the minute, and the rest as not known. After now there is nothing, and it is set beside no other day.
import { addDays, focusOf, goesBy, type Happening, instant, openFocus, span, type Thing, wall } from '@vidura/core';
import { appTime, isApp, READING, SITES_READ, wordOf } from '../apps.ts';
import { dayOfApps } from '../apps-read.ts';
import { deepLine } from '../focus-weeks.ts';
import { upper } from '../format.ts';
import { to } from '../lines.ts';
import { T } from '../time-lines.ts';
import { P } from '../time-page-lines.ts';
import type { TimeToday } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';
import { asleepFor, inPassing } from './day.ts';
import { inCalendar } from './rows.ts';
import { kindsOf } from './week-time.ts';

type Is = TimeToday['rows'][number]['is'];
/** One line under the bar. `n`: its minutes, each of them in one line alone. */
interface Part { is: Is; name: string; n: number }
/** So many things have a line of their own. What is under `LITTLE` minutes in an app is not worth a sentence. */
const NAMED = 4, LITTLE = 5;

/** The apps of today: of a day that the phone has said whole, which there is between midnight and four, from the records; else as it said last. Undefined: nobody has said anything of today. */
function appsToday(c: Ctx): { spells: { thing: Thing; from: number; to: number }[]; takes: { name: string; n: number }[]; useful: { name: string; n: number }[] } | undefined {
  const near = new Map<string, Thing>(), thing = (id: string) => near.get(id) ?? c.s.find(id), at = (clock: string) => instant(wall(c.today, clock), c.w.zone);
  const drawn = (all: Happening[]) => all.flatMap((h) => h.spells ?? []).flatMap((s) => { const t = thing(s.thing); return isApp(t) ? [{ thing: t, from: at(s.at), to: at(s.at) + s.minutes }] : []; });
  const whole = appTime(c, c.today, c.today);
  if (whole.read.length) { const of = (x: typeof whole.useful) => x.apps.map((a) => ({ name: a.name, n: a.minutes })); return { spells: drawn(c.s.between(c.today, c.today).filter((h) => h.act === 'reading' && (h.id.startsWith(READING) || h.id.startsWith(SITES_READ)))), takes: of(whole.takes), useful: of(whole.useful) }; }
  if (c.soFar?.day !== c.today || c.s.find('reads:screen')?.state === 'dropped') return undefined;
  // Made as the records of a whole day are, and kept by nobody.
  const { things, readings } = dayOfApps(c, c.today, c.soFar.apps, (id, when, effects, spells) => ({ id, act: 'reading', by: c.w.me, via: 'measured', state: 'done', when, effects, ...(spells ? { spells } : {}) })); for (const t of things) near.set(t.id, t);
  const by = new Map<string, number>(); for (const e of readings.flatMap((h) => h.effects)) by.set(e.thing, (by.get(e.thing) ?? 0) + (e.n ?? 0));
  const of = (word: 'takes' | 'useful') => [...by].flatMap(([id, n]) => { const t = thing(id); return isApp(t) && wordOf(t) === word ? [{ name: t.name, n }] : []; }).sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1));
  return { spells: drawn(readings), takes: of('takes'), useful: of('useful') };
}

export function timeToday(c: Ctx): { line: string; today: TimeToday } {
  const from = instant(wall(c.today, '00:00'), c.w.zone), until = instant(wall(addDays(c.today, 1), '00:00'), c.w.zone), ends = Math.max(0, Math.min(until, c.w.now) - from), after = c.w.now >= until, is = new Int16Array(until - from), parts: Part[] = [];
  const part = (kind: Is, name: string): number => { const i = parts.findIndex((p) => p.is === kind && p.name === name); return i >= 0 ? i + 1 : parts.push({ is: kind, name, n: 0 }); };
  /** Whoever comes first has the minute. */
  const paint = (p: number, x: readonly [number, number] | undefined) => { if (x) for (let t = Math.max(x[0], from); t < Math.min(x[1], from + ends); t++) is[t - from] ||= p; };

  const apps = appsToday(c), names = (all: { name: string }[]) => all.slice(0, 2).map((a) => a.name).join(', '), takes = apps?.takes.length ? part('takes', names(apps.takes)) : 0, useful = apps?.useful.length ? part('useful', names(apps.useful)) : 0;
  for (const word of ['takes', 'useful'] as const) for (const s of apps?.spells ?? []) if (wordOf(s.thing) === word) paint(word === 'takes' ? takes : useful, [s.from, s.to]);

  const { kindOf, over, top } = kindsOf(c), deep = deepLine(c), deepName = deep?.name ?? P.today.deep, deepIn = (h: Happening): number => h.effects.reduce((n, e) => n + (deep && e.thing === deep.id && e.kind === 'reads' ? e.n ?? 0 : 0), 0);
  /** Its minutes, where no hour was said: "slept 7 hours" stands on its line and nowhere else. */
  const lasted = (h: Happening, is: Is): number => (is === 'asleep' ? asleepFor(h) : h.when.minutes ?? (is === 'deep' ? deepIn(h) : 0));
  /** What it was. Undefined: it was not theirs, has not been, or stands elsewhere. */
  const what = (h: Happening): { rank: number; is: Is; name: string } | undefined => {
    if (h.act !== 'do' || (h.state !== 'done' && !over(h))) return undefined; if (focusOf(h) || deepIn(h)) return { rank: 1, is: 'deep', name: deepName }; const k = kindOf(h); if (!k) return undefined;
    if (goesBy(k, 'sleep')) return { rank: 0, is: 'asleep', name: T.week.asleep }; if (inPassing(c, h)) return undefined;
    if (inCalendar(h) && k === top.work) return { rank: 2, is: 'meetings', name: T.parts.meetings };
    const name = (c.s.find(h.thing)?.name ?? h.text ?? '').trim(); return { rank: 3, is: name === T.parts.meetings ? 'meetings' : 'other', name: name ? upper(name) : P.today.told };
  };
  const near = c.s.between(addDays(c.today, -1), addDays(c.today, 1)).flatMap((h) => { const w = what(h); return w ? [{ h, w }] : []; }).sort((a, b) => a.w.rank - b.w.rank || ((a.h.when.start ?? '') < (b.h.when.start ?? '') ? -1 : 1));
  for (const { h, w } of near) if (h.when.start) paint(part(w.is, w.name), span(h.when, c.w.zone) as [number, number] | undefined);
  // One that runs is counted until this minute.
  for (const r of openFocus(c.s, c.w.now, c.w.zone)) if (r.is === 'runs' && r.from >= from) paint(part('deep', deepName), [r.from, c.w.now]);
  for (const p of is.subarray(0, ends)) if (p) parts[p - 1].n++;

  // What has no hour stands in no place of the bar, and still takes its minutes from what is not known: short looks at an app, and "worked two hours".
  let free = ends - parts.reduce((n, p) => n + p.n, 0); const more = (p: number, n: number) => { const x = Math.max(0, Math.min(n, free)); parts[p - 1].n += x; free -= x; };
  if (apps) for (const [p, all] of [[takes, apps.takes], [useful, apps.useful]] as const) if (p) more(p, all.reduce((n, a) => n + a.n, 0) - parts[p - 1].n);
  for (const { h, w } of near) if (h.when.day === c.today && !h.when.start && lasted(h, w.is)) more(part(w.is, w.name), lasted(h, w.is));

  // In the order of the day, then the apps. Whatever has no line of its own is in one line together.
  const first = (p: Part) => { const i = is.indexOf(parts.indexOf(p) + 1); return i < 0 ? until : i; }, told = parts.filter((p) => p.n && p.is !== 'takes' && p.is !== 'useful'), own = told.filter((p) => p.is === 'other').sort((a, b) => b.n - a.n), rest = own.length > NAMED ? own.slice(NAMED - 1) : [], one = (i: Is) => parts.find((p) => p.is === i && p.n);
  const lines: Part[] = [...told.filter((p) => !rest.includes(p)).sort((a, b) => first(a) - first(b)), ...(rest.length ? [{ is: 'other' as const, name: P.today.others, n: rest.reduce((n, p) => n + p.n, 0) }] : []), ...[one('takes'), one('useful')].filter((p) => !!p), ...(free ? [{ is: 'unknown' as const, name: T.week.unknown, n: free }] : [])];
  const runs: { from: number; to: number; is: Is }[] = []; for (let i = 0; i < ends; i++) { if (!is[i]) continue; const kind = parts[is[i] - 1].is, l = runs.at(-1); if (l && l.to === i && l.is === kind && is[i] === is[i - 1]) l.to = i + 1; else runs.push({ from: i, to: i + 1, is: kind }); }

  const a = to(c.address), long = (n: number) => (n < 60 ? P.today.minutes(n) : c.f.minutes(n)), work = one('deep')?.n ?? 0, most = apps?.takes[0], had = most && most.n >= LITTLE ? P.today.had(most.name, long(most.n)) : '';
  const line = work ? [P.today.deepSoFar(deepName, long(work), a), had].filter(Boolean).join(' ') : free === ends ? P.today.none(a) : free * 2 > ends || !had ? P.today.little(a) : P.today.hadSoFar(most!.name, long(most!.n), a);
  return { line, today: {
    title: P.today.title, until: after ? P.today.midnight : P.today.until(c.f.clock(c.now)), lived: ends / is.length, ...(after ? {} : { now: P.today.now }), said: P.today.bar,
    parts: runs.map((r) => ({ from: r.from / is.length, to: r.to / is.length, is: r.is })),
    // The time asleep has its place and no figure: it is counted on Body.
    rows: lines.map((p) => ({ is: p.is, name: p.name, ...(p.is === 'asleep' ? {} : { text: c.f.minutes(p.n) }), ...(p.is === 'takes' ? { note: P.today.took } : p.is === 'useful' ? { note: P.today.useful } : {}) })),
  } };
}
