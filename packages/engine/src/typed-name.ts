// A name that somebody typed who is not in the group yet (docs/decisions/280). It proves nothing, and whoever wrote it may want it to look like something else. So it is made short and plain before it is drawn,
// and compared by how it looks, and not by its letters.
const LONGEST = 40;
/** What is drawn as nothing, and still counts as a letter or a sign. */
const EMPTY = /[\u034F\u115F\u1160\u17B4\u17B5\u2800\u3164\uFFA0]/gu;
/** One line, without what cannot be seen, without signs that close a quotation, and without towers of accents. Empty: there is no name in it. */
export function typedName(s: unknown): string {
  const x = (typeof s === 'string' ? s : '').slice(0, 400).normalize('NFC').replace(EMPTY, '').replace(/[\p{C}\p{Z}]+/gu, ' ').replace(/["“”„‟«»＂]/gu, '').replace(/(\p{M}{3})\p{M}+/gu, '$1').trim();
  if (!/[\p{L}\p{N}]/u.test(x)) return ''; const all = [...x]; return all.length > LONGEST ? `${all.slice(0, LONGEST - 1).join('').trim()}…` : x;
}
/** Letters of other alphabets that look like one of ours. Not all there are: enough that the easy ones are noticed. */
const LIKE: Record<string, string> = Object.fromEntries(Object.entries({ a: 'аαɑ', b: 'ьвβ', c: 'сϲ', d: 'ԁ', e: 'еєε', g: 'ɡ', h: 'һнη', i: 'іıιɩ1l|ӏ', j: 'ј', k: 'кκ', m: 'мμ', n: 'пո', o: 'оοσօ0', p: 'рρ', q: 'ԛ', r: 'гᴦ', s: 'ѕ5ꜱ', t: 'тτ', u: 'υսц', v: 'ѵν', w: 'ԝωш', x: 'хχ', y: 'уүγ', z: 'ᴢ2' }).flatMap(([to, from]) => [...from].map((x) => [x, to])));
const looks = (s: string): string => [...s.normalize('NFKD').replace(/[\u0300-\u036F]/g, '').toLowerCase()].map((x) => LIKE[x] ?? x).join('').replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
export const looksAlike = (a: string, b: string): boolean => { const x = looks(a); return x !== '' && x === looks(b); };
