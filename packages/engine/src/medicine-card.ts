// The card that stands between a sentence about a medicine and the first ring (#192). A model has understood the sentence and filled in the fields; the person sees them, puts right what is wrong, and taps "Right".
// Nothing of it is on record before that, and what rings today goes on until then. This file reads no sentence: it takes fields, says which are missing, and hands finished deeds to deeds.ts, which knows what becomes of today's dose.
import { addDays, canon, type Clock, type Day, days, doseName, dow, type Id, isDose, isThing, occ, type Rec, type Rule, sameDose, type Thing, wall } from '@vidura/core';
import type { Asks, CardRow, Deed, MedicineAct, MedicineField, Stands } from '@vidura/assistant';
import { isClock, isDay } from '@vidura/assistant';
import { moved } from './commands.ts';
import { file, type Filed } from './deeds.ts';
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
    return { sign: `M${i + 1}`, line, called, of, is: { ...own, times: hours(now), on: onOf(r), ...(every ? { every } : {}), from: now.map((t) => t.rule!.from).sort()[0], ...(then ? { next: { from: then, times: hours(holds(then)) } } : r.until ? { until: r.until } : {}) } };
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

/** The last that is known of a medicine of this name, stopped or over, had days of its own. With a strength behind it on one side it is the same name: a mark too many costs a look, and one too few may cost more. */
const hadDays = (c: Ctx, now: Stands): boolean => {
  const mine = ` ${calledOf(now)} `.toLowerCase(), like = (x: string) => { const y = ` ${x} `.toLowerCase(); return y.startsWith(mine) || mine.startsWith(y); };
  const last = [...c.s.things('rhythm')].filter((t) => t.rule?.at && isDose(c.s, t) && (like(t.name) || like(doseName(c.s, t)))).sort((a, b) => ((a.made ?? '') < (b.made ?? '') ? -1 : 1)).at(-1); return !!last && (onOf(last.rule!).length > 0 || !!everyOf(last.rule!));
};
/** The rows for what a model understood. A sign that is on no record makes no change to anything: it is a new one, and its name is asked for. `taken` and `left` are no matter for a card. */
export function rowsFor(c: Ctx, acts: MedicineAct[]): CardRow[] {
  const all = onRecord(c), whoOf = (a: MedicineAct) => (a.who ? [...c.s.things('person')].find((p) => p.id === a.who || sameDose(p.name, a.who!)) : undefined); return acts.filter((a) => a.how !== 'taken' && a.how !== 'left').map((x) => partly(x, all)).map((a, i): CardRow => {
    // Called new, and it stands on record under that very name: it is that one. Its hours stay beside the new ones, and the row shows what stands there today, or a second word about it would quietly take its days away.
    const known = a.ref || a.how !== 'set' ? undefined : all.find((x) => sameDose(x.is.name, a.name ?? '') && sameDose(x.is.dose, a.dose ?? '') && sameDose(x.is.whoName, whoOf(a)?.name ?? a.who ?? '')), rec = a.ref ? all.find((x) => x.sign === a.ref) : known, how = rec ? (a.how === 'set' ? 'change' : a.how as CardRow['how']) : 'set', person = whoOf(a), was = rec?.is, unsure = new Set(a.unsure ?? []);
    if (a.ref && !rec) unsure.add('name'); if (known && was) { if (a.times && was.times.some((t) => !a.times!.includes(t))) unsure.add('times'); if ((a.on || a.every) && canon([a.on ?? [], a.every]) !== canon([was.on, was.every])) unsure.add('days'); }
    const who = a.who ? { who: person?.id ?? '' as const, whoName: person?.name ?? a.who } : { who: was?.who ?? '' as const, whoName: was?.whoName ?? '' }, plain = a.every?.n === 1 && a.every.unit === 'day' && !a.on, days = a.on || a.every ? { on: a.on ?? [], ...(plain ? {} : { every: a.every }) } : { on: was?.on ?? [], every: was?.every }, from = a.from ?? (was && was.from > c.today ? was.from : c.today), until = a.until ?? (how === 'change' ? was?.until : undefined);
    const now: Stands = { name: a.name ?? was?.name ?? '', dose: a.dose ?? was?.dose ?? '', ...who, ...(a.needed || (was?.needed && !a.times) ? { needed: true as const } : {}), times: a.needed ? [] : known && a.times ? [...new Set([...was!.times, ...a.times])].sort() : a.times ?? was?.times ?? [], on: days.on, ...(days.every ? { every: days.every } : {}), from, ...(until ? { until } : {}) };
    // Every day, of one that has days of its own: it is drawn as said, and the days are marked, for nothing is worse than a weekly tablet that rings daily by mistake.
    const alike = !!was && oftenIs(now) === oftenIs(was); if (plain && was && !alike) unsure.add('days');
    // New by the lists, and yet they had it before, on days of its own: a tablet of Sundays that is over does not begin again as one of every day without a look.
    if (how === 'set' && !now.needed && !now.on.length && !now.every && now.until !== now.from && hadDays(c, now)) unsure.add('days');
    const said = how === 'change' && was ? [...((a.on || a.every) && alike ? ['days' as const] : []), ...(a.times && canon(now.times) === canon(was.times) ? ['hour' as const] : [])] : [];
    // An end says its last day. Without one it ends now.
    const row = { key: `m${i + 1}`, how, now: how === 'end' || how === 'pause' ? { ...was!, ...(how === 'end' && a.until ? { until: a.until } : {}) } : now, ...(rec ? { of: rec.line, before: was } : {}), ...(how === 'pause' ? { pause: { first: a.from ?? c.today, ...(a.until ? { last: a.until } : {}), ...(a.times && was && was.times.some((t) => !a.times!.includes(t)) ? { at: sorted([...new Set([...was.times, ...was.next?.times ?? []])]).filter((t) => a.times!.includes(t)) } : {}) } } : {}) };
    return { ...row, unsure: [...unsure], ...(said.length ? { said } : {}), ...(a.unplaced ? { unplaced: a.unplaced } : {}), ...(a.ask ? { ask: a.ask } : {}), lacks: lacks(c, row) };
  });
}
/** "The evening one stops": that hour is left out from then on, and the others ring as they do. One that names an hour which it does not have is asked about. */
function partly(a: MedicineAct, all: OnRecord[]): MedicineAct {
  // One hour of several becomes another one, or fewer hours than it has are named for some days: only the nearest ones move, and the others ring on. Leaving one out is said as such.
  const old = a.how === 'change' && a.times && a.ref ? all.find((x) => x.sign === a.ref)?.is : undefined; if (old && a.times!.length < old.times.length && (a.one || (a.until && (old.until ?? '9') > a.until))) {
    const left = old.times.filter((t) => !a.times!.includes(t)); for (const at of a.times!.filter((t) => !old.times.includes(t))) left.splice(left.reduce((k, t, i) => (far(t, at) < far(left[k], at) ? i : k), 0), 1); return { ...a, times: [...new Set([...left, ...a.times!])].sort() };
  }
  const was = a.how === 'end' && a.times ? all.find((x) => x.sign === a.ref)?.is : undefined; if (!was || was.times.every((t) => a.times!.includes(t))) return a;
  const { until, from: _, ...rest } = a; return { ...rest, how: 'pause', ...(until ? { from: addDays(until, 1) } : {}) };
}

/** Does something else stand on record now than what the card shows as "today"? */
export const stale = (c: Ctx, rows: CardRow[]): boolean => { const all = onRecord(c); return rows.some((r) => !!r.of && canon(all.find((x) => x.line === r.of)?.is) !== canon(r.before)); };
/** The same rows against what stands there now. One whose medicine is gone is gone from the card as well. */
export const redrawn = (c: Ctx, rows: CardRow[]): CardRow[] => { const all = onRecord(c); return rows.flatMap((r) => { if (!r.of) return [r]; const rec = all.find((x) => x.line === r.of); return rec ? [{ ...r, before: rec.is, lacks: lacks(c, r) }] : []; }); };

/** What the person set on the card, from the page: fields, and nothing about which record they belong to. That is on the card that was shown. `off`: this row is not wanted. */
export interface Put { key: string; off?: true; name?: string; dose?: string; who?: string; times?: string[]; on?: number[]; every?: Stands['every'] | null; from?: string; until?: string | null }
export function setOn(c: Ctx, row: CardRow, p: Put): CardRow {
  const n = { ...row.now }; if (p.name !== undefined) n.name = p.name.trim().slice(0, 80); if (p.dose !== undefined) n.dose = p.dose.trim().slice(0, 40);
  if (p.who !== undefined) { const t = p.who ? c.s.find(p.who) : undefined; n.who = t?.id ?? ''; n.whoName = t?.name ?? ''; } if (p.times) n.times = [...new Set(p.times.filter(isClock))].sort(); if (n.times.length) delete n.needed; if (p.on) n.on = [...new Set(p.on.filter((d) => Number.isInteger(d) && d >= 0 && d < 7))].sort(); if (n.on.length === 7) n.on = [];
  if (p.every !== undefined) { if (p.every) n.every = p.every; else delete n.every; } if (isDay(p.from)) n.from = p.from; if (p.until === null) delete n.until; else if (isDay(p.until)) n.until = p.until;
  const pause = row.pause ? { first: isDay(p.from) ? p.from : row.pause.first, ...(p.until === null ? {} : isDay(p.until) ? { last: p.until } : row.pause.last ? { last: row.pause.last } : {}), ...(row.pause.at ? { at: row.pause.at } : {}) } : undefined, next = { ...row, now: n, ...(pause ? { pause } : {}) }; return { ...next, unsure: [], lacks: lacks(c, next) };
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
  const when = (at: Clock) => ({ at, ...(now.from > c.today || (rec && wall(c.today, at) > c.now) ? { day: now.from > c.today ? now.from : c.today } : {}), ...(now.until ? { untilDay: now.until } : {}) });
  return [...put.map(([t, at]): Deed => ({ ...base, ...who, when: when(at), ...(t ? { replaces: t.id } : {}) })), ...gone.map((t): Deed => ({ do: 'drop', what: name, dose: name, id: t.id, replaces: t.id, when: {} }))];
}
/** Read back before anything is written: every hour of every day that stands on the card is there afterwards. Two rows can take each other's days away, and then a tablet would be silent that somebody has just confirmed. */
function stood(c: Ctx, r: CardRow, at: (id: Id) => Rec | undefined, all: Iterable<Id>): boolean {
  if ((r.how !== 'set' && r.how !== 'change') || r.now.needed) return true; const called = calledOf(r.now), a = addDays(c.today, 1), b = addDays(c.today, 70);
  const of = [...new Set(all)].flatMap((id) => { const t = at(id); return t && isThing(t) && t.role === 'rhythm' && t.rule?.at && t.state !== 'dropped' && sameDose(t.name, called) ? [t] : []; });
  return r.now.times.every((x) => { const there = new Set(of.filter((t) => t.rule!.at === x).flatMap((t) => days(t.rule!, a, b))); return days(ruleOf(r.now, x), a, b).every((d) => there.has(d)); });
}
const oftenIs = (x: Stands): string => canon([[...x.on].sort(), x.every ?? null]), sorted = (x: Clock[]): Clock[] => [...x].sort();
/** Does the row change what rings, or how it is called? Where something else is set from a later day on already, a new word about it does. */
const differs = (r: CardRow): boolean => !r.before || !!r.before.next || calledOf(r.now) !== calledOf(r.before) || oftenIs(r.now) !== oftenIs(r.before) || !r.now.needed !== !r.before.needed || canon(sorted(r.now.times)) !== canon(sorted(r.before.times));
/** Another hour, and a last day for it: it is only for these days, and what rang before rings again afterwards. A last day and nothing else is the end of the medicine. */
export const forNow = (r: CardRow): boolean => r.how === 'change' && !!r.now.until && !!r.before && (r.before.until ?? '9') > r.now.until && differs(r);
const same = (c: Ctx, r: CardRow): boolean => r.how === 'change' && !differs(r) && (r.now.until ?? '') === (r.before!.until ?? '') && r.now.from <= (r.before!.from > c.today ? r.before!.from : c.today);

/** Single days that were put to another hour before. A new word about these days holds for them too, so they follow the rule again. Today's stays as it is. */
const single = (c: Ctx, of: Thing[], a: Day, b?: Day): Next[] => of.flatMap((t) => c.s.touching(t.id).filter((h) => h.thing === t.id && h.act === 'do' && h.state === 'planned' && !!h.slot && h.when.day > c.today && h.when.day >= a && (!b || h.when.day <= b)).map((h) => ({ id: h.id, gone: true as const })));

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
    const { put, gone } = pairs(rec.of.filter((t) => today.some((h) => h.thing === t.id)), one.now.times), open = (t: Thing) => today.filter((h) => h.thing === t.id && h.state === 'planned');
    for (const [t, at] of put) if (!t) { if (wall(c.today, at) > c.now) recs.push(hour(one, at, c.today, rec.line, c.today)); } else for (const h of open(t)) if (h.when.start !== wall(h.when.day, at) && wall(h.when.day, at) > c.now) recs.push(...moved(c, h.id, h.when.day, at));
    for (const t of gone) for (const h of open(t)) if (h.when.start! > c.now) recs.push({ ...h, state: 'skipped' });
    // Nothing to write is "it stands so already" only where it does: an hour of today that is over is not moved, and is not said to stand.
    if (until === c.today) return recs.length || one.now.times.every((at) => today.some((h) => h.when.start === wall(c.today, at))) ? recs : null;
  }
  // One of today that has rung or is marked stays what it was: the change begins tomorrow.
  const a = singly || today.some((h) => h.state !== 'planned' || (h.when.start ?? '') <= c.now) ? addDays(begin, 1) : begin; if (until && until < a) return null;
  const live = (t: Thing) => t.rule!.from <= (until ?? '9') && (t.rule!.until ?? '9') >= a, stays = (t: Thing) => alike && t.serves === rec.line && live(t) && t.rule!.from <= a && one.now.times.includes(t.rule!.at!) && (!back || (t.rule!.until ?? '9') >= until!) && oftenIs(one.now) === oftenIs({ ...one.now, on: onOf(t.rule!), every: everyOf(t.rule!) });
  for (const t of all.filter(live)) {
    const r = t.rule!; recs.push(...single(c, [t], a, until)); if (stays(t)) { if (!back && r.until !== one.now.until) { const { until: _, ...on } = r; recs.push({ ...t, rule: { ...on, ...(one.now.until ? { until: one.now.until } : {}) } }); } continue; }
    recs.push(r.from < a ? { ...t, rule: { ...r, until: addDays(a, -1) } } : { ...t, state: 'dropped', closed: c.now });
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
  const is = [...recs.filter((r): r is Thing => 'role' in r && r.role === 'rhythm'), ...all.filter((t) => !off.has(t.id))].flatMap(rings), want = [...old.filter((s) => s.slice(0, 10) < a || (!!until && s.slice(0, 10) > until)), ...rows.flatMap((r) => r.now.times.flatMap((at) => days(ruleOf({ ...r.now, from: r.now.from > a ? r.now.from : a }, at), x, y).map((d) => `${d} ${at} ${calledOf(r.now)}`)))];
  return canon(is.sort()) === canon([...new Set(want)].sort()) ? recs : null;
}
/** The records of all rows, as one change with one Undo. Undefined: something is missing, or two hours of one medicine would fall on one minute, and nothing is written. Empty: all of it stands so already. */
export function fileCard(c: Ctx, rows: CardRow[], from: Id, home: string): Next[] | undefined {
  if (!rows.length || rows.some((r) => lacks(c, r).length || (r.how !== 'set' && !r.of))) return undefined;
  const id = idsFrom(c, from), out: Next[] = [], more = rows.filter((r) => !same(c, r)); if (!more.length) return [];
  for (const of of new Set(more.flatMap((r) => (r.how === 'change' ? r.of! : [])))) { const all = more.filter((r) => r.of === of), recs = spans(c, all, id, from); if (recs === null) return undefined; if (recs) { out.push(...recs); more.splice(0, more.length, ...more.filter((r) => !all.includes(r))); } }
  if (!more.length) return out; const rest = simply(c, more, from, home), all = onRecord(c);
  return rest && [...out, ...rest, ...more.flatMap((r) => (r.how === 'change' || r.how === 'end' ? single(c, all.find((x) => x.line === r.of)?.of ?? [], r.how === 'end' && r.now.until && r.now.until !== r.before?.until ? addDays(r.now.until, 1) : c.today) : []))];
}
/** The rows that hold from now on. */
function simply(c: Ctx, rows: CardRow[], from: Id, home: string): Next[] | undefined {
  const filed = file(c, rows.flatMap((r) => (r.how === 'set' && r.now.needed ? [] : deedsOf(c, r))), from, home); if (filed.cannot?.length) return undefined;
  // Its strength, another name, another person: on the line and on every hour of it, whether this card wrote them or they stood there.
  const recs = new Map<Id, Next>(filed.recs.map((r) => [r.id, r])), at = (id: Id): Rec | undefined => { const r = recs.get(id); return r ? ('role' in r || 'act' in r ? r as Rec : undefined) : c.s.get(id); };
  for (const r of rows) {
    if (r.how === 'end' && !r.now.until && r.of) { const l = at(r.of); if (l && isThing(l) && l.state === 'open') recs.set(l.id, { ...l, state: 'done', closed: c.now }); }
    if (r.how === 'set' && r.now.needed) { const id = idsFrom(c, from)(`need ${r.key}`); recs.set(id, { id, role: 'line', name: calledOf(r.now), by: c.w.me, via: 'said', made: c.now, page: 'body', state: 'open', line: { unit: 'dose', shape: 'sum', kind: 'body' }, from: [{ id: from, as: 'said' }], ...(r.now.dose ? { text: r.now.dose } : {}), ...(r.now.who && r.now.who !== c.w.me ? { about: r.now.who } : {}) } as Thing); continue; }
    if (r.how !== 'set' && r.how !== 'change') continue; const called = calledOf(r.now), lines = [...recs.values()].filter((x): x is Thing => 'role' in x && x.role === 'line'), line = r.of ? at(r.of) : lines.find((x) => sameDose(x.name, called)) ?? [...c.s.things('line')].find((x) => x.line?.unit === 'dose' && sameDose(x.name, called)); if (!line || !isThing(line)) continue;
    const about = r.now.who && r.now.who !== c.w.me ? { about: r.now.who } : line.about && line.about !== c.w.me && r.now.whoName ? { about: line.about } : {}, as = (t: Thing): Thing => { const { about: _, ...rest } = t; return { ...rest, name: called, ...about }; }, open = r.now.needed ? 'open' as const : undefined;
    const { text: _, state: __, closed: ___, ...bare } = as(line); if (line.state !== open || line.name !== called || (line.text ?? '') !== r.now.dose || line.about !== about.about) recs.set(line.id, { ...bare, ...(open ? { state: open } : {}), ...(r.now.dose ? { text: r.now.dose } : {}) } as Thing);
    for (const t of [...c.s.things('rhythm')].map((x) => at(x.id)).concat([...recs.values()].filter((x): x is Thing => 'role' in x && x.role === 'rhythm'))) if (t && isThing(t) && t.serves === line.id && (t.name !== called || t.about !== about.about)) recs.set(t.id, as(t));
  }
  return recs.size && rows.every((r) => stood(c, r, at, [...recs.keys(), ...[...c.s.things('rhythm')].map((t) => t.id)])) ? [...recs.values()] : undefined;
}
/** What stands for the card wherever it is not drawn itself: on the day, and in a notice. There is no "Right" there, because nobody confirms a medicine that they cannot see. A new one that waits calls at its own hours, so that it is not forgotten. */
export const asksRight = (rows: CardRow[]): Asks => ({ text: L.medicineRight, options: [{ key: 'look', label: L.lookAtIt }, { key: 'leave', label: L.notNow }], rings: [...new Set(rows.flatMap((r) => (r.how === 'set' ? r.now.times : [])))].sort() });
