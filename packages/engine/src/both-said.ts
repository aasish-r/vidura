// What was said to two devices that had not met: one medicine, one salary, one rent, and not two (#98, proposal 046). Each device was right by itself, so only
// whoever sees both can tell. The one with the lower id stays, on every device, so two of them that do it at once never take off both. The marks of the other go over to it.
// It is said once, in the bell, with a way back. In any doubt there are two again, as before: a tablet that rings twice is better than one that is silent.
import { addDays, canon, type Change, type Day, days, deviceOf, doseName, type Effect, EVENED, fold, type Happening, type Id, isDose, isThing, occ, occurrence, type Rec, type Rule, type Stamp, type Thing, timeOf } from '@vidura/core';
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
/** The day of one that stays, where nothing of it is off. */
const dayOf = (c: Ctx, id: Id): Happening | undefined => (c.s.forgotten.has(id) || c.s.isOff(id) ? undefined : c.s.get(id) as Happening | undefined);
const HOUR = 3_600_000_000, MARK = ['state', 'when', 'moves', 'did'];
/** All that was written, in one walk. Only what can still be undone: what is older is read by nobody, and a day that needs it is left as it stands. */
interface Past { of: Map<Id, Change[]>; here: ReadonlySet<Stamp>; back: (at: Stamp) => boolean }
function past(c: Ctx, ids: Set<Id>): Past {
  const of: Past['of'] = new Map(), here = new Set<Stamp>(), by = new Map<Stamp, Stamp[]>();
  for (const x of c.s.history.fresh()) {
    here.add(x.at);
    if (x.undoes) by.set(x.undoes, [...by.get(x.undoes) ?? [], x.at]);
    for (const o of x.ops) { const k = o.id.indexOf('@'); if (k > 0 && ids.has(o.id.slice(0, k))) { const had = of.get(o.id); if (!had) of.set(o.id, [x]); else if (had.at(-1) !== x) had.push(x); } }
  }
  const back = (at: Stamp): boolean => (by.get(at) ?? []).some((u) => !back(u)); return { of, here, back };     // taken back, and that was not taken back itself
}
type Act = { at: Stamp; t: Thing; set: Record<string, unknown> };
/** What people did to this day of one of them, without what was taken back. `lost`: some of it is too old, or was done before the devices were linked. Then the record itself is all there is. */
function acts(c: Ctx, t: Thing, d: Day, { of, here, back }: Past, known: ReadonlySet<Stamp>): { acts: Act[]; lost?: true } {
  const id = occ(t.id, d), r = raw(c, id) as unknown as Record<string, unknown> | undefined; if (!r || c.s.newer(id)) return { acts: [] };
  // Linking gives what a device did before new names, so an Undo of that names something that nobody finds. Then it is a deed like any other: it says how the day should be.
  const mine = (of.get(id) ?? []).filter((x) => x.say !== EVENED && !(x.undoes && here.has(x.undoes))).sort((a, b) => (a.at < b.at ? -1 : 1)), regs = c.s.regs.get(id) ?? {}, last = MARK.map((f) => regs[f]?.src ?? '0').sort().at(-1)!;
  if (mine.some((x) => x.ops.some((o) => o.id === id && o.f === 'state' && o.v === undefined)) || MARK.some((f) => regs[f] && regs[f].src !== '0' && !known.has(regs[f].src))) {
    // Somebody took it back after the link: whatever it was, there is nothing of it.
    const off = isOff(c, id) ? c.s.history.get(c.s.wrote(id, 'gone') ?? '') : undefined; if (off && off.by !== 'vidura' && off.say !== EVENED) return { acts: [] };
    return { acts: isOff(c, id) ? [] : [{ at: last, t, set: r }], lost: true };
  }
  let out: Act[] = []; const every: Record<string, unknown> = {};
  for (const x of mine) {
    const ops = x.ops.filter((o) => o.id === id && (!o.src || o.src === x.at || !!x.undoes)), set = Object.fromEntries(ops.filter((o) => o.f !== 'gone').map((o) => [o.f, o.v])), was = { ...every }, gone = ops.find((o) => o.f === 'gone'); Object.assign(every, set); if (back(x.at)) continue;
    // Taken back before the devices were linked: of that, the others hear only that it is gone. Marked once more after it, only what differs was written, and the rest is what lay there.
    if (gone?.v) { out = x.undoes ? out.filter((y) => timeOf(y.at) !== timeOf(x.undoes!)) : []; continue; }
    out.push({ at: x.at, t, set: gone ? { ...was, ...set } : set });
  }
  return { acts: out };
}
/** The days of the one that stays, as if everything had been done to it alone: all that was done to any of these and not taken back, played again in the order in which it was done.
 *  What was taken stays taken until somebody who saw that says otherwise (`did`), whatever another device planned meanwhile. A day that was left out or moved before another one of them was told rings.
 *  Nothing is patched, so an Undo, one that is taken back, and a mark that comes late are the same question, asked again. Returns what differs from what is written. */
function marks(c: Ctx, to: Thing, group: Thing[], p: Past, only?: 'done'): { set: Put[]; gone: Id[] } {
  const set: Put[] = [], gone: Id[] = [], ids = new Set(group.map((t) => t.id)), all = [...p.of].filter(([k]) => ids.has(k.slice(0, k.indexOf('@')))), known = new Set([...p.of.values()].flatMap((xs) => xs.map((x) => x.at))), of = new Set(all.map(([k]) => k.slice(k.indexOf('@') + 1)));
  for (const t of group) for (const h of c.s.touching(t.id)) if (h.thing === t.id && h.slot && h.id === occ(t.id, h.slot)) of.add(h.slot);
  // One that is only planned, of something that is gone, is found by nobody else.
  for (const t of group) for (const x of near(c, t.id)) if (raw(c, x) && !isOff(c, x)) of.add(x.slice(t.id.length + 1));
  const others = (t: Thing) => Math.max(0, ...group.filter((x) => x.id !== t.id).map((x) => toldAt(c, x.id)));
  for (const d of of) {
    const id = occ(to.id, d), now = dayOf(c, id), late = group.filter((t) => t.id !== to.id && raw(c, occ(t.id, d)) && !isOff(c, occ(t.id, d))); if (c.s.forgotten.has(id) || c.s.newer(id)) continue;
    const each = group.map((t) => acts(c, t, d, p, known)); if (each.some((x) => x.lost) && now && !late.length) continue;       // too long ago to be looked at again
    gone.push(...late.map((t) => occ(t.id, d))); let rec: Record<string, unknown> = {}, src: Record<string, Stamp> = {}, some = false;
    for (const x of each.flatMap((y) => y.acts).sort((a, b) => (a.at < b.at ? -1 : 1))) {
      if (!('did' in x.set) && time(x.at) < others(x.t)) continue; some = true;
      for (const [f, v] of Object.entries(x.set)) { rec[f] = f === 'effects' ? effectsOf(c, (v ?? []) as Effect[], x.t, to) : v; src[f] = x.at; }
    }
    if (rec.did === undefined && only) continue; if (!some) { if (now) gone.push(id); continue; }
    const shape = occurrence(to, d) as unknown as Record<string, unknown>; if (rec.did !== undefined) { rec.state = 'done'; src.state = src.did; } if (!rec.when) { const { when: _, ...rest } = rec; rec = rest; } if (!rec.state) rec = { ...rec, state: 'planned' };
    const r: Record<string, unknown> = { ...shape, ...rec, id, thing: to.id }, there = (raw(c, id) ?? {}) as unknown as Record<string, unknown>; delete r.gone; if (now && [...MARK, 'effects'].every((f) => canon(there[f]) === canon(r[f]))) continue;
    // Two devices that do not see the same past would write to each other for ever. What this one has said once, and nobody has touched since, it does not say again.
    const seen = all.filter(([k]) => k.slice(k.indexOf('@') + 1) === d).flatMap(([, xs]) => xs), end = seen.filter((x) => x.say !== EVENED).map((x) => x.at).sort().at(-1) ?? ''; if (now && seen.some((x) => x.say === EVENED && deviceOf(x.at) === c.s.device && x.at > end && x.ops.some((o) => o.id === id && o.f === 'state' && o.v === r.state) && x.ops.some((o) => o.id === id && o.f === 'when' && canon(o.v) === canon(r.when)))) continue;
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
/** Who stands for this one now. One that stays may itself have given way to a third. */
function stays(c: Ctx, q: Thing, all: Map<Id, Thing>): Thing | undefined { let id = q.question!.of!; for (let i = 0; i < 9; i++) { if (!isOff(c, id)) return c.s.find(id); const next = all.get(id); if (!next) return undefined; id = next.question!.of!; } return undefined; }

/** It was stopped, or given another hour, before the other one was told, and that came here only now. The later word holds, so the other one stands again. Two clocks differ, so within an hour nobody can know which was later. */
function endedBefore(c: Ctx, to: Thing, t: Thing): boolean { const f = to.state === 'dropped' ? 'state' : to.rule && t.rule && !sameDays(to.rule, t.rule) ? 'rule' : undefined; const at = time(src(c, to.id, f!)); return !!f && at < time(c.s.wrote(noteOf(t.id), 'role')) && at < toldAt(c, t.id) + HOUR; }
/** Did this change mark a day of one that went, and does the mark stand on the one that stays? Then there is something to take back. */
export function heldByOther(c: Ctx, at: Stamp): boolean { const x = c.s.history.get(at), all = new Map(notes(c).map((q) => [loserOf(q), q.question!.of!])); return !!x && all.size > 0 && x.ops.some((o) => { const [t, d] = o.id.split('@'), to = d && all.get(t); return !!to && !!dayOf(c, occ(to, d)) && MARK.some((f) => src(c, occ(to, d), f) === at); }); }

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
        two(c, q); const was = to ?? rawThing(c, q.question!.of!), now = c.s.find(id);
        // What was marked meanwhile on the one that stayed was this dose too, or it would ring again after it was taken.
        if (was?.rule && now?.rule && sameDays(was.rule, now.rule)) { const m = marks(c, now, [now, was], pastOf(c, [now, was]), to ? 'done' : undefined); write(c, to ? { ...m, gone: [] } : m); }
      }
      put({ id: q.id, gone: true })();
    };
    // Something was marked on a device that had not heard of it, or taken back. After some weeks only a mark that is new here is looked at.
    if ((q.made ?? '') > addDays(c.today, -45) || c.s.touching(id).some((h) => h.thing === id && h.id === occ(id, h.slot ?? ''))) { const g = byStay.get(to.id); if (g) g.push(t); else byStay.set(to.id, [t]); }
  }
  const p = byStay.size ? past(c, new Set([...byStay].flatMap(([id, ts]) => [id, ...ts.map((t) => t.id)]))) : undefined;
  for (const [id, ts] of byStay) { const to = c.s.find(id)!, m = marks(c, to, [to, ...ts], p!); if (m.set.length || m.gone.length) return () => { write(c, m); }; }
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
  // Its marks are looked at in the next step, as every time after.
  c.s.commit('vidura', [{ id: b.id, gone: true }, ...(own ? [{ id: own, gone: true as const }] : []),
    { id: noteOf(b.id), role: 'question', name: 'Said on two devices', by: 'vidura', via: 'worked', made: c.now, state: 'open', text: faceOf(b), question: { kind: BOTH, ways: [], of: a.id, expires: `${addDays(c.today, 14)}T04:00` } }], { say: EVENED });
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
