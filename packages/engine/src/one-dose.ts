// A dose that is no occurrence of a rule was told on two devices: on the day a medicine is begun its hour of today is no part of the rule, and one for when it is needed has none.
// Each device wrote a record of its own, so one tablet stood there twice. One of them stands, on every device the same, and the other is taken off. Two of one device are two, as before.
// Whoever sees two that were one is warned for nothing, but whoever sees one that were two might take a third. So in any doubt there are two.
import { type Change, type Day, deviceOf, EVENED, fold, type Happening, type Id, isThing, occ, type Rec, type Stamp, type Thing, type Wall, type When } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** `on`: the devices that told it. `now`: its hour is the minute it was told in, and nobody named one. `one`: this medicine has a single hour a day. `is`: it stands. `back`: it was there, and its sentence or its tick was taken back. `off`: it is this file that took it off. `by`: this Undo took its own word back, or this change took it away by hand, and that had not been heard of where this file put the dose up again: that came later and won. */
interface Dose { id: Id; on: string[]; day: Day; start?: Wall; now: boolean; name: string; about?: Id; n: number; left: boolean; one: boolean; slot: boolean; is: boolean; back: boolean; off: boolean; by?: Stamp }
const LEFT = ', left out', raw = (c: Ctx, id: Id): Rec | undefined => (c.s.forgotten.has(id) || c.s.newer(id) ? undefined : c.s.asWritten(id));

/** Every dose of the last thirty days that was told and is no occurrence of a rule, with the ticks of the same days and medicines. Nothing where only one device has told any. */
function told(c: Ctx): Dose[] {
  const lines = new Set([...c.s.things('line')].filter((t) => t.line?.unit === 'dose').map((t) => fold(t.name.trim()))); if (!lines.size) return [];
  const undos = new Map<Stamp, Stamp[]>(), byHand = new Map<Id, Stamp>(), made = new Map<Id, Stamp>(), ticks = new Map<Id, { at: Stamp; start?: Wall }[]>(), who = new Set<string>();
  for (const x of c.s.history.fresh()) {
    if (x.undoes) undos.set(x.undoes, [...undos.get(x.undoes) ?? [], x.at]); if (x.undoes || x.say === EVENED) continue;
    for (const o of x.ops) {
      if (o.id.includes('@')) { if (o.f === 'did' && o.v) { const { start } = o.v as When, t = { at: x.at, ...(start ? { start } : {}) }, had = ticks.get(o.id); if (had) had.push(t); else ticks.set(o.id, [t]); who.add(deviceOf(x.at)); } }
      else if (o.f === 'gone' && o.v && (!o.src || o.src === x.at)) byHand.set(o.id, x.at); else if (o.f === 'act' && o.v === 'do') { made.set(o.id, x.at); who.add(deviceOf(x.at)); }
    }
  }
  if (who.size < 2) return []; const out: Dose[] = [], rules = [...c.s.things('rhythm')].filter((t) => t.state !== 'dropped' && !!t.rule?.at), nameOf = (t: Thing): string => fold(((t.serves ? c.s.asWritten(t.serves) as Thing | undefined : undefined)?.name ?? t.name).trim());
  const hours = new Map<string, Thing[]>(); for (const t of rules) { const k = nameOf(t), had = hours.get(k); if (had) had.push(t); else hours.set(k, [t]); }
  for (const [id, at] of made) {
    const h = raw(c, id); if (!h || isThing(h) || h.act !== 'do' || h.thing || h.via !== 'said' || h.state !== 'done') continue; const e = h.effects.find((x) => x.unit === 'dose'); if (!e && (h.effects.length || !h.text)) continue;
    const left = !e && !!h.text?.endsWith(LEFT), line = e && c.s.asWritten(e.thing) as Thing | undefined, name = fold((line?.name ?? (left ? h.text!.slice(0, -LEFT.length) : h.text ?? '')).trim()); if (!lines.has(name)) continue;
    // Taken off by this file, and not because the sentence got another answer: that is written with the sentence (`agree`).
    // `free`: it was taken off once more for an Undo or a deletion, and that one was taken back since.
    const gone = c.s.isOff(id), by = c.s.history.get(c.s.wrote(id, 'gone') ?? ''), ours = by?.say === EVENED && !by.from, off = gone && ours, hand = byHand.get(id), undo = !ours || gone ? undefined : c.s.undone(at) ? undos.get(at)?.find((u) => !c.s.undone(u)) : hand && !c.s.undone(hand) ? hand : undefined, src = gone ? by?.ops.find((o) => o.id === id && o.f === 'gone')?.src : undefined, free = !!src && src !== by!.at && c.s.undone(src), all = (hours.get(name) ?? []).filter((t) => (t.rule!.until ?? '9') >= h.when.day);
    out.push({ id, on: [deviceOf(at)], day: h.when.day, ...(h.when.start ? { start: h.when.start } : {}), now: !!h.when.start && !!h.from?.some((f) => { const said = c.s.get(f.id); return !!said && !isThing(said) && said.when.start?.slice(0, 16) === h.when.start; }), name, ...(h.about && h.about !== c.w.me ? { about: h.about } : {}), n: e?.n ?? 1, left, one: new Set(all.map((t) => t.rule!.at)).size === 1, slot: false, is: !gone, back: c.s.undone(at) || (gone && by?.say === EVENED && !!by.from), off: (off || free) && !c.s.undone(at), ...(undo ? { by: undo } : {}) });
  }
  // The ticks, by day and medicine and not by record: where two devices had written down the medicine itself, a tick goes over from one record to the other.
  const days = new Map<string, { of: Id; at: Stamp; start?: Wall }[]>(); for (const [id, xs] of ticks) { const [of, day] = id.split('@') as [Id, Day], t = c.s.forgotten.has(of) ? undefined : c.s.asWritten(of); if (!t || !isThing(t)) continue; const k = `${day} ${nameOf(t)}`; days.set(k, [...days.get(k) ?? [], ...xs.map((x) => ({ of, ...x }))]); }
  for (const k of new Set(out.map((d) => `${d.day} ${d.name}`))) for (const start of new Set((days.get(k) ?? []).map((x) => x.start))) {
    // Ticked on both, it is one dose of both.
    const day = k.slice(0, 10), name = k.slice(11), of = days.get(k)!.filter((x) => x.start === start), held = of.filter((x) => !c.s.undone(x.at)), there = (hours.get(name) ?? []).map((t) => raw(c, occ(t.id, day)) as Happening | undefined).find((h) => h?.state === 'done' && h.when.start === start && !c.s.isOff(h.id)), t = c.s.asWritten(of[0].of) as Thing;
    out.push({ id: there?.id ?? occ(of[0].of, day), on: [...new Set((held.length ? held : of).map((x) => deviceOf(x.at)))], day, ...(start ? { start } : {}), now: false, name, ...(t.about && t.about !== c.w.me ? { about: t.about } : {}), n: there?.effects.find((e) => e.unit === 'dose')?.n ?? 1, left: false, one: true, slot: true, is: !!there, back: !there && !held.length, off: false });
  }
  return out.sort((a, b) => +b.slot - +a.slot || +!!b.start - +!!a.start || (a.id < b.id ? -1 : 1));
}
/** Is this the same tablet, told on another device? The same minute, or no hour at all on the later one's side: whoever tells of one more on a day that has one already gets the minute it was told (`Filing.log`), so
 *  one without an hour had heard of no other, and one of that very minute may have. Of a medicine with several hours a day nobody can know which of them was meant. */
const same = (w: Dose, l: Dose): boolean => w.id !== l.id && !l.slot && !l.on.some((d) => w.on.includes(d)) && w.name === l.name && w.day === l.day && w.n === l.n && w.left === l.left && (!w.about || !l.about || w.about === l.about) && (w.start === l.start ? !!w.start || l.one : !l.start && l.one && !w.now);

/** What is taken off, and what stands again because the other one was taken back. Nothing, when all is well. Each that stands counts for one of every other device, so two that were told on one are never fewer. */
export function toldTwice(c: Ctx): (() => void) | undefined {
  const all = told(c), stands: Dose[] = [], counted = new Map<Dose, string[]>(), gone: Id[] = [], again: Id[] = [], back = all.filter((l) => l.is && l.by);
  for (const l of all) {
    if (l.back || l.by || !(l.is || l.off)) continue; const w = stands.find((x) => same(x, l) && !l.on.some((d) => counted.get(x)?.includes(d)));
    if (w) { counted.set(w, [...counted.get(w) ?? [], ...l.on]); if (l.is) gone.push(l.id); continue; }
    // It stands again where its tablet was told on the other device too, and only that one was taken back. Whoever had not heard that it was taken off and gave it another hour has it back by the store itself. Where the one that stood was moved or taken away by hand, that was this tablet.
    // And when the one that it was taken for turns out to be another tablet of its own device: then it was no other telling of this one.
    const taken = (x: Dose) => (x.is || x.off) && l.on.some((d) => counted.get(x)?.includes(d) || stands.some((y) => y.on.includes(d) && same(y, x)));
    if (l.off) { if (!all.some((x) => (x.back || taken(x)) && (same(x, l) || same(l, x)))) continue; again.push(l.id); }
    stands.push(l);
  }
  if (!gone.length && !again.length && !back.length) return undefined;
  // One that was deleted by hand is written as what it is: an older version would take it for one of this file's own, put it up again, and the two would go on for ever.
  return () => { if (gone.length) c.s.commit('vidura', gone.map((id) => ({ id, gone: true as const })), { say: EVENED }); for (const l of back) c.s.restate('vidura', l.id, 'gone', true, l.by!, undefined, l.back); for (const id of again) c.s.restate('vidura', id, 'gone', undefined, '0'); };
}
/** The same dose of the other device, where this Undo took back only its own. The person is told that it still stands. */
export function stillTold(c: Ctx, at: Stamp): Id[] {
  const x = c.s.history.get(at), m = x?.undoes ? c.s.history.get(c.s.numberOf(x.undoes)) : undefined; if (!m || m.undoes) return []; const of = new Set(m.ops.filter((o: Change['ops'][number]) => o.f === 'act' && o.v === 'do').map((o) => o.id)); if (!of.size) return [];
  const all = told(c), mine = all.filter((d) => of.has(d.id)); return all.filter((w) => w.is && !of.has(w.id) && mine.some((l) => same(w, l) || same(l, w))).map((w) => w.id);
}
/** What goes with a dose that is forgotten: the other record of it, which was taken off and says the same. */
export function toldBeside(c: Ctx, id: Id): Id[] { const all = told(c), d = all.find((x) => x.id === id); return d ? all.filter((l) => l.off && (same(d, l) || same(l, d))).map((l) => l.id) : []; }
