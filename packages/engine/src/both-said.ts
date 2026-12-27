// What was said to two devices that had not met: one medicine, one salary, one rent, and not two (#98, proposal 046). Each device was right by itself, so only
// whoever sees both can tell. The one with the lower id stays, on every device, so two of them that do it at once never take off both. The marks of the other go over to it.
// It is said once, in the bell, with a way back. In any doubt there are two again, as before: a tablet that rings twice is better than one that is silent.
import { addDays, canon, type Change, type Day, days, deviceOf, doseName, type Effect, EVENED, fold, type Happening, type Id, isDose, isThing, occ, occurrence, type Rec, type Rule, type Stamp, type Thing, timeOf, isUndone, overUndos } from '@vidura/core';
import { toldTwice } from './one-dose.ts';
import { paysOf } from './pays.ts';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

export const BOTH = 'both';
const noteOf = (id: Id): Id => `${BOTH}:${id}`, loserOf = (q: Thing): Id => q.id.slice(BOTH.length + 1).replace(/~\d+$/, '');
/** The notes that two became one, answered or not. */
export const notes = (c: Ctx): Thing[] => c.s.things('question').filter((q) => q.question?.kind === BOTH);
/** Those that became one with another. A mark from a device that was away for months still leads to it by them, so they are kept as long as the note stands, however long ago it was. */
export const gaveWay = (c: Ctx): Set<Id> => new Set(notes(c).map(loserOf));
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
/** The day of one that stays, where nothing of it is off. */
const dayOf = (c: Ctx, id: Id): Happening | undefined => (c.s.forgotten.has(id) || c.s.isOff(id) ? undefined : c.s.get(id) as Happening | undefined);
const HOUR = 3_600_000_000, MARK = ['state', 'when', 'moves', 'did'];
/** All that was written, in one walk. Only what can still be undone: what is older is read by nobody, and a day that needs it is left as it stands. */
/** `cancels`: an Undo of something that is told of here, so neither of the two needs to be played. */
/** `idle`: an Undo of an Undo that brought nothing back. `last`: when this was last touched, by itself, by an Undo of it, or by an Undo of that. */
interface Past { of: Map<Id, Change[]>; back: (at: Stamp) => boolean; cancels: (x: Change) => boolean; idle: (x: Change) => boolean; last: (at: Stamp) => Stamp }
function past(c: Ctx, ids: Set<Id>): Past {
  const of: Past['of'] = new Map(), here = new Set<number>(), by = new Map<number, Stamp[]>(), fresh = [...c.s.history.fresh()].sort((a, b) => (a.at < b.at ? -1 : 1)), told = new Map(fresh.map((x) => [timeOf(x.at), x]));
  const days = (x: Change | undefined): string[] => (x?.ops ?? []).flatMap((o) => { const k = o.id.indexOf('@'); return k > 0 && ids.has(o.id.slice(0, k)) ? [o.id.slice(k + 1)] : []; });
  const undos = (at: Stamp): Stamp[] => by.get(timeOf(at)) ?? [];
  // What this device did before it was linked may still bear the name it had then, and nobody else's does here.
  const hand = (at: Stamp): string => { const d = deviceOf(at); return d.length === c.s.device.length ? d : c.s.device; };
  // What somebody did to one of these days, apart from the Undos: another device may send thousands of those.
  // `other`: moved, left out or taken off, and no mark that it was taken. Whoever does the same again to a day that was taken off writes only that it is there, so what lay in it says which of the two it was. Where no change here tells of that, because it was before the link, the record does.
  const deeds: { y: Change; on: string[]; other: boolean }[] = [], lay = new Map<Id, unknown>();
  for (const y of fresh) {
    let mark = false; for (const o of y.ops) if (o.f === 'did') lay.set(o.id, o.v);
    if (y.undoes || y.say === EVENED) continue; const on = [...new Set(days(y))]; if (!on.length) continue; for (const o of y.ops) if (((o.f === 'did' && !!o.v) || (o.f === 'gone' && !o.v)) && (lay.has(o.id) ? lay.get(o.id) : (raw(c, o.id) as Happening | undefined)?.did)) mark = true; deeds.push({ y, on, other: !mark });
  }
  // An Undo of an Undo that wrote nothing, because somebody has moved or left out that day in between: nothing was put back, and the person was told so (#100). Where only this file wrote in between, it holds.
  // And where it was marked anew meanwhile on that very device, and that stands: it is one tablet with one mark, whichever of the two carries it. Whoever takes that one back then means the tablet, and it is not silent for the sake of a mark that nobody saw come back.
  // A mark on another device is another person's hand, or another moment: each of them counts by itself, and the tablet is taken as long as one stands (#163, #166).
  const idle = (x: Change): boolean => {
    const u = told.get(timeOf(x.undoes!)), puts = x.ops.some((o) => o.f === 'gone' && !o.v); if (u ? !u.undoes : !puts) return false; const of = new Set([...days(x), ...days(u), ...u ? days(told.get(timeOf(u.undoes!))) : []]), from = timeOf(x.undoes!);
    return deeds.some(({ y, on, other }) => timeOf(y.at) > from && y.at < x.at && on.some((d) => of.has(d)) && (other ? !x.ops.length : hand(y.at) === hand(x.at) && !overUndos(y.at, (at) => undos(at).filter((z) => z < x.at), isUndone, true)));
  }, idles = new Set<Change>();
  for (const x of fresh) {
    here.add(timeOf(x.at)); if (x.undoes && idle(x)) idles.add(x); else if (x.undoes) { const k = timeOf(x.undoes); by.set(k, [...by.get(k) ?? [], x.at]); }
    for (const o of x.ops) { const k = o.id.indexOf('@'); if (k > 0 && ids.has(o.id.slice(0, k))) { const had = of.get(o.id); if (!had) of.set(o.id, [x]); else if (had.at(-1) !== x) had.push(x); } }
  }
  // Linking gives what a device did before new names, and an Undo from before keeps the old one. The time in both is the same, to the millionth of a second.
  const known = new Map<Stamp, boolean>(), lasts = new Map<Stamp, Stamp>();
  const back = (at: Stamp): boolean => overUndos(at, undos, isUndone, true, known), last = (at: Stamp): Stamp => overUndos(at, undos, (x, got) => got.reduce((m, l) => (l > m ? l : m), x), '', lasts);
  return { of, back, cancels: (x) => !!x.undoes && here.has(timeOf(x.undoes)), idle: (x) => idles.has(x), last };     // taken back, and that was not taken back itself
}
/** `off`: a mark was taken off. The hour that it wrote is only the one that lay there before the mark, and nobody's wish. */
type Act = { at: Stamp; t: Thing; set: Record<string, unknown>; off?: true };
/** What people did to this day of one of them, without what was taken back. */
function acts(c: Ctx, t: Thing, d: Day, { of, back, cancels, idle }: Past): Act[] {
  const id = occ(t.id, d), r = raw(c, id) as unknown as Record<string, unknown> | undefined; if (!r || c.s.newer(id)) return [];
  const seen = [...of.get(id) ?? []].sort((a, b) => (a.at < b.at ? -1 : 1)), regs = c.s.regs.get(id) ?? {}, first: Record<string, { v: unknown; src: Stamp }> = {};
  // Some of it is too old, or was done before the devices were linked, and no change tells of it here. But each change says what it found, this file's own too. So what lay there before the first one is known, and nothing that was worked out here is taken for a deed (#100).
  for (const x of seen) for (const o of x.ops) if (o.id === id && !first[o.f]) first[o.f] = { v: o.was, src: o.wasSrc ?? '0' };
  for (const f of new Set([...Object.keys(r), ...Object.keys(regs)])) if (f !== 'id') first[f] ??= { v: f === 'gone' ? isOff(c, id) || undefined : r[f], src: regs[f]?.src ?? '0' };
  const lay = Object.entries(first).filter(([f, x]) => f !== 'gone' && x.v !== undefined), every: Record<string, unknown> = Object.fromEntries(lay.map(([f, x]) => [f, x.v])), stands = lay.filter(([, x]) => !back(x.src));
  // An Undo of what no change tells of here gives back what lay under it, with its own time. So both devices play the same, whichever of them saw it.
  // Where it puts the day back, the day stands: ticked, taken back, ticked and taken back before the link, and the last Undo taken back after it. The other device has only a day that is off, and this is all it hears of the second tick.
  // Where it takes the day off, only what it takes back is gone, and `back` knows that: another mark on the same day holds.
  let up = first.gone;
  for (const x of seen) if (x.undoes && !cancels(x) && !back(x.at) && !idle(x)) for (const o of x.ops) if (o.id === id) { if (o.f === 'gone' && !o.v) up = { v: undefined, src: o.src ?? '0' }; else if (o.f !== 'gone' && o.v !== undefined) stands.push([o.f, { v: o.v, src: o.src ?? '0' }]); }
  const base = Object.fromEntries(stands), off = !!up && back(up.src) !== !!up.v;     // taken off, or put there by something that was taken back
  let out: Act[] = (base.act || base.did) && !off ? [{ at: [...MARK.map((f) => base[f]?.src ?? '0'), up?.v ? '0' : up?.src ?? '0'].sort().at(-1)!, t, set: Object.fromEntries(Object.entries(base).map(([f, x]) => [f, x.v])) }] : [];
  let mark: { did: unknown; lay: unknown } | undefined;
  for (const x of seen) {
    // No deed, but it lies there from then on: whoever marks a day anew that was taken off writes only what differs from it (#100, row j).
    if (x.say === EVENED) { for (const o of x.ops) if (o.id === id && o.f !== 'gone') every[o.f] = o.v; continue; }
    const ops = x.ops.filter((o) => o.id === id && (!o.src || o.src === x.at || !!x.undoes)), set = Object.fromEntries(ops.filter((o) => o.f !== 'gone').map((o) => [o.f, o.v])), was = { ...every }, gone = ops.find((o) => o.f === 'gone'); 
    const did = ops.find((o) => o.f === 'did'), takes = !!did && !did.v && !!mark && canon(mark.did) === canon(was.did) && (!('when' in set) || canon(set.when) === canon(mark.lay)); if (did?.v) mark = { did: did.v, lay: was.when };
    Object.assign(every, set); if (x.undoes || back(x.at)) continue;     // an Undo is no deed, but what it put back lies there from then on
    // Marked once more after it was taken off, only what differs was written, and the rest is what lay there.
    if (gone?.v) { out = []; continue; }
    out.push({ at: x.at, t, set: gone ? Object.fromEntries(Object.entries({ ...was, ...set }).filter(([, v]) => v !== undefined)) : set, ...(takes && !gone ? { off: true as const } : {}) });
  }
  return out;
}
/** The days of the one that stays, as if everything had been done to it alone: all that was done to any of these and not taken back, played again in the order in which it was done.
 *  What was taken stays taken until somebody who saw that says otherwise (`did`), whatever another device planned meanwhile. A day that was left out or moved before another one of them was told rings.
 *  Nothing is patched, so an Undo, one that is taken back, and a mark that comes late are the same question, asked again. Returns what differs from what is written. */
function marks(c: Ctx, to: Thing, group: Thing[], p: Past, only?: 'done'): { set: Put[]; gone: Id[] } {
  const set: Put[] = [], gone: Id[] = [], ids = new Set(group.map((t) => t.id)), all = [...p.of].filter(([k]) => ids.has(k.slice(0, k.indexOf('@')))), of = new Set(all.map(([k]) => k.slice(k.indexOf('@') + 1))), told = new Set(of);
  for (const t of group) for (const h of c.s.touching(t.id)) if (h.thing === t.id && h.slot && h.id === occ(t.id, h.slot)) of.add(h.slot);
  // One that is only planned, of something that is gone, is found by nobody else.
  for (const t of group) for (const x of near(c, t.id)) if (raw(c, x) && !isOff(c, x)) of.add(x.slice(t.id.length + 1));
  const others = (t: Thing) => Math.max(0, ...group.filter((x) => x.id !== t.id).map((x) => toldAt(c, x.id)));
  for (const d of of) {
    const id = occ(to.id, d), now = dayOf(c, id), late = group.filter((t) => t.id !== to.id && raw(c, occ(t.id, d)) && !isOff(c, occ(t.id, d))); if (c.s.forgotten.has(id) || c.s.newer(id) || (now && !late.length && !told.has(d))) continue;     // nothing that can still be seen was done to it
    gone.push(...late.map((t) => occ(t.id, d))); let rec: Record<string, unknown> = {}, src: Record<string, Stamp> = {}, some = false, lay: Record<string, unknown> = {};
    for (const x of group.flatMap((t) => acts(c, t, d, p)).sort((a, b) => (a.at < b.at ? -1 : 1))) {
      if (!('did' in x.set) && time(x.at) < others(x.t)) continue; some = true;
      // What lay there before the mark is there again, where the mark still stands and where it does not. Is the move before it taken back, so is its hour (#166).
      if (x.set.did && !rec.did) lay = { when: rec.when, moves: rec.moves }; const set = x.off ? { ...x.set, ...(rec.did ? lay : { when: rec.when, moves: rec.moves }) } : x.set;
      for (const [f, v] of Object.entries(set)) { rec[f] = f === 'effects' ? effectsOf(c, (v ?? []) as Effect[], x.t, to) : v; src[f] = x.at; }
    }
    if (rec.did === undefined && only) continue; if (!some) { if (now) gone.push(id); continue; }
    const shape = occurrence(to, d) as unknown as Record<string, unknown>; if (rec.did !== undefined) { rec.state = 'done'; src.state = src.did; if (canon(rec.when) !== canon(rec.did)) { rec.when = rec.did; src.when = src.did; } } if (!rec.when) { const { when: _, ...rest } = rec; rec = rest; } if (!rec.state) rec = { ...rec, state: 'planned' };
    const r: Record<string, unknown> = { ...shape, ...rec, id, thing: to.id }, there = (raw(c, id) ?? {}) as unknown as Record<string, unknown>; delete r.gone; if (now && [...MARK, 'effects'].every((f) => canon(there[f]) === canon(r[f]))) continue;
    // Two devices that do not see the same past would write to each other for ever. What this one has said once, and nobody has touched since, it does not say again, also where the other one took it off: then it rings.
    const seen = all.filter(([k]) => k.slice(k.indexOf('@') + 1) === d).flatMap(([, xs]) => xs), end = seen.filter((x) => x.say !== EVENED).map((x) => p.last(x.at)).sort().at(-1) ?? ''; if (seen.some((x) => x.say === EVENED && deviceOf(x.at) === c.s.device && x.at > end && x.ops.some((o) => o.id === id && o.f === 'state' && o.v === r.state) && x.ops.some((o) => o.id === id && o.f === 'when' && canon(o.v) === canon(r.when)))) continue;
    for (const f of new Set([...Object.keys(r), ...Object.keys(there)])) if (f !== 'id' && f !== 'gone') set.push({ id, f, v: r[f], src: src[f] ?? '0' }); if (c.s.isOff(id)) set.push({ id, f: 'gone', v: undefined, src: '0' }); src = {};
  }
  return { set, gone };
}
const pastOf = (c: Ctx, ts: Thing[]): Past => past(c, new Set(ts.map((t) => t.id)));
type Put = { id: Id; f: string; v: unknown; src: Stamp };
const effectsOf = (c: Ctx, es: Effect[], off: Thing, to: Thing): Effect[] => (off.id !== to.id && isDose(c.s, to) ? es.map((e) => { const i = off.does?.findIndex((d) => d.thing === e.thing) ?? -1; return i < 0 ? e : { ...e, thing: to.does?.[i]?.thing ?? e.thing }; }) : es);
function write(c: Ctx, m: { set: Put[]; gone: Id[] }): void { c.s.restateAll('vidura', m.set); if (m.gone.length) c.s.commit('vidura', m.gone.map((id) => ({ id, gone: true as const })), { say: EVENED }); }
type Next = Rec | { id: Id; gone: true };
const near = (c: Ctx, id: Id): Id[] => { const from = addDays(c.today, -60); return Array.from({ length: 90 }, (_, i) => occ(id, addDays(from, i))); };

/** Somebody took it back by a word or a button of their own, and that still stands. Then nothing here brings it back. */
const takenBack = (c: Ctx, id: Id): boolean => c.s.writes(id).some((at) => { const x = c.s.history.get(at); return !!x?.undoes && !c.s.undone(at) && x.ops.some((o) => o.id === id && o.f === 'gone' && !!o.v); });
/** One field, written so that it still belongs to the sentence that it came from: an Undo of that sentence finds all of it. */
function keep(c: Ctx, id: Id, f: 'rule' | 'made' | 'gone', v: unknown): void { if (canon((raw(c, id) as unknown as Record<string, unknown>)[f]) !== canon(v)) c.s.restate('vidura', id, f, v, f === 'gone' ? '0' : c.s.regs.get(id)?.[f]?.src ?? '0'); }
/** There are two again, each with its marks. */
function two(c: Ctx, q: Thing): void {
  const id = loserOf(q), t = rawThing(c, id); if (!t || c.s.forgotten.has(id) || !c.s.isOff(id)) return; keep(c, id, 'gone', undefined); if (t.serves && c.s.isOff(t.serves)) keep(c, t.serves, 'gone', undefined);
  for (const x of near(c, id)) { const at = c.s.wrote(x, 'gone'); if (at && raw(c, x) && c.s.isOff(x) && !c.s.forgotten.has(x) && c.s.history.get(at)?.say === EVENED) keep(c, x, 'gone', undefined); }
}
/** The days that were marked on more than one device, or where something was brought back, by what they are days of. */
function twice(c: Ctx): Map<Id, Set<Id>> {
  const who = new Map<Id, string>(), out = new Map<Id, Set<Id>>(), undos = new Map<number, Change>();
  const add = (id: Id): void => { const t = id.slice(0, id.indexOf('@')), s = out.get(t); if (s) s.add(id); else out.set(t, new Set([id])); };
  const all = [...c.s.history.fresh()].filter((x) => x.say !== EVENED); for (const x of all) if (x.undoes) undos.set(timeOf(x.at), x);
  for (const x of all) {
    // Brought back: an Undo of an Undo. It writes nothing where somebody changed the day meanwhile, so the days are those of all three.
    if (x.undoes) { const u = undos.get(timeOf(x.undoes)); if (u) for (const o of [...x.ops, ...u.ops, ...c.s.history.get(c.s.numberOf(u.undoes!))?.ops ?? []]) if (o.id.indexOf('@') > 0) add(o.id); }
    for (const o of x.ops) { if (o.id.indexOf('@') < 1) continue; const d = deviceOf(x.at), had = who.get(o.id); if (had === undefined) who.set(o.id, d); else if (had !== d) add(o.id); }
  }
  return out;
}
/** Who stands for this one now. One that stays may itself have given way to a third. */
function stays(c: Ctx, q: Thing, all: Map<Id, Thing>): Thing | undefined { let id = q.question!.of!; for (let i = 0; i < 9; i++) { if (!isOff(c, id)) return c.s.find(id); const next = all.get(id); if (!next) return undefined; id = next.question!.of!; } return undefined; }

/** It was stopped, or given another hour, before the other one was told, and that came here only now. The later word holds, so the other one stands again. Two clocks differ, so within an hour nobody can know which was later. */
function endedBefore(c: Ctx, to: Thing, t: Thing): boolean { const f = to.state === 'dropped' ? 'state' : to.rule && t.rule && !sameDays(to.rule, t.rule) ? 'rule' : undefined; const at = time(src(c, to.id, f!)); return !!f && at < time(c.s.wrote(noteOf(t.id), 'role')) && at < toldAt(c, t.id) + HOUR; }
/** Did this change mark a day of one that went, and does the mark stand on the one that stays? Then there is something to take back. */
export function heldByOther(c: Ctx, at: Stamp): boolean { const x = c.s.history.get(at), all = new Map(notes(c).map((q) => [loserOf(q), q.question!.of!])); return !!x && all.size > 0 && x.ops.some((o) => { const [t, d] = o.id.split('@'), to = d && all.get(t); return !!to && !!dayOf(c, occ(to, d)) && MARK.some((f) => src(c, occ(to, d), f) === at); }); }

/** A mark went over to the one that stands, and then the two were parted. Is the mark taken back, it goes there too, and what was done to that one itself is left (#100). While they are one, `marks` sees to it. */
function strays(c: Ctx, at: Stamp, x: Change): { set: Put[]; gone: Id[] }[] {
  const days = new Set(x.ops.filter((o) => MARK.includes(o.f) && o.v !== undefined && o.id.includes('@')).map((o) => o.id)); if (!days.size) return [];
  const joined = new Set(notes(c).filter((q) => q.question!.answer !== 'two').flatMap((q) => [loserOf(q), q.question!.of!])), out: { set: Put[]; gone: Id[] }[] = [];
  // Its own day too, where the other device put it back when it parted the two, and had not heard that the mark was taken back.
  const put = (id: Id): boolean => { const w = c.s.wrote(id, 'gone'); return !!w && !c.s.isOff(id) && c.s.history.get(w)?.say === EVENED; };
  for (const d of days) for (const t of c.s.things('rhythm')) {
    const id = occ(t.id, d.slice(d.indexOf('@') + 1)); if ((id === d && !put(id)) || joined.has(t.id) || !MARK.some((f) => src(c, id, f) === at) || !dayOf(c, id)) continue;
    const m = marks(c, t, [t], pastOf(c, [t])), set = m.set.filter((y) => y.id === id), gone = m.gone.filter((y) => y === id); if (set.length || gone.length) out.push({ set, gone });
  }
  return out;
}
/** Two that were one and were parted, because the sentence of one was taken back: the one that is left, and the one that went. Not where somebody said that they are two. */
function parted(c: Ctx): [Thing, Thing][] {
  const out: [Thing, Thing][] = [];
  for (const id of c.s.recs.keys()) {
    if (!id.startsWith(`${BOTH}:`) || !c.s.isOff(id) || c.s.forgotten.has(id)) continue; const q = rawThing(c, id); if (!q?.question?.of || q.question.answer === 'two' || (q.made ?? '') <= addDays(c.today, -45)) continue;
    const two = [loserOf(q), q.question.of].flatMap((x) => (c.s.forgotten.has(x) ? [] : rawThing(c, x) ?? [])), now = two.filter((t) => !c.s.isOff(t.id)), was = two.filter((t) => c.s.isOff(t.id));
    if (now.length === 1 && was.length === 1 && live(now[0]) && was[0].rule && sameDays(now[0].rule!, was[0].rule)) out.push([now[0], was[0]]);
  }
  return out;
}
/** Two became one here once, also when that note is gone since. */
function everJoined(c: Ctx): boolean { for (const id of c.s.recs.keys()) if (id.startsWith(`${BOTH}:`)) return true; return false; }
/** Such a mark that was taken back, here or on another device while this one, apart, parted the two (#100, row e). */
function strayed(c: Ctx): (() => void) | undefined {
  // Asked after every sentence. Where nothing was ever said twice, which is nearly everybody, no history is walked for it.
  if (!everJoined(c)) return undefined;
  const all = new Map<Stamp, Change>(), undone = new Set<Stamp>(); for (const x of c.s.history.fresh()) { all.set(x.at, x); if (x.undoes) undone.add(x.undoes); }
  for (const at of undone) { const x = all.get(at); if (!x || x.undoes || !c.s.undone(at)) continue; const [m] = strays(c, at, x); if (m) return () => { write(c, m); }; }
  return undefined;
}

/** What is to be done so that what was said twice stands once. Nothing, when all is well. Asked first, so that nothing is written, sent or drawn anew for it. */
export function saidOnBoth(c: Ctx): (() => void) | undefined {
  const put = (...next: Next[]) => () => { c.s.commit('vidura', next, { say: EVENED }); };
  const list = notes(c), all = new Map(list.filter((q) => q.question!.answer !== 'two').map((q) => [loserOf(q), q])), byStay = new Map<Id, Thing[]>();
  for (const [id, q] of all) {
    const t = rawThing(c, id); if (!t || c.s.forgotten.has(id)) return put({ id: q.id, gone: true });
    if (!c.s.isOff(id)) { const to = stays(c, q, all), now = c.s.find(id); if (to && now && to.id !== id && live(to) && live(now) && same(c, to, now)) return () => { one(c, to, now); }; return put({ id: q.id, gone: true }); }
    const to = stays(c, q, all);
    // The one that stayed was taken back, or somebody who had not heard of it changed the other one: both were said, so the other one stands again.
    if (!to || q.text !== faceOf(t) || endedBefore(c, to, t)) return () => {
      if (!takenBack(c, id)) {
        two(c, q); const now = c.s.find(id);
        // What was marked meanwhile on the one that stayed was this dose too, or it would ring again after it was taken. Where that one is gone, `parted` sees to it in the next step.
        if (to?.rule && now?.rule && sameDays(to.rule, now.rule)) write(c, { ...marks(c, now, [now, to], pastOf(c, [now, to]), 'done'), gone: [] });
      }
      put({ id: q.id, gone: true })();
    };
    // Something was marked on a device that had not heard of it, or taken back. After some weeks only a mark that is new here is looked at.
    if ((q.made ?? '') > addDays(c.today, -45) || c.s.touching(id).some((h) => h.thing === id && h.id === occ(id, h.slot ?? ''))) { const g = byStay.get(to.id); if (g) g.push(t); else byStay.set(to.id, [t]); }
  }
  // One that was taken back while the other device, apart, went on marking it: that was this dose too, so it goes on being played with the one that is left (#100, rows l and m).
  for (const [now, was] of parted(c)) { const g = byStay.get(now.id); if (!g) byStay.set(now.id, [was]); else if (g.every((t) => t.id !== was.id)) g.push(was); }
  const p = byStay.size ? past(c, new Set([...byStay].flatMap(([id, ts]) => [id, ...ts.map((t) => t.id)]))) : undefined;
  for (const [id, ts] of byStay) { const to = c.s.find(id)!, m = marks(c, to, [to, ...ts], p!); if (m.set.length || m.gone.length) return () => { write(c, m); }; }
  // One medicine that was told once, marked on two devices that had not heard of each other: the same rule, or the later write would win and an Undo take back only what its own device had seen.
  for (const [id, on] of twice(c)) { const t = byStay.has(id) || isOff(c, id) ? undefined : c.s.find(id); if (!t || !live(t) || !isDose(c.s, t)) continue; const m = marks(c, t, [t], pastOf(c, [t])), here = (x: Id) => on.has(x), set = m.set.filter((x) => here(x.id)), gone = m.gone.filter(here); if (set.length || gone.length) return () => { write(c, { set, gone }); }; }
  const no = new Set(list.filter((q) => q.question!.answer === 'two').map(loserOf)), by = new Map<string, Thing[]>();
  for (const t of c.s.things('rhythm')) if (live(t) && !(t.rule!.until && t.rule!.until < c.today)) { const k = `${t.rule!.freq} ${t.rule!.at ?? ''} ${fold(t.name.trim())}`, had = by.get(k); if (had) had.push(t); else by.set(k, [t]); }
  for (const ts of by.values()) if (ts.length > 1) { ts.sort((a, b) => (a.id < b.id ? -1 : 1)); for (const [i, a] of ts.entries()) for (const b of ts.slice(i + 1)) if (!no.has(b.id) && same(c, a, b)) return () => { one(c, a, b); }; }
  return strayed(c) ?? toldTwice(c);
}
function one(c: Ctx, a: Thing, b: Thing): void {
  // From its first day on, and it was written down when it was said first: today's dose, which only the earlier one has, still rings.
  const first = b.rule!.from < a.rule!.from ? b : a, made = [a.made, b.made].filter((x) => x !== undefined).sort()[0], line = b.serves !== a.serves && isDose(c.s, b) ? b.serves : undefined;
  const own = line && !c.s.things('rhythm').some((t) => t.id !== b.id && t.serves === line && t.state !== 'dropped') ? line : undefined;
  keep(c, a.id, 'rule', first.rule); if (made) keep(c, a.id, 'made', made);
  // Its marks are looked at in the next step, as every time after.
  const had = !!raw(c, noteOf(b.id));
  c.s.commit('vidura', [{ id: b.id, gone: true }, ...(own ? [{ id: own, gone: true as const }] : []),
    { id: noteOf(b.id), role: 'question', name: 'Said on two devices', by: 'vidura', via: 'worked', made: c.now, state: 'open', text: faceOf(b), question: { kind: BOTH, ways: [], of: a.id, expires: `${addDays(c.today, 14)}T04:00` } }], { say: EVENED });
  // The note is said with every join, also where it stands here already: the other device, apart, may have put it away when it parted the two. Without it nobody knows that the other one waits, and nothing rings (#100, row p).
  if (had) c.s.restateAll('vidura', [{ id: noteOf(b.id), f: 'gone', v: undefined, src: '0' }]);
}
/** Somebody took back a mark, or an Undo of one. Does the tablet stand now as they meant it? `not`: another mark still stands, or theirs was not brought back, and that has to be said. Undefined: it was no mark on a medicine. `of`: the day and the medicine, because a day that is open again may have no record. */
export function meant(c: Ctx, at: Stamp): { of: Id[]; not: boolean } | undefined {
  const x = c.s.history.get(at); let m = x, n = 0; for (const seen = new Set<Stamp>(); m?.undoes && !seen.has(m.at); m = c.s.history.get(c.s.numberOf(m.undoes))) { seen.add(m.at); n++; }
  const o = !x?.undoes || !m || m.undoes || m.ops.some((q) => q.f === 'state' && q.v !== 'done') ? undefined : m.ops.find((q) => q.id.includes('@') && ((q.f === 'did' && !!q.v) || (q.f === 'gone' && !q.v))); if (!x || !o) return undefined;
  const [id, d] = o.id.split('@') as [Id, Day], list = notes(c), all = new Map(list.filter((q) => q.question!.answer !== 'two').map((q) => [loserOf(q), q])), q = all.get(id), to = isOff(c, id) && q ? stays(c, q, all) : c.s.find(id); if (!to || !isDose(c.s, to)) return undefined;
  const done = dayOf(c, occ(to.id, d))?.state === 'done'; return { of: [occ(to.id, d), to.id], not: n % 2 ? done : !done || past(c, new Set([to.id, id, ...all.keys()])).idle(x) };
}
/** Until all is well. Whatever this did not think of ends after twenty steps and not never. */
export function bothSaid(c: Ctx): void { for (let i = 0; i < 20; i++) { const next = saidOnBoth(c); if (!next) return; next(); } }

/** "Right", or "They are two". */
export function answerBoth(c: Ctx, id: Id, key: string): { ok: boolean; change?: string } {
  const q = c.s.find(id); if (q?.question?.kind !== BOTH || q.state !== 'open' || (key !== 'one' && key !== 'two')) return { ok: false };
  if (key === 'two') {
    // What went over goes back: one of them was marked, and not both.
    const to = c.s.find(q.question.of!), t = rawThing(c, loserOf(q)); two(c, q); if (to && t) {
      const p = pastOf(c, [to, t]), m = marks(c, to, [to], p);
      // Also where it was marked before the link, and nobody here can see that change: the day was only ever written by this file.
      const ours = [...p.of].filter(([k, xs]) => k === occ(to.id, k.slice(to.id.length + 1)) && !!dayOf(c, k) && xs.some((x) => x.ops.some((o) => o.id === k && o.f === 'act')) && xs.every((x) => x.say === EVENED)).map(([k]) => k), all = new Set(ours);
      write(c, { set: m.set.filter((x) => !all.has(x.id)), gone: [...new Set([...m.gone, ...ours])] });
    }
  }
  const ch = c.s.commit(c.w.me, [{ ...q, state: 'done', closed: c.now, question: { ...q.question, answer: key } }]); return { ok: true, ...(key === 'two' ? { change: ch.at } : {}) };
}
/** What is forgotten with one that stayed: the other one, which has the same name, and the note about them. */
export function forgottenWith(c: Ctx, ids: Id[]): Id[] {
  const out = new Set<Id>(ids); for (let n = -1; n !== out.size;) { n = out.size; for (const q of notes(c)) if (out.has(q.question!.of!)) { const id = loserOf(q), line = rawThing(c, id)?.serves; for (const x of [q.id, id, ...(line && c.s.isOff(line) ? [line] : []), ...[id, q.question!.of!].flatMap((t) => near(c, t).filter((d) => raw(c, d)))]) out.add(x); } } return [...out].filter((x) => !ids.includes(x));
}
