// The card that stands between a sentence about a medicine and the first ring (#192). A model has understood the sentence and filled in the fields; the person sees them, puts right what is wrong, and taps "Right".
// Nothing of it is on record before that, and what rings today goes on until then. This file reads no sentence: it takes fields, says which are missing, and hands finished deeds to deeds.ts, which knows what becomes of today's dose.
import { addDays, canon, type Clock, type Day, days, doseName, dow, type Happening, type Id, isDose, isThing, occ, occurrence, type Rec, type Rule, sameDose, type Thing, type Wall, wall } from '@vidura/core';
import type { Asks, CardRow, Deed, MedicineAct, MedicineField, Stands } from '@vidura/assistant';
import { isClock, isDay } from '@vidura/assistant';
import { moved } from './commands.ts';
import { file, type Filed } from './deeds.ts';
import { hourOf } from './doses.ts';
import { idsFrom } from './made-of.ts';
import { L } from './lines.ts';
import type { Ctx } from './views/types.ts';

type Next = Filed['recs'][number];
/** A medicine as it is on record, with every hour of it. `sign`: what a model calls it. */
export interface OnRecord { sign: string; line: Id; called: string; of: Thing[]; is: Stands }

const everyOf = (r: Rule): Stands['every'] => (r.freq === 'month' ? { n: r.every ?? 1, unit: 'month' } : r.freq === 'week' && (r.every ?? 1) > 1 ? { n: r.every!, unit: 'week' } : r.freq === 'day' && (r.every ?? 1) > 1 ? { n: r.every!, unit: 'day' } : undefined);
const onOf = (r: Rule): number[] => (r.freq === 'week' ? [...(r.on?.length ? r.on : [dow(r.from)])].sort() : []);
/** Somebody else's bears their name in front of its own, and how much of it is taken stands behind it, so that two amounts of one medicine are two things that ring. Both are known as fields, so they are taken off by their length and not by reading. */
function apart(called: string, whoName: string, dose: string): string { const own = whoName ? [whoName, whoName.split(' ')[0]].flatMap((n) => [`${n}'s `, `${n}’s `]).find((x) => called.startsWith(x)) : undefined, front = own ? called.slice(own.length) : called; return dose && front.endsWith(`, ${dose}`) ? front.slice(0, -dose.length - 2) : front; }
export const calledOf = (x: Pick<Stands, 'name' | 'dose' | 'whoName'>): string => `${x.whoName ? `${x.whoName}'s ` : ''}${x.name}${x.dose ? `, ${x.dose}` : ''}`;

/** Every medicine that rings or will ring, one entry for all hours of it. The signs follow the order in which they were made, so that they are the same while an answer is on its way. */
export function onRecord(c: Ctx): OnRecord[] {
  const by = new Map<string, Thing[]>(); for (const t of c.s.things('rhythm')) if (t.rule?.at && t.state !== 'dropped' && isDose(c.s, t) && (t.rule.until ?? '9') >= (t.rule.from > c.today ? t.rule.from : c.today)) { const k = t.serves ?? t.id, had = by.get(k); if (had) had.push(t); else by.set(k, [t]); }
  // One for when it is needed has no hour. Its line is open, and that of one that has ended is not.
  for (const t of c.s.things('line')) if (t.line?.unit === 'dose' && t.state === 'open' && !by.has(t.id)) by.set(t.id, []);
  const first = (all: Thing[], line: Id): string => (all.length ? all : [c.s.find(line)!]).map((t) => `${t.made ?? ''} ${t.id}`).sort()[0];
  return [...by].sort(([x, a], [y, b]) => (first(a, x) < first(b, y) ? -1 : 1)).map(([line, all], i) => {
    const of = [...all].sort((a, b) => (a.rule!.at! < b.rule!.at! ? -1 : 1)), l = c.s.find(line), called = of.length ? doseName(c.s, of[0]) : l!.name, about = l?.about ?? of[0]?.about, who = about && about !== c.w.me ? about : '', whoName = who ? c.s.find(who)?.name ?? '' : '', dose = l?.text ?? '', own = { name: apart(called, whoName, dose), dose, who, whoName } as const;
    if (!of.length) return { sign: `M${i + 1}`, line, called, of, is: { ...own, needed: true, times: [], on: [], from: c.today } };
    // What holds now is what rings tomorrow, or today where something ends today. What differs from a later day on is told as that: an hour for some days only is none of its usual ones.
    const next = addDays(c.today, 1), starts = of.map((t) => t.rule!.from).sort(), base = of.some((t) => t.rule!.until === c.today) ? c.today : next, holds = (d: Day) => of.filter((t) => t.rule!.from <= d && (t.rule!.until ?? '9') >= d), first = holds(base).length ? base : starts.find((d) => d > base) ?? starts[0], now = holds(first), plan = (all: Thing[]) => canon(all.map((t) => `${t.rule!.at} ${onOf(t.rule!)} ${canon(everyOf(t.rule!) ?? null)}`).sort()), hours = (all: Thing[]) => sorted([...new Set(all.map((t) => t.rule!.at!))]);
    const then = [...new Set(of.flatMap((t) => [t.rule!.from, ...(t.rule!.until ? [addDays(t.rule!.until, 1)] : [])]))].sort().find((d) => d > first && holds(d).length > 0 && plan(holds(d)) !== plan(now));
    const r = [...now].sort((a, b) => ((a.rule!.until ?? '9') > (b.rule!.until ?? '9') ? -1 : 1))[0].rule!, every = everyOf(r);
    // It can stand in pieces with the same hours: put elsewhere for a day and back again, or without a day between. Its end is that of the last piece, or a change would keep the first one's and fall silent for good.
    const end = of.some((t) => !t.rule!.until) ? undefined : of.map((t) => t.rule!.until!).sort().at(-1);
    return { sign: `M${i + 1}`, line, called, of, is: { ...own, times: hours(now), on: onOf(r), ...(every ? { every } : {}), from: now.map((t) => t.rule!.from).sort()[0], ...(then ? { next: { from: then, times: hours(holds(then)) } } : end ? { until: end } : {}) } };
  });
}

/** Without these nothing can ring, or it would ring for something else than what stands there. What the model was not sure of has to be looked at, so it is asked for as well, until the person has touched it or tapped the row. */
export function lacks(c: Ctx, row: Pick<CardRow, 'how' | 'now' | 'pause'>): MedicineField[] {
  const { now } = row, out: MedicineField[] = []; if (!now.name.trim()) out.push('name'); if (row.how === 'pause') { if (row.pause?.at && !row.pause.at.length) out.push('times'); if (!row.pause || (row.pause.last && row.pause.last < row.pause.first)) out.push('from'); return out; } if (row.how === 'end') return out;
  if (now.needed) return out; if (!now.times.length) out.push('times'); if (now.until && now.until < (now.from > c.today ? now.from : c.today)) out.push('until');
  if (now.times.length && !out.includes('until') && !days(ruleOf(now, now.times[0]), c.today, addDays(c.today, 400)).length) out.push('days'); return out;
}
function ruleOf(x: Stands, at: Clock): Rule {
  const base = { from: x.from, ...(x.until ? { until: x.until } : {}), at };
  if (x.every?.unit === 'month') return { freq: 'month', every: x.every.n, monthDay: +x.from.slice(8), ...base }; if (x.on.length || x.every?.unit === 'week') return { freq: 'week', every: x.every?.unit === 'week' ? x.every.n : 1, on: x.on.length ? x.on : [dow(x.from)], ...base };
  return { freq: 'day', ...(x.every ? { every: x.every.n } : {}), ...base };
}

const counted = (x: Pick<Stands, 'every'>): boolean => !!x.every && (x.every.n > 1 || x.every.unit === 'month');
/** Every second day, week or month is counted from its own day: the next one of it that comes. Counted from the day on which another hour is said, two would lie side by side, or one would be missing. */
const turnOf = (c: Ctx, of: Thing[], to?: Clock[]): Day => {
  const due = (a: Day): Day => of.flatMap((t) => days(t.rule!, a, addDays(c.today, 800))[0] ?? []).sort()[0] ?? c.today, first = due(c.today), late = (xs: Clock[]) => xs.length > 0 && xs.every((t) => t < '04:00'), was = late(of.map((t) => t.rule!.at!)), is = to ? late(to) : was;
  // From the evening to one at night it is the same night, and by the calendar the day after; and back again.
  return of.some((t) => t.rule!.freq !== 'day') || was === is ? (to?.length && first === c.today && to.every((t) => wall(c.today, t) <= c.now) ? due(addDays(c.today, 1)) : first) : is ? addDays(first, 1) : first > c.today ? addDays(first, -1) : first;
};
/** Put to one at night it begins on the calendar's next day, and that is still this night: put back to the evening it rings today. */
const ofTonight = (c: Ctx, x: Stands): boolean => x.from === addDays(c.today, 1) && x.times.length > 0 && x.times.every((t) => t < '04:00');

/** "Every day at nine except on the 25th", of one that is not on record yet: until the 24th, and again from the 26th. Two rows, so both can be looked at. */
function apartFrom(c: Ctx, acts: MedicineAct[], all: OnRecord[]): MedicineAct[] {
  const like = (a: MedicineAct, b: MedicineAct) => sameDose(a.name ?? '', b.name ?? '') && sameDose(a.who ?? '', b.who ?? ''), off = (a: MedicineAct) => (a.how === 'pause' || a.how === 'end') && !a.ref && !!a.name && !all.some((x) => sameDose(x.is.name, a.name!)) && acts.some((x) => x.how === 'set' && !x.ref && like(x, a)), outs = acts.filter(off);
  return acts.filter((a) => !outs.includes(a)).flatMap((a) => (a.how !== 'set' || a.ref ? [a] : outs.filter((x) => like(x, a)).sort((x, y) => ((x.from ?? '') < (y.from ?? '') ? -1 : 1)).reduce((rows: MedicineAct[], x) => rows.flatMap((r): MedicineAct[] => {
    const first = x.how === 'end' ? (x.until ? addDays(x.until, 1) : c.today) : x.from ?? c.today, last = x.how === 'end' ? undefined : x.until, { until, ...on } = r; if (x.times?.length || (until && until < first) || (last && (r.from ?? c.today) > last)) return [r];
    return [...(first > (r.from ?? c.today) ? [{ ...on, until: addDays(first, -1) }] : []), ...(last && (!until || last < until) ? [{ ...on, from: addDays(last, 1), ...(until ? { until } : {}) }] : [])];
  }), [a])));
}
/** Every second week or every ten days, said when an hour of today is over: it is counted from the next day that it can ring on, and the card shows that day. Counted from today, the card and what rings would be days apart, and "Right" was refused. */
/** What was still to come when it was said, and is over since: the card lay there meanwhile. It is one of the doses that were asked for, so it stands on today, and nobody loses it by tapping "Right" some minutes late. `said`: when the sentence was said. */
const lateBy = (c: Ctx, row: Pick<CardRow, 'how' | 'now'>, now: Stands, said: Wall): Clock[] => (row.how !== 'set' || now.from > c.today ? [] : now.times.filter((t) => row.now.times.includes(t) && wall(c.today, t) > said && wall(c.today, t) <= c.now && days(ruleOf(now, t), c.today, c.today).length > 0));
function begins(c: Ctx, how: CardRow['how'], x: Stands, was?: Stands, late: Clock[] = []): Stands {
  if (late.length || !((x.every?.n ?? 1) > 1) || x.from !== c.today || x.times.every((t) => wall(c.today, t) > c.now) || !(how === 'set' || (how === 'change' && was && canon([[...was.on].sort(), was.every ?? null]) !== canon([[...x.on].sort(), x.every ?? null])))) return x;
  const from = days(x.every!.unit === 'day' && !x.on.length ? { freq: 'day', from: c.today } : { freq: 'week', on: x.on.length ? x.on : [dow(c.today)], from: c.today }, addDays(c.today, 1), addDays(c.today, 7))[0]; return x.every!.unit === 'month' || !from ? x : { ...x, from };
}
/** The last that is known of a medicine of this name, stopped or over, had days of its own. With a strength behind it on one side it is the same name: a mark too many costs a look, and one too few may cost more. */
const hadDays = (c: Ctx, now: Stands): boolean => {
  const mine = ` ${calledOf(now)} `.toLowerCase(), like = (x: string) => { const y = ` ${x} `.toLowerCase(); return y.startsWith(mine) || mine.startsWith(y); };
  const last = [...c.s.things('rhythm')].filter((t) => t.rule?.at && isDose(c.s, t) && (like(t.name) || like(doseName(c.s, t)))).sort((a, b) => ((a.made ?? '') < (b.made ?? '') ? -1 : 1)).at(-1); return !!last && (onOf(last.rule!).length > 0 || !!everyOf(last.rule!));
};
/** `who` is "me" where one that is on record as somebody else's is their own. */
/** The rows for what a model understood. A sign that is on no record makes no change to anything: it is a new one, and its name is asked for. `taken` and `left` are no matter for a card. */
export function rowsFor(c: Ctx, acts: MedicineAct[]): CardRow[] {
  const all = onRecord(c), whoOf = (a: MedicineAct) => (a.who && a.who !== 'me' ? [...c.s.things('person')].find((p) => p.id === a.who || sameDose(p.name, a.who!)) : undefined); return apartFrom(c, acts.filter((a) => a.how !== 'taken' && a.how !== 'left'), all).map((x) => [partly(x, all, c), x.times] as const).map(([a, named], i): CardRow => {
    // Called new, and it stands on record under that very name: it is that one. Its hours stay beside the new ones, and the row shows what stands there today, or a second word about it would quietly take its days away.
    const known = a.ref ? undefined : all.find((x) => sameDose(x.is.name, a.name ?? '') && sameDose(x.is.dose, a.dose ?? '') && sameDose(x.is.whoName, whoOf(a)?.name ?? (a.who === 'me' ? '' : a.who) ?? '')), rec = a.ref ? all.find((x) => x.sign === a.ref) : known, how = rec ? (a.how === 'set' ? 'change' : a.how as CardRow['how']) : 'set', person = whoOf(a), was = rec?.is, unsure = new Set(a.unsure ?? []);
    if (a.ref && !rec) unsure.add('name'); if (known && was) { if (a.times && was.times.some((t) => !a.times!.includes(t))) unsure.add('times'); if ((a.on || a.every) && canon([a.on ?? [], a.every]) !== canon([was.on, was.every])) unsure.add('days'); }
    // Once a week, and now "every day": seven times as much. It is looked at, whoever said it.
    const plain = !!a.daily && !a.on; if (plain && was && (was.on.length || was.every)) unsure.add('days');
    const who = a.who === 'me' ? { who: '' as const, whoName: '' } : a.who ? { who: person?.id ?? '' as const, whoName: person?.name ?? a.who } : { who: was?.who ?? '' as const, whoName: was?.whoName ?? '' }, days = a.on || a.every || a.daily ? { on: a.on ?? [], every: a.every } : { on: was?.on ?? [], every: was?.every }, from = a.from ?? (was && was.from > c.today && !ofTonight(c, was) ? was.from : was && counted(was) && canon(days.every ?? null) === canon(was.every) ? turnOf(c, rec!.of, a.times) : how === 'set' && a.every && a.every.unit !== 'month' && a.times?.length && a.times.every((t) => t >= '04:00' && wall(c.today, t) <= c.now) ? addDays(c.today, 1) : c.today), once = !!was?.until && was.until === was.from && !a.from && (!!a.daily || !!a.on || !!a.every || a.how === 'set'), until = a.until ?? (how === 'change' && !once ? was?.until : undefined);   // it stood for one day alone, and now it comes again
    const now: Stands = { name: a.name ?? was?.name ?? '', dose: a.dose ?? was?.dose ?? '', ...who, ...(a.needed || (was?.needed && !a.times) ? { needed: true as const } : {}), times: a.needed ? [] : known && a.times ? [...new Set([...was!.times, ...a.times])].sort() : a.times ?? was?.times ?? [], on: days.on, ...(days.every ? { every: days.every } : {}), from, ...(until ? { until } : {}) };
    // Every day, of one that has days of its own: it is drawn as said, and the days are marked, for nothing is worse than a weekly tablet that rings daily by mistake.
    const alike = !!was && oftenIs(now) === oftenIs(was); if (plain && was && !alike) unsure.add('days');
    // New by the lists, and yet they had it before, on days of its own: a tablet of Sundays that is over does not begin again as one of every day without a look.
    if (how === 'set' && !now.needed && !now.on.length && !now.every && now.until !== now.from && hadDays(c, now)) unsure.add('days');
    const said = how === 'change' && was ? [...((a.on || a.every || a.daily) && alike ? ['days' as const] : []), ...(a.times && canon(now.times) === canon(was.times) ? ['hour' as const] : [])] : [];
    // An end says its last day. Without one it ends now.
    const row = { key: `m${i + 1}`, how, now: how === 'end' || how === 'pause' ? { ...was!, ...(how === 'end' && a.until ? { until: a.until } : {}) } : begins(c, how, now, was), ...(rec ? { of: rec.line, before: was } : {}), ...(how === 'pause' ? { pause: { first: a.from ?? c.today, ...(a.until ? { last: a.until } : {}), ...(a.times && was && was.times.some((t) => !a.times!.includes(t)) ? { at: sorted([...new Set([...was.times, ...was.next?.times ?? []])]).filter((t) => a.times!.includes(t)) } : {}) } } : {}) };
    // The hour that it has, for some days that were named: it is no end of the medicine. What was left out on these days rings again.
    const again = how === 'change' && a.from && (a.until ? a.until < (was!.until ?? '9') : a.from > c.today && a.from > was!.from) && !differs({ ...row, before: was! } as CardRow) ? { again: { first: a.from, ...(now.until ? { last: now.until } : {}), ...(named?.length ? { at: named } : {}) } } : how === 'change' && (named?.length || a.daily) ? { again: { ...(named?.length ? { at: named } : {}), ...(a.daily ? { all: true as const } : {}) } } : {};
    return { ...row, ...again, unsure: [...unsure], ...(said.length ? { said } : {}), ...(a.unplaced ? { unplaced: a.unplaced } : {}), ...(a.ask ? { ask: a.ask } : {}), lacks: lacks(c, row) };
  });
}
/** The hours at which these are due on one day, as it stands there: one that was put elsewhere for that day is due there. */
const dueAt = (t: Thing, h: Happening): Clock => ((h.state === 'done' ? hourOf(t, h) : undefined) ?? h.when.start ?? wall(h.when.day, t.rule!.at!)).slice(11, 16) as Clock;
const hoursOn = (c: Ctx, of: Thing[], d: Day): Clock[] => sorted([...new Set(c.s.between(d, d).filter((h) => h.act === 'do' && !!h.slot).flatMap((h) => { const t = of.find((x) => x.id === h.thing); return t ? [dueAt(t, h)] : []; }))]);
/** "The evening one stops": that hour is left out from then on, and the others ring as they do. One that names an hour which it does not have is asked about. */
function partly(a: MedicineAct, all: OnRecord[], c: Ctx): MedicineAct {
  // One hour of several becomes another one, or fewer hours than it has are named for some days: only the nearest ones move, and the others ring on. Leaving one out is said as such.
  // For some days it is the hours of these days that count: a second one that stands there from tomorrow on is none of today.
  const rec = a.how === 'change' && a.times && a.ref ? all.find((x) => x.sign === a.ref) : undefined, first = a.from && a.from > c.today ? a.from : c.today, then = rec && a.until ? hoursOn(c, rec.of, first) : [], old = rec && (then.length ? { ...rec.is, times: then } : rec.is); if (old && a.times!.length < old.times.length && (a.one || (a.until && (old.until ?? '9') > a.until))) {
    const left = old.times.filter((t) => !a.times!.includes(t)); for (const at of a.times!.filter((t) => !old.times.includes(t))) left.splice(left.reduce((k, t, i) => (far(t, at) < far(left[k], at) ? i : k), 0), 1); return { ...a, times: [...new Set([...left, ...a.times!])].sort() };
  }
  const was = a.how === 'end' && a.times ? all.find((x) => x.sign === a.ref)?.is : undefined; if (!was || [...was.times, ...was.next?.times ?? []].every((t) => a.times!.includes(t))) return a;
  const { until, from: _, ...rest } = a; return { ...rest, how: 'pause', ...(until ? { from: addDays(until, 1) } : {}) };
}

/** A new one that has come onto the record since its card was drawn, by another sentence or on another device: it would ring beside that one, and nobody would see it. */
const known = (all: OnRecord[], r: CardRow): OnRecord | undefined => (r.of || r.how !== 'set' ? undefined : all.find((x) => sameDose(x.is.name, r.now.name) && sameDose(x.is.dose, r.now.dose) && sameDose(x.is.whoName, r.now.whoName)));
/** Does something else stand on record now than what the card shows as "today"? */
export const stale = (c: Ctx, rows: CardRow[]): boolean => { const all = onRecord(c); return rows.some((r) => (r.of ? canon(all.find((x) => x.line === r.of)?.is) !== canon(r.before) : !!known(all, r))); };
/** The same rows against what stands there now. One whose medicine is gone is gone from the card as well. */
export const redrawn = (c: Ctx, rows: CardRow[]): CardRow[] => {
  const all = onRecord(c); return rows.flatMap((r): CardRow[] => {
    const own = known(all, r); if (own) { const now = { ...r.now, times: r.now.needed ? [] : sorted([...new Set([...own.is.times, ...r.now.times])]) }, row = { ...r, how: 'change' as const, of: own.line, before: own.is, now }; return [{ ...row, unsure: [...new Set([...r.unsure, 'times' as const])], lacks: lacks(c, row) }]; }
    if (!r.of) return [r]; const rec = all.find((x) => x.line === r.of); return rec ? [{ ...r, before: rec.is, lacks: lacks(c, r) }] : [];
  });
};

/** What the person set on the card, from the page: fields, and nothing about which record they belong to. That is on the card that was shown. `off`: this row is not wanted. */
export interface Put { key: string; off?: true; name?: string; dose?: string; who?: string; times?: string[]; on?: number[]; every?: Stands['every'] | null; from?: string; until?: string | null }
export function setOn(c: Ctx, row: CardRow, p: Put, said: Wall = c.now): CardRow {
  const n = { ...row.now }; if (p.name !== undefined) n.name = p.name.trim().slice(0, 80); if (p.dose !== undefined) n.dose = p.dose.trim().slice(0, 40);
  if (p.who !== undefined) { const t = p.who ? c.s.find(p.who) : undefined; n.who = t?.id ?? ''; n.whoName = t?.name ?? ''; } if (p.times) n.times = [...new Set(p.times.filter(isClock))].sort(); if (n.times.length) delete n.needed; if (p.on) n.on = [...new Set(p.on.filter((d) => Number.isInteger(d) && d >= 0 && d < 7))].sort(); if (n.on.length === 7) n.on = [];
  if (p.every !== undefined) { if (p.every) n.every = p.every; else delete n.every; } if (isDay(p.from)) n.from = p.from; if (p.until === null) delete n.until; else if (isDay(p.until)) n.until = p.until;
  const pause = row.pause ? { first: isDay(p.from) ? p.from : row.pause.first, ...(p.until === null ? {} : isDay(p.until) ? { last: p.until } : row.pause.last ? { last: row.pause.last } : {}), ...(row.pause.at ? { at: row.pause.at } : {}) } : undefined, late = lateBy(c, row, n, said), { late: _, ...old } = row, next = { ...old, now: begins(c, row.how, n, row.before, late), ...(late.length ? { late } : {}), ...(pause ? { pause } : {}) }; return { ...next, unsure: [], lacks: lacks(c, next) };
}

const often = (x: Stands): Pick<Deed, 'repeat' | 'days'> => {
  const e = x.every; if (e?.unit === 'month') return { repeat: 'monthly', days: { months: e.n, monthDay: +x.from.slice(8) } }; if (x.on.length || e?.unit === 'week') return { repeat: 'weekly', days: { on: x.on.length ? x.on : [dow(x.from)], ...(e?.unit === 'week' && e.n > 1 ? { weeks: e.n } : {}) } };
  return { repeat: 'daily', ...(e ? { days: { every: e.n } } : {}) };
};
const mins = (at: Clock): number => +at.slice(0, 2) * 60 + +at.slice(3), far = (a: Clock, b: Clock): number => { const d = Math.abs(mins(a) - mins(b)); return Math.min(d, 1440 - d); };
/** The hours that stay, those that move, those that go and those that are new. The nearest go together, so that a mark stays with the dose it was made on. */
function pairs(old: Thing[], times: Clock[]): { put: [Thing | undefined, Clock][]; gone: Thing[] } {
  const left = [...old], put: [Thing | undefined, Clock][] = [], open: Clock[] = []; for (const at of times) { const i = left.findIndex((t) => t.rule!.at === at); if (i >= 0) put.push([left.splice(i, 1)[0], at]); else open.push(at); }
  while (open.length && left.length) { let best: [number, number, number] = [Infinity, 0, 0]; for (const [i, at] of open.entries()) for (const [k, t] of left.entries()) { const d = far(at, t.rule!.at!); if (d < best[0]) best = [d, i, k]; } put.push([left.splice(best[2], 1)[0], open.splice(best[1], 1)[0]]); }
  return { put: [...put, ...open.map((at): [undefined, Clock] => [undefined, at])], gone: left };
}
/** What the row becomes as deeds. */
function deedsOf(c: Ctx, row: CardRow): Deed[] {
  const rec = row.of ? onRecord(c).find((x) => x.line === row.of) : undefined, name = rec?.called ?? calledOf(row.now), { now } = row;
  if (!rec?.of.length && row.how !== 'set' && (row.how !== 'change' || now.needed)) return []; if (now.needed) return rec!.of.length ? [{ do: 'drop', what: name, dose: name, id: rec!.of[0].id, when: {} }] : [];
  if (row.how === 'pause') { const { at, ...some } = row.pause!; return rec ? (at ?? [undefined]).map((x): Deed => ({ do: 'drop', what: name, dose: name, id: rec.of[0].id, when: {}, pause: { ...some, ...(x ? { at: x } : {}) } })) : []; }
  if (row.how === 'end') return rec ? [{ do: 'drop', what: name, dose: name, id: rec.of[0].id, when: {}, ...(now.until && now.until >= c.today && now.until !== row.before?.until ? { pause: { first: addDays(now.until, 1) } } : {}) }] : [];
  const { put, gone } = pairs(rec?.of ?? [], now.times), base = { do: 'task' as const, what: name, dose: name, ...often(now) }, who = !rec && now.whoName ? { who: { name: now.whoName, ...(now.who ? { id: now.who } : {}) } } : {};
  // An hour that is over today begins with its next day. Is a first day said, it stands.
  // Every second week from the 23rd, and "Right" is tapped on the 29th: it is counted from the day on the card, and the next one is the 6th.
  const due = (at: Clock): boolean => !rec && !!row.late?.includes(at), goesOn = (at: Clock): Day | undefined => (!rec && now.every && now.from < c.today ? days(ruleOf(now, at), now.from, addDays(c.today, 400)).find((d) => wall(d, at) > c.now) : undefined);
  const when = (at: Clock, t?: Thing) => ({ at, ...(due(at) ? { day: c.today } : goesOn(at) ? { day: goesOn(at)! } : now.from > c.today || ((rec || counted(now)) && wall(c.today, at) > c.now) ? { day: now.from > c.today ? now.from : c.today } : !t && counted(now) ? { day: days(ruleOf(now, at), addDays(c.today, 1), addDays(c.today, 800))[0] ?? c.today } : {}), ...(now.until ? { untilDay: now.until } : {}) });
  return [...put.map(([t, at]): Deed => ({ ...base, ...who, when: when(at, t), ...(t ? { replaces: t.id } : {}) })), ...gone.map((t): Deed => ({ do: 'drop', what: name, dose: name, id: t.id, replaces: t.id, when: {} }))];
}
/** Read back before anything is written: every hour that stands on the card and is still to come is there afterwards. After midnight the day of the calendar has begun already, and what is over of it rings nowhere. Two rows can take each other's days away, and then a tablet would be silent that somebody has just confirmed. */
function stood(c: Ctx, r: CardRow, at: (id: Id) => Rec | undefined, all: Iterable<Id>): boolean {
  if ((r.how !== 'set' && r.how !== 'change') || r.now.needed) return true; const called = calledOf(r.now), a = addDays(c.today, 1), b = addDays(c.today, 70);
  const of = [...new Set(all)].flatMap((id) => { const t = at(id); return t && isThing(t) && t.role === 'rhythm' && t.rule?.at && t.state !== 'dropped' && sameDose(t.name, called) ? [t] : []; });
  return r.now.times.every((x) => { const there = new Set(of.filter((t) => t.rule!.at === x).flatMap((t) => days(t.rule!, a, b))); return days(ruleOf(r.now, x), a, b).every((d) => there.has(d) || wall(d, x) <= c.now); });
}
const oftenIs = (x: Stands): string => canon([[...x.on].sort(), x.every ?? null]), sorted = (x: Clock[]): Clock[] => [...x].sort();
/** Does the row change what rings, or how it is called? Where something else is set from a later day on already, a new word about it does. */
const differs = (r: CardRow): boolean => !r.before || !!r.before.next || calledOf(r.now) !== calledOf(r.before) || oftenIs(r.now) !== oftenIs(r.before) || !r.now.needed !== !r.before.needed || canon(sorted(r.now.times)) !== canon(sorted(r.before.times));
/** Another hour, and a last day for it: it is only for these days, and what rang before rings again afterwards. A last day and nothing else is the end of the medicine. */
export const forNow = (r: CardRow): boolean => r.how === 'change' && !!r.now.until && !!r.before && (r.before.until ?? '9') > r.now.until && differs(r);
/** Nothing else is said than that it is taken on these days after all. */
const onlyAgain = (r: CardRow): boolean => !!r.again?.first && !differs(r) && r.now.from === r.again.first && r.now.until === r.again.last;
const same = (c: Ctx, r: CardRow): boolean => onlyAgain(r) || r.how === 'change' && !differs(r) && (r.now.until ?? '') === (r.before!.until ?? '') && r.now.from <= (r.before!.from > c.today ? r.before!.from : c.today);

/** Single days that were put to another hour before. A new word about these days holds for them too, so they follow the rule again. Today's stays as it is. */
const single = (c: Ctx, of: Thing[], a: Day, b?: Day): Next[] => of.flatMap((t) => c.s.touching(t.id).filter((h) => h.thing === t.id && h.act === 'do' && h.state === 'planned' && !!h.slot && h.when.day > c.today && h.when.day >= a && (!b || h.when.day <= b)).map((h) => ({ id: h.id, gone: true as const })));

/** Said again as it stands, while its doses are left out: it is started again, and what is still to come of the days without it rings. Days without it that begin later stay, except where "every day" was said as such. */
function woken(c: Ctx, r: CardRow): Next[] {
  const of = onRecord(c).find((x) => x.line === r.of)?.of ?? [], [a, b] = onlyAgain(r) ? [r.again!.first! > c.today ? r.again!.first! : c.today, r.again!.last ?? addDays(c.today, 400)] : [c.today, addDays(c.today, 400)];
  return of.filter((t) => !r.again?.at || r.again.at.includes(t.rule!.at!)).flatMap((t) => { const out: Next[] = []; for (const h of c.s.between(a, b).filter((x) => x.thing === t.id && x.act === 'do' && !!x.slot)) { if (h.state !== 'skipped') { if ((onlyAgain(r) && r.again?.last) || r.again?.all || (h.when.start ?? '') <= c.now) continue; break; } if ((h.moves?.length ? h.when.start ?? h.when.day : wall(h.slot!, t.rule!.at!)) > c.now) out.push(h.moves?.length ? { ...h, state: 'planned' } : { id: h.id, gone: true }); } return out; });
}
/** One night, from four in the morning to four, keeps its number of doses. Taken at eight in the evening and then put to one at night, or stopped and set anew for nine, it would ring once more within a few hours, and somebody takes a second one. What is too many is left out, the latest first. */
function tooMany(c: Ctx, r: CardRow, recs: Next[]): Next[] {
  if ((r.how !== 'change' && r.how !== 'set') || r.now.needed || r.now.on.length || r.now.every || (r.now.from > c.today && r.now.from !== r.before?.from)) return []; const next = addDays(c.today, 1), a = wall(c.today, '04:00'), b = wall(next, '04:00'), names = [calledOf(r.now), ...(r.before ? [calledOf(r.before)] : [])], ms = (h: Happening) => Date.parse(`${h.when.start!.slice(0, 16)}:00Z`);
  // One that was taken late counts for the night in which it was due, by the hour it had before this card.
  const due = (t: Thing, h: Happening): string => (h.state === 'done' ? hourOf(c.s.find(t.id) ?? t, h) : undefined) ?? h.when.start!;
  const tonight = (draft: Next[]): Happening[] => {
    const over = new Map(draft.map((x) => [x.id, x])), is = <T extends Rec>(x: T): T[] => { const y = over.get(x.id); return !y ? [x] : 'gone' in y && y.gone ? [] : [y as T]; }, put = draft.filter((x): x is Rec => 'role' in x || 'act' in x);
    const of = new Map([...[...c.s.things('rhythm')].flatMap(is), ...put.filter((x): x is Thing => isThing(x) && x.role === 'rhythm')].map((t) => [t.id, t]));
    return [...of.values()].filter((t) => !!t.rule?.at && names.some((n) => sameDose(t.name, n))).flatMap((t) => {
      const own = new Map([...c.s.touching(t.id).flatMap(is), ...put].filter((h): h is Happening => !isThing(h) && h.thing === t.id && h.act === 'do' && !!h.slot).map((h) => [h.id, h]));
      return [...own.values(), ...days(t.rule!, c.today, next).map((d) => occurrence(t, d)).filter((h) => !own.has(h.id))].filter((h) => !!h.when.start && due(t, h) >= a && due(t, h) < b && (h.state === 'done' || (h.state === 'planned' && t.state !== 'dropped')));
    });
  };
  const now = tonight(recs), had = tonight([]), ahead = r.now.times.filter((t) => wall(t < '04:00' ? next : c.today, t) > c.now).length + (r.late?.length ?? 0), extra = now.length - Math.max(had.length, Math.min(r.now.times.length, ahead + had.filter((h) => h.state === 'done' || h.when.start! <= c.now).length)); if (extra <= 0) return [];
  return now.filter((h) => h.state === 'planned' && h.when.start! > c.now && now.some((y) => y.id !== h.id && Math.abs(ms(h) - ms(y)) < 8 * 3_600_000)).sort((x, y) => ms(y) - ms(x)).slice(0, extra).map((h) => ({ ...h, by: c.w.me, state: 'skipped' as const, effects: [] }));
}

/**
 * A change that does not simply hold from now on: from a later day, for some days only, or with different amounts on different days. What rang before rings until the day before, and
 * again after the last one. `rows`: all rows about this one medicine. Undefined: it is none of these. `null`: it cannot be written so that every hour of every day is right.
 */
function spans(c: Ctx, rows: CardRow[], id: (kind: string) => Id, from: Id): Next[] | null | undefined {
  const rec = onRecord(c).find((x) => x.line === rows[0].of), [one] = rows; if (!rec?.of.length || rows.some((r) => r.how !== 'change' || r.now.needed)) return undefined;
  // Another amount of it may stand on record under the very name that this one gets. What rings of that in these days gives way as well, or one medicine would ring twice.
  const named = new Map([...c.s.things('line')].filter((t) => t.line?.unit === 'dose' && t.state !== 'dropped').map((t) => [t.name, t.id])), lines = new Map<string, Id>([...named, [rec.called, rec.line]]), others = rows.flatMap((r) => { const x = lines.get(calledOf(r.now)); return x && x !== rec.line ? [x] : []; });
  const all = [...rec.of, ...[...c.s.things('rhythm')].filter((t) => others.includes(t.serves!) && t.state !== 'dropped' && !!t.rule?.at && (t.rule.until ?? '9') >= c.today)];
  const back = rows.every(forNow), later = rows.some((r) => r.now.from > c.today && r.now.from > rec.is.from); if (!back && !later && rows.length < 2 && all.length === rec.of.length) return undefined;
  const until = back ? rows.map((r) => r.now.until!).sort().at(-1)! : undefined, said = rows.map((r) => r.now.from).sort()[0], begin = said > c.today ? said : c.today, alike = rows.length === 1 && calledOf(one.now) === calledOf(rec.is) && oftenIs(one.now) === oftenIs(rec.is), recs: Next[] = [];
  const today = begin > c.today ? [] : c.s.between(c.today, c.today).filter((h) => h.act === 'do' && !!h.slot && all.some((t) => t.id === h.thing));
  const hour = (r: CardRow, at: Clock, a: Day, line: Id, last = r.now.until): Thing => {
    const { closed: _, state: __, about: ___, text: ____, ...t } = rec.of[0], { until: _____, ...now } = r.now; return { ...t, id: id('span'), made: c.now, name: calledOf(r.now), serves: line, rule: ruleOf({ ...now, ...(last ? { until: last } : {}), from: now.from > a ? now.from : a }, at), does: (t.does ?? []).map((e) => ({ ...e, thing: line })), from: [{ id: from, as: 'said' }], ...(now.who && now.who !== c.w.me ? { about: now.who } : {}) } as Thing;
  };
  // The doses of today are put to their hours one by one, for one of them may have rung or be marked already. From tomorrow on the rules say it.
  const singly = back && alike && begin === c.today; if (singly) {
    if (until === c.today && one.now.times.every((at) => wall(c.today, at) <= c.now)) return null;   // all of it is over, and what is still to come would only fall silent
    const { put, gone } = pairs(rec.of.flatMap((t) => { const h = today.find((x) => x.thing === t.id); return h ? [{ ...t, rule: { ...t.rule!, at: dueAt(t, h) } }] : []; }), one.now.times), open = (t: Thing) => today.filter((h) => h.thing === t.id && h.state === 'planned');
    for (const [t, at] of put) if (!t) { if (wall(c.today, at) > c.now) recs.push(hour(one, at, c.today, rec.line, c.today)); } else for (const h of open(t)) if (h.when.start !== wall(h.when.day, at) && wall(h.when.day, at) > c.now) recs.push(...moved(c, h.id, h.when.day, at));
    // Left out for today, and now an hour is said for today: it rings then.
    for (const [t, at] of put) if (t && !open(t).length && wall(c.today, at) > c.now) for (const h of today.filter((x) => x.thing === t.id && x.state === 'skipped')) recs.push(...(h.when.start === wall(h.when.day, at) ? [h] : moved(c, h.id, h.when.day, at)).map((r) => ({ ...r, state: 'planned' }) as Next));
    for (const t of gone) for (const h of open(t)) if (h.when.start! > c.now) recs.push({ ...h, state: 'skipped' });
    // Nothing to write is "it stands so already" only where it does: an hour of today that is over is not moved, and is not said to stand.
    if (until === c.today) return recs.length || one.now.times.every((at) => today.some((h) => h.when.start === wall(c.today, at))) ? recs : null;
  }
  // One of today that has rung or is marked stays what it was: the change begins tomorrow.
  const a = singly || today.some((h) => h.state !== 'planned' || (h.when.start ?? '') <= c.now) ? addDays(begin, 1) : begin; if (until && until < a) return null;
  // One night has one dose: from the evening to one at night, which is the day after by the calendar, the evening before has none, and the other way round the last night keeps its own.
  const late = (t: string) => t < '04:00', night = rows.every((r) => r.now.times.every(late)), day = rows.every((r) => !r.now.times.some(late)), last = (at: string): Day => addDays(a, back || begin <= c.today ? -1 : night && !late(at) ? -2 : day && late(at) ? 0 : -1);
  const live = (t: Thing) => t.rule!.from <= (until ?? '9') && (t.rule!.until ?? '9') >= a, stays = (t: Thing) => alike && t.serves === rec.line && live(t) && t.rule!.from <= a && one.now.times.includes(t.rule!.at!) && (!back || (t.rule!.until ?? '9') >= until!) && oftenIs(one.now) === oftenIs({ ...one.now, on: onOf(t.rule!), every: everyOf(t.rule!) });
  for (const t of all.filter(live)) {
    const r = t.rule!; recs.push(...single(c, [t], a, until)); if (stays(t)) { if (!back && r.until !== one.now.until) { const { until: _, ...on } = r; recs.push({ ...t, rule: { ...on, ...(one.now.until ? { until: one.now.until } : {}) } }); } continue; }
    recs.push(r.from <= last(r.at!) ? { ...t, rule: { ...r, until: last(r.at!) } } : { ...t, state: 'dropped', closed: c.now });
    const next = until && (r.until ?? '9') > until ? days(r, addDays(until, 1), addDays(until, 800))[0] : undefined; if (next && (!r.until || next <= r.until)) {
      const on = id('span'); recs.push({ ...t, id: on, rule: { ...r, from: next } });
      // What was put elsewhere or left out on a single day after that stays so, on the record that goes on.
      for (const h of c.s.touching(t.id)) if (h.thing === t.id && h.act === 'do' && h.slot && h.state !== 'done' && h.slot > until!) recs.push({ id: h.id, gone: true }, { ...h, id: occ(on, h.slot), thing: on });
    }
  }
  for (const r of rows) {
    const called = calledOf(r.now); let line = lines.get(called); if (!line) { const had = c.s.find(rec.line)!, { closed: _, state: __, about: ___, text: ____, ...bare } = had; line = id('span'); lines.set(called, line); recs.push({ ...bare, id: line, made: c.now, name: called, from: [{ id: from, as: 'said' }], ...(r.now.dose ? { text: r.now.dose } : {}), ...(r.now.who && r.now.who !== c.w.me ? { about: r.now.who } : {}) } as Thing); }
    for (const at of r.now.times) if (!all.some((t) => stays(t) && t.rule!.at === at)) recs.push(hour(r, at, a, line));
  }
  // Read back, day by day: what stands on the card, each hour once, and before and after it what stood there until now.
  const [x, y] = [addDays(c.today, 1), addDays(c.today, 120)], off = new Set(recs.map((r) => r.id)), rings = (t: Thing): string[] => (t.state === 'dropped' || !t.rule?.at ? [] : days(t.rule, x, y).map((d) => `${d} ${t.rule!.at} ${t.name}`)), old = all.flatMap(rings);
  const is = [...recs.filter((r): r is Thing => 'role' in r && r.role === 'rhythm'), ...all.filter((t) => !off.has(t.id))].flatMap(rings), want = [...old.filter((s) => s.slice(0, 10) <= last(s.slice(11, 16)) || (!!until && s.slice(0, 10) > until)), ...rows.flatMap((r) => r.now.times.flatMap((at) => days(ruleOf({ ...r.now, from: r.now.from > a ? r.now.from : a }, at), x, y).map((d) => `${d} ${at} ${calledOf(r.now)}`)))];
  return canon(is.sort()) === canon([...new Set(want)].sort()) ? recs : null;
}
/** The records of all rows, as one change with one Undo. Undefined: something is missing, or two hours of one medicine would fall on one minute, and nothing is written. Empty: all of it stands so already. */
export function fileCard(c: Ctx, rows: CardRow[], from: Id, home: string): Next[] | undefined {
  if (!rows.length || rows.some((r) => lacks(c, r).length || (r.how !== 'set' && !r.of))) return undefined;
  const id = idsFrom(c, from), out: Next[] = rows.flatMap((r) => { if (!same(c, r)) return []; const on = woken(c, r), not = new Set(tooMany(c, r, on).map((h) => h.id)); return on.filter((h) => !not.has(h.id)); }), more = rows.filter((r) => !same(c, r)); if (!more.length) return out;
  // Put to another person or another name under which one stands already: that one has hours and an end of its own, and the two would cut each other short.
  if (more.some((r) => r.how === 'change' && r.before && (!sameDose(r.now.whoName, r.before.whoName) || !sameDose(r.now.name, r.before.name)) && onRecord(c).some((x) => x.line !== r.of && sameDose(x.called, calledOf(r.now)) && !rows.some((y) => y.of === x.line && y.how === 'end')))) return undefined;
  const nights = (recs: Next[]): Next[] => [...recs, ...rows.flatMap((r) => tooMany(c, r, recs))];
  for (const of of new Set(more.flatMap((r) => (r.how === 'change' ? r.of! : [])))) { const all = more.filter((r) => r.of === of), recs = spans(c, all, id, from); if (recs === null) return undefined; if (recs) { out.push(...recs); more.splice(0, more.length, ...more.filter((r) => !all.includes(r))); } }
  if (!more.length) return nights(out); const all = onRecord(c);
  // A new one in pieces, one after the other: "every day except on the 25th" is until the 24th and again from the 26th. The first is filed, and what follows is the same medicine with days of its own.
  const after: [CardRow, CardRow][] = []; for (const r of [...more]) { const one = r.how === 'set' && !r.now.needed ? more.find((y) => y !== r && y.how === 'set' && !!y.now.until && y.now.until < r.now.from && calledOf(y.now) === calledOf(r.now) && !after.some(([x]) => x === y)) : undefined; if (one) { after.push([r, one]); more.splice(more.indexOf(r), 1); } }
  const first = simply(c, more, from, home), rest = first && [...first, ...after.flatMap(([r]): Next[] => { const t = first.find((x): x is Thing => 'role' in x && x.role === 'rhythm' && x.name === calledOf(r.now) && x.state !== 'dropped'); return t ? r.now.times.map((at) => ({ ...t, id: id(`then ${r.key} ${at}`), rule: ruleOf(r.now, at) }) as Thing) : []; })];
  // One that stands for today alone, beside the hour of every day: another hour for good that is over today takes nothing of tonight, or a dose would be silent that nobody spoke of.
  const kept = new Set(more.flatMap((r) => (r.how === 'change' && !r.now.needed && r.now.times.every((t) => t >= '04:00' && wall(c.today, t) <= c.now) ? (all.find((x) => x.line === r.of)?.of ?? []).filter((t) => t.rule!.until === c.today && wall(c.today, t.rule!.at!) > c.now).map((t) => t.id) : [])));
  return rest && nights([...out, ...rest.filter((x) => !(kept.has(x.id) && 'state' in x && x.state === 'dropped')), ...more.flatMap((r) => (r.how === 'change' || r.how === 'end' ? single(c, all.find((x) => x.line === r.of)?.of ?? [], r.how === 'end' && r.now.until && r.now.until !== r.before?.until ? addDays(r.now.until, 1) : c.today) : []))]);
}
/** The rows that hold from now on. */
function simply(c: Ctx, rows: CardRow[], from: Id, home: string): Next[] | undefined {
  const filed = file(c, rows.flatMap((r) => (r.how === 'set' && r.now.needed ? [] : deedsOf(c, r))), from, home); if (filed.cannot?.length) return undefined;
  // Its strength, another name, another person: on the line and on every hour of it, whether this card wrote them or they stood there.
  const recs = new Map<Id, Next>(filed.recs.map((r) => [r.id, r])), at = (id: Id): Rec | undefined => { const r = recs.get(id); return r ? ('role' in r || 'act' in r ? r as Rec : undefined) : c.s.get(id); };
  // Whoever takes it and is not on record yet becomes somebody: else it bears one name and stands under the person it had before.
  const whoOf = (r: CardRow): Id => { if (r.now.who || !r.now.whoName) return r.now.who; const is = [...c.s.things('person'), ...[...recs.values()].filter((x): x is Thing => 'role' in x && x.role === 'person')].find((p) => p.state !== 'dropped' && sameDose(p.name, r.now.whoName)); if (is) return is.id; const id = idsFrom(c, from)(`who ${r.now.whoName}`); recs.set(id, { id, role: 'person', name: r.now.whoName, by: c.w.me, via: 'said', made: c.now, from: [{ id: from, as: 'said' }] } as Thing); return id; };
  for (const r of rows) {
    if (r.how === 'end' && !r.now.until && r.of) { const l = at(r.of); if (l && isThing(l) && l.state === 'open') recs.set(l.id, { ...l, state: 'done', closed: c.now }); }
    if (r.how === 'set' && r.now.needed) { const id = idsFrom(c, from)(`need ${r.key}`); recs.set(id, { id, role: 'line', name: calledOf(r.now), by: c.w.me, via: 'said', made: c.now, page: 'body', state: 'open', line: { unit: 'dose', shape: 'sum', kind: 'body' }, from: [{ id: from, as: 'said' }], ...(r.now.dose ? { text: r.now.dose } : {}), ...(whoOf(r) && whoOf(r) !== c.w.me ? { about: whoOf(r) } : {}) } as Thing); continue; }
    if (r.how !== 'set' && r.how !== 'change') continue; const called = calledOf(r.now), lines = [...recs.values()].filter((x): x is Thing => 'role' in x && x.role === 'line'), line = r.of ? at(r.of) : lines.find((x) => sameDose(x.name, called)) ?? [...c.s.things('line')].find((x) => x.line?.unit === 'dose' && sameDose(x.name, called)); if (!line || !isThing(line)) continue;
    const who = whoOf(r), about = who && who !== c.w.me ? { about: who } : {}, as = (t: Thing): Thing => { const { about: _, ...rest } = t; return { ...rest, name: called, ...about }; }, open = r.now.needed ? 'open' as const : undefined;
    const { text: _, state: __, closed: ___, ...bare } = as(line); if (line.state !== open || line.name !== called || (line.text ?? '') !== r.now.dose || line.about !== about.about) recs.set(line.id, { ...bare, ...(open ? { state: open } : {}), ...(r.now.dose ? { text: r.now.dose } : {}) } as Thing);
    for (const t of [...c.s.things('rhythm')].map((x) => at(x.id)).concat([...recs.values()].filter((x): x is Thing => 'role' in x && x.role === 'rhythm'))) if (t && isThing(t) && t.serves === line.id && (t.name !== called || t.about !== about.about)) recs.set(t.id, as(t));
  }
  return recs.size && rows.every((r) => stood(c, r, at, [...recs.keys(), ...[...c.s.things('rhythm')].map((t) => t.id)])) ? [...recs.values()] : undefined;
}
/** After "Right": what does not ring first at the hour that the card shows, and when it rings instead. Today's may be over, taken or left out, and nobody waits for a ring that does not come. */
export function later(c: Ctx, rows: CardRow[]): { name: string; at: Wall }[] {
  return rows.flatMap((r) => {
    if ((r.how !== 'set' && r.how !== 'change') || r.now.needed) return []; const called = calledOf(r.now), from = r.now.from > c.today ? r.now.from : c.today, end = addDays(from, 100), want = r.now.times.flatMap((x) => days(ruleOf(r.now, x), from, end).map((d) => wall(d, x))).filter((x) => x > c.now).sort()[0];
    const is = c.s.between(c.today, end).filter((h) => h.act === 'do' && h.state === 'planned' && !!h.slot && (h.when.start ?? '') > c.now && isDose(c.s, h) && sameDose(doseName(c.s, h), called)).map((h) => h.when.start!).sort()[0]; return is && is !== want ? [{ name: called, at: is }] : [];
  });
}
/** What stands for the card wherever it is not drawn itself: on the day, and in a notice. There is no "Right" there, because nobody confirms a medicine that they cannot see. A new one that waits calls at its own hours, so that it is not forgotten. */
export const asksRight = (rows: CardRow[]): Asks => ({ text: L.medicineRight, options: [{ key: 'look', label: L.lookAtIt }, { key: 'leave', label: L.notNow }], rings: [...new Set(rows.flatMap((r) => (r.how === 'set' ? r.now.times : [])))].sort() });
