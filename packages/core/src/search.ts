// Search by word that survives Hindi in Latin letters. Two columns in one FTS5 trigram table: the words as written, and folded.
// Pure functions here; the caller runs the SQL, so it is the same on SQLite WASM, on Android and in tests.

const DEVA: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e', क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ळ: 'l' };
const SIGN: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' };
/** Devanagari to rough Latin, dropping the silent vowel at the end of a word. */
export function latin(s: string): string { return s.normalize('NFC').replace(/\u093c/g, '').replace(/[\u0900-\u097f]+/g, letters); }
/** One stretch of Devanagari. All other letters stay as they are, and nobody goes through them one by one: that was a fifth of what a long text took. */
function letters(run: string): string {
  let out = ''; const c = [...run];
  c.forEach((x, i) => { if (DEVA[x]) { out += DEVA[x]; const n = c[i + 1]; if (/[क-ह]/.test(x) && n && /[क-हंँः]/.test(n)) out += 'a'; } else if (SIGN[x]) out += SIGN[x]; else if (x === 'ं' || x === 'ँ') out += 'n'; else if (x !== '्' && x !== 'ः') out += x; });
  return out;
}
/** The scripts of India share one layout, so a letter of Telugu, Tamil or Bengali has its Devanagari twin at the same place in the table. What stands elsewhere is named here:
 *  short e and o, letters that only the south has, and Malayalam's consonants without a vowel. */
const TWIN: Record<string, string> = { ऎ: 'ए', ऒ: 'ओ', 'ॆ': 'े', 'ॊ': 'ो', ऩ: 'न', ऱ: 'र', ऴ: 'ळ', 'ൺ': 'न्', 'ൻ': 'न्', 'ർ': 'र्', 'ൽ': 'ल्', 'ൾ': 'ळ्', '\u0a70': 'ं', '\u0a71': '' };
/** In Telugu, Kannada and Malayalam the "a" at the end of a word is spoken, as in "Amma" and "Asha". Hindi and Bengali drop it. */
const SPOKEN = /([\u0c15-\u0c39\u0c95-\u0cb9\u0d15-\u0d39])(?![\p{L}\p{M}])/gu;
/** Two letters that are one sound: ஃப in Tamil is an f, and റ്റ in Malayalam a t, as in "Metformin" (#141). */
const PAIRS = (s: string): string => s.replace(/ஃப/g, 'फ').replace(/റ്റ/g, 'ട്ട');
/** The other scripts of India, and the signs without width between their letters. */
const SOUTH = /[\u0980-\u0d7f\u200b-\u200d]/;
const twin = (s: string): string => !SOUTH.test(s) ? s : PAIRS(s).replace(SPOKEN, '$1\u0c3e').replace(/[\u0980-\u0d7f]/g, (c) => TWIN[c] ?? ((t) => TWIN[t] ?? t)(String.fromCharCode(0x0900 + (c.charCodeAt(0) & 0x7f)))).replace(/[\u200b-\u200d]/g, '');
/** Plain letters have no other script and no accent to take off. */
const PLAIN = /^[ -~\n\t]*$/;
/** One spelling for the many ways a Hindi word is typed: kharcha, karcha, kharchaa and खर्चा all become "karca". English folds too; both sides fold alike. */
export const fold = (s: string): string => (PLAIN.test(s) ? s.toLowerCase() : latin(twin(s.normalize('NFC'))).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
  .replace(/chh?/g, 'c').replace(/sh/g, 's').replace(/ph/g, 'f').replace(/([kgjtdb])h/g, '$1').replace(/w/g, 'v').replace(/z/g, 'j').replace(/q/g, 'k').replace(/x/g, 'ks')
  .replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/a+/g, 'a').replace(/ai|ay(?![aeiou])/g, 'e').replace(/au|ou/g, 'o').replace(/([a-z])\1+/g, '$1').replace(/([aeiou])n?h?(?![a-z])/g, '$1').replace(/y(?=[a-z])/g, 'i').replace(/ii+/g, 'i');

const STOP = new Set(('a an and any are about at be been before by can did do does for from had has have he her him his how i in is it last me my not of on or our out say said she should so tell that the their them then there they thing things this to up vidura was we were what when where which who why will with write wrote you your much many ever some ' +
  'aur bhi hai hain he ho hua hui ka kab kaha kahan kahaan ke ki kitna kitne ko kya kyu kyun maine main me mein mera mere meri ne par pe se tha the thi wo woh ye yeh tak liye baare bare mujhe').split(' '));
export const terms = (q: string): string[] => { const all = q.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], t = all.filter((w) => !STOP.has(w)); return [...new Set(t.length ? t : all)]; };
const quote = (s: string) => '"' + s.replace(/"/g, '""') + '"';

/** The FTS5 query: each word as written or folded, anywhere inside a word. Words of one or two letters cannot use a trigram index and are left to `short`. */
export function match(q: string): { fts: string | null; short: string[] } {
  const parts: string[] = [], short: string[] = [];
  for (const w of terms(q)) { const f = fold(w); if ([...w].length >= 3) parts.push(`text : ${quote(w)}`); if (f.length >= 3) parts.push(`fold : ${quote(f)}`); if ([...w].length < 3) short.push(w); }
  return { fts: parts.length ? parts.join(' OR ') : null, short };
}
/** If that finds nothing: the word's own trigrams, most of which must be there. Catches one wrong letter in a long word. */
export function near(q: string): string | null {
  const g = terms(q).map(fold).filter((w) => w.length >= 5).flatMap((w) => Array.from({ length: w.length - 2 }, (_, i) => `fold : ${quote(w.slice(i, i + 3))}`)); return g.length ? g.join(' OR ') : null;
}
/** Rank: how many different words of the question were found, whole words above parts of words, then bm25, then newer. */
export function rank<R extends { text: string; fold: string; day: string; score: number }>(q: string, rows: R[]): R[] {
  const ws = terms(q).map((w) => [w, fold(w)] as const);
  const pts = (r: R) => { const words = new Set(r.text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)), fw = new Set(r.fold.match(/[\p{L}\p{N}]+/gu)); let n = 0; for (const [w, f] of ws) n += words.has(w) ? 1.2 : fw.has(f) ? 1.1 : r.text.toLowerCase().includes(w) && w.length > 2 ? 0.8 : f.length > 2 && r.fold.includes(f) ? 0.6 : 0; return n; };
  return rows.map((r) => ({ r, p: pts(r) })).sort((a, b) => b.p - a.p || a.r.score - b.r.score || (a.r.day < b.r.day ? 1 : -1)).map((x) => x.r);
}
export const SQL = {
  make: `CREATE VIRTUAL TABLE words USING fts5(text, fold, id UNINDEXED, day UNINDEXED, act UNINDEXED, tokenize = 'trigram')`,
  find: `SELECT id, day, text, fold, bm25(words, 2.0, 1.0) AS score FROM words WHERE words MATCH ? AND day BETWEEN ? AND ? ORDER BY score LIMIT 60`,
};
/** Any script of India in rough Latin letters, as `latin` does it for Devanagari alone. */
export const latinOf = (s: string): string => latin(twin(s.normalize()));
