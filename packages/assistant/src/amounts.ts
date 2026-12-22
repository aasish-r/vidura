// Turns the words of an amount into whole smallest units. No model does this sum.
// "1.2 lakh", "1,20,000", "18k", "2 x 350", "840/2", "dhai hazaar", "paune do sau", "45 euros", "KSh 4,500", "12,50 €"
import { latin, latinOf } from '@vidura/core';
import type { Measure, Money } from './acts.ts';
import { HINDI } from './digits.ts';
import { digitWord, needWhole, wordsOf, worth } from './numbers.ts';
import { everyday } from './tongues.ts';

const UNIT: Record<string, number> = { sau: 100, hundred: 100, k: 1e3, hazaar: 1e3, hazar: 1e3, hajar: 1e3, hajaar: 1e3, thousand: 1e3, elfu: 1e3, mil: 1e3, ribu: 1e3, rb: 1e3, tausend: 1e3, mila: 1e3, duizend: 1e3, tusen: 1e3, bin: 1e3, laki: 1e5, juta: 1e6, jt: 1e6, hundert: 100, honderd: 100, ratus: 100,  lakh: 1e5, lac: 1e5, lakhs: 1e5, l: 1e5, crore: 1e7, crores: 1e7, cr: 1e7, m: 1e6, mn: 1e6, million: 1e6 };
/** These are thousands in one place and everyday words in another: "500 mila" is Hindi for "got 500", and "bin" is without. They count only with the money of their own country. */
const ONLY_WITH: Record<string, string> = { mila: 'EUR CHF', bin: 'TRY', laki: 'KES TZS UGX' };
/** The only units that mean something with no number before them: "sau rupaye". "Mil gaye" is not a thousand. */
const ALONE = new Set('sau hundred hazaar hazar hajar hajaar thousand lakh lac crore'.split(' '));
const NUM: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20, pachees: 25, pachchees: 25, tees: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, sattar: 70, assi: 80, nabbe: 90,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
/** Hindi in its own letters, 0 to 99. Each is turned into a word of ours before anything is read, because in Latin letters "साठ" and "साथ" are one. */
const bare = (w: string) => w.normalize('NFD').replace(/[\u093c\u200c\u200d]/g, '').replace(/ँ/g, 'ं'), DEVA = new Map(HINDI.split(' ').flatMap((ws, n) => ws.split('/').map((w) => [bare(w), `~${n}`] as const)));
for (const k of DEVA.values()) NUM[k] = +k.slice(1);
/** Hindi says "half more", "a quarter more" and "a quarter less" before the number they change. */
const SHIFT: Record<string, number> = { sadhe: 0.5, saadhe: 0.5, sarhe: 0.5, sava: 0.25, sawa: 0.25, savaa: 0.25, paune: -0.25, pone: -0.25, paun: -0.25 };
const HALVES: Record<string, number> = { dhai: 2.5, dhaai: 2.5, adhai: 2.5, dedh: 1.5, derh: 1.5 };

/** What a sign or a word can stand for. `family`: it is the person's own currency when that is one of these.
 *  `ask`: no country leads, so for anybody else it is asked and never guessed. With no `ask` it means the first: "dollars" said in Delhi are American, and stand on the row to be seen. */
const SIGNS: { re: RegExp; is: string; family?: string; ask?: string }[] = [
  { re: /r\$|\breais\b|\breal\b|\bbrl\b/, is: 'BRL' }, { re: /₹|\binr\b/, is: 'INR' },
  { re: /\brs\b\.?|\brupees?\b|\brupaye?\b|\brupiya\b/, is: 'INR', family: 'INR PKR LKR NPR MUR SCR', ask: 'INR PKR LKR' },
  { re: /(?<!\p{L})(?:rupa+y[ai]*(?:lu|la)?|ruba+i|రూపాయ\p{L}*\p{M}*|రూపాయలు|ரூபா\p{L}*\p{M}*|ரூபாய்)(?![\p{L}\p{M}])/u, is: 'INR', family: 'INR LKR' },
  { re: /\bbucks?\b/, is: 'USD', family: 'USD CAD AUD NZD SGD HKD INR PKR ZAR', ask: 'USD CAD AUD' },
  { re: /€|\beuros?\b|\beur\b/, is: 'EUR' }, { re: /£|\bquid\b|\bgbp\b/, is: 'GBP' }, { re: /\bpounds?\b/, is: 'GBP', family: 'GBP EGP' },
  { re: /\bksh\b\.?|\bkes\b|\bbob\b/, is: 'KES' }, { re: /\bshillings?\b/, is: 'KES', family: 'KES TZS UGX', ask: 'KES TZS UGX' },
  { re: /\bkr\b\.?|\bkroner?\b|\bkronor\b|\bkrona\b/, is: 'NOK', family: 'NOK SEK DKK ISK', ask: 'NOK SEK DKK' },
  { re: /\baed\b/, is: 'AED' }, { re: /\bdirhams?\b|\bdhs?\b/, is: 'AED', family: 'AED MAD', ask: 'AED MAD' }, { re: /\byen\b|\bjpy\b/, is: 'JPY' }, { re: /¥/, is: 'JPY', family: 'JPY CNY' },
  { re: /zł|\bzlot\p{L}*/u, is: 'PLN' }, { re: /₱/, is: 'PHP' }, { re: /₦|\bnaira\b/, is: 'NGN' },
  { re: /\bpesos?\b/, is: 'MXN', family: 'MXN ARS CLP COP UYU DOP PHP', ask: 'MXN ARS COP PHP' }, { re: /\bfrancs?\b|\bfranken\b/, is: 'CHF', family: 'CHF XOF XAF RWF', ask: 'CHF XOF' },
  { re: /\$|\bdollars?\b/, is: 'USD', family: 'USD CAD AUD SGD NZD HKD MXN ARS CLP COP' }, { re: /\busd\b/, is: 'USD' },
];
const CODE = /\b(inr|eur|gbp|usd|kes|brl|aed|jpy|nok|sek|dkk|isk|cad|aud|sgd|nzd|chf|pkr|lkr|npr|bdt|ngn|zar|tzs|ugx|mxn|kwd|bhd|omr|qar|sar|pln|php)$/;
/** How many decimals a currency has. From ISO 4217, pinned here because Intl gives display habits, not the standard (R5). */
const NONE = new Set('BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF'.split(' ')), THREE = new Set('BHD IQD JOD KWD LYD OMR TND'.split(' '));
export const decimals = (currency: string): number => (NONE.has(currency) ? 0 : THREE.has(currency) ? 3 : 2);
/** Where 1.200 is twelve hundred. */
const DOTS = new Set('EUR BRL DKK NOK SEK ISK IDR VND ARS CLP COP TRY PLN CZK HUF'.split(' '));

/** Digits of any Indian script as 0 to 9, and Devanagari number words in Latin letters. */
const plain = (s: string): string => latin(s.replace(/[\u0900-\u0963\u0970-\u097f\u200c\u200d]+/g, (w) => DEVA.get(bare(w)) ?? w).replace(/[\u0966-\u096f\u09e6-\u09ef\u0a66-\u0a6f\u0ae6-\u0aef\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/g, (c) => String((c.codePointAt(0)! - 6) & 15))).toLowerCase();

/** `among`: the word names no country and the person's own money is none of these. Then `minor` and `currency` are only a stand-in, and the person is asked. */
export type Parsed = Money & { among?: Money[] };
export function parseAmount(raw: string, usual = 'INR'): Parsed | null {
  needWhole(String(raw));
  let s = plain(closed(String(raw))).replace(/\b(about|around|roughly|approx|or so|only|total|almost|nearly|cash|lagbhag|karib)\b\.?/g, ' ').trim(), currency = usual, ask: string[] | undefined;
  if (!s) return null;
  for (const { re, is, family, ask: from } of SIGNS) if (re.test(s)) { const own = family?.split(' ').includes(usual); currency = own ? usual : is; ask = own ? undefined : from?.split(' '); s = s.replace(re, ' ').trim(); break; }
  const code = s.match(CODE); if (code) { ask = undefined; currency = code[1].toUpperCase(); s = s.replace(CODE, ' ').trim(); }
  const op = s.match(/^(.+?)\s*([×*/]|(?<=\d\s?)x(?=\s?\d)|(?<=\s)x(?=\s))\s*(.+)$/);                             // the x in "sixteen" multiplies nothing
  let v: number | null;
  if (op) {
    const a = number(op[1], currency), b = number(op[3], currency);
    if (a === null || b === null || (op[2] === '/' && b === 0)) return null;
    v = op[2] === '/' ? a / b : a * b;
  } else v = number(s, currency) ?? worth(s)?.n ?? null;
  const of = (c: string) => (v === null ? 0 : Math.round(v * 10 ** decimals(c))), minor = of(currency);
  return v === null || !Number.isSafeInteger(minor) ? null : { minor, currency, ...(ask ? { among: ask.map((c) => ({ minor: of(c), currency: c })) } : {}) };
}

/** One written figure: thousands marks out, decimal comma to a point. */
function figure(t: string, currency: string): string {
  if (DOTS.has(currency) && /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) return t.replace(/\./g, '').replace(',', '.');
  if (/^\d+,\d{1,2}$/.test(t)) return t.replace(',', '.');
  return t.replace(/(\d),(?=\d)/g, '$1');
}
function number(s: string, currency: string): number | null {
  let total = 0, cur: number | null = null, shift = 0, scaled = false; const each = s.replace(/(\d)([a-z])/g, '$1 $2').split(/[\s-]+/).filter(Boolean);
  for (const [i, w] of each.entries()) {
    if (w === 'and' && scaled && cur === null && each[i + 1] in NUM) continue;                     // "one hundred and eighty"
    const t = figure(w, currency);
    if (/^\d+(\.\d+)?$/.test(t)) { if (cur !== null) return null; cur = +t; }
    else if (t in NUM) cur = cur !== null && cur >= 20 && cur % 10 === 0 && NUM[t] < 10 ? cur + NUM[t] : cur === null ? NUM[t] : Number.NaN;
    else if (t in HALVES) cur = HALVES[t];
    else if (t in SHIFT) shift = SHIFT[t];
    else if (t in UNIT && (!Object.hasOwn(ONLY_WITH, t) || ONLY_WITH[t].split(' ').includes(currency)) && (cur !== null || ALONE.has(t))) { total += ((cur ?? 1) + shift) * UNIT[t]; cur = null; shift = 0; scaled = true; }
    else return null;                                              // anything unknown: refuse, never guess
  }
  if (cur !== null) total += cur + shift; else if (!scaled) return null;
  return Number.isFinite(total) ? total : null;
}

/** "7 240 kr": a gap for thousands, as Sweden, France and Poland write it. Only beside a word for money: "bus 7 240" is two numbers. */
const COINS = String.raw`(?:kr\b|kronor|kroner|kronen|sek|nok|dkk|€|euros?|eur|zł|zlot\p{L}*|₽|руб\p{L}*|kč|korun\p{L}*|ft|lei|francs?|chf|usd|\$|£)`;
const GAPS = new RegExp(String.raw`(?<![\d.,])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?=(?:,\d{1,2})?[ \u00a0\u202f]?${COINS})|(?<=(?:€|£|\$|kr\.?|rp|zł)[ \u00a0]?)\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)`, 'giu');
/** "500 mil gaye" is Hindi for "got 500", and no half a million. */
const GOT = /(?<!\p{L})mil(?=\s+(?:ga|gy|chuk|rah|ja|jaa|sak|k(?:ar|e)?(?!\p{L})|na(?!\p{L})|nahi|liy|gae))/giu;
const closed = (s: string): string => s.replace(GOT, 'milgaya').replace(GAPS, (m) => m.replace(/\D/g, ''));
/** What stands before "sau" or "hundred" and is no number, though it is one in some language far away. */
const LINK = new Set('pe par ke ka ki ko se ne me mein aur bhi hi to ya yaar the a an of for in on at and or paid pay spent gave got cost costs diye diya liye lage kal aaj'.split(' '));
/** Read by the tables of numbers.ts, in a language of India, and by nothing else. */
const byWorth = (phrase: string, currency: string): boolean => number(phrase, currency) === null && Boolean(worth(phrase)?.indian);
const latinish = (w: string): string => latinOf(w).toLowerCase();
/** What stands beside a sum in the languages of India and is no number: what was done with the money, and what money is called. */
const BESIDE = new Set(`dile dila dili ghetle zale lagle milale bhade kharch rupaye rupay rupees rupya taka dilam diyechi dilo peyechi khoroch aapya apya didha lidha thaya malya ditte dite lage laye mile kotte kotti kodutte bantu sikkitu koduthu kitti ichanu icchanu ichesanu kattanu vachindi ayyindi kuduthen kudutten vandhuchu aachu pannen kosam ku ki
  दिले दिला दिली घेतले झाले लागले मिळाले भाडे खर्च रुपये रुपया दिए दिया दिये लगे मिले दिइयो টাকা দিলাম দিয়েছি দিলো পেয়েছি লাগলো খরচ ভাড়া આપ્યા દીધા લીધા થયા મળ્યા રૂપિયા ભાડું ખર્ચ ਦਿੱਤੇ ਲੱਗੇ ਮਿਲੇ ਰੁਪਏ ਕਿਰਾਇਆ روپے دیے دیا لگے ملے کرایہ ଦେଲି ଟଙ୍କା ಕೊಟ್ಟೆ ರೂಪಾಯಿ ಬಂತು ಬಾಡಿಗೆ ಖರ್ಚು കൊടുത്തു രൂപ കിട്ടി വാടക ఇచ్చాను ఇచ్చా కట్టాను వచ్చింది అయ్యింది రూపాయలు குடுத்தேன் கொடுத்தேன் ரூபாய் ஆச்சு வந்துச்சு வாடகை`.split(/\s+/).map((w) => latinish(w)));
/** One letter wrong, missing, too many or two in the wrong order counts as one. */
function apart(a: string, b: string, most: number): boolean {
  if (Math.abs(a.length - b.length) > most) return false; let two: number[] = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const now = [i]; for (let j = 1; j <= b.length; j++) now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? two[j - 2] + 1 : 99); two = one; one = now; }
  return one[b.length] <= most;
}
const unmarked = (w: string) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'), OURS = [...Object.keys(NUM), ...Object.keys(UNIT)].filter((w) => /^[a-z]{3,}$/.test(w));
/** The number words that this word may be a slip of: "trecientos", "hundrd", "thre". Two letters off in a long word, one in a short one, and of three letters only with the same first. Or it begins with one: "quatrecent" is "quatre cent". */
function slipOf(w0: string, table: string[]): string[] {
  const w = unmarked(w0); if (w.length < 3 || !/^\p{L}[\p{L}\p{M}]*$/u.test(w)) return []; const near = (x: string) => table.filter((v) => v.length > 2 && apart(x, v, x.length > 6 && v.length > 6 ? 2 : 1) && (Math.min(x.length, v.length) > 3 || x[0] === v[0]));
  const whole = near(w), starts = table.filter((v) => v.length > 3 && w.length > v.length + 1 && w.startsWith(v)).flatMap((v) => [v, ...near(w.slice(v.length)).map((x) => `${v} ${x}`)]);
  return [...whole, ...starts];
}
/** Words of other things that are one letter from a number. */
const NO_SLIP = new Set('for from flour height mighty core tent party the then them tea ton tin tip fix mix sax son sin site sever even event eventful fine nice time tree trees dinner cena cenas tren train cent cents cinema doctor dozen hire lack'.split(' '));
interface Cut { w: string[]; from: number; to: number; at: number; table: string[] }
/** Every sum in a sentence, and those that a word nobody knows has cut in two. */
function scan(text: string, usual: string): { sums: (Parsed & { sure: boolean; text: string })[]; cuts: Cut[] } {
  needWhole(text);
  // A sentence that ends parts two numbers: "2,000. chhe aur bachi hain" is not 2,006.
  // So does a comma before a figure: "3 mil, 7 más" is not 3,007. "One thousand, two hundred", all in words, stays one.
  const w = plain(closed(text)).replace(/(?<=\d)[.,;](?=\s)|[,;](?=\s+\d)/g, ' ; ').replace(/[?!:"“”()|]|[.,](?=\s|$)/g, ' ').split(/\s+/).filter(Boolean), out: Parts['sums'] = [], cuts: Cut[] = [];
  for (let i = 0; i < w.length; i++) for (let n = Math.min(6, w.length - i); n > 0; n--) {
    const phrase = w.slice(i, i + n).join(' '), a = parseAmount(phrase, usual);
    if (a) {
      // "Aaru sau", "do sau aravai": a word for a number that cannot be read here, beside one that can. Then nobody knows the sum, least of all as the smaller half of it. It is asked for.
      const before = w[i - 1] ?? ';', after = w[i + n] ?? ';', strange = (x: string) => x !== ';' && !everyday(x) && !(x in UNIT);
      if ((ALONE.has(w[i]) && !LINK.has(before) && !(before in UNIT) && digitWord(before)) || (!/^[\d.,]+$/.test(phrase) && !(after in NUM) && after.length > 3 && !LINK.has(after) && !(after in UNIT) && digitWord(after))) { i += n - 1; break; }
      // "Dos mil trecientos", "two thousand three hundrd", "এক হাজার দুশো": a word nobody knows touches a sum in words. Half a sum is no sum, whatever the reader says, and it is asked for. A language of India joins a number into one word, and not every such word is in the table: there any unknown word cuts it. Elsewhere only one that looks like a number.
      const by = byWorth(phrase, usual), said = w.slice(i, i + n).some((x) => /\p{L}/u.test(x) && (x in NUM || x in UNIT || by || worth(phrase))), table = !said || by ? [] : [...(number(phrase, usual) === null ? wordsOf(phrase).flatMap((x) => [...x]) : OURS)];
      const cutsIt = (x: string, next = '') => said && x !== ';' && (by ? strange(x) && !LINK.has(x) && !BESIDE.has(latinish(x)) && /\p{L}/u.test(x) : !everyday(x) && !LINK.has(x) && !(NO_SLIP.has(x) && !(next in UNIT)) && !(x in NUM) && !(x in UNIT) && slipOf(x, table).length > 0);
      const big = w.slice(i, i + n).some((x) => (x in UNIT && UNIT[x] >= 100) || worth(x)?.scaled), at = /^(?:and|y|e|et|aur)$/.test(after) && cutsIt(w[i + n + 1] ?? ';', w[i + n + 2]) ? i + n + 1 : cutsIt(after, w[i + n + 1]) ? i + n : cutsIt(before) ? i - 1 : -1;
      if (big && at >= 0) { cuts.push({ w, from: i, to: i + n, at, table }); i = Math.max(i + n - 1, at); while (w[i + 1] && parseAmount(w[i + 1], usual) && !/\d/.test(w[i + 1])) i++; break; }
      if (ALONE.has(w[i]) && strange(before) && /\p{L}/u.test(before)) { out.push({ ...a, text: phrase, sure: false }); i += n - 1; break; }   // "umpteen hundred", "chai sau": believed only when the reader says so too
      out.push({ ...a, text: phrase, sure: /\d/.test(phrase) || w.slice(i, i + n).some((x) => ALONE.has(x)) || (n > 1 && w.slice(i, i + n).some((_, k, all) => worth(all.slice(0, k + 1).join(' '))?.scaled)) }); i += n - 1; break; }
  }
  return { sums: out, cuts };
}
type Parts = ReturnType<typeof scan>;
/** Every amount in a sentence. Always the longest phrase: "paune do sau" is 175, and never also "do sau", 200. One that is cut in two is not among them.
 *  `sure` is false for a lone number word, because "do" is also "give" and "one" is also "that one". */
export const amountsIn = (text: string, usual = 'INR'): Parts['sums'] => scan(text, usual).sums;
/** Is this what was said, with one slip mended? "Dos mil trecientos" and 2300. Then it may be offered, and it is never filed by itself. */
export function mended(text: string, amount: string, usual = 'INR'): boolean {
  const got = parseAmount(amount, usual); if (!got) return false;
  return scan(text, usual).cuts.some(({ w, from, to, at, table }) => slipOf(w[at], table).some((x) => { const a = Math.min(from, at), b = Math.max(to, at + 1); for (let end = b; end <= Math.min(w.length, b + 5); end++) if (parseAmount([...w.slice(a, at), x, ...w.slice(at + 1, end)].join(' '), usual)?.minor === got.minor) return true; return false; }));
}

const SCALE: [RegExp, NonNullable<Measure['unit']>, number][] = [
  [/^(?:kgs?|kilos?)$/, 'g', 1000], [/^(?:g|grams?)$/, 'g', 1], [/^(?:lbs?|pounds)$/, 'g', 453.592],
  [/^(?:kms?|k)$/, 'm', 1000], [/^(?:m|met(?:er|re)s?)$/, 'm', 1], [/^miles?$/, 'm', 1609.344],
  [/^(?:h|hrs?|hours?|ghante?)$/, 'min', 60], [/^(?:mins?|minutes?)$/, 'min', 1],
];
/** "Fifteen units", "sixty four point two", "do goli": the number that was said, as a figure. */
function figured(s: string): string {
  if (/^\d/.test(s)) return s; const w = s.split(/\s+/);
  for (let n = Math.min(5, w.length); n > 0; n--) { const v = number(w.slice(0, n).join(' '), 'INR'); if (v === null) continue; const rest = w.slice(n); if (rest[0] in NUM || /^(?:over|by|upon|and)$/.test(rest[0] ?? '')) return s;              // "one ten over seventy" is nobody's 1
    const dot = rest[0] === 'point' || rest[0] === 'dashamlav' ? rest.slice(1).findIndex((x) => !(x in NUM) || NUM[x] > 9) : -2, far = dot === -1 ? rest.length - 1 : dot; if (far > 0) return [`${v}.${rest.slice(1, far + 1).map((x) => NUM[x]).join('')}`, ...rest.slice(far + 1)].join(' '); return [String(v), ...rest].join(' '); }
  return s;
}
/** A reading, not money: 64.2 kg, 5.2 km, 110, 101.4, 140/90. A pair is kept as said: nothing is divided. */
export function parseMeasure(raw: string): Measure | null {
  const low = plain(raw).trim(), read = figured(low), own = raw.trim().split(/\s+/), more = read.split(' ').length - 1;
  // The unit stays in the letters it was said in.
  const text = read !== low && /[\u0900-\u0d7f]/.test(raw) && more ? [read.split(' ')[0], ...own.slice(-more)].join(' ') : read, pair = text.match(/^(\d{2,3})\s*(?:\/|over|by)\s*(\d{2,3})/); if (pair) return { text: `${pair[1]}/${pair[2]}` };
  const m = text.match(/^(\d[\d,]*(?:\.\d+)?)\s*([a-z°%]*)/); if (!m) return null;
  const n = +m[1].replace(/,/g, ''), unit = SCALE.find(([re]) => re.test(m[2]));
  if (unit) return { text, n: Math.round(n * unit[2]), unit: unit[1] };
  return Number.isInteger(n) ? { text, n, unit: 'count' } : { text, n: Math.round(n * 10), unit: 'tenth' };
}
/** What a goal aims for, when that is kilos, kilometres or hours and no sum of money. "10k", "2m" and "pounds" are money, unless the words are about a run or a weight. */
export function goalIn(a: { what: string; gloss: string; amount: string }, said: string): Measure | undefined {
  const m = parseMeasure(a.amount), body = /\b(run|running|walk|walking|jog|jogging|cycle|cycling|swim|swimming|weigh|weight|wazan|marathon)\b/i.test(`${a.what} ${a.gloss} ${said}`);
  return m?.unit && ['g', 'm', 'min'].includes(m.unit) && (body || !/\d\s*(k|m|pounds)$/i.test(a.amount.trim())) ? m : undefined;
}
