// A name that somebody typed who is not in the group yet (docs/decisions/284). It proves nothing, and whoever wrote it may want it to look like something else. So it is made short and plain before it is drawn,
// and compared by how it looks, and not by its letters.
const LONGEST = 40;
/** What is drawn as nothing, and still counts as a letter or a sign. */
const EMPTY = /[\p{Default_Ignorable_Code_Point}\p{Me}\u2800\u02B9\u02BA\u02BD-\u02DF\u02EE]/gu;
/** One line, without what cannot be seen, with nothing but letters, digits and the few signs that names have, and without towers of accents. Empty: there is no name in it. */
export function typedName(s: unknown): string {
  const x = (typeof s === 'string' ? s : '').slice(0, 400).normalize('NFC').replace(EMPTY, '').replace(/[\p{C}\p{Z}]+/gu, ' ').replace(/[^\p{L}\p{M}\p{N} '’.-]/gu, '').replace(/['’]{2,}/g, '').replace(/([\p{L}\p{M}\p{N}]{4})\./gu, '$1').replace(/ {2,}/g, ' ').replace(/(\p{M}{3})\p{M}+/gu, '$1').trim();
  if (!/[\p{L}\p{N}]/u.test(x)) return ''; const all = [...x]; return all.length > LONGEST ? `${all.slice(0, LONGEST - 1).join('').trim()}…` : x;
}
/** Letters of other alphabets that look like one of ours. Not all there are: enough that the easy ones are noticed. */
const LIKE: Record<string, string> = Object.fromEntries(Object.entries({ a: 'аαɑ', b: 'ьвβ', c: 'сϲ', d: 'ԁ', e: 'еєε', g: 'ɡ', h: 'һнη', i: 'іıιɩ1l|ӏ', j: 'ј', k: 'кκᏦ', m: 'мμ', n: 'пոռ', o: 'оοσօ0', p: 'рρ', q: 'ԛ', r: 'гᴦ', s: 'ѕ5ꜱ', t: 'тτ', u: 'υսц', v: 'ѵν', w: 'ԝωш', x: 'хχ', y: 'уүγ', z: 'ᴢ2' }).flatMap(([to, from]) => [...from].map((x) => [x, to])));
const looks = (s: string): string => [...s.normalize('NFKD').replace(/[\u0300-\u036F]/g, '').toLowerCase()].map((x) => LIKE[x] ?? x).join('').replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
export const looksAlike = (a: string, b: string): boolean => { const x = looks(a); return x !== '' && x === looks(b); };
