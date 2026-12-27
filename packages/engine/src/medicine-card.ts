// The card that stands between a sentence about a medicine and the first ring (#192). A model has understood the sentence and filled in the fields; the person sees them, puts right what is wrong, and taps "Right".
// Nothing of it is on record before that, and what rings today goes on until then. This file reads no sentence: it takes fields, says which are missing, and hands finished deeds to deeds.ts, which knows what becomes of today's dose.
import { addDays, canon, type Clock, type Day, days, doseName, dow, type Id, isDose, isThing, type Rec, type Rule, sameDose, type Thing, wall } from '@vidura/core';
import type { Asks, CardRow, Deed, MedicineAct, MedicineField, Stands } from '@vidura/assistant';
import { isClock, isDay } from '@vidura/assistant';
import { file, type Filed } from './deeds.ts';
import { L } from './lines.ts';
import type { Ctx } from './views/types.ts';

type Next = Filed['recs'][number];
/** A medicine as it is on record, with every hour of it. `sign`: what a model calls it. */
export interface OnRecord { sign: string; line: Id; called: string; of: Thing[]; is: Stands }

const everyOf = (r: Rule): Stands['every'] => (r.freq === 'month' ? { n: r.every ?? 1, unit: 'month' } : r.freq === 'week' && (r.every ?? 1) > 1 ? { n: r.every!, unit: 'week' } : r.freq === 'day' && (r.every ?? 1) > 1 ? { n: r.every!, unit: 'day' } : undefined);
const onOf = (r: Rule): number[] => (r.freq === 'week' ? [...(r.on?.length ? r.on : [dow(r.from)])].sort() : []);
/** Somebody else's bears their name in front of its own, and its strength behind it. Both are known as fields, so they are taken off by their length and not by reading. */
function apart(called: string, whoName: string, dose: string): string { const front = whoName && called.startsWith(`${whoName}'s `) ? called.slice(whoName.length + 3) : called; return dose && front.endsWith(` ${dose}`) ? front.slice(0, -dose.length - 1) : front; }
export const calledOf = (x: Pick<Stands, 'name' | 'dose' | 'whoName'>): string => `${x.whoName ? `${x.whoName}'s ` : ''}${x.name}${x.dose ? ` ${x.dose}` : ''}`;

/** Every medicine that rings or will ring, one entry for all hours of it. The signs follow the order in which they were made, so that they are the same while an answer is on its way. */
export function onRecord(c: Ctx): OnRecord[] {
  const by = new Map<string, Thing[]>(); for (const t of c.s.things('rhythm')) if (t.rule?.at && t.state !== 'dropped' && isDose(c.s, t) && (t.rule.until ?? '9') >= c.today) { const k = t.serves ?? t.id, had = by.get(k); if (had) had.push(t); else by.set(k, [t]); }
  const first = (all: Thing[]): string => all.map((t) => `${t.made ?? ''} ${t.id}`).sort()[0];
  return [...by].sort(([, a], [, b]) => (first(a) < first(b) ? -1 : 1)).map(([line, all], i) => {
    const of = [...all].sort((a, b) => (a.rule!.at! < b.rule!.at! ? -1 : 1)), r = of[0].rule!, l = c.s.find(line), called = doseName(c.s, of[0]), about = l?.about ?? of[0].about, who = about && about !== c.w.me ? about : '', whoName = who ? c.s.find(who)?.name ?? '' : '', dose = l?.text ?? '';
    const every = everyOf(r); return { sign: `M${i + 1}`, line, called, of, is: { name: apart(called, whoName, dose), dose, who, whoName, times: of.map((t) => t.rule!.at!), on: onOf(r), ...(every ? { every } : {}), from: of.map((t) => t.rule!.from).sort()[0], ...(r.until ? { until: r.until } : {}) } };
  });
}

/** Without these nothing can ring, or it would ring for something else than what stands there. What the model was not sure of has to be looked at, so it is asked for as well, until the person has touched it or tapped the row. */
export function lacks(c: Ctx, row: Pick<CardRow, 'how' | 'now' | 'pause'>): MedicineField[] {
  const { now } = row, out: MedicineField[] = []; if (!now.name.trim()) out.push('name'); if (row.how === 'pause') { if (!row.pause || (row.pause.last && row.pause.last < row.pause.first)) out.push('from'); return out; } if (row.how === 'end') return out;
  if (!now.times.length) out.push('times'); if (now.until && now.until < (now.from > c.today ? now.from : c.today)) out.push('until');
  if (now.times.length && !out.includes('until') && !days(ruleOf(now, now.times[0]), c.today, addDays(c.today, 400)).length) out.push('days'); return out;
}
function ruleOf(x: Stands, at: Clock): Rule {
  const base = { from: x.from, ...(x.until ? { until: x.until } : {}), at };
  if (x.every?.unit === 'month') return { freq: 'month', every: x.every.n, monthDay: +x.from.slice(8), ...base }; if (x.on.length || x.every?.unit === 'week') return { freq: 'week', every: x.every?.unit === 'week' ? x.every.n : 1, on: x.on.length ? x.on : [dow(x.from)], ...base };
  return { freq: 'day', ...(x.every ? { every: x.every.n } : {}), ...base };
}

/** The rows for what a model understood. A sign that is on no record makes no change to anything: it is a new one, and its name is asked for. `taken` and `left` are no matter for a card. */
export function rowsFor(c: Ctx, acts: MedicineAct[]): CardRow[] {
  const all = onRecord(c); return acts.filter((a) => a.how !== 'taken' && a.how !== 'left').map((a, i): CardRow => {
    const rec = a.ref ? all.find((x) => x.sign === a.ref) : undefined, how = rec ? (a.how === 'set' ? 'change' : a.how as CardRow['how']) : 'set', person = a.who ? [...c.s.things('person')].find((p) => p.id === a.who || sameDose(p.name, a.who!)) : undefined, was = rec?.is, unsure = new Set(a.unsure ?? []);
    if (a.ref && !rec) unsure.add('name');
    const who = a.who ? { who: person?.id ?? '' as const, whoName: person?.name ?? a.who } : { who: was?.who ?? '' as const, whoName: was?.whoName ?? '' }, days = a.on || a.every ? { on: a.on ?? [], every: a.every } : { on: was?.on ?? [], every: was?.every }, from = a.from ?? (was && was.from > c.today ? was.from : c.today), until = a.until ?? (how === 'change' ? was?.until : undefined);
    const now: Stands = { name: a.name ?? was?.name ?? '', dose: a.dose ?? was?.dose ?? '', ...who, times: a.times ?? was?.times ?? [], on: days.on, ...(days.every ? { every: days.every } : {}), from, ...(until ? { until } : {}) };
    // An end says its last day. Without one it ends now.
    const row = { key: `m${i + 1}`, how, now: how === 'end' || how === 'pause' ? { ...was!, ...(how === 'end' && a.until ? { until: a.until } : {}) } : now, ...(rec ? { of: rec.line, before: was } : {}), ...(how === 'pause' ? { pause: { first: a.from ?? c.today, ...(a.until ? { last: a.until } : {}) } } : {}) };
    return { ...row, unsure: [...unsure], ...(a.unplaced ? { unplaced: a.unplaced } : {}), ...(a.ask ? { ask: a.ask } : {}), lacks: lacks(c, row) };
  });
}

/** Does something else stand on record now than what the card shows as "today"? */
export const stale = (c: Ctx, rows: CardRow[]): boolean => { const all = onRecord(c); return rows.some((r) => !!r.of && canon(all.find((x) => x.line === r.of)?.is) !== canon(r.before)); };
/** The same rows against what stands there now. One whose medicine is gone is gone from the card as well. */
export const redrawn = (c: Ctx, rows: CardRow[]): CardRow[] => { const all = onRecord(c); return rows.flatMap((r) => { if (!r.of) return [r]; const rec = all.find((x) => x.line === r.of); return rec ? [{ ...r, before: rec.is, lacks: lacks(c, r) }] : []; }); };

/** What the person set on the card, from the page: fields, and nothing about which record they belong to. That is on the card that was shown. `off`: this row is not wanted. */
export interface Put { key: string; off?: true; name?: string; dose?: string; who?: string; times?: string[]; on?: number[]; every?: Stands['every'] | null; from?: string; until?: string | null }
export function setOn(c: Ctx, row: CardRow, p: Put): CardRow {
  const n = { ...row.now }; if (p.name !== undefined) n.name = p.name.trim().slice(0, 80); if (p.dose !== undefined) n.dose = p.dose.trim().slice(0, 40);
  if (p.who !== undefined) { const t = p.who ? c.s.find(p.who) : undefined; n.who = t?.id ?? ''; n.whoName = t?.name ?? ''; } if (p.times) n.times = [...new Set(p.times.filter(isClock))].sort(); if (p.on) n.on = [...new Set(p.on.filter((d) => Number.isInteger(d) && d >= 0 && d < 7))].sort(); if (n.on.length === 7) n.on = [];
  if (p.every !== undefined) { if (p.every) n.every = p.every; else delete n.every; } if (isDay(p.from)) n.from = p.from; if (p.until === null) delete n.until; else if (isDay(p.until)) n.until = p.until;
  const pause = row.pause ? { first: isDay(p.from) ? p.from : row.pause.first, ...(p.until === null ? {} : isDay(p.until) ? { last: p.until } : row.pause.last ? { last: row.pause.last } : {}) } : undefined, next = { ...row, now: n, ...(pause ? { pause } : {}) }; return { ...next, unsure: [], lacks: lacks(c, next) };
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
  if (row.how === 'pause') return rec ? [{ do: 'drop', what: name, dose: name, id: rec.of[0].id, when: {}, pause: row.pause! }] : [];
  if (row.how === 'end') return rec ? [{ do: 'drop', what: name, dose: name, id: rec.of[0].id, when: {}, ...(now.until && now.until >= c.today && now.until !== row.before?.until ? { pause: { first: addDays(now.until, 1) } } : {}) }] : [];
  const { put, gone } = pairs(rec?.of ?? [], now.times), base = { do: 'task' as const, what: name, dose: name, ...often(now) }, who = !rec && now.whoName ? { who: { name: now.whoName, ...(now.who ? { id: now.who } : {}) } } : {};
  // An hour that is over today begins with its next day. Is a first day said, it stands.
  const when = (at: Clock) => ({ at, ...(now.from > c.today || (rec && wall(c.today, at) > c.now) ? { day: now.from > c.today ? now.from : c.today } : {}), ...(now.until ? { untilDay: now.until } : {}) });
  return [...put.map(([t, at]): Deed => ({ ...base, ...who, when: when(at), ...(t ? { replaces: t.id } : {}) })), ...gone.map((t): Deed => ({ do: 'drop', what: name, dose: name, id: t.id, replaces: t.id, when: {} }))];
}
/** The records of all rows, as one change with one Undo. Undefined: something is missing, or two hours of one medicine would fall on one minute, and nothing is written. */
export function fileCard(c: Ctx, rows: CardRow[], from: Id, home: string): Next[] | undefined {
  if (!rows.length || rows.some((r) => lacks(c, r).length || (r.how !== 'set' && !r.of))) return undefined;
  const filed = file(c, rows.flatMap((r) => deedsOf(c, r)), from, home); if (filed.cannot?.length) return undefined;
  // Its strength, another name, another person: on the line and on every hour of it, whether this card wrote them or they stood there.
  const recs = new Map<Id, Next>(filed.recs.map((r) => [r.id, r])), at = (id: Id): Rec | undefined => { const r = recs.get(id); return r ? ('role' in r || 'act' in r ? r as Rec : undefined) : c.s.get(id); };
  for (const r of rows) {
    if (r.how !== 'set' && r.how !== 'change') continue; const called = calledOf(r.now), lines = [...recs.values()].filter((x): x is Thing => 'role' in x && x.role === 'line'), line = r.of ? at(r.of) : lines.find((x) => sameDose(x.name, called)) ?? [...c.s.things('line')].find((x) => x.line?.unit === 'dose' && sameDose(x.name, called)); if (!line || !isThing(line)) continue;
    const about = r.now.who && r.now.who !== c.w.me ? { about: r.now.who } : line.about && line.about !== c.w.me && r.now.whoName ? { about: line.about } : {}, as = (t: Thing): Thing => { const { about: _, ...rest } = t; return { ...rest, name: called, ...about }; };
    const { text: _, ...bare } = as(line); if (line.name !== called || (line.text ?? '') !== r.now.dose || line.about !== about.about) recs.set(line.id, { ...bare, ...(r.now.dose ? { text: r.now.dose } : {}) } as Thing);
    for (const t of [...c.s.things('rhythm')].map((x) => at(x.id)).concat([...recs.values()].filter((x): x is Thing => 'role' in x && x.role === 'rhythm'))) if (t && isThing(t) && t.serves === line.id && (t.name !== called || t.about !== about.about)) recs.set(t.id, as(t));
  }
  return recs.size ? [...recs.values()] : undefined;
}
/** What stands for the card wherever it is not drawn itself: on the day, and in a notice. There is no "Right" there, because nobody confirms a medicine that they cannot see. A new one that waits calls at its own hours, so that it is not forgotten. */
export const asksRight = (rows: CardRow[]): Asks => ({ text: L.medicineRight, options: [{ key: 'look', label: L.lookAtIt }, { key: 'leave', label: L.notNow }], rings: [...new Set(rows.flatMap((r) => (r.how === 'set' ? r.now.times : [])))].sort() });
