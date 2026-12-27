// Somebody says what the bank has told already: "Paid 600 for dinner", after its mail or its statement. One payment is one entry. In a file of its own: it is fetched for somebody whose bank has told of payments, and not with the rules for a paper.
import { type Happening, type Id, type Rec, rescale } from '@vidura/core';
import { TAP } from './teach.ts';
import { UNSORTED } from './unsorted.ts';
import { addDays, Draft, gap, type Known, total } from './draft.ts';
import { fit, nameOf, onlySaid } from './match.ts';

/** `shop`: how the bank names it. `figure`: only when it differs from what was said. */
export interface Explained { records: Rec[]; joined?: Id; shop?: string; figure?: { said: number; bank: number; unit: string } }
/** The bank's figure, day, account and shop stay, and what it was for, and for whom, becomes theirs. `d`: the draft of the sentence, so that two payments said in one breath never take the same one. */
export function explain(said: Happening, k: Known, d: Draft = new Draft(k)): Explained {
  const unit = said.effects.find((e) => e.kind === 'moves')?.unit; if (!unit || said.state !== 'done') return { records: [said] };
  // The side that lies in an account of theirs: less there for a payment, more for money that came.
  const heldIn = (h: Happening) => h.effects.find((e) => e.kind === 'moves' && d.isHeld(e.thing) && (d.thing(e.thing)?.line?.kind !== 'loan' || !!d.thing(e.thing)?.ends?.length || e.n! < 0)), way = Math.sign(heldIn(said)?.n ?? 0); if (!way) return { records: [said] };
  const probe = (h: Happening): 'yes' | 'maybe' | 'no' => {
    const w = (h.from ?? []).find((s) => s.n && s.as !== 'said'), held = heldIn(h); if (!w || !held || Math.sign(held.n!) !== way || (h.from ?? []).some((s) => s.as === 'said' && !s.id.startsWith(TAP))) return 'no';
    return fit(d, { ...said, via: 'said' }, { day: h.when.day, n: held.n!, words: w.words ?? '', payee: nameOf(d, h), kind: 'spend' }, 'not theirs yet', unit, w.id, w.as);
  };
  const near = d.between(addDays(said.when.day, -1), addDays(said.when.day, 1)).filter((h) => h.id !== said.id && h.state === 'done' && h.act === 'do' && !h.with && !onlySaid(h)).sort((a, b) => gap(a.when.day, said.when.day) - gap(b.when.day, said.when.day) || Math.abs(total(a, unit) - total(said, unit)) - Math.abs(total(b, unit) - total(said, unit)) || a.id.localeCompare(b.id));
  // Two of the very same sum on one day: it is one of them, and a third would count what nobody paid. The one of that kind first, then one that nobody has sorted.
  const spends = (x: Happening) => x.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing)).map((e) => e.thing), kinds = spends(said), rank = (x: Happening) => (spends(x).some((t) => kinds.includes(t)) ? 0 : spends(x).includes(d.find(UNSORTED, unit) ?? '') ? 1 : 2);
  const sure = near.filter((h) => probe(h) === 'yes'), maybe = near.filter((h) => probe(h) === 'maybe'), h = sure.sort((a, b) => rank(a) - rank(b))[0] ?? (maybe.length === 1 ? maybe[0] : undefined); if (!h) return { records: [said] };
  const n = total(h, unit), side = (x: { kind: string; n?: number }) => x.kind === 'moves' && Math.sign(x.n!) === way, bank = h.effects.filter(side), theirs = rescale(said.effects, n, unit).filter((e) => !side(e));
  const vague = new Set([d.find(UNSORTED, unit), d.find('money-in', unit), d.find('outside', unit)]), told = theirs.some((e) => e.kind === 'moves' && !vague.has(e.thing));
  d.set({ ...h, ...(said.about && !h.about ? { about: said.about } : {}), effects: told ? [...bank, ...theirs] : [...h.effects, ...theirs.filter((e) => e.kind === 'serves')], from: [...(h.from ?? []), ...(said.from ?? []).map((s) => ({ ...s, n: total(said, unit) }))] });
  return { records: d.records(), joined: h.id, shop: nameOf(d, h), ...(total(said, unit) === n ? {} : { figure: { said: total(said, unit), bank: n, unit } }) };
}
