// Text from a file or a mail is a stranger's. It is cleaned once, on the way in, and from then on it is only ever shown or compared.
const INVISIBLE = /[\p{Cc}\p{Cs}\p{Co}\u00ad\u061c\u180e\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]|[\u{e0000}-\u{e0fff}]/gu;
// The two joiners shape letters in Hindi and other Indic scripts. Anywhere else they only hide things.
const JOINER = /(?<![\u0900-\u0dff])[\u200c\u200d]|[\u200c\u200d](?![\u0900-\u0dff])/gu;

/** A sign that the file shows and does not name: some fonts give "<", "-" or a figure a number of their own. `clean` drops it, so whoever reads a value has to know that something stood there. */
export const unnamed = (s: string): boolean => /[\p{Co}\p{Cs}\ufffd]|(?!\s)\p{Cc}/u.test(s);

/** One line of visible text, cut to a length. Control characters, direction changes and hidden characters are gone. */
export const clean = (s: string, max = 200): string => {
  const t = s.slice(0, max * 8).normalize('NFC').replace(/[\t\n\r\v\f\u0085\u00a0\u2028\u2029]/g, ' ').replace(INVISIBLE, '').replace(JOINER, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? [...t].slice(0, max).join('').trim() : t;
};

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

/** "BLUE TOKAI" to "Blue Tokai". Only shouting is changed: a name already in mixed case is left as it is. */
export const calm = (s: string): string => (/\p{Ll}/u.test(s) ? s : s.toLowerCase().replace(/(^|[\s&./-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()));

/** A short id that is the same on every device for the same words. Not a secret and not a lock: it only has to differ. */
export function tag(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0');
}
