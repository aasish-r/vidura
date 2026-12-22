// Several witnesses, one happening (R5). Proof is chosen field by field: the bank says how much and when, the person says what it was for.
import type { Effect, Happening, Source, When } from './schema.ts';
const TRUST: Source['as'][] = ['statement', 'bank mail', 'app', 'shop mail', 'device', 'note', 'said', 'helper'];
/** A kind of witness that a later version added is trusted least: it corrects nobody. */
export const trust = (s: Source['as']) => { const i = TRUST.indexOf(s); return i < 0 ? 0 : TRUST.length - i; };
/** Change an amount everywhere in a happening at once, so it still balances. Shares (a split bill) keep their proportion; the rest goes to the largest. */
export function rescale(effects: Effect[], total: number, unit: string): Effect[] {
  const mine = effects.filter((e) => e.unit === unit && e.n), old = mine.filter((e) => e.kind === 'moves' && e.n! > 0).reduce((n, e) => n + e.n!, 0); if (!old) return effects;
  const next = effects.map((e) => e.unit === unit && e.n ? { ...e, n: Math.round(e.n * total / old) } : e);
  for (const sign of [1, -1]) { const side = next.filter((e) => e.unit === unit && e.kind === 'moves' && Math.sign(e.n ?? 0) === sign), off = total - side.reduce((n, e) => n + Math.abs(e.n!), 0); if (off && side.length) { const big = side.reduce((a, b) => Math.abs(b.n!) > Math.abs(a.n!) ? b : a); big.n = big.n! + sign * off; } }
  return next;
}
/** A new witness to something already written: a planned renewal that was charged, or a spoken figure the statement corrects. */
export function witness(h: Happening, w: { src: Source; when?: When; account?: string; unit: string }): { next: Happening; changed: boolean } {
  const best = Math.max(0, ...(h.from ?? []).filter((s) => s.n !== undefined).map((s) => trust(s.as))), now = h.effects.find((e) => e.kind === 'moves' && e.n! < 0 && e.unit === w.unit), wins = w.src.n !== undefined && (h.state === 'planned' || trust(w.src.as) >= best);
  const effects = wins ? rescale(h.effects, w.src.n!, w.unit).map((e) => w.account && e.kind === 'moves' && e.n! < 0 ? { ...e, thing: w.account } : e) : h.effects;
  return { next: { ...h, effects, state: 'done', from: [...(h.from ?? []).filter((s) => s.id !== w.src.id), w.src], when: wins && w.when ? w.when : h.when }, changed: wins && now !== undefined && -now.n! !== w.src.n };
}
/** Two records turn out to be one payment: the first keeps its id and gains the other's witnesses; the other is gone. One change, one undo. */
export const join = (a: Happening, b: Happening): [Happening, { id: string; gone: true }] => {
  const amount = (b.from ?? []).filter((s) => s.n !== undefined).sort((x, y) => trust(y.as) - trust(x.as))[0], unit = [...a.effects, ...b.effects].find((e) => e.kind === 'moves')?.unit ?? 'XXX';
  const next = amount ? witness(a, { src: amount, when: b.when, unit }).next : a; return [{ ...next, from: [...(a.from ?? []), ...(b.from ?? [])] }, { id: b.id, gone: true }]; };
