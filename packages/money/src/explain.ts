// Somebody says what the bank has told already: "Paid 600 for dinner", after its mail or its statement. One payment is one entry. In a file of its own: it is fetched for somebody whose bank has told of payments, and not with the rules for a paper.
import { type Day, type Happening, type Id, type Rec, rescale } from '@vidura/core';
import { TAP } from './teach.ts';
import { tag } from './text.ts';
import { UNSORTED } from './unsorted.ts';
import { addDays, Draft, gap, type Known, total } from './draft.ts';
import { type Fit, fit, kindFrom, nameOf, onlySaid, ownSide } from './match.ts';

/** `shop`: how the bank names it. `figure`: only when it differs from what was said. */
export interface Explained { records: Rec[]; joined?: Id; shop?: string; figure?: { said: number; bank: number; unit: string } }
type Leg = { kind: string; n?: number };
/** A sentence that an Undo took back says nothing any more, also where its name still stands beside a payment because the bank told of it since. */
const takenBack = (d: Draft, sentence: Id): boolean => { const all = d.k.s.causedBy(sentence).filter((c) => !c.undoes); return all.length > 0 && all.every((c) => d.k.s.undone(c.at)); };
/** Which of the payments that the bank told of is this one, and no one has said of yet? `days`: near which days. `may`: those that it can be at all. */
function found(d: Draft, said: Happening, unit: string, days: Day[], may: (h: Happening, way: number) => boolean = () => true): { h: Happening; way: number } | undefined {
  // The side that lies in an account of theirs: less there for a payment, more for money that came.
  const heldIn = (h: Happening) => h.effects.find((e) => e.kind === 'moves' && e.unit === unit && ownSide(d, e.thing, unit) && (d.thing(e.thing)?.line?.kind !== 'loan' || !!d.thing(e.thing)?.ends?.length || e.n! < 0)), way = Math.sign(heldIn(said)?.n ?? 0); if (!way) return undefined;
  const probe = (h: Happening): Fit => {
    const w = (h.from ?? []).find((s) => s.n && s.as !== 'said'), held = heldIn(h); if (!w || !held || Math.sign(held.n!) !== way || paysFor(d, h) || (h.from ?? []).some((s) => s.as === 'said' && !s.id.startsWith(TAP) && !takenBack(d, s.id))) return 'no';
    return fit(d, { ...said, via: 'said' }, { day: h.when.day, n: held.n!, words: w.words ?? '', payee: nameOf(d, h), kind: kindFrom(d, h, held.n!, unit) }, 'not theirs yet', unit, w.id, w.as);
  };
  const off = (h: Happening) => Math.min(...days.map((x) => gap(h.when.day, x))), all = new Map(days.flatMap((x) => d.between(addDays(x, -1), addDays(x, 1))).map((h) => [h.id, h]));
  const near = [...all.values()].filter((h) => h.id !== said.id && h.state === 'done' && h.act === 'do' && !h.with && !onlySaid(h) && may(h, way)).sort((a, b) => off(a) - off(b) || Math.abs(total(a, unit) - total(said, unit)) - Math.abs(total(b, unit) - total(said, unit)) || a.id.localeCompare(b.id));
  // Two of the very same sum on one day: it is one of them, and a third would count what nobody paid. The one of that kind first, then one that nobody has sorted.
  const spends = (x: Happening) => x.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing)).map((e) => e.thing), kinds = spends(said), rank = (x: Happening) => (spends(x).some((t) => kinds.includes(t)) ? 0 : spends(x).includes(d.find(UNSORTED, unit) ?? '') ? 1 : 2);
  const sure = near.filter((h) => probe(h) === 'yes'), maybe = near.filter((h) => probe(h) === 'maybe'), h = sure.sort((a, b) => rank(a) - rank(b))[0] ?? (maybe.length === 1 ? maybe[0] : undefined); return h && { h, way };
}
/** The bank's figure, day, account and shop stay, and what it was for, and for whom, becomes theirs. `d`: the draft of the sentence, so that two payments said in one breath never take the same one. `back`: they said that it was paid back. Where the bank's word has ended that debt already, it was for that. */
export function explain(said: Happening, k: Known, d: Draft = new Draft(k), back = false): Explained {
  const unit = said.effects.find((e) => e.kind === 'moves')?.unit; if (!unit || said.state !== 'done') return { records: [said] };
  const is = found(d, said, unit, [said.when.day]); if (!is) return { records: [said] }; const { h, way } = is;
  const n = total(h, unit), side = (x: Leg) => x.kind === 'moves' && Math.sign(x.n!) === way, bank = h.effects.filter(side), theirs = rescale(said.effects, n, unit).filter((e) => !side(e));
  const vague = new Set([d.find(UNSORTED, unit), d.find('money-in', unit), d.find('outside', unit)]), told = !(back && h.effects.some((e) => e.kind === 'uses' && d.thing(e.thing)?.about)) && theirs.some((e) => e.kind === 'moves' && !vague.has(e.thing));
  d.set({ ...h, ...(said.about && !h.about ? { about: said.about } : {}), effects: told ? [...bank, ...theirs] : [...h.effects, ...theirs.filter((e) => e.kind === 'serves')], from: [...(h.from ?? []), ...(said.from ?? []).map((s) => ({ ...s, n: total(said, unit) }))] });
  return { records: d.records(), joined: h.id, shop: nameOf(d, h), ...(total(said, unit) === n ? {} : { figure: { said: total(said, unit), bank: n, unit } }) };
}
/** Is this the payment of a bill that is done? Then it is that one's, and nothing else is taken for it. An effect that `uses` the turn says so. */
const paysFor = (d: Draft, h: Happening): boolean => h.effects.some((e) => { const t = e.kind === 'uses' ? d.get(e.thing) : undefined; return !!t && 'act' in t && t.state === 'done' && t.id !== h.id && !t.effects.length; });
/**
 * Something planned has been ticked, or said to be paid, and the bank told of that payment before, under a name that the plan does not know: the landlord's, and not "Rent". It is one payment. The money stays on the record that the bank's word had made, where
 * the next paper looks for it too: that takes on what the bill is for, and the turn is done and moves nothing by itself. So an Undo has nothing to part, whatever the bank told since. Only one that nobody has sorted or given a name. Nobody said a sum with a tick,
 * so there it has to be the very sum. `h` is the turn as it is now, in `d` or beside it.
 */
export function closes(h: Happening, k: Known, d: Draft = new Draft(k)): { records: Rec[]; told?: { n: number; unit: string } } {
  const unit = h.effects.find((e) => e.kind === 'moves')?.unit, from = h.from ?? [], none = { records: [] }; if (!unit || h.state !== 'done' || h.with || from.some((s) => s.at !== undefined && s.as !== 'said')) return none;
  const words = from.filter((s) => s.as === 'said' && s.n), to = (x: Happening, way: number) => x.effects.filter((e) => e.kind === 'moves' && Math.sign(e.n!) === -way).map((e) => e.thing), loose = ([UNSORTED, 'money-in', 'outside'] as const).map((x) => d.find(x, unit)), away = d.find('put-away', unit);
  const named = (x: Happening) => { const by = k.s.regs.get(x.id); return by?.text?.src !== by?.act?.src; };
  const is = found(d, { ...h, from: from.filter((s) => s.as === 'said') }, unit, [...new Set([h.when.day, ...(words.length ? [] : [k.today])])], (x, way) => { const mine = to(h, way); return !x.thing && !named(x) && to(x, way).every((t) => loose.includes(t) || mine.includes(t) || (t === away && mine.some((m) => d.thing(m)?.line?.kind === 'fund'))); }); if (!is || (!words.length && total(is.h, unit) !== total(h, unit))) return none;
  const n = total(is.h, unit), side = (e: Leg) => e.kind === 'moves' && Math.sign(e.n!) === is.way, { from: _, ...bare } = h, rest = from.filter((s) => !words.includes(s));
  d.set({ ...is.h, ...(h.about && !is.h.about ? { about: h.about } : {}), effects: [...is.h.effects.filter(side), ...rescale(h.effects, n, unit).filter((e) => !side(e)), { thing: h.id, kind: 'uses' as const }], ...(words.length ? { from: [...is.h.from ?? [], ...words] } : {}) });
  d.set({ ...bare, effects: [], ...(rest.length ? { from: rest } : {}) }); return { records: d.records(), told: { n, unit } };
}
/** The tick is taken off a bill, and the bank told of its payment. That was paid all the same, so it is a payment by itself again, and the bill is to be paid as it was. */
export function parted(k: Known, turn: Happening): Happening[] {
  const pays = k.s.touching(turn.id).find((x) => x.id !== turn.id && x.effects.some((e) => e.kind === 'uses' && e.thing === turn.id)), task = k.s.find(turn.thing)?.role === 'task';
  if (pays) { const legs = pays.effects.filter((e) => e.kind !== 'uses'), from = pays.from?.filter((s) => s.as !== 'said' || !s.n); return [turn.effects.length || task ? turn : { ...turn, effects: legs }, { ...pays, effects: legs, ...(from ? { from } : {}) }]; }
  // The bank told of it after the tick, or its word had closed the bill: then it stands on the bill itself.
  const was = k.s.get(turn.id) as Happening | undefined, told = was?.from?.filter((s) => s.at !== undefined && s.as !== 'said' && s.as !== 'note') ?? []; if (!was || was.state !== 'done' || !told.length || !was.effects.some((e) => e.kind === 'moves')) return [turn];
  const { from, ...bare } = turn, rest = from?.filter((s) => !told.includes(s)) ?? [];
  return [{ ...bare, ...(rest.length ? { from: rest } : {}) }, { id: k.s.next(`pay:${tag(`${turn.id}|${told[0].id}|${told[0].at}`)}`), act: 'do', state: 'done', by: k.me, via: 'read', from: told, text: nameOf(new Draft(k), was), when: { day: was.when.day }, effects: was.effects }];
}
