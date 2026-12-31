// The last six weeks on the page of Time (docs/decisions/235): deep work, and the apps that took somebody's time. Whole weeks only, as hours and minutes a day over the days that were seen. A week that nobody saw is empty and no zero.
// Nothing is compared: no arrow, no per cent, and no word about better or worse.
import { addDays, type Day, deepOf, dow, focusOf, history } from '@vidura/core';
import { appTime } from '../apps.ts';
import { deepLine } from '../focus-weeks.ts';
import { P } from '../time-page-lines.ts';
import type { TimeWeeks } from '../views/track.ts';
import type { Ctx } from '../views/types.ts';

/** So many days have to be seen before an average stands for a week, as in different.ts, and so many weeks before they are drawn beside each other. */
const WEEKS = 6, DAYS = 3, DRAWN = 2;
const mondayOf = (d: Day): Day => addDays(d, -((dow(d) + 6) % 7));

/** Minutes by the day, for the days of which anything is known. */
function deepDays(c: Ctx, from: Day, until: Day): Map<Day, number> {
  const line = deepLine(c), out = new Map<Day, number>(); if (line) { for (const p of history(c.s, line, 'day', from, until)) if (p.v !== null) out.set(p.day, p.v); return out; }
  for (const h of c.s.between(from, until)) if (focusOf(h) && h.state === 'done' && h.when.day >= from && h.when.day <= until) out.set(h.when.day, (out.get(h.when.day) ?? 0) + deepOf(h)); return out;
}
/** "2h 05": there is little room over a bar. */
const short = (n: number): string => (n < 60 ? `${n}m` : `${Math.floor(n / 60)}h ${String(n % 60).padStart(2, '0')}`);

export function timeWeeks(c: Ctx): TimeWeeks {
  const now = mondayOf(c.today), mondays = Array.from({ length: WEEKS }, (_, i) => addDays(now, 7 * (i - WEEKS))), from = mondays[0], last = addDays(now, -1);
  const line = deepLine(c), deep = deepDays(c, from, c.today), apps = appTime(c, from, last), takes = new Map<Day, number>(), top = new Map<string, number>();
  for (const d of apps.read) { const x = appTime(c, d, d).takes; takes.set(d, x.minutes); for (const a of x.apps) top.set(a.name, (top.get(a.name) ?? 0) + a.minutes); }
  // A week in the middle of which it all began is not a whole one. What is older than the six weeks has begun before them.
  const seen = [...deep.keys(), ...apps.read, ...appTime(c, now, c.today).read, ...(c.soFar?.day === c.today && c.soFar.apps.length ? [c.today] : [])].sort()[0], begun = seen && mondayOf(seen) === seen ? seen : seen && addDays(mondayOf(seen), 7), older = !!seen && (deepDays(c, addDays(from, -7), addDays(from, -1)).size > 0 || appTime(c, addDays(from, -7), addDays(from, -1)).read.length > 0);
  const date = (d: Day) => c.f.day(d, { long: true }).replace(/^\S+ /, ''), axis = (d: Day, i: number) => (i && d.slice(0, 7) === mondays[i - 1].slice(0, 7) ? String(+d.slice(8)) : date(d).replace(/\p{L}+/u, (m) => m.slice(0, 3)));
  const row = (id: 'deep' | 'takes', name: string, days: Map<Day, number>): Omit<TimeWeeks['rows'][number], 'right' | 'go'> => {
    const all = mondays.map((mon) => { const ns = !older && (!begun || mon < begun) ? [] : Array.from({ length: 7 }, (_, i) => days.get(addDays(mon, i))).filter((n) => n !== undefined); return { mon, n: ns.length, v: ns.length < DAYS ? undefined : Math.round(ns.reduce((a, b) => a + b, 0) / ns.length) }; });
    const drawn = all.filter((w) => w.v !== undefined), most = Math.max(1, ...drawn.map((w) => w.v!));
    if (drawn.length < DRAWN) return { id, name, weeks: [], note: drawn.length ? P.weeks.one(date(drawn[0].mon), c.f.minutes(drawn[0].v!), drawn[0].n) : all.some((w) => w.n) || days.size ? P.weeks.few : P.weeks.none };
    return { id, name, weeks: all.map((w) => ({ date: date(w.mon).replace(/\p{L}+/u, (m) => m.slice(0, 3)), share: (w.v ?? 0) / most, ...(w.v === undefined ? { missing: true as const } : { text: short(w.v) }), ...(w.n < 7 && w.n ? { days: P.weeks.days(w.n) } : {}), said: P.weeks.said(date(w.mon), w.v === undefined ? undefined : c.f.minutes(w.v), w.n) })) };
  };
  const names = [...top].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 2).map(([n]) => n).join(', '), aim = line?.target && line.target.by >= c.today ? P.weeks.aim(c.f.minutes(line.target.value)) : undefined;
  const rows = [{ ...row('deep', line?.name ?? P.today.deep, deep), ...(aim ? { right: aim } : {}), ...(line ? { go: { to: 'line' as const, id: line.id } } : {}) }, { ...row('takes', P.apps.title, takes), ...(names ? { right: names } : {}) }];
  if (rows.some((r) => r.weeks.length || r.note !== P.weeks.none && r.note !== P.weeks.few)) return { title: P.weeks.title, note: P.weeks.note, rows, axis: mondays.map(axis) };
  // Nothing to draw yet. It says when the first whole week can stand here, once anything has begun, and gives no word where nothing has.
  const next = begun ? addDays(begun, 7) : undefined; return { title: P.weeks.title, note: !next ? P.weeks.empty : P.weeks.first(c.f.day(next > c.today ? next : addDays(now, 7), { long: true })), rows: [], axis: [] };
}
