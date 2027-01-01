// A medicine is a repeating task (docs/decisions/255). It differs in one thing here: all hours of one medicine of one person belong together, by its name. This file says which those are, and what stands of each. A change goes the way of any task that repeats (every-turn.ts).
import { addDays, canon, type Clock, type Day, doseName, dow, type Happening, type Id, isDose, type Rule, sameDose, type Thing } from '@vidura/core';
import type { Deed } from '@vidura/assistant';
import { ruleText } from './answers/rows.ts';
import { spoken, tonight, upper } from './format.ts';
import { L } from './lines.ts';
import { datesOf } from './medicine-past.ts';
import type { Ctx } from './views/types.ts';

const sorted = (x: Clock[]): Clock[] => [...x].sort();
/** What stands of one medicine today. */
export interface Stands { name: string; dose: string; who: Id | ''; whoName: string; /** It never rings. */ needed?: true; times: Clock[]; on: number[]; every?: { n: number; unit: 'day' | 'week' | 'month' }; from: Day; until?: Day; /** What takes over from a day on, on record already. */ next?: { from: Day; times: Clock[] } }
/** A medicine as it is on record, with every hour of it. `sign`: what a model calls it. */
export interface OnRecord { sign: string; line: Id; called: string; of: Thing[]; is: Stands; /** One after the other, how it is taken from now on: the first is what holds now. */ stages: { from: Day; often: string; times: Clock[] }[] }

const everyOf = (r: Rule): Stands['every'] => (r.freq === 'month' ? { n: r.every ?? 1, unit: 'month' } : r.freq === 'week' && (r.every ?? 1) > 1 ? { n: r.every!, unit: 'week' } : r.freq === 'day' && (r.every ?? 1) > 1 ? { n: r.every!, unit: 'day' } : undefined);
const onOf = (r: Rule): number[] => (r.freq === 'week' ? [...(r.on?.length ? r.on : [dow(r.from)])].sort() : []);
/** Somebody else's bears their name in front of its own, and how much of it is taken stands behind it, so that two amounts of one medicine are two things that ring. Both are known as fields, so they are taken off by their length and not by reading. */
function apart(called: string, whoName: string, dose: string): string { const own = whoName ? [whoName, whoName.split(' ')[0]].flatMap((n) => [`${n}'s `, `${n}’s `]).find((x) => called.startsWith(x)) : undefined, front = own ? called.slice(own.length) : called; return dose && front.endsWith(`, ${dose}`) ? front.slice(0, -dose.length - 2) : front; }
const calledOf = (x: Pick<Stands, 'name' | 'dose' | 'whoName'>): string => `${x.whoName ? `${x.whoName}'s ` : ''}${x.name}${x.dose ? `, ${x.dose}` : ''}`;

/** Every medicine that rings or will ring, one entry for all hours of it. The signs follow the order in which they were made, so that they are the same while an answer is on its way. */
export function onRecord(c: Ctx): OnRecord[] {
  const by = new Map<string, Thing[]>(); for (const t of c.s.things('rhythm')) if (t.rule?.at && t.state !== 'dropped' && isDose(c.s, t) && (t.rule.until ?? '9') >= (t.rule.from > c.today ? t.rule.from : c.today)) { const k = t.serves ?? t.id, had = by.get(k); if (had) had.push(t); else by.set(k, [t]); }
  // One for when it is needed has no hour. Its line is open, and that of one that has ended is not.
  for (const t of c.s.things('line')) if (t.line?.unit === 'dose' && t.state === 'open' && !by.has(t.id)) by.set(t.id, []);
  const first = (all: Thing[], line: Id): string => (all.length ? all : [c.s.find(line)!]).map((t) => `${t.made ?? ''} ${t.id}`).sort()[0];
  return [...by].sort(([x, a], [y, b]) => (first(a, x) < first(b, y) ? -1 : 1)).map(([line, all], i) => {
    const of = [...all].sort((a, b) => (a.rule!.at! < b.rule!.at! ? -1 : 1)), l = c.s.find(line), called = of.length ? doseName(c.s, of[0]) : l!.name, about = l?.about ?? of[0]?.about, who = about && about !== c.w.me ? about : '', whoName = who ? c.s.find(who)?.name ?? '' : '', dose = l?.text ?? '', own = { name: apart(called, whoName, dose), dose, who, whoName } as const;
    if (!of.length) return { sign: `M${i + 1}`, line, called, of, stages: [], is: { ...own, needed: true, times: [], on: [], from: c.today } };
    // What holds now is what rings tomorrow, or today where something ends today. What differs from a later day on is told as that: an hour for some days only is none of its usual ones.
    const next = addDays(c.today, 1), starts = of.map((t) => t.rule!.from).sort(), base = of.some((t) => t.rule!.until === c.today) ? c.today : next, holds = (d: Day) => of.filter((t) => t.rule!.from <= d && (t.rule!.until ?? '9') >= d), first = holds(base).length ? base : starts.find((d) => d > base) ?? starts[0], now = holds(first), plan = (all: Thing[]) => canon(all.map((t) => `${t.rule!.at} ${onOf(t.rule!)} ${canon(everyOf(t.rule!) ?? null)}`).sort()), hours = (all: Thing[]) => sorted([...new Set(all.map((t) => t.rule!.at!))]);
    const days = [...new Set(of.flatMap((t) => [t.rule!.from, ...(t.rule!.until ? [addDays(t.rule!.until, 1)] : [])]))].sort(), then = days.find((d) => d > first && holds(d).length > 0 && plan(holds(d)) !== plan(now));
    // Every later change, where it is another hour or other days: one that stands in two pieces with the same hours is told as one.
    const stage = (d: Day, all: Thing[]) => ({ from: d, often: [...new Set([...all].sort((a, b) => ((a.rule!.until ?? '9') > (b.rule!.until ?? '9') ? -1 : 1)).filter((t, _, [l]) => t.rule!.until !== t.rule!.from || l.rule!.until === l.rule!.from).map((t) => ruleText(c, t.rule!)))].join(' and '), times: hours(all) }), stages = days.filter((d) => d > first && holds(d).length > 0).reduce((out, d) => { const s = stage(d, holds(d)), l = out.at(-1)!; return s.often === l.often && canon(s.times) === canon(l.times) ? out : [...out, s]; }, [stage(first, now)]);
    const r = [...now].sort((a, b) => ((a.rule!.until ?? '9') > (b.rule!.until ?? '9') ? -1 : 1))[0].rule!, every = everyOf(r);
    // It can stand in pieces with the same hours: put elsewhere for a day and back again, or without a day between. Its end is that of the last piece, or a change would keep the first one's and fall silent for good.
    const end = of.some((t) => !t.rule!.until) ? undefined : of.map((t) => t.rule!.until!).sort().at(-1);
    return { sign: `M${i + 1}`, line, called, of, stages, is: { ...own, times: hours(now), on: onOf(r), ...(every ? { every } : {}), from: now.map((t) => t.rule!.from).sort()[0], ...(then ? { next: { from: then, times: hours(holds(then)) } } : end ? { until: end } : {}) } };
  });
}
/** What rings after a deed about a medicine, read back from the records and not from what was asked for, so that an answer never promises what does not ring. */
export function ringsNow(c: Ctx, d: Deed): string | undefined {
  if (d.past) return L.notedPast(upper(d.dose!), datesOf(c, { ...(d.when.day ? { from: d.when.day } : {}), ...(d.when.untilDay ? { to: d.when.untilDay } : {}) }));
  if (!d.dose || !['task', 'move', 'drop'].includes(d.do)) return undefined; const called = d.now?.name ?? d.dose, name = upper(called), m = onRecord(c).find((x) => sameDose(x.called, called)), R = L.rings, day = (x: Day): string => spoken(c.f, x, c.today), on = (h: Happening): string => (tonight(h.when.start, c.today) ? 'tonight' : day(h.when.day)), clock = (h: Happening): string => c.f.clock(h.when.start!), hours = (hs: Happening[]): string => [...new Set(hs.map(clock))].join(' and ');
  if (!m) return R.off(name); if (m.is.needed) return R.needed(name); const ids = new Set(m.of.map((t) => t.id)), of = c.s.between(c.today, addDays(c.today, 120)).filter((h) => h.act === 'do' && !!h.slot && !!h.when.start && ids.has(h.thing!)), ahead = of.filter((h) => h.state === 'planned' && h.when.start! > c.now).sort((a, b) => (a.when.start! < b.when.start! ? -1 : 1)), [next] = ahead;
  const [a, b] = [d.when.day ?? c.today, d.when.untilDay ?? d.when.day ?? c.today], rule = [...m.of].sort((x, y) => ((x.rule!.until ?? '9') > (y.rule!.until ?? '9') ? -1 : 1))[0].rule!, often = `${ruleText(c, rule)} at ${m.is.times.map((t) => c.f.clock(t)).join(' and ')}`, first = (x: Happening | undefined): string => (x && (x.when.day !== c.today || !m.is.times.includes(x.when.start!.slice(11, 16) as Clock)) ? R.next(on(x), clock(x)) : '');
  // One day alone, or some days, and afterwards it is as before.
  if (d.do === 'drop' && (d.when.day || d.when.untilDay)) return [R.out(name, a <= c.today && b === c.today ? 'today' : a === b ? day(a) : `${day(a < c.today ? c.today : a)} to ${day(b)}`, d.times?.map((t) => c.f.clock(t)).join(' and ')), next ? R.next(on(next), clock(next)) : R.none].join(' ');
  if (d.do === 'drop' && d.from && !d.times) return [R.last(name, day(addDays(d.from, -1))), next ? R.next(on(next), clock(next)) : ''].filter(Boolean).join(' ');
  const said = d.times ?? (d.when.at ? [d.when.at] : []), at = (h: Happening) => h.when.start!.slice(11, 16) as Clock, some = ahead.filter((h) => h.when.day >= a && (h.when.day <= b || (h.when.day === addDays(b, 1) && at(h) < '04:00' && said.includes(at(h)) && m.of.some((t) => t.id === h.thing && (!!h.moves?.length || t.rule!.until === h.when.day))))) /* one at night is of the evening before */; if ((d.when.day || d.when.untilDay) && !d.repeat && (d.times || d.when.at) && some.length) { const of = some.filter((h) => h.when.day === some[0].when.day), after = ahead.find((h) => h.when.day > b && !some.includes(h)); return [`${name}, ${on(of[0])}${b > of[0].when.day ? ` to ${day(b)}` : ''} at ${hours(of)}.`, after ? R.after(`${ruleText(c, c.s.find(after.thing)?.rule ?? rule)} at ${hours(ahead.filter((h) => h.when.day === after.when.day))}`) : R.once].join(' '); }
  // Single days alone: each with its hours, and "this once" only where it is one.
  if (rule.until === rule.from && next) { const on_ = [...new Set(ahead.map((h) => h.when.day))]; if (m.of.every((t) => t.rule!.until === t.rule!.from)) return `${name}, ${on_.map((x) => ahead.filter((h) => h.when.day === x)).map((hs) => `${on(hs[0])} at ${hours(hs)}`).join(', ')}.${on_.length === 1 && ahead.length === 1 ? ` ${R.once}` : ''}`; }
  const [now, ...later] = m.stages, end = m.of.some((t) => !t.rule!.until) ? undefined : m.of.map((t) => t.rule!.until!).sort().at(-1)!;
  if (later.length) return [addDays(later[0].from, -1) === c.today ? `${name}, ${day(c.today)} at ${now.times.map((t) => c.f.clock(t)).join(' and ')}.` : `${name}, ${now.often} at ${now.times.map((t) => c.f.clock(t)).join(' and ')} ${R.until(day(addDays(later[0].from, -1)))}.`, ...later.map((s, i) => R.later(day(s.from), `${s.often === (i ? later[i - 1].often : addDays(s.from, -1) === c.today ? '' : now.often) ? '' : `${s.often} `}at ${s.times.map((t) => c.f.clock(t)).join(' and ')}${end && i === later.length - 1 ? ` ${R.until(day(end))}` : ''}`))].join(' ');
  // An hour that is over today rings the next time, and nobody waits for it tonight.
  const before = d.now && d.from && d.from > c.today ? R.last(upper(d.dose!), day(addDays(d.from, -1))) : '';
  return [before, `${name}, ${often}${m.is.until ? ` ${R.until(day(m.is.until))}` : ''}.`, next ? first(next) : R.none].filter(Boolean).join(' ');
}
