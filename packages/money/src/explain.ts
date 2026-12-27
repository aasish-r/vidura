// A payment that is said, and that a paper or a mail of the bank has told before. In a file of its own: it is fetched when somebody has both, and not with the rules for a paper.
import { type Happening, type Id, type Rec, addDays, rescale } from '@vidura/core';
import { TAP } from './teach.ts';
import { Draft, type Known, total } from './draft.ts';
import { fit, nameOf, onlySaid } from './match.ts';
import { UNSORTED } from './unsorted.ts';

/** She says something the bank has already told: "Paid 600 for dinner." The bank's figure stays, and what it was for becomes hers. Returns what to write in place of the new entry. `d`: a change that is being made, which it then joins. */
export function explain(said: Happening, k: Known, d = new Draft(k)): { records: Rec[]; joined?: Id; figure?: { said: number; bank: number; unit: string } } {
  const unit = said.effects.find((e) => e.kind === 'moves')?.unit; if (!unit || said.state !== 'done') return { records: [said] };
  const probe = (h: Happening): 'yes' | 'maybe' | 'no' => {
    const w = (h.from ?? []).find((s) => s.n && s.as !== 'said'), from = h.effects.find((e) => e.kind === 'moves' && e.n! < 0 && d.isHeld(e.thing)); if (!w || !from || (h.from ?? []).some((s) => s.as === 'said' && !s.id.startsWith(TAP))) return 'no';
    return fit(d, { ...said, via: 'said' }, { day: h.when.day, n: from.n!, words: w.words ?? '', payee: nameOf(d, h), kind: 'spend' }, 'not hers yet', unit, w.id, w.as);
  };
  const near = d.between(addDays(said.when.day, -1), addDays(said.when.day, 1)).filter((h) => h.id !== said.id && h.state === 'done' && h.act === 'do' && !onlySaid(h)), sure = near.filter((h) => probe(h) === 'yes'), maybe = near.filter((h) => probe(h) === 'maybe');
  // Two of the very same sum on one day: it is one of them, and a third would count what nobody paid. The one of that kind first, then one that nobody has sorted.
  const spends = (x: Happening) => x.effects.filter((e) => e.kind === 'moves' && d.isSpend(e.thing)).map((e) => e.thing), hersIs = spends(said), rank = (x: Happening) => (spends(x).some((t) => hersIs.includes(t)) ? 0 : spends(x).includes(d.find(UNSORTED, unit) ?? '') ? 1 : 2);
  const h = sure.sort((a, b) => rank(a) - rank(b))[0] ?? (maybe.length === 1 ? maybe[0] : undefined); if (!h) return { records: [said] };
  const n = total(h, unit), heldBy = h.effects.filter((e) => e.kind === 'moves' && e.n! < 0), hers = rescale(said.effects, n, unit).filter((e) => !(e.kind === 'moves' && e.n! < 0)), told = hers.some((e) => d.isSpend(e.thing) && e.thing !== d.find(UNSORTED, unit));
  d.set({ ...h, effects: told ? [...heldBy, ...hers] : [...h.effects, ...hers.filter((e) => e.kind === 'serves')], ...(said.about && !h.about ? { about: said.about } : {}), from: [...(h.from ?? []), ...(said.from ?? []).map((s) => ({ ...s, n: total(said, unit) }))] });
  return { records: d.records(), joined: h.id, ...(total(said, unit) === n ? {} : { figure: { said: total(said, unit), bank: n, unit } }) };
}
