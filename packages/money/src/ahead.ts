// What may be drawn below now is what someone has committed to: a bank's notice, a bill, a stated renewal date, or her own word. A pattern alone is not that.
// So a payment that keeps coming back is only ever a question, asked once. Her yes makes it a commitment.
import { goesBy, type Happening, type Id, type Rec, type Thing } from '@vidura/core';
import { shopKey } from './categories.ts';
import { addDays, Draft, gap, moves, total, type Known } from './draft.ts';
import { nameOf } from './match.ts';
import { noise } from './noise.ts';
import { alike, tag } from './text.ts';

/** `id` is for the question. Once a record with it exists, answered or not, this payment is never offered again. */
export interface Repeat { id: Id; payee: string; n: number; unit: string; every: 'month' | 'year'; seen: Id[]; account: Id; line: Id; day: string }

/** `d`: a change that is being made, such as a paper that is filed right now. */
export function repeats(k: Known, d = new Draft(k)): Repeat[] {
  const unit = k.pack.unit, paid = d.between(addDays(k.today, -800), k.today).filter((h) => h.act === 'do' && h.state === 'done' && !h.slot && h.text && h.effects.some((e) => e.kind === 'moves' && e.n! > 0 && d.isSpend(e.thing)) && !h.effects.some((e) => goesBy(e.thing, 'cash')));
  const committed = [...d.things()].filter((t) => t.role === 'rhythm' && t.state !== 'dropped').map((t) => t.name).concat(d.between(k.today, addDays(k.today, 400)).filter((h) => h.state === 'planned' && total(h, unit)).map((h) => nameOf(d, h)));
  const out: Repeat[] = [];
  for (const [key, all] of Map.groupBy(paid, (h) => shopKey(d, h.text!))) {
    const hs = all.sort((a, b) => a.when.day.localeCompare(b.when.day)), last = hs.at(-1)!, id = `repeat:${tag(key)}`; if (k.s.recs.has(id) || committed.some((c) => alike(c, last.text!, noise(d)))) continue;
    const n = total(last, unit), like = hs.filter((h) => Math.abs(total(h, unit) - n) <= n / 4), every = monthly(like, k.today) ? 'month' as const : like.length >= 2 && like.some((h) => { const g = gap(h.when.day, last.when.day); return g >= 335 && g <= 395; }) && hs.length <= 3 ? 'year' as const : undefined; if (!every) continue;
    const from = last.effects.find((e) => e.kind === 'moves' && e.n! < 0 && d.isHeld(e.thing)), to = last.effects.find((e) => e.kind === 'moves' && e.n! > 0 && d.isSpend(e.thing)); if (from && to) out.push({ id, payee: last.text!, n, unit, every, seen: like.map((h) => h.id), account: from.thing, line: to.thing, day: last.when.day });
  }
  return out;
}
/** Once a month in three of the last four months. A shop visited every week is a habit and not a bill. */
function monthly(hs: Happening[], today: string): boolean {
  const months = Array.from({ length: 4 }, (_, i) => { const m = +today.slice(0, 4) * 12 + +today.slice(5, 7) - 1 - i; return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`; }), counts = months.map((m) => hs.filter((h) => h.when.day.startsWith(m)).length);
  return counts.every((c) => c <= 1) && counts.filter((c) => c === 1).length >= 3;
}
/** Her yes. The payment becomes a rhythm, and from then on it is drawn ahead and joined to the real one when it comes. */
export const commitTo = (k: Known, r: Repeat): Rec[] => {
  const t: Thing = { id: `${r.id}:rhythm`, role: 'rhythm', name: r.payee, by: k.me, via: 'said', serves: r.line, from: [{ id: r.id, as: 'said' }], rule: { freq: 'month', ...(r.every === 'year' ? { every: 12 } : {}), monthDay: +r.day.slice(8), from: addDays(r.day, 1) }, does: moves(r.account, r.line, r.n, r.unit) };
  return [t];
};
