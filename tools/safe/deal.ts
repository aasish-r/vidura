// Who plays what, when a run is split over several machines: by the time that each piece took, and not by how many there are.
// The times stand in times.json, which `times.ts` beside it writes anew from green runs. They only say who plays a piece, never whether: each piece is with exactly one machine, whatever the times say, also one that is new and has no time yet.
import { readFileSync } from 'node:fs';
import path from 'node:path';

export type Times = Record<string, number>;
export const FILE = path.join(import.meta.dirname, 'times.json');
/** The seconds of one kind, or none when nobody has measured it. */
export function times(kind: string): Times { try { return (JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Times>)[kind] ?? {}; } catch { return {}; } }

/** The longest first, each to the machine that has the least to do so far. The same names and times always give the same shares, because every machine counts for itself. */
export function deal(names: string[], took: Times, of: number): string[][] {
  if (new Set(names).size !== names.length) throw new Error('a piece stands twice in the list');
  const known = names.map((n) => took[n]).filter((s) => s > 0).sort((a, b) => a - b), middle = known[known.length >> 1] ?? 1, weight = (n: string) => (took[n] > 0 ? took[n] : middle);
  const shares = Array.from({ length: of }, () => ({ sum: 0, has: new Set<string>() }));
  for (const n of [...names].sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : 1))) { const least = shares.reduce((x, y) => (y.sum < x.sum ? y : x)); least.has.add(n); least.sum += weight(n); }
  return shares.map((s) => names.filter((n) => s.has.has(n)));      // in the order in which they came
}
/** The share `3/8`: the third of eight. */
export function dealt(kind: string, names: string[], part: string): string[] {
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(part); if (!m || +m[1] > +m[2]) throw new Error(`"${part}" is no share. It is said like this: 3/8`);
  const took = times(kind), of = +m[2], even = names.reduce((n, x) => n + (took[x] ?? 0), 0) / of;
  // A machine plays three test files at a time. One that alone takes longer than a third of an even share decides when its machine is through, so it gets little beside it.
  const counts = kind === 'tests' ? Object.fromEntries(Object.entries(took).map(([n, s]) => [n, s > even / 3 ? Math.min(even, s * 2) : s])) : took;
  return deal(names, counts, of)[+m[1] - 1];
}
