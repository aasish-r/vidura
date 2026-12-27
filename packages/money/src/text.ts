// The names of shops, compared.
/** For comparing: lower case, no marks on Latin letters, single spaces. Hindi vowel signs stay, because they are letters there. */
export const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

/** The words of a payee that tell one from another. `noise` comes from the pack: "ltd", "payment", "upi". */
export function telling(s: string, noise: ReadonlySet<string>): readonly string[] {
  // Each line of a paper is laid beside each payment of its weeks, so the same few hundred names come here a million times.
  let known = told.get(noise); if (!known) { known = new Map(); told.set(noise, known); } let words = known.get(s); if (words) return words;
  if (known.size > 20_000) known.clear(); words = tell(s, noise); known.set(s, words); return words;
}
const told = new WeakMap<ReadonlySet<string>, Map<string, readonly string[]>>();
const tell = (s: string, noise: ReadonlySet<string>): string[] => fold(s).split(' ').filter((w) => [...w].length > 2 && !/^\d+$/.test(w) && !noise.has(w));

/** Do two payees share a telling word? "BLUETOKAI" and "Blue Tokai Coffee" do. */
export function alike(a: string, b: string, noise: ReadonlySet<string>): boolean {
  const A = telling(a, noise), B = telling(b, noise); if (!A.length || !B.length) return false;
  if (A.some((x) => B.some((y) => x === y || (Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x)))))) return true;
  const ja = A.join(''), jb = B.join(''); return Math.min(ja.length, jb.length) >= 5 && (ja.startsWith(jb) || jb.startsWith(ja));
}
