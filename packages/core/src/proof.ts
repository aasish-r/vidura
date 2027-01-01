// Several witnesses, one happening (R5): how far each kind is trusted. What a new one changes is written in packages/money/src/file.ts.
import type { Effect, Happening, Source } from './schema.ts';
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

/** A payment that a mail most likely told of, and nobody has said yes to it yet. A second witness, the bank's statement or the person, settles it as well. */
export const toCheck = (h: Happening): boolean => h.act === 'do' && h.via === 'read' && !!h.from?.length && h.from.every((s) => s.maybe);
