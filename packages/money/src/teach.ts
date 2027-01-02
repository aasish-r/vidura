// What an entry was for, answered with a tap, and the one entry worth asking about. In a file of its own: it is fetched for somebody whose bank has told of payments.
import { type Effect, type Happening, type Id, type Rec, type Thing, addDays, isThing, toCheck } from '@vidura/core';
import { shopKey } from './categories.ts';
import { Draft, gap, type Known, total } from './draft.ts';
import { digitsOf } from './money.ts';
import { noise } from './noise.ts';
import { LINES, type LineId } from './pack.ts';
import { byHand, byName, isPayee } from './payee-id.ts';
import { alike, tag, telling } from './text.ts';
import { UNSORTED } from './unsorted.ts';

/** She says what an entry was for. The entry moves to that line, and the shop is remembered, so that the next one lands there too. A gift is about one entry only. `d`: a change that is being made. */
export function teach(k: Known, id: Id, line: Id | LineId, from: { id: Id; at?: string }, d = new Draft(k)): Rec[] {
  const h = d.get(id), unit = h && !isThing(h) && h.effects.find((e) => e.kind === 'moves')?.unit; if (!unit) return [];
  const to = line in LINES ? d.line(line as LineId, unit) : line; if (!d.isSpend(to)) return [];
  const effects = byHand(h.effects).map((e): Effect => (e.kind === 'moves' && d.isSpend(e.thing) ? { ...e, thing: to } : e));
  d.set({ ...h, effects: merged(effects), from: [...(h.from ?? []).filter((s) => s.id !== from.id), { ...from, as: 'said' }] });
  if (h.text && to !== d.find('gift', unit) && telling(h.text, noise(d)).length) {
    const old = [...d.things('service')].find((t) => !t.id.startsWith('app:') && !isPayee(t.id) && alike(t.name, h.text!, noise(d)));
    d.set({ ...(old ?? { id: `shop:${tag(shopKey(d, h.text))}`, role: 'service', name: h.text, by: k.me }), via: 'said', serves: to } as Thing);
  }
  return d.records();
}
const merged = (es: Effect[]): Effect[] => es.reduce<Effect[]>((out, e) => { const at = out.findIndex((x) => x.thing === e.thing && x.kind === e.kind && x.unit === e.unit); if (at < 0 || e.n === undefined) out.push(e); else out[at] = { ...out[at], n: out[at].n! + e.n }; return out; }, []);

/** An answer that was tapped and not said. It says what an entry was for, and tells of no payment. */
export const TAP = 'tap:';
/** Was one of these entries answered with a tap today? Then nothing more is asked until tomorrow. */
export const askedOn = (k: Known): boolean => k.s.between(addDays(k.today, -8), k.today).some((h) => (h.from ?? []).some((s) => s.id.startsWith(TAP) && s.at?.slice(0, 10) === k.today));
/** `line` goes back to `teach`: a line's id, or the name of one that is made when it is chosen. */
export interface Doubt { id: Id; ways: { line: Id | LineId; name: string }[] }
/**
 * The one entry worth asking about today, or none: "For you, or a gift?" Only when the answer changes a line, the guess is not hers, and the amount is large for her.
 * `names`: what nobody sorted is asked about by its name (names.ts), and not here. It is worked out afresh each time and never stored. After seven days the guess stands, and it stays easy to change.
 */
export function doubt(k: Known, askedToday: boolean, names = false): Doubt | undefined {
  if (askedToday) return undefined;
  const d = new Draft(k), unit = k.pack.unit, spent = d.between(addDays(k.today, -90), k.today).filter((h) => h.act === 'do' && h.state === 'done' && h.effects.some((e) => d.isSpend(e.thing)));
  const sizes = spent.map((h) => total(h, unit)).sort((a, b) => a - b), usual = 2000 * 10 ** digitsOf(unit), large = sizes.length >= 20 ? Math.min(usual, sizes[Math.floor(sizes.length * 0.8)]) : usual;     // her top fifth
  const open = spent.filter((h) => gap(h.when.day, k.today) <= 7 && total(h, unit) >= large && h.via === 'read' && !toCheck(h) && !(h.from ?? []).some((s) => s.as === 'said'));
  const shopping = d.find('shopping', unit), loose = d.find(UNSORTED, unit);
  // Only shops where people buy for others as well as themselves. Rent and the phone bill are never a gift.
  const h = open.filter((x) => x.effects.some((e) => e.kind === 'moves' && (e.thing === shopping || (!names && e.thing === loose)) && !byName(x.effects))).sort((a, b) => total(b, unit) - total(a, unit))[0]; if (!h) return undefined;
  return { id: h.id, ways: (['shopping', 'gift'] as const).map((line) => ({ line, name: d.thing(d.find(line, unit) ?? '')?.name ?? LINES[line] })) };
}
