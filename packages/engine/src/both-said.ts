// What was said to two devices that had not met: one medicine, one salary, one rent, and not two (#98, proposal 046). Each device was right by itself, so only
// whoever sees both can tell. The one with the lower id stays, on every device, so two of them that do it at once never take off both. The marks of the other go over to it.
// It is said once, in the bell, with a way back. In any doubt there are two again, as before: a tablet that rings twice is better than one that is silent.
import { addDays, canon, days, deviceOf, doseName, type Effect, EVENED, fold, type Happening, type Id, isDose, isThing, occ, type Rec, type Rule, type Stamp, type Thing, timeOf } from '@vidura/core';
import { paysOf } from './pays.ts';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

export const BOTH = 'both';
const noteOf = (id: Id): Id => `${BOTH}:${id}`, loserOf = (q: Thing): Id => q.id.slice(BOTH.length + 1).replace(/~\d+$/, '');
/** The notes that two became one, answered or not. */
export const notes = (c: Ctx): Thing[] => c.s.things('question').filter((q) => q.question?.kind === BOTH);
const raw = (c: Ctx, id: Id): Rec | undefined => c.s.asWritten(id), rawThing = (c: Ctx, id: Id): Thing | undefined => { const r = raw(c, id); return r && isThing(r) ? r : undefined; };
const isOff = (c: Ctx, id: Id): boolean => c.s.isOff(id) || c.s.forgotten.has(id);

/** What it was when it was taken off, as a number and not in words. Is it another one later, somebody who had not heard of it has changed it. */
function faceOf(t: Thing): string { let a = 7, b = 11; for (const x of canon([t.name, t.rule, t.state, t.does])) { a = Math.imul(a ^ x.codePointAt(0)!, 2654435761); b = Math.imul(b ^ x.codePointAt(0)!, 1597334677); a ^= a >>> 15; b ^= b >>> 13; } return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`; }

const sameDays = (a: Rule, b: Rule): boolean => {
  if (a.freq !== b.freq || (a.every ?? 1) !== (b.every ?? 1) || a.at !== b.at || a.until !== b.until || a.zone !== b.zone) return false;
  const from = a.from > b.from ? a.from : b.from, to = addDays(from, 400 * (a.every ?? 1)), x = days(a, from, to); return x.length > 0 && canon(x) === canon(days(b, from, to));
};
/** Two that were said to be two: "as well" stood on the button. Of a sentence that was forgotten nobody can know. */
const beside = (c: Ctx, t: Thing): boolean => (t.from ?? []).some((f) => { const h = c.s.get(f.id); return !h || (!isThing(h) && !!replyOf(h)?.deeds?.some((d) => d.beside && d.money)); });
/** One month was paid with two different sums. Which one is right, nobody here can know. */
const paidApart = (c: Ctx, a: Thing, b: Thing): boolean => c.s.touching(b.id).some((h) => { const x = h.thing === b.id && h.state === 'done' && h.slot ? dayOf(c, occ(a.id, h.slot)) : undefined, sum = (y: Happening) => canon(y.effects.filter((e) => e.kind === 'moves').map((e) => e.n)); return x?.state === 'done' && sum(x) !== sum(h); });
const live = (t: Thing): boolean => !!t.rule && !t.with && !t.sealed && t.via === 'said' && t.state !== 'dropped' && t.state !== 'done';
/** One and the same, said twice: name, person, days, hour, and for money the sum and which way it goes. */
function same(c: Ctx, a: Thing, b: Thing): boolean {
  const da = c.s.wrote(a.id, 'role'), db = c.s.wrote(b.id, 'role'); if (!da || !db || deviceOf(da) === deviceOf(db) || (a.from?.[0] && a.from[0].id === b.from?.[0]?.id)) return false;
  const dose = isDose(c.s, a), who = (t: Thing) => (!t.about || t.about === c.w.me ? '' : fold(c.s.find(t.about)?.name ?? t.about)); if (dose !== isDose(c.s, b) || who(a) !== who(b) || !sameDays(a.rule!, b.rule!)) return false;
  if (dose) return fold(doseName(c.s, a).trim()) === fold(doseName(c.s, b).trim());
  const x = paysOf(c, a), y = paysOf(c, b); return !!x && !!y && canon(x) === canon(y) && fold(a.name.trim()) === fold(b.name.trim()) && !beside(c, a) && !beside(c, b) && !paidApart(c, a, b);
}

const time = (at: Stamp | undefined): number => (at ? timeOf(at) : 0), src = (c: Ctx, id: Id, f: string): Stamp | undefined => c.s.regs.get(id)?.[f]?.src, toldAt = (c: Ctx, id: Id): number => time(c.s.wrote(id, 'role'));
/** When somebody last did something to this day: ticked it, left it out or moved it. */
const markedAt = (c: Ctx, id: Id): number => Math.max(...['state', 'when', 'moves', 'did'].map((f) => time(src(c, id, f))));
/** The day of one that stays, where nothing of it is off. */
const dayOf = (c: Ctx, id: Id): Happening | undefined => (c.s.forgotten.has(id) || c.s.isOff(id) ? undefined : c.s.get(id) as Happening | undefined);
/** The marks of one that is taken off go over to the one that stays: what was taken always, and else the later word. A day that was left out before the other one was told rings.
 *  Every value keeps the change that it comes from, so an Undo of that change is found here too (`tidied`). */
function carry(c: Ctx, off: Thing, to: Thing, hs: Happening[], stay = false): void {
  const set: { id: Id; f: string; v: unknown; src: Stamp }[] = [], gone: Next[] = [];
  for (const h of hs) {
    const id = occ(to.id, h.slot!), had = dayOf(c, id); if (!stay) gone.push({ id: h.id, gone: true });
    if (had?.state === 'done' || (h.state !== 'done' && markedAt(c, h.id) < (had ? markedAt(c, id) : toldAt(c, to.id)))) continue;
    set.push(...over(c, h.id, id, off, to));
  }
  c.s.restateAll('vidura', set); if (gone.length) c.s.commit('vidura', gone, { say: EVENED });
}
function over(c: Ctx, from: Id, id: Id, off: Thing, to: Thing): { id: Id; f: string; v: unknown; src: Stamp }[] {
  const r = raw(c, from) as unknown as Record<string, unknown>, there = (raw(c, id) ?? {}) as Record<string, unknown>;
  const effects = (es: Effect[]) => (isDose(c.s, to) ? es.map((e) => { const i = off.does?.findIndex((d) => d.thing === e.thing) ?? -1; return i < 0 ? e : { ...e, thing: to.does?.[i]?.thing ?? e.thing }; }) : es);
  return [...new Set([...Object.keys(r), ...Object.keys(there), 'gone'])].filter((f) => f !== 'id' && !(f === 'gone' && !c.s.isOff(id))).map((f) => ({ id, f, v: f === 'gone' ? undefined : f === 'thing' ? to.id : f === 'effects' ? effects(r[f] as Effect[]) : r[f], src: (f === 'gone' ? undefined : src(c, from, f)) ?? '0' }));
}
/** The changes that a mark here came with, when they were made on a day of the other one. */
function cameWith(c: Ctx, id: Id, other: Id): Stamp[] { return [...new Set(['state', 'when', 'moves', 'did'].flatMap((f) => src(c, id, f) ?? []))].filter((at) => { const x = c.s.history.get(at); return !!x && x.ops.some((o) => o.id === other) && !x.ops.some((o) => o.id === id); }); }
type Next = Rec | { id: Id; gone: true };
/** Also those of one that is gone, which no page shows: a dose that was only moved, on a device that had not heard of it. */
const near = (c: Ctx, id: Id): Id[] => { const from = addDays(c.today, -60); return Array.from({ length: 90 }, (_, i) => occ(id, addDays(from, i))); };
const marksOf = (c: Ctx, id: Id): Happening[] => { const all = new Map(c.s.touching(id).filter((h) => h.thing === id && h.act === 'do' && !!h.slot && h.id === occ(id, h.slot)).map((h) => [h.id, h])); for (const x of near(c, id)) { const h = c.s.recs.get(x); if (h && !isThing(h) && h.slot && !h.gone && !c.s.newer(x)) all.set(x, h); } return [...all.values()]; };

/** Somebody took it back by a word or a button of their own, and that still stands. Then nothing here brings it back. */
const takenBack = (c: Ctx, id: Id): boolean => c.s.writes(id).some((at) => { const x = c.s.history.get(at); return !!x?.undoes && !c.s.undone(at) && x.ops.some((o) => o.id === id && o.f === 'gone' && !!o.v); });
/** One field, written so that it still belongs to the sentence that it came from: an Undo of that sentence finds all of it. */
function keep(c: Ctx, id: Id, f: 'rule' | 'made' | 'gone', v: unknown): void { if (canon((raw(c, id) as unknown as Record<string, unknown>)[f]) !== canon(v)) c.s.restate('vidura', id, f, v, f === 'gone' ? '0' : c.s.regs.get(id)?.[f]?.src ?? '0'); }
/** There are two again, each with its marks. */
function two(c: Ctx, q: Thing): void {
  const id = loserOf(q), t = rawThing(c, id); if (!t || c.s.forgotten.has(id) || !c.s.isOff(id)) return; keep(c, id, 'gone', undefined); if (t.serves && c.s.isOff(t.serves)) keep(c, t.serves, 'gone', undefined);
  for (const x of near(c, id)) { const at = c.s.wrote(x, 'gone'); if (at && raw(c, x) && c.s.isOff(x) && !c.s.forgotten.has(x) && c.s.history.get(at)?.say === EVENED) keep(c, x, 'gone', undefined); }
}
/** Who stands for this one now. One that stays may itself have given way to a third. */
function stays(c: Ctx, q: Thing, all: Map<Id, Thing>): Thing | undefined { let id = q.question!.of!; for (let i = 0; i < 9; i++) { if (!isOff(c, id)) return c.s.find(id); const next = all.get(id); if (!next) return undefined; id = next.question!.of!; } return undefined; }

/** It was stopped, or given another hour, before the other one was told, and that came here only now. The later word holds, so the other one stands again. */
function endedBefore(c: Ctx, to: Thing, t: Thing): boolean { const f = to.state === 'dropped' ? 'state' : to.rule && t.rule && !sameDays(to.rule, t.rule) ? 'rule' : undefined; return !!f && time(src(c, to.id, f)) < toldAt(c, t.id); }
/** Did this change mark a day of one that went, and does the mark stand on the one that stays? Then there is something to take back. */
export function heldByOther(c: Ctx, at: Stamp): boolean { const x = c.s.history.get(at), all = new Map(notes(c).map((q) => [loserOf(q), q.question!.of!])); return !!x && all.size > 0 && x.ops.some((o) => { const [t, d] = o.id.split('@'), to = d && all.get(t); return !!to && !!dayOf(c, occ(to, d)) && cameWith(c, occ(to, d), o.id).includes(at); }); }

/** What is to be done so that what was said twice stands once. Nothing, when all is well. Asked first, so that nothing is written, sent or drawn anew for it. */
export function saidOnBoth(c: Ctx): (() => void) | undefined {
  const put = (...next: Next[]) => () => { c.s.commit('vidura', next, { say: EVENED }); };
  const list = notes(c), all = new Map(list.filter((q) => q.question!.answer !== 'two').map((q) => [loserOf(q), q]));
  for (const [id, q] of all) {
    const t = rawThing(c, id); if (!t || c.s.forgotten.has(id)) return put({ id: q.id, gone: true });
    if (!c.s.isOff(id)) { const to = stays(c, q, all), now = c.s.find(id); if (to && now && to.id !== id && live(to) && live(now) && same(c, to, now)) return () => { one(c, to, now); }; return put({ id: q.id, gone: true }); }
    const to = stays(c, q, all);
    // The one that stayed was taken back, or somebody who had not heard of it changed the other one: both were said, so the other one stands again.
    if (!to || q.text !== faceOf(t) || endedBefore(c, to, t)) return () => {
      if (!takenBack(c, id)) {
        two(c, q); const was = to ?? rawThing(c, q.question!.of!), now = c.s.find(id);
        // What was marked meanwhile on the one that stayed was this dose too, or it would ring again after it was taken.
        if (was?.rule && now?.rule && sameDays(was.rule, now.rule)) carry(c, was, now, to ? marksOf(c, was.id).filter((h) => h.state === 'done') : marksOf(c, was.id), !!to);
      }
      put({ id: q.id, gone: true })();
    };
    // An Undo of a mark that came from the other one was meant for this dose. What stood there before it is there again.
    for (const x of near(c, id)) { const there = occ(to.id, x.slice(id.length + 1)); if (!dayOf(c, there)) continue; const from = cameWith(c, there, x); if (!from.some((at) => c.s.undone(at))) continue;
      const made = c.s.history.get(from.find((at) => c.s.undone(at))!)!.ops.some((o) => o.id === x && o.f === 'act' && o.was === undefined); return made ? put({ id: there, gone: true }) : () => { c.s.restateAll('vidura', over(c, x, there, t, to)); }; }
    // It was marked on a device that had not heard of it.
    const late = marksOf(c, id); if (late.length) return () => { carry(c, t, to, late); };
  }
  const no = new Set(list.filter((q) => q.question!.answer === 'two').map(loserOf)), by = new Map<string, Thing[]>();
  for (const t of c.s.things('rhythm')) if (live(t) && !(t.rule!.until && t.rule!.until < c.today)) { const k = `${t.rule!.freq} ${t.rule!.at ?? ''} ${fold(t.name.trim())}`, had = by.get(k); if (had) had.push(t); else by.set(k, [t]); }
  for (const ts of by.values()) if (ts.length > 1) { ts.sort((a, b) => (a.id < b.id ? -1 : 1)); for (const [i, a] of ts.entries()) for (const b of ts.slice(i + 1)) if (!no.has(b.id) && same(c, a, b)) return () => { one(c, a, b); }; }
  return undefined;
}
function one(c: Ctx, a: Thing, b: Thing): void {
  // From its first day on, and it was written down when it was said first: today's dose, which only the earlier one has, still rings.
  const first = b.rule!.from < a.rule!.from ? b : a, made = [a.made, b.made].filter((x) => x !== undefined).sort()[0], line = b.serves !== a.serves && isDose(c.s, b) ? b.serves : undefined;
  const own = line && !c.s.things('rhythm').some((t) => t.id !== b.id && t.serves === line && t.state !== 'dropped') ? line : undefined;
  keep(c, a.id, 'rule', first.rule); if (made) keep(c, a.id, 'made', made);
  // A day that was left out before the other one was told rings, as it would there.
  const older = marksOf(c, a.id).filter((h) => h.state === 'skipped' && h.slot! >= c.today && !dayOf(c, occ(b.id, h.slot!)) && markedAt(c, h.id) < toldAt(c, b.id)).map((h) => ({ id: h.id, gone: true as const }));
  carry(c, b, a, marksOf(c, b.id)); c.s.commit('vidura', [...older, { id: b.id, gone: true }, ...(own ? [{ id: own, gone: true as const }] : []),
    { id: noteOf(b.id), role: 'question', name: 'Said on two devices', by: 'vidura', via: 'worked', made: c.now, state: 'open', text: faceOf(b), question: { kind: BOTH, ways: [], of: a.id, expires: `${addDays(c.today, 14)}T04:00` } }], { say: EVENED });
}
/** Until all is well. Whatever this did not think of ends after twenty steps and not never. */
export function bothSaid(c: Ctx): void { for (let i = 0; i < 20; i++) { const next = saidOnBoth(c); if (!next) return; next(); } }

/** "Right", or "They are two". */
export function answerBoth(c: Ctx, id: Id, key: string): { ok: boolean; change?: string } {
  const q = c.s.find(id); if (q?.question?.kind !== BOTH || q.state !== 'open' || (key !== 'one' && key !== 'two')) return { ok: false };
  if (key === 'two') {
    // What went over goes back: one of them was marked, and not both.
    const of = loserOf(q), t = rawThing(c, of), back = near(c, q.question.of!).filter((x) => dayOf(c, x) && cameWith(c, x, occ(of, x.slice(q.question!.of!.length + 1))).length); if (t) { two(c, q); c.s.commit('vidura', back.map((x) => ({ id: x, gone: true as const })), { say: EVENED }); }
  }
  const ch = c.s.commit(c.w.me, [{ ...q, state: 'done', closed: c.now, question: { ...q.question, answer: key } }]); return { ok: true, ...(key === 'two' ? { change: ch.at } : {}) };
}
/** What is forgotten with one that stayed: the other one, which has the same name, and the note about them. */
export function forgottenWith(c: Ctx, ids: Id[]): Id[] {
  const out = new Set<Id>(ids); for (let n = -1; n !== out.size;) { n = out.size; for (const q of notes(c)) if (out.has(q.question!.of!)) { const id = loserOf(q), line = rawThing(c, id)?.serves; for (const x of [q.id, id, ...(line && c.s.isOff(line) ? [line] : [])]) out.add(x); } } return [...out].filter((x) => !ids.includes(x));
}
