// "What do I have today?", "Am I free on Friday?", "When is the dentist?" (#153). A question about their own days is understood and answered on the device, whole, and no model words the answer: one could leave out the dentist.
// The rows come from where the page of the day has them (engine/own-days.ts). What stands here reads the whole sentence or nothing: a question with a word too many goes its usual way.
// A file of its own, fetched when such a question comes.
import { addDays, type Day, type Wall } from '@vidura/core';
import type { DaysAbout, DaysSeen, Hands, PlanRow } from './hands.ts';
import { count } from './lines.ts';
import { length, moment } from './moments.ts';

const T = {
  last: '{x}, last day',
  none: '{d}: nothing is fixed.',
  noneIn: '{d}: nothing is planned.',
  after: 'Nothing is planned after {t}.',
  others: 'Nothing is fixed on the other days.',
  every: 'Every day', more: 'And {n} more.',
  works: 'Work is {t}.',
  awake: 'Free, outside sleep, work and what is planned: {n}.',
  atWork: 'Free in your hours of work: {n}.',
  now: 'Now', running: 'until {t}, {x}',
  full: 'no time',
  more1: '{d}: nothing more is planned.', earlier: 'Earlier: {x}.',
  night: '{x}, after midnight', often: 'On several days',
  since: '{d} after {t}', until: '{d} before {t}',
  was: '{x}: was {d}', late: 'Still open from before: {x}.',
  not: '{d}: no {x}.',
  noMeet: 'I see no appointment.',
  done: 'Done: {x}.', undone: '{d}: nothing is written down as done.',
  by: '{x}: last day {d}', loose: '{x}: no day yet',
  isDone: '{x}: done', open: '{x}: still open',
  unlong: '{x}: you have not said how long it takes',
  noDue: '{d}: nothing has its last day.', noDueAny: 'Nothing has a last day.',
  noTasks: 'Nothing is open.', next: 'Next: {x}.', noNext: 'Nothing is planned yet.',
  thisWeek: '{a} to {d}',
} satisfies Record<string, string>;
const cap = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
/** In the middle of a sentence it stays as it is. */
const raw = (k: keyof typeof T, x: Record<string, string> = {}): string => T[k].replace(/\{(\w)\}/g, (_, w: string) => x[w] ?? ''), put = (k: keyof typeof T, x: Record<string, string> = {}) => cap(raw(k, x));
/** So many are said. The rest is counted, and never left out without a word. */
const MOST = 12, LONG = 120;

/** The answer, and what it names. Nothing where a thing was asked about that is not on record: then the question goes its usual way. */
export function daysLine(q: DaysAbout, seen: DaysSeen, h: Pick<Hands, 'me' | 'f'>): { line: string; show: string[] } | undefined {
  const { today, country, now } = h.me, clock = (w: string) => h.f.clock(w as Wall), show: string[] = [], said: string[] = [];
  // By the calendar it may be tomorrow already, while the day of whoever is still up is not over.
  const day = (d: Day): string => (d === now.slice(0, 10) || d === today ? moment(today, today, { exact: true, country }).text : moment(d, today, { exact: true, country }).text);
  const name = (r: PlanRow) => { const n = r.name.replace(/\s+/g, ' ').trim().replace(/[.;]+$/, ''); return n.length > LONG ? `${n.slice(0, LONG - 1).trimEnd()}…` : n; }, text = (r: PlanRow) => { const n = r.last ? put('last', { x: name(r) }) : name(r), t = r.runs ? raw('running', { t: clock(r.to!), x: n }) : r.at ? `${clock(r.at)}, ${n}` : n; return r.night ? put('night', { x: t }) : t; };
  const done = (more = '') => ({ line: [...said, more].filter(Boolean).join(' '), show: seen.partly ? [] : show }), counted = (n: number) => { if (n > 0) said.push(put('more', { n: count(n).toLowerCase() })); };
  // Asked at half past midnight, "tomorrow" is the day that has begun. Its name says which, and "today" would be the evening before.
  const label = (d: Day): string => {
    if (q.now) return put('now'); const t = d > today && d === now.slice(0, 10) ? `${h.f.day(d, { long: true })}${q.part ? ` ${q.part}` : ''}` : d === today && q.part ? (q.part === 'night' ? 'tonight' : `this ${q.part}`) : `${day(d)}${q.part ? ` ${q.part}` : ''}`; if (!q.hours) return cap(t); const [a, b] = q.hours;
    return cap(b === '24:00' ? put('since', { d: t, t: clock(a) }) : a === '00:00' ? put('until', { d: t, t: clock(b) }) : +b.slice(0, 2) - +a.slice(0, 2) === 1 && a.slice(3) === b.slice(3) ? `${t}, ${clock(a)}` : `${t}, ${clock(a)}–${clock(b)}`);
  };
  if (q.ask === 'date') { const d = q.from; said.push(`${cap(day(q.from))}: ${h.f.day(d, { long: true })}.`); return done(); }
  if (seen.things) {
    const all = seen.things, some = all.slice(0, q.ask === 'tasks' || q.ask === 'due' ? MOST : 4), when = (r: PlanRow) => `${r.end ? raw('thisWeek', { a: day(r.day!), d: day(r.end) }) : day(r.day!)}${r.at ? `, ${clock(r.at)}` : ''}`, last = (r: PlanRow) => put('by', { x: '', d: day(r.due ?? r.day!) }).replace(/^ ?: /, '');
    if (!all.length) { if (q.ask !== 'tasks' && q.ask !== 'next' && q.ask !== 'due') return undefined; said.push(put(q.ask === 'tasks' ? 'noTasks' : q.ask === 'due' ? 'noDueAny' : q.meets ? 'noMeet' : 'noNext')); return done(); }
    const at = (r: PlanRow): string => (!r.day ? put('loose', { x: name(r) }) : r.last ? put('by', { x: name(r), d: day(r.day) }) : `${r.over ? put('was', { x: name(r), d: when(r) }) : `${name(r)}: ${when(r)}`}${r.due ? `, ${last(r)}` : ''}`);
    const one = (r: PlanRow): string => (q.ask === 'long' ? (r.minutes ? `${name(r)}: ${length(r.minutes)}` : put('unlong', { x: name(r) })) : r.done ? `${put('isDone', { x: name(r) })}${r.day ? `, ${day(r.day)}` : ''}` : q.ask === 'finished' ? `${put('open', { x: name(r) })}${r.due || r.last ? `, ${last(r)}` : r.day && !r.over ? `, ${when(r)}` : ''}` : at(r));
    // "When is the physio on Saturday?" Where that day has none, this is said before the day that has.
    if (q.named) { const on = all.filter((r) => r.day && ((r.day >= q.from && r.day <= q.to) || r.day === q.also)); const first = q.from === q.to ? label(q.from) : cap(put('thisWeek', { a: day(q.from), d: day(q.to) })); if (on.length) { some.splice(0, some.length, ...on.slice(0, 7)); all.splice(0, all.length, ...on); } else said.push(put('not', { d: first, x: q.what! })); }
    show.push(...some.map((r) => r.id)); if (q.meets && seen.gone) said.push(put('noMeet')); said.push(q.ask === 'next' ? put('next', { x: some.map((r) => at(r).replace(/ ?: /, ', ')).join('; ') }) : `${some.map((r) => cap(one(r))).join('; ')}.`); counted(all.length - some.length); return done();
  }
  const days = seen.days, many = days.length > 1, rows = days.flatMap((d) => d.rows.map((r) => ({ ...r, day: d.day }))), did = q.ask === 'did', apart = q.ask === 'day' && !many && days[0].day >= today, over = apart ? rows.filter((r) => r.over && !r.done) : [], ticked = apart ? rows.filter((r) => r.done) : [], open = rows.filter((r) => !over.includes(r) && !ticked.includes(r) && (did || !(many && days[0].day >= today && (r.over || r.done))));
  const past = days.every((d) => d.day < today), whole = many && !q.also ? cap(put('thisWeek', { a: day(q.from), d: day(q.to) })) : days.map((d) => label(d.day)).join(', ');
  if (q.ask === 'due') { if (!open.length) said.push(put('noDue', { d: whole })); else for (const d of days) { const mine = open.filter((r) => r.day === d.day); if (mine.length) said.push(`${label(d.day)}: ${mine.map(text).join('; ')}.`); } show.push(...open.map((r) => r.id)); if (seen.late?.length) { said.push(put('late', { x: seen.late.slice(0, 6).map((r) => `${name(r)}, ${day(r.day!)}`).join('; ') })); show.push(...seen.late.slice(0, 6).map((r) => r.id)); counted(seen.late.length - 6); } return done(); }
  // What comes again on most of these days is said once, behind what is on one of them. So a week of tablets does not hide the one appointment in it.
  const key = (r: PlanRow) => (r.each && r.at && !r.night ? `${r.each} ${r.at.slice(11)}` : ''), on = new Map<string, Set<Day>>(); if (days.length > 2 && !did) for (const r of open) if (key(r)) on.set(key(r), (on.get(key(r)) ?? new Set()).add(r.day)); const again = (r: PlanRow): number => on.get(key(r))?.size ?? 0, ahead = days.filter((d) => d.day !== today || rows.every((r) => r.day !== today || !r.over)).length;
  const routine = [...new Map(open.filter((r) => again(r) > 2).map((r) => [key(r), r])).values()].sort((a, b) => (a.at!.slice(11) < b.at!.slice(11) ? -1 : 1)), rest = open.filter((r) => again(r) < 3), room = MOST - Math.min(routine.length, 6), nth = new Map(days.flatMap((d) => rest.filter((r) => r.day === d.day).map((r, n) => [r, n] as const))), keep = new Set([...rest].sort((a, b) => Number(!!b.last) - Number(!!a.last) || (many ? nth.get(a)! - nth.get(b)! : 0)).slice(0, room)), told = rest.filter((r) => keep.has(r)), left = rest.length - told.length + Math.max(0, routine.length - 6);
  for (const d of days) { const mine = told.filter((r) => r.day === d.day); if (mine.length) said.push(`${label(d.day)}: ${mine.map(text).join('; ')}.`); else if (!many) said.push(put(did || past ? 'undone' : over.length || ticked.length || (seen.gone && !q.part && !q.hours) ? 'more1' : q.part || q.hours ? 'noneIn' : 'none', { d: label(d.day) })); }
  if (many && !rest.length && !routine.length) said.push(put(did ? 'undone' : 'none', { d: whole })); else if (many && !did && !routine.length && !left && days.some((d) => !rest.some((r) => r.day === d.day))) said.push(put('others'));
  const spell = (ds: Day[]): string => cap(ds.length > 2 && addDays(ds[0], ds.length - 1) === ds.at(-1) ? raw('thisWeek', { a: day(ds[0]), d: day(ds.at(-1)!) }) : ds.map(day).join(', '));
  const every = routine.slice(0, 6).filter((r) => again(r) >= ahead), some = routine.slice(0, 6).filter((r) => again(r) < ahead); if (every.length) said.push(`${put('every')}: ${every.map(text).join('; ')}.`);
  // Not every day: then on which. In a month that would be a list of numbers.
  for (const [k, rs] of Map.groupBy(some, (r) => (days.length > 7 ? put('often') : spell([...on.get(key(r))!].sort())))) said.push(`${k}: ${rs.map(text).join('; ')}.`);
  show.push(...told.map((r) => r.id), ...routine.map((r) => r.id)); if (left > 0) { const off = many ? [...new Set(rest.filter((r) => !keep.has(r)).map((r) => day(r.day)))] : [], n = put('more', { n: count(left).toLowerCase() }); said.push(off.length ? `${n.replace(/[.]$/, '')}: ${off.join(', ')}.` : n); }
  if (seen.other?.length) said.push(`${cap(day(days[0].day))}, ${clock(q.half![0])}: ${seen.other.map(text).join('; ')}.`); if (seen.soon?.length && !open.length) said.push(put('next', { x: seen.soon.map((r) => `${name(r)}, ${day(r.day!)}, ${clock(r.at!)}`).join('; ') }));
  if (over.length) said.push(put('earlier', { x: over.slice(0, 6).map(text).join('; ') + (over.length > 6 ? ` +${over.length - 6}` : '') })); if (ticked.length) said.push(put('done', { x: ticked.slice(0, 6).map(name).join(', ') + (ticked.length > 6 ? ` +${ticked.length - 6}` : '') })); show.push(...over.map((r) => r.id));
  // Hours are called free only where it is on record when they sleep or work. Else the night would be counted.
  if (q.ask === 'free' && !q.part && !q.hours && days.length < 8) {
    const spans = (x: [Wall, Wall][]) => (x.length ? x.slice(0, 5).map(([a, b]) => `${clock(a)}–${clock(b)}`).join(', ') + (x.length > 5 ? ` +${x.length - 5}` : '') : raw('full'));
    if (many) for (const of_ of ['sleep', 'work'] as const) { const some = days.filter((d) => d.free?.of === of_); if (some.length) said.push(put(of_ === 'sleep' ? 'awake' : 'atWork', { n: some.map((d) => `${day(d.day)} ${spans(d.free!.spans)}`).join('; ') })); }
    else { const [d] = days, till = d.rows.filter((r) => r.at && !r.done && !r.night).map((r) => (r.sure && r.to ? r.to : r.at!)).sort().at(-1), blank = d.rows.some((r) => !r.at && !r.last); if (till && till.slice(0, 10) === d.day && !d.free && !blank) said.push(put('after', { t: clock(till) })); if (d.work?.length) said.push(put('works', { t: d.work.map(([a, b]) => `${clock(a)}–${clock(b)}`).join(', ') })); if (d.free) said.push(put(d.free.of === 'sleep' ? 'awake' : 'atWork', { n: spans(d.free.spans) })); }
  }
  return done();
}
