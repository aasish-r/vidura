// Everything a person can do without saying it. Each is one change, so each is one undo.
import { roomOf, isThing, addDays, canon, type Day, doseName, type Effect, EVENED, fold, type Future, type Happening, type Id, isDose, isMoney, isNight, LIMIT_IDS, planWeek, pulls, type Rec, sameDose, spotOf, type Thing, TIMED, wall, goesBy, MEMORY, isMemory, keptForThem, FORMAT } from '@vidura/core';
import type { Asks } from '@vidura/assistant';
import { byHand } from '@vidura/money/payee-id';
import type { Command, Done } from './api.ts';
import { guessed, lapsing, record, waysOf, waysToPlace } from './answers/bell.ts';
import { canTag, renamedTags, tagged } from './answers/tags.ts';
import { inCalendar, nameOf, nextDay, spent, turnNow } from './answers/rows.ts';
import { stopLine } from './answers/tasks.ts';
import { backAll, checked, deleted } from './deleting.ts';
import { cardLines, ON_CARD } from './answers/known.ts';
import { spoken, weekday } from './format.ts';
import { goesWithPaper, goesWithPerson } from './answers/lab-records.ts';
import { L } from './lines.ts';
import { asItStood } from './medicine-past.ts';
import { keepInLine } from './in-line.ts';
import { AGAIN, AGREES, agrees, replyOf, WENT, wentMark } from './reply.ts';
import { bothParts, partsBack } from './both-parts.ts';
import { warns } from './warning.ts';
import { isQuiet, line, mayWarn, warning } from './quiet.ts';
import { asItWas, asLeft, madeAnew, putBack, stillReplaced, together } from './twins.ts';
import { asPlanned, untold } from './untold.ts';
import { sentOf } from './went.ts';
import { bothSaid, forgottenWith, meant } from './both-said.ts';
import { snoozed } from './snooze.ts';
import { stillTold, toldBeside } from './one-dose.ts';
import type { Ctx } from './views/types.ts';

const nothing: Done = { ok: false };

/** The happening a row stands for. A repeating thing nobody has touched yet exists only as its rule, so it is found by its day. */
export function happening(c: Ctx, id: Id): Happening | undefined {
  const r = c.s.get(id); if (r) return 'role' in r ? undefined : r;
  const day = /@(\d{4}-\d\d-\d\d)$/.exec(id)?.[1]; return day ? c.s.between(day, day).find((h) => h.id === id) : undefined;
}
const save = (c: Ctx, next: (Rec | { id: Id; gone: true })[], by: Id = c.w.me): Done => { const ch = c.s.commit(by, next); return ch.ops.length ? { ok: true, change: ch.at } : nothing; };

/** How it was before it was ticked, for a tick that is taken off again. As the log has it; after thirty days, as the rule or its own plan gives it. */
function unticked(c: Ctx, h: Happening): Happening {
  const at = [...c.s.history.fresh()].filter((x) => x.say !== EVENED && x.ops.some((o) => o.id === h.id && o.f === 'state' && o.v === 'done' && o.was)).sort((a, b) => (a.at < b.at ? -1 : 1)).at(-1), gone = !!at?.ops.some((o) => o.id === h.id && o.f === 'gone' && o.was),       // a move that was taken back still lies in the day it had made, and is no plan
    was = (f: 'when' | 'slot') => gone ? undefined : at?.ops.find((o) => o.id === h.id && o.f === f && canon(o.v) === canon(h[f]));
  const { slot: _, ...rest } = h, [when, slot] = [was('when'), was('slot')], open = { ...rest, state: 'planned' as const, ...(h.effects.some((e) => e.unit === 'dose' && e.n !== 1) ? { effects: h.effects.map((e) => (e.unit === 'dose' ? { ...e, n: 1 } : e)) } : {}) },   // the number of a mark goes with the mark
    planned = (slot ? slot.was : h.slot) as Day | undefined, kept = planned ? { slot: planned } : {};
  if (when?.was) return { ...open, ...kept, when: when.was as Happening['when'] };
  if (!h.slot || (h.moves?.length && h.slot !== h.when.day)) return { ...open, ...kept };
  const rule = c.s.find(h.thing)?.rule?.at, { start, ...day } = h.when; return { ...open, ...kept, when: { ...day, day: h.slot, ...(rule ? { start: wall(h.slot, rule) } : start && h.slot === h.when.day ? { start } : {}) } };
}
/** Work that was laid into several days in pieces, or in two parts (look-ahead.ts): its hours on one day are a part of it, and no other plan for all of it. */
export const piecesOf = (c: Ctx, t: Thing): Happening[] => { const own = c.s.touching(t.id).filter((x) => x.act === 'do' && x.thing === t.id); return own.some((x) => /:\d+$/.test(x.id)) ? own : []; };
/** A piece that is done: its minutes went into the work. Before its hour it is done today, and as long as it was to be. */
const pieceDone = (c: Ctx, h: Happening): Happening => (h.when.start && h.when.start > c.now ? { ...h, state: 'done', ...(h.when.day > c.today ? { slot: h.slot ?? h.when.day } : {}), when: { day: c.today, ...(h.when.minutes ? { minutes: h.when.minutes } : {}) } } : { ...h, state: 'done' });
/**
 * A tick on one piece is that piece, and the work goes on; the last one ends the work. A tick on the work itself ends all of it, and its hours that were still to come are free again (the lead, 25 December).
 * Taken off again, all of that stands as it did. undefined: this is no work in pieces.
 */
function tickedPiece(c: Ctx, t: Thing, h: Happening | undefined, done: boolean): Rec[] | undefined {
  const all = piecesOf(c, t), open = all.filter((x) => x.state === 'planned' && x.id !== h?.id); if (!all.length) return undefined;
  if (done) { if (t.state === 'done') return h && h.state !== 'done' ? [pieceDone(c, h)] : []; const ends = [{ ...t, state: 'done', closed: c.now } as Thing]; if (h) return [pieceDone(c, h), ...(open.length ? [] : ends)]; return [...ends, ...open.map((x): Happening => (x.when.start && x.when.start <= c.now ? { ...x, state: 'done' } : { ...x, state: 'skipped' }))]; }
  const { closed: _, ...again } = t, back = [{ ...again, state: 'open' } as Thing]; if (h) return [unticked(c, h), ...(t.state === 'done' ? back : [])];
  const at = [...c.s.history.fresh()].filter((x) => x.ops.some((o) => o.id === t.id && o.f === 'state' && o.v === 'done')).sort((a, b) => (a.at < b.at ? -1 : 1)).at(-1), with_ = new Set(at?.ops.filter((o) => o.f === 'state' && o.was === 'planned').map((o) => o.id));
  return [...back, ...all.filter((x) => with_.has(x.id) && x.state !== 'planned').map((x): Happening => ({ ...x, state: 'planned' }))];
}
/** The doses that this sentence has marked as taken, as they were before it. `names`: what it called them, for one that stands on no list and is only words. For words that turned out to be about too many tablets, or about one that nobody can say was taken. What else the sentence filed stays, and so does one that was put right by hand since. */
export function unmarked(c: Ctx, sentence: Id, names: string[] = []): Rec[] {
  return [...new Set(c.s.causedBy(sentence).filter((x) => !x.undoes && !c.s.undone(x.at)).flatMap((x) => x.ops.filter((o) => o.f === 'state' && o.v === 'done' && c.s.wrote(o.id, 'state') === x.at).map((o) => o.id)))].flatMap((id): Rec[] => { const h = happening(c, id); return !h || h.state !== 'done' || !(isDose(c.s, h) || (!h.thing && !h.effects.length && names.some((n) => sameDose(h.text ?? '', n)))) ? [] : h.thing ? ticked(c, id, false) : [{ ...h, gone: true }]; });
}
/** Ticking a task ticks the day it was planned for, and does what doing it does: a bill that is paid is an entry. */
export function ticked(c: Ctx, id: Id, done: boolean): Rec[] {
  const h = happening(c, id), t = h ? c.s.find(h.thing) : c.s.find(id), start = c.now;
  // Nothing can be done in the future. What was planned for a later day is done now, and that day stays in `slot`, so that a rhythm does not ask for it again.
  const early = (x: Happening) => x.when.day > c.today ? { slot: x.slot ?? x.when.day, when: { day: c.today, start, ...(x.when.minutes ? { minutes: x.when.minutes } : {}) } } : undefined;
  // One that was taken when it was needed was never due. Not taken after all, it is no open dose that waits for its mark: it is gone.
  if (h && !done && !h.thing && !h.slot && isDose(c.s, h)) return [{ id: h.id, gone: true } as unknown as Rec];
  // Something that repeats, or was read from a calendar. Before its hour it happened now; a medicine is taken when it is ticked, whatever the hour.
  const dose = !!h && isDose(c.s, h) && h.when.day === c.today;
  // Yesterday's dose, marked today: nobody knows the minute, so none is written down.
  if (h && done && isDose(c.s, h) && h.when.day < c.today) { const { start: _, ...day } = h.when; return [{ ...h, state: 'done', slot: h.slot ?? h.when.day, when: day }]; }
  if (h && t?.role !== 'task') return [done ? { ...h, state: 'done', ...early(h) ?? (h.when.start && (h.when.start > start || dose) ? { when: { ...h.when, start } } : {}) } : unticked(c, h)];
  if (!t) return [];
  // One that is taken when it is needed has no hour: a tap on its page writes down that it was taken now. A second tap in the same minute is the same one.
  if (t.line?.unit === 'dose') return !done || t.state !== 'open' || c.s.touching(t.id).some((x) => x.state === 'done' && x.when.start?.slice(0, 16) === start.slice(0, 16)) ? [] : [{ id: c.id(), act: 'do', by: c.w.me, via: 'said', text: t.name, ...(t.about ? { about: t.about } : {}), state: 'done', effects: [{ thing: t.id, kind: 'reads', n: 1, unit: 'dose' }], when: { day: c.today, start } }];
  if (t.give === 'hold') return [];   // hours of work are nothing to be done
  // "Done" on the page of something that repeats, where its ring leads to, is today's turn. It used to end all of it: nothing rang any more, and nobody was told.
  if (t.role === 'rhythm' && t.state !== 'done') { const turn = turnNow(c, t, done); return turn ? ticked(c, turn.id, done) : []; }
  const pieces = t.role === 'task' ? tickedPiece(c, t, h, done) : undefined; if (pieces) return pieces;
  if (!done) { const { closed: _, ...open } = t; const did = c.s.touching(t.id).filter((x) => x.thing === t.id && x.act === 'do' && x.state === 'done').at(-1); return [{ ...open, state: 'open' }, ...(!did ? [] : did.id === `done:${t.id}` ? /* the tick itself had made it, and no plan: the task has no day again */ [{ id: did.id, gone: true } as unknown as Rec] : [{ ...unticked(c, did), effects: t.does ? [] : did.effects }])]; }
  // The next day it was planned for, or else the last one that went by: a task of yesterday is that task, and not a second one beside it that leaves yesterday open.
  const own = c.s.touching(t.id).filter((x) => x.act === 'do' && x.thing === t.id), late = (h ? undefined : own.filter((x) => x.state === 'planned' && x.when.day < c.today).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? -1 : 1)).at(-1));
  // Done already: a tap that came twice, or another day's row of the same task. What doing it does was booked once.
  if (t.state === 'done' && own.some((x) => x.state === 'done')) return h && h.state !== 'done' ? [{ ...h, state: 'done', effects: [] }] : [];
  const plan = h ?? nextDay(c, t) ?? (late && { ...late, slot: late.slot ?? late.when.day, when: { day: c.today } }), base: Happening = plan ?? { id: `done:${t.id}`, act: 'do', by: c.w.me, via: 'said', thing: t.id, state: 'done', effects: [], when: { day: c.today } };
  const ahead = !base.when.start || base.when.start > start;
  return [{ ...t, state: 'done', closed: c.now } as Thing, { ...base, state: 'done', ...early(base) ?? (ahead ? { when: { day: c.today } } : {}), effects: base.effects.length ? base.effects : t.does ?? [] }];
}

/** Of work that stands in pieces a move reaches the next one. Which that is, and what stays where it was: whoever answers says both (proposal 083). Asked before the change. */
export function pieceMoves(c: Ctx, id: Id): { id: Id; n: number; from: Day; stays: { day: Day; n: number }[] } | undefined {
  const t = happening(c, id) ? undefined : c.s.find(id), next = t && nextDay(c, t), open = t ? piecesOf(c, t).filter((x) => x.state === 'planned' && x.id !== next?.id && x.when.day >= c.today && !!x.when.minutes) : []; if (!next?.when.minutes || !open.length) return undefined;
  const stays = new Map<Day, number>(); for (const x of open) stays.set(x.when.day, (stays.get(x.when.day) ?? 0) + x.when.minutes!); return { id: next.id, n: next.when.minutes, from: next.when.day, stays: [...stays].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, n]) => ({ day, n })) };
}
/** What comes again has one turn on a day. Where the one that is moved meets the day's own, that one stands, and the moved one is left out. */
export function ownTurn(c: Ctx, id: Id, day: Day | null | undefined): Happening | undefined {
  const h = happening(c, id), of = h ? undefined : c.s.find(id), from = h ?? (of?.role === 'rhythm' ? c.s.between(c.today, addDays(c.today, 60)).find((x) => x.thing === id && x.state === 'planned' && (x.when.start ?? `${x.when.day}T24`) > c.now) : undefined); if (!day || !from?.slot || from.state !== 'planned' || from.when.day === day || isDose(c.s, from)) return undefined;
  return c.s.between(day, day).find((x) => x.id !== from.id && x.act === 'do' && x.state === 'planned' && x.thing === from.thing);
}
/** Another day or hour for one thing. `null` takes its day away. */
export function moved(c: Ctx, id: Id, to: Day | null, clock?: string): (Rec | { id: Id; gone: true })[] {
  const h = happening(c, id), of = h ? undefined : c.s.find(id), from = h ?? (of && nextDay(c, of));
  // Put at half past midnight in the evening, it is for this night, and that hour is on the calendar's next day.
  const day = to === c.today && clock && from?.state !== 'done' && wall(to, clock) <= c.now && (clock < '04:00' || c.now.slice(0, 10) > to) ? addDays(to, 1) : to;
  // A day taken from a repeating thing is left out for good. Taking the record away would only let the rule put it back.
  // Work in pieces has no day when none of its pieces has one. What is done stays (proposal 083).
  if (day === null && of) { const open = piecesOf(c, of).filter((x) => x.state === 'planned'); if (open.length) return open.map((x) => ({ id: x.id, gone: true as const })); }
  if (day === null) return !from ? [] : [c.s.find(from.thing)?.role === 'rhythm' ? { ...from, state: 'skipped' } : { id: from.id, gone: true }];
  const minutes = from?.when.minutes ?? of?.minutes, at = clock ?? from?.when.start?.slice(11), when = { day, ...(at ? { start: wall(day, at) } : {}), ...(minutes ? { minutes } : {}), ...(from?.when.zone ? { zone: from.when.zone } : {}) };
  if (from?.state === 'done' && day > c.today) return [];                       // what has happened did not happen tomorrow
  // A dose put on a day that has its own would be one left out and one doubled. Vidura does neither.
  if (from?.slot && day !== from.when.day && isDose(c.s, from) && c.s.between(day, day).some((x) => x.id !== from.id && x.act === 'do' && isDose(c.s, x) && sameDose(doseName(c.s, x), doseName(c.s, from)))) return [];
  const own = from && ownTurn(c, id, day); if (from && own) return [{ ...from, state: 'skipped' }, ...(clock && own.when.start?.slice(11) !== clock ? moved(c, own.id, day, clock) : [])];
  if (from) return [{ ...from, when, moves: [...(from.moves ?? []), { from: from.when, at: c.now, by: c.w.me }] }];
  return of?.role === 'task' ? [{ id: `plan:${of.id}`, act: 'do', by: c.w.me, via: 'said', thing: of.id, state: 'planned', effects: [], when }] : [];
}
export const addressed = (c: Ctx, as: string): Thing => ({ ...(c.s.find('address') ?? { id: 'address', role: 'note' as const, tagWords: [MEMORY], by: c.w.me, via: 'said' as const, about: c.w.me, name: 'How I am addressed', made: c.now }), text: as.trim() });

/** The same effects for another amount. Only when it is plain which amount is meant: money that left one place for one other. */
export function withAmount(es: Effect[], n: number): Effect[] | undefined {
  const into = es.filter((e) => e.kind === 'moves' && isMoney(e.unit) && e.n! > 0), out = es.filter((e) => e.kind === 'moves' && isMoney(e.unit) && e.n! < 0);
  if (into.length !== 1 || out.length !== 1 || !Number.isInteger(n) || n <= 0) return undefined;
  const was = into[0].n!; return es.map((e) => e.kind === 'moves' && isMoney(e.unit) ? { ...e, n: Math.sign(e.n!) * n } : e.kind === 'serves' && e.unit === into[0].unit ? { ...e, n: Math.min(n, Math.round(e.n! * n / was)) } : e);
}
/** What a screen may change by hand, and what counts as a proper value for it. Anything else is refused whole. */
const FIELDS: Record<string, (v: unknown, c: Ctx) => boolean> = {
  name: (v) => typeof v === 'string' && !!v.trim(), text: (v) => typeof v === 'string', minutes: (v) => Number.isInteger(v) && (v as number) > 0 && (v as number) <= 1440,
  due: (v) => v === null || (!!v && typeof v === 'object' && isDay((v as { day?: unknown }).day)), day: isDay, amount: (v) => Number.isInteger(v) && (v as number) > 0,
  parent: (v, c) => v === null || (typeof v === 'string' && ['goal', 'project'].includes(c.s.find(v)?.role ?? '')), into: (v, c) => typeof v === 'string' && (c.s.find(v)?.line?.kind === 'spend' || v === 'gift' || v === 'shopping'), givesWay: (v) => v === true,
};
/** This fund gives way from now on, and no other one in its currency. Empty: it is no fund that could, or it does already. */
export function marked(c: Ctx, id: Id): Thing[] {
  const t = c.s.find(id); if (t?.line?.kind !== 'fund' || t.takesSpare) return [];
  return [{ ...t, takesSpare: true }, ...c.s.things('line').filter((x) => x.takesSpare && x.id !== id && x.line!.unit === t.line!.unit).map(({ takesSpare: _, ...x }) => x as Thing)];
}
function isDay(v: unknown): boolean { return typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && addDays(v, 0) === v; }
/** The length goes onto the task, and onto the one hour that it has on the plan without one. */
export function withLength(c: Ctx, t: Thing, minutes: number): Rec[] {
  const ahead = c.s.touching(t.id).filter((h) => h.act === 'do' && h.thing === t.id && h.state === 'planned' && !!h.when.start && h.when.minutes === undefined);
  return [{ ...t, minutes }, ...(ahead.length === 1 ? ahead.map((h): Happening => ({ ...h, when: { ...h.when, minutes } })) : [])];
}
export function edited(c: Ctx, id: Id, set: Record<string, unknown>): (Rec | { id: Id; gone: true })[] | undefined {
  if (!Object.keys(set).length || !Object.entries(set).every(([k, v]) => Object.hasOwn(FIELDS, k) && FIELDS[k](v, c))) return undefined;
  const { amount, into, day, due, ...plain } = set as { amount?: number; into?: Id; day?: Day; due?: Thing['due'] | null; name?: string }, t = c.s.find(id), h = t ? undefined : happening(c, id);
  if (set.givesWay) { const next = Object.keys(set).length === 1 ? marked(c, id) : []; return next.length ? next : undefined; }
  if (t) {
    if (into || day || (set.parent === null && t.role !== 'note')) return undefined;
    // What is known is not written over. The old line stays as history and is never used again.
    if (keptForThem(t) && ('text' in plain || 'name' in plain)) {
      const { always, page, quiet, format, ...old } = t, { name: called, text } = plain as { name?: string; text?: string }, name = (called ?? text ?? '').trim(); if (goesBy(t.id, 'address')) return name === t.text ? undefined : [addressed(c, name)]; if (t.id === LIMIT_IDS.day || t.id === LIMIT_IDS.extra) return undefined; if (!name || t.sealed || t.state === 'dropped' || name === t.name) return undefined;
      return [{ ...old, state: 'dropped', closed: c.now }, { ...t, name, text: text ?? (t.text === t.name ? name : t.text), id: c.id(), by: c.w.me, via: 'said', from: [], made: c.now, replaces: t.id, own: true, right: undefined, ...(warns(`${name}\n${text ?? ''}`) ? { quiet: undefined, format: undefined } : {}) } as Thing];
    }
    const does = amount === undefined ? t.does : withAmount(t.does ?? [], amount); if (amount !== undefined && !does) return undefined;
    const guess = t.guessed?.filter((f) => !(f in set)), next = { ...t, ...plain, ...(does ? { does } : {}), ...(guess ? { guessed: guess.length ? guess : undefined } : {}), /* what warns is never kept quiet */ ...(isMemory(t) && t.quiet && warns(`${plain.name ?? t.name}\n${(plain as { text?: string }).text ?? t.text ?? ''}`) ? { quiet: undefined, format: undefined } : {}), .../* typed anew by hand, nobody has read what it is now */ (t.concentrate && plain.name !== undefined && fold(plain.name) !== fold(t.name) ? { concentrate: undefined } : {}) } as Thing; if (due === null) delete next.due; else if (due) next.due = due; if (set.parent === null) delete next.parent;
    return isDose(c.s, t) && next.name !== t.name ? renamed(c, next, t) : [...('minutes' in plain && t.role === 'task' ? withLength(c, next, next.minutes!) : [next]), ...(next.name !== t.name ? renamedTags(c, t, next.name) : [])];
  }
  if (!h || (day && day > c.today && h.state === 'done') || due !== undefined || 'name' in plain || 'parent' in plain) return undefined;
  const { minutes, ...words } = plain as { minutes?: number; text?: string }; let effects = amount === undefined ? h.effects : withAmount(h.effects, amount); if (!effects) return undefined;
  // What an entry was for, tapped. One of the bank's teaches the shop as well (#128). Any other is found again by its name, the next time (lastTime in packages/money).
  if (into && c.bank && h.via === 'read' && Object.keys(set).length === 1) { const unit = spent(h)?.unit, next = unit ? c.bank.taught(c, h, unit, into) : []; return next.length ? next : undefined; }
  if (into && !c.s.find(into)) return undefined;
  if (into) { const from = spent(h)?.into; if (!from) return undefined; effects = byHand(effects).map((e) => e.thing === from ? { ...e, thing: into } : e); }
  const at = h.when.start?.slice(11); return [{ ...h, ...words, effects, when: { ...h.when, ...(day ? { day, ...(at ? { start: wall(day, at) } : {}) } : {}), ...(minutes ? { minutes } : {}) } }];
}
/** A medicine is a line and its hours, and all of them carry one name: under another name on one of them, "did I take it?" and the ring would speak of two things. */
function renamed(c: Ctx, next: Thing, was: Thing): Thing[] {
  const name = next.name.trim(), same = [...c.s.things()].filter((t) => t.id !== was.id && t.state !== 'dropped' && isDose(c.s, t) && (t.serves === was.id || t.id === was.serves || (!!was.serves && t.serves === was.serves) || sameDose(t.name, was.name)));
  const all = [{ ...next, name }, ...same.map((t) => ({ ...t, name }))]; return all.flatMap((t) => asItStood(c, t, c.id) ?? [t]);
}
/** What a day can lose. A medicine never goes with the rest, money that is due is still due, and what is over or belongs to somebody else is left alone. */
function clearable(c: Ctx, h: Happening): boolean {
  const t = c.s.find(h.thing), x = roomOf(h, c.w.zone);
  return h.act === 'do' && h.state === 'planned' && !inCalendar(h) && !(x && x[1] <= c.w.now) && !h.effects.some((e) => e.kind === 'moves') && !isNight(c.s, h) && !isDose(c.s, h) && (t?.holder === undefined || t.holder === c.w.me);
}
/** What goes with a thing that is forgotten: its days, what was said on it, and readings that were only about it. With something known goes what it had replaced, which said the same less well.
 *  Money that moved stays, or an account would no longer add up. A sentence whose answer only used the thing stays too: those are the person's words. */
/**
 * Forgets for good. That words of it once went to a model stays known, and nothing about them: "Forget everything" must say that a provider still has something.
 * A sentence that is the thing itself goes with it: "Note: the dentist said June" is the note. One that the thing was only drawn from stays, as docs/design/philosophy.md has it, and is given
 * back, so that whoever forgot can be told, and can forget it too. A sentence that asked for it, now or earlier and was never answered, has named what is gone. Nothing
 * of that stays: such a sentence is forgotten as well, and under its name stands only that something was to be forgotten (`Store.next`).
 */
export function forget(c: Ctx, asked: Id[], by?: Id): Happening[] {
  const { itself, left } = wordsBehind(c, asked, by), ids = [...asked, ...itself], requests = askedFor(c, ids);
  const went = [...ids, ...requests.map((h) => h.id)].some((id) => { return sentOf(c.s.get(id)).length > 0; });
  // The mails that told of a payment are forgotten with it, by their ids: else the next reading, here or on another device, would write it down again.
  const mails = ids.flatMap((id) => { const r = c.s.get(id); return r && !isThing(r) ? (r.from ?? []).filter((s) => s.id.startsWith('mail:')).map((s) => s.id) : []; });
  c.s.forget([...ids, ...requests.map((h) => h.id), ...new Set(mails)], c.w.me); if (went && !c.s.find(WENT)) c.s.commit('vidura', [wentMark()]);
  onlyAsked(c, requests, L.forgotten(!!c.joined));
  return left.filter((h) => !requests.includes(h));
}
/** The sentences that asked for these to go, and so have named them: with a question that nobody has answered, or (`did`) at once, with an Undo that is over by now. */
function askedFor(c: Ctx, ids: Id[], did?: Set<Id>): Happening[] {
  const all = new Set(ids), names = (q: Asks | undefined): boolean => !!q && (q.options.some((o) => o.deeds?.some((d) => (d.do === 'forget' || d.do === 'delete') && d.id !== undefined && all.has(d.id))) || !!q.next?.some(names));
  return [...c.s.haps()].filter((h) => h.act === 'said' && h.text !== L.askedToForget && !all.has(h.id) && (did?.has(h.id) || names(replyOf(h)?.question)));
}
/** Under the name of such a sentence, which is forgotten, stands only that something was to go. */
const onlyAsked = (c: Ctx, requests: Happening[], line: string): void => { if (requests.length) c.s.commit(c.w.me, requests.map((h): Happening => ({ id: h.id, act: 'said', seed: c.id(), by: h.by, via: 'said', text: L.askedToForget, state: 'done', effects: [], when: h.when, reply: { state: 'done', line } }))); };
/** What was deleted or taken back, and can come back no more. A sentence that had asked for it goes with it, or the name would stand there for good. One that said more than that is not lost for it:
 *  it warns of something, or made something that still stands. Then only its answer goes, which had the name. */
export function goneForGood(c: Ctx, ids: Id[]): void {
  const of = ids.filter((id) => c.s.asWritten(id)?.deleted), all = new Set(of), did = new Set([...c.s.history.values()].flatMap((x) => (x.from && x.ops.some((o) => o.f === 'deleted' && all.has(o.id)) ? [x.from] : [])));
  const asked = of.length ? askedFor(c, of, did) : [], more = asked.filter((h) => warns(h.text ?? '') || madeElse(c, h, all).length > 0), only = asked.filter((h) => !more.includes(h)), line = L.forgotten(false);
  c.s.forget([...ids, ...only.map((h) => h.id)], 'vidura', TIMED); onlyAsked(c, only, line); if (more.length) c.s.commit(c.w.me, more.map((h) => ({ ...h, reply: { ...h.reply, state: 'done', line, of: undefined, deeds: undefined, question: undefined } })));
}
/** The sentences these records came from, and those that changed them since. `itself`: all they ever did is in a note that goes. `left`: what still stands among somebody's words. */
export function wordsBehind(c: Ctx, ids: Id[], by?: Id): { itself: Id[]; left: Happening[] } {
  const all = new Set(ids), from = new Set<Id>(), notes = new Set<Id>(), did = new Map<Id, Set<Id>>();
  const note = (source: Id, id: Id) => { if (!all.has(id) || all.has(source) || source === by) return; from.add(source); if (c.s.find(id)?.role === 'note' && !keptForThem(c.s.find(id))) notes.add(source); };
  for (const id of ids) for (const x of c.s.get(id)?.from ?? []) note(x.id, id);
  for (const x of c.s.history.values()) if (x.from) { for (const q of x.ops) note(x.from, q.id); did.set(x.from, new Set([...did.get(x.from) ?? [], ...x.ops.map((q) => q.id)])); }
  const said = [...from].flatMap((id) => { const h = c.s.get(id); return h && !('role' in h) && h.act === 'said' ? [h] : []; }), only = (h: Happening) => notes.has(h.id) && madeElse(c, h, all, did.get(h.id)).length === 0;
  return { itself: said.filter(only).map((h) => h.id), left: said.filter((h) => !only(h)).sort((a, b) => ((a.when.start ?? a.when.day) < (b.when.start ?? b.when.day) ? -1 : 1)) };
}
/** What else a sentence made or changed that is still there. */
const madeElse = (c: Ctx, h: Happening, but: Set<Id>, changed: Iterable<Id> = []): Rec[] => [...new Set([...c.s.witnessedBy(h.id).map((r) => r.id), ...changed])].filter((id) => id !== h.id && !but.has(id)).flatMap((id) => c.s.get(id) ?? []);
/** Said after a forgetting when the sentence behind it still stands: first what else it made, because that stays also when it goes, and then the offer. */
export function stillSaid(c: Ctx, left: Happening[]): { text: string; label: string; ids: Id[]; of: Id[] } | undefined {
  if (!left.length) return undefined; const on = left[0].when.day, day = on < addDays(c.today, -1) && on > addDays(c.today, -7) ? weekday(on) : spoken(c.f, on, c.today), ids = left.map((h) => h.id), made = left.flatMap((h) => madeElse(c, h, new Set(ids))), names = [...new Set(made.flatMap((r) => ['role' in r ? r.name : nameOf(c.s, r)]).filter(Boolean))];
  return { ...L.stillSaid(left.length, /^(today|yesterday)$/.test(day) ? day : `on ${day}`, names), ids, of: [...new Set([...ids, ...made.map((r) => r.id)])] };
}
export const goesWith = (c: Ctx, id: Id): Id[] => {
  // What pulled somebody during a focus is about that focus, so it is forgotten with it.
  const on = c.s.get(id); if (on && 'act' in on && on.focus) return pulls(c.s, id).map((h) => h.id);
  if (on && 'act' in on && on.act === 'do' && !on.thing) return toldBeside(c, id);
  // A medicine that is forgotten takes its hours with it, or it would go on ringing without a name. Forgetting anything else never touches one.
  const t = c.s.find(id), funds = t?.line?.kind === 'fund' ? [id] : t?.role === 'goal' || t?.role === 'project' ? c.s.things('line').filter((l) => l.parent === id && l.line!.kind === 'fund').map((l) => l.id) : [];
  // A deposit for a goal that is forgotten would leave the account every month, for nothing. What was put in has moved and stays, and so does the line that it lies on.
  const deposits = deposited(c, id).map((r) => r.id), ahead = deposits.flatMap((x) => c.s.touching(x).filter((h) => h.thing === x && h.state === 'planned').map((h) => h.id)), empty = funds.filter((x) => x !== id && !c.s.touching(x).some((h) => h.state === 'done'));
  const report = t?.role === 'file' ? goesWithPaper(c, id) : t?.role === 'person' ? goesWithPerson(c, id) : [];
  const hours = [...report, ...(t?.line?.unit === 'dose' ? c.s.things('rhythm').filter((r) => r.serves === id).map((r) => r.id) : []), ...deposits, ...ahead, ...empty];
  const all = [id, ...hours, ...[id, ...hours].flatMap((x) => around(c, x))]; return t ? [...new Set([...all, ...forgottenWith(c, all)])].filter((x) => x !== id) : [];
};
/** What is put into a goal, or into the line of its money, again and again. */
const deposited = (c: Ctx, id: Id): Thing[] => { const into = new Set([id, ...c.s.things('line').filter((l) => l.parent === id).map((l) => l.id)]), t = c.s.find(id); return t?.role === 'goal' || t?.role === 'project' || t?.line?.kind === 'fund' ? c.s.things('rhythm').filter((r) => (r.serves !== undefined && into.has(r.serves)) && !!r.does?.some((e) => e.kind === 'moves' && isMoney(e.unit))) : []; };
const around = (c: Ctx, id: Id): Id[] => c.s.find(id) ? [...replacedBy(c, id), ...(c.s.find(id)!.role === 'note' ? c.s.things('file').filter((t) => t.parent === id).map((t) => t.id) : []), ...c.s.touching(id).filter((h) => !(h.act === 'said' && h.thing !== id) && !h.effects.some((e) => e.kind === 'moves') && (h.thing === id || h.effects.every((e) => e.thing === id))).map((h) => h.id)] : [];
function replacedBy(c: Ctx, id: Id): Id[] { const out: Id[] = []; for (let t = c.s.find(id); keptForThem(t) && t.replaces && !out.includes(t.replaces); t = c.s.find(t.replaces)) out.push(t.replaces); return out.filter((x) => keptForThem(c.s.find(x))); }

const ago = (c: Ctx, change: string): boolean => { const all = [...c.s.history].filter(([k]) => k === change || k.startsWith(`${change}|`)); return !all.length || all.some(([, x]) => x.old || x.forget) || c.s.tooLate(change); };
/** The name of what an undo left alone, because somebody has changed it since. */
const named = (c: Ctx, ids: Id[]): string[] => [...new Set(ids.flatMap((id) => { const r = c.s.get(id); return r ? ['role' in r ? r.name : nameOf(c.s, r)] : []; }))];

export function run(c: Ctx, cmd: Exclude<Command, { do: 'dismiss' | 'seal' | 'file' | 'open' | 'read' | 'paper' | 'forgetEverything' | 'leaveHere' | 'choose' | 'medicines' | 'readOlder' | 'sayAgain' | 'putAway' | 'greet' | 'limits' | 'offered' | 'ringHere' | 'ringing' | 'placing' | 'mistake' | 'holdBack' | 'tell' | 'shared' | 'groupName' | 'personName' | 'letGo' | 'gap' | 'appWord' | 'appsRight' | 'takeOut' | 'focus' | 'mail' | 'took' | 'takes' | 'handed' | 'mailFailed' | 'lookNow' }>): Done {
  const id = 'id' in cmd ? cmd.id : undefined, t = id ? c.s.find(id) : undefined;
  if ((cmd.do === 'tick' || cmd.do === 'move' || cmd.do === 'edit') && inCalendar(happening(c, cmd.id))) return { ok: false, line: L.inCalendar };
  switch (cmd.do) {
    case 'undo': { const undone = c.s.numberOf(cmd.change); const all = ago(c, undone) ? [] : together(c, undone); if (!all.length || all.some((x) => ago(c, x))) return { ok: false, line: L.tooOld };
      const names = new Map<Id, string>(), ids = [...c.s.history].flatMap(([k, x]) => (all.some((u) => k === u || k.startsWith(`${u}|`)) ? x.ops.map((o) => o.id) : []));
      /** Looked at before and after: what it had made is gone afterwards, and what it had removed is there only then. The sentence itself is not what it did, and a task and its hour are one. */
      const look = () => { for (const id of ids) { const r = c.s.get(id), [name] = r && !('act' in r && r.act === 'said') ? named(c, [id]) : []; const of = r && 'act' in r ? r.thing ?? id : id; if (name && !names.has(of)) names.set(of, name); } };
      look(); const away = madeAnew(c, ids);
      const left0 = all.map((x) => asLeft(c, x)), took = all.map((x) => c.s.undo(x, c.w.me)), [{ change }] = took; for (const [i, x] of all.entries()) { putBack(c, x, took.map((t) => t.change)); asItWas(c, x, left0[i]); stillReplaced(c, x); } backAll(c, all); const kept = took.flatMap((x, i) => partsBack(c, all[i], x.kept)), stays = new Set(kept.map((o) => o.id)), back = ids.some((id) => !stays.has(id));
      // The account and the side that came with a lunch nobody spoke of. Another device made them too and needs them, so they stay, and nobody has changed them (proposal 049).
      const beside = (id: Id) => { const r = c.s.get(id); return back && !!r && 'role' in r && r.role === 'line' && all.some((u) => c.s.history.get(u)?.ops.some((o) => o.id === id && o.f === 'role' && o.was === undefined)); }; let left = named(c, kept.map((o) => o.id).filter((id) => !beside(id))); bothParts(c); bothSaid(c); keepInLine(c); look();
      // What two devices marked is put together only now, so only now it is known whether the tablet stands as they meant it.
      const mark = meant(c, change.at), dose = mark ? named(c, mark.of) : []; if (mark) left = [...left.filter((n) => !dose.includes(n)), ...mark.not ? dose.slice(0, 1) : []];
      // The other device told the same dose, so it still stands, and the person hears so.
      const told = named(c, stillTold(c, change.at)); left = [...left.filter((n) => !told.includes(n)), ...told];
      // Ticked or moved, and then "No, it is no medicine": what was ticked is gone, and what it became goes on. Nothing was put back, so that is not said (#86).
      if (away && !left.length) return { ok: true, change: change.at, line: L.leftAlone(away) };
      const [one] = names.values(), what = one && (names.size > 1 ? L.andMore(one, names.size - 1) : one); return { ok: true, change: change.at, ...(what ? { what } : {}), ...(left.length ? { line: L.leftAlone(left) } : kept.some((o) => c.s.newer(o.id)) ? { line: L.asideNewer() } : {}) }; }
    case 'tick': { const h = happening(c, cmd.id), recs = ticked(c, cmd.id, cmd.done), { next, line } = c.bank?.tickedToo(c, recs, cmd.done) ?? { next: recs, line: undefined }, ahead = cmd.done && h?.when.start && h.when.start > c.now && isDose(c.s, h) ? h.when.start : undefined, d = save(c, next); return d.ok && ahead ? { ...d, line: L.tookEarly(c.f.clock(ahead), c.f.clock(c.now)) } : d.ok && line ? { ...d, line } : d; }
    case 'stop': { if (t?.role !== 'rhythm' || t.state === 'dropped' || (t.holder !== undefined && t.holder !== c.w.me)) return nothing; const line = stopLine(c, t), d = save(c, [{ ...t, state: 'dropped', closed: c.now }]); return d.ok ? { ...d, line } : d; }
    case 'move': { const part = cmd.day ? pieceMoves(c, cmd.id) : undefined, next = moved(c, cmd.id, cmd.day, cmd.at), who = untold(c, asPlanned(c, next.map((x) => x.id))), d = next.length ? save(c, next) : nothing, to = part && d.ok ? happening(c, part.id)?.when.day : undefined, line = [part && to ? L.partNow(c.f.day(to, { from: c.today }), part.n, c.f.day(part.from, { from: c.today }), part.stays.map((x) => [c.f.day(x.day, { from: c.today }), x.n] as const)) : '', who !== undefined && d.ok ? L.untold(who) : ''].filter(Boolean).join(' '); return line ? { ...d, line } : d; }
    case 'clear': return save(c, c.s.between(cmd.day, cmd.day).filter((h) => clearable(c, h)).map((h) => c.s.find(h.thing)?.role === 'task' ? { id: h.id, gone: true } : { ...h, state: 'skipped' }));
    case 'place': {
      const p = planWeek(c.w, cmd.from, cmd.to), only = cmd.ids === 'all' ? undefined : new Set(cmd.ids);
      return save(c, p.does.filter((h) => !only || only.has(h.thing!)), 'vidura');
    }
    case 'tag': { const next = canTag(t) ? tagged(c, t, cmd.name, cmd.on, cmd.of) : undefined; return !next ? nothing : 'which' in next ? { ok: false, line: L.whichOne(cmd.name), which: next.which } : save(c, [next]); }
    case 'memory': {
      if (!isMemory(t) || t.state === 'dropped') return nothing; const warn = warning(t), quiet = isQuiet(c, t), { quiet: _, format: __, always, ...loud } = t, put = (next: Thing, line: string): Done => { const d = save(c, [next]); return d.ok ? { ...d, line } : d; };
      switch (cmd.how) {
        case 'right': return t.via === 'worked' ? put({ ...t, right: true }, L.rightNow) : nothing;
        // What warns is never taken out of use in one tap: whoever means it deletes it, and is asked.
        case 'wrong': return warn || mayWarn(t) ? { ok: false, line: L.warnStays } : put({ ...t, state: 'dropped', closed: c.now } as Thing, L.notUsedAgain);
        case 'quiet': return warn || goesBy(t.id, 'address') ? { ok: false, line: L.warnStays } : quiet ? nothing : put({ ...loud, quiet: true, format: FORMAT } as Thing, L.quietNow);
        case 'loud': { if (!quiet) return nothing; const d = save(c, line(c, t).filter((x) => x.quiet).map(({ quiet: _, format: __, ...x }) => x as Thing)); return d.ok ? { ...d, line: L.loudNow } : d; }
      }
      return nothing;
    }
    case 'edit': { const next = edited(c, cmd.id, cmd.set), known = keptForThem(t) ? next?.find((r): r is Thing => 'role' in r && r.replaces === t.id) : undefined; return next ? { ...save(c, next), ...(cmd.set.givesWay && t ? { line: L.nowGives(t.name) } : {}), ...(known ? { go: { to: 'note' as const, id: known.id } } : {}) } : nothing; }
    case 'forget': { if (!c.s.get(cmd.id)) return nothing; const put = deposited(c, cmd.id).some((r) => r.state !== 'dropped'), too = stillSaid(c, forget(c, [cmd.id, ...goesWith(c, cmd.id)])), line = L.forgotten(!!c.joined, put); return too ? { ok: true, line: `${line} ${too.text}`, too: { label: too.label, ids: too.ids } } : { ok: true, line }; }
    case 'snooze': return snoozed(c, cmd.id, cmd.to, cmd.turn);
    case 'delete': return deleted(c, cmd.id, cmd.also);
    case 'check': return checked(c, cmd.id, cmd.right);
    case 'answer': return answered(c, cmd.id, cmd.key);
    case 'pin': {
      const h = c.s.get(cmd.answer), ask = h && !('role' in h) ? h.reply?.ask as Thing['ask'] : undefined; if (!ask || !h || 'role' in h) return nothing;
      return save(c, [{ id: `card:${h.id}`, role: 'card', by: c.w.me, via: 'said', name: title(h.text ?? ''), page: cmd.page, ask, made: c.now, from: [{ id: h.id, as: 'said' }] }]);
    }
    case 'always': {
      if (!isMemory(t) || t.state === 'dropped' || isQuiet(c, t)) return nothing;
      if (cmd.on && !t.always && cardLines(c).length >= ON_CARD) return { ok: false, line: L.cardFull(ON_CARD) };
      const { always: _, ...rest } = t; return save(c, [cmd.on ? { ...t, always: true } : rest]);
    }
    case 'wrong': {
      if (cmd.how === 'untrue') { if (!isMemory(t)) return nothing; if (warns(`${t.name}\n${t.text ?? ''}`)) return { ok: false, line: L.warnStays }; const { always: _, ...rest } = t; return { ...save(c, [{ ...rest, state: 'dropped', closed: c.now }]), line: L.notUsedAgain }; }
      return c.s.get(cmd.id) && c.s.get(cmd.answer) ? { line: L.notForSuch, ...save(c, [{ id: `not:${cmd.answer}:${cmd.id}`, act: 'answer', by: c.w.me, via: 'said', thing: cmd.id, instead: cmd.answer, text: 'not for this', state: 'done', effects: [], when: { day: c.today, start: c.now } }]) } : nothing;
    }
    case 'write': {
      const text = cmd.text.trim(); if (!text) return nothing; const name = title(text), goal = cmd.goal === undefined ? {} : { parent: cmd.goal ?? undefined };
      if (cmd.goal && !['goal', 'project'].includes(c.s.find(cmd.goal)?.role ?? '')) return nothing;
      if (t && (t.role !== 'note' || keptForThem(t))) return nothing;
      const next = { ...(t ?? { id: cmd.id ?? c.id(), role: 'note' as const, by: c.w.me, via: 'said' as const, made: c.now }), name, text, ...goal } as Thing;
      return { ...save(c, [next]), go: { to: 'note', id: next.id } };
    }
    case 'address': return save(c, [addressed(c, cmd.as)]);
    // Learned, a place is a record of its own and no longer a part of the sentence that first named it: an Undo or a correction there must not make Vidura ask again.
    case 'placeIs': {
      if (t?.role !== 'place') return nothing; const { from: _, ...rest } = t, { lat, lon, net } = cmd.spot,
        // Its new id is worked out from the one it leaves, so that two devices that learn one place apart write one record.
        next: Thing = { ...rest, ...(t.spot ? {} : { id: [...t.id].reverse().join(''), made: c.now }), spot: { lat, lon, ...(net ? { net } : {}) } }; if (!spotOf(next)) return nothing;
      const mine = next.id === t.id ? [] : [...c.s.haps()].filter((h) => h.byPlace?.place === t.id && h.state === 'planned').map((h) => ({ ...h, byPlace: { ...h.byPlace!, place: next.id } }));
      return { ...save(c, [next, ...mine, ...(next.id === t.id ? [] : [{ id: t.id, gone: true as const }])]), line: L.placeKnown(t.name) };
    }
    case 'connect': { const at = `reads:${cmd.source}`, old = c.s.find(at); return save(c, [{ ...(old ?? { id: at, role: 'service' as const, by: c.w.me, via: 'said' as const, name: cmd.source, made: c.now }), state: cmd.on ? 'open' : 'dropped', ...(cmd.source === 'model' && cmd.on ? { text: old?.state === 'open' && !agrees(old) ? AGAIN : agrees(old) ? old!.text! : AGREES } : {}),
      // Which device answers is the one whose yes was the last. A yes on a second device says the same as the first, so it needs a mark of its own, or both would answer.
      ...(cmd.source === 'counts' && cmd.on ? { text: c.id() } : {}), ...(cmd.source === 'calendar' && !cmd.on && old?.text ? { text: '' } : {}) } as Thing,
      // Switched off, nothing of the calendar stays behind. It is one change with the switch, so one Undo brings both back.
      ...(cmd.source === 'calendar' && !cmd.on ? [...c.s.haps()].filter(inCalendar).map((h) => ({ id: h.id, gone: true as const })) : [])]); }
  }
}
/**
 * What a future writes, ready to be saved. While it is only weighed, a new thing has a name for an id; saved, it needs one of its own.
 * A task that gets a day is that task's plan and not a second thing with the same name.
 */
export function toSave(c: Ctx, f: Future, o: { task?: Thing; from?: Id } = {}): Happening[] {
  return f.does.map((h) => {
    if (c.s.get(h.id) || h.slot) return h;
    if (o.task) return { id: `plan:${o.task.id}`, act: 'do', by: c.w.me, via: 'said', thing: o.task.id, state: 'planned', effects: [], when: h.when };
    return { ...h, id: c.id(), ...(o.from ? { from: [{ id: o.from, as: 'said' as const }] } : {}) };
  });
}
function answered(c: Ctx, id: Id, key: string): Done {
  const q = c.s.find(id);
  // The offer to stop asking. Its answer is a line on the card, where it can be read and taken off again.
  if (id.startsWith('ask:')) {
    const kind = id.slice(4); if ((q && q.text !== 'lost') || (key !== 'stop' && key !== 'keep') || !record(c, kind).length) return nothing;
    return save(c, [{ id, role: 'note', tagWords: [MEMORY], ...(q ? { text: '' } : {}), name: L.stopped(c.coach?.kind(c, kind) ?? kind), about: c.w.me, by: c.w.me, via: 'said', made: c.now, ...(key === 'stop' ? { always: true as const } : { state: 'dropped' as const, closed: c.now }) }]);
  }
  if (q?.role === 'question') {
    const way = q.state === 'open' ? waysOf(c, q).find((w) => w.key === key) : undefined; if (!way) return nothing;
    const g = guessed(q); return save(c, [...toSave(c, way.f), ...lapsing(c, q, way.f.label), { ...q, state: 'done', closed: c.now, question: { ...q.question!, answer: way.f.label, ...(g ? { right: g === way.f.label } : {}) } }]);
  }
  // Two devices wrote different words for one note. One of them stands, or both do, and either way the other is knowingly replaced.
  const other = q?.role === 'note' ? c.s.versions(id, 'text')[0]?.v : undefined;
  if (typeof other === 'string') { if (key !== 'this' && key !== 'both') return nothing; return { ok: true, change: c.s.settle(c.w.me, id, 'text', key === 'this' ? other : `${q!.text ?? ''}\n\n${other}`).at }; }
  if (q?.role === 'rhythm' && q.by === 'vidura') return key === 'stop' ? { ...save(c, [{ ...q, state: 'dropped', closed: c.now, rule: { ...q.rule!, until: c.today } }]), line: L.stepStops } : key === 'keep' ? { ok: true, line: L.stepStays } : nothing;
  // Left for now: the same field that "from March" fills, so no plan takes it up before that day.
  const later = /^leave:(\d{4}-\d\d-\d\d)$/.exec(key)?.[1];
  if (q?.role === 'task' && later) return later > c.today ? { ...save(c, [{ ...q, needs: { ...q.needs, notBefore: wall(later, '00:00') } }]), line: L.leftForNow } : nothing;
  const way = q && waysToPlace(c, q, key); return way ? save(c, toSave(c, way, { task: q })) : nothing;
}
/** A note is called by its first line, cut at a word. */
export const title = (text: string): string => { const line = text.split('\n')[0].trim(); if (line.length <= 60) return line; const cut = line.slice(0, 60); return `${cut.slice(0, cut.lastIndexOf(' ') > 30 ? cut.lastIndexOf(' ') : 60)}…`; };
/** "Note: tiles from Kajaria" is called "Tiles from Kajaria": a large letter makes no other line of it. */
export const asTitle = (line: string, name: string): boolean => line.toLowerCase() === name.toLowerCase();
