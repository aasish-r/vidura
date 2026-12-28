// Turns the words of an amount into whole smallest units. No model does this sum.
// "1.2 lakh", "1,20,000", "18k", "2 x 350", "840/2", "two thousand three hundred", "dhai hazaar", "45 euros", "KSh 4,500", "12,50 €"
import type { Measure, Money } from './acts.ts';
import { ascii } from './secrets.ts';

const UNIT: Record<string, number> = { sau: 100, hundred: 100, k: 1e3, hazaar: 1e3, hazar: 1e3, hajar: 1e3, thousand: 1e3, lakh: 1e5, lac: 1e5, lakhs: 1e5, l: 1e5, crore: 1e7, crores: 1e7, cr: 1e7, m: 1e6, mn: 1e6, million: 1e6 };
/** The only units that mean something with no number before them: "sau rupaye", "a thousand". */
const ALONE = new Set('sau hundred hazaar hazar hajar thousand lakh lac crore'.split(' '));
const NUM: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20, pachees: 25, tees: 30, chalis: 40, pachas: 50, sattar: 70, assi: 80, nabbe: 90,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
/** Hindi says "half more", "a quarter more" and "a quarter less" before the number they change. */
const SHIFT: Record<string, number> = { sadhe: 0.5, saadhe: 0.5, sava: 0.25, sawa: 0.25, paune: -0.25 }, HALVES: Record<string, number> = { dhai: 2.5, dedh: 1.5 };

/** What a sign or a word can stand for. `family`: it is the person's own currency when that is one of these.
 *  `ask`: no country leads, so for anybody else it is asked and never guessed. With no `ask` it means the first: "dollars" said in Delhi are American, and stand on the row to be seen. */
const SIGNS: { re: RegExp; is: string; family?: string; ask?: string }[] = [
  { re: /r\$|\breais\b|\breal\b|\bbrl\b/, is: 'BRL' }, { re: /₹|\binr\b/, is: 'INR' },
  { re: /\brs\b\.?|\brupees?\b|\brupaye?\b|\brupiya\b/, is: 'INR', family: 'INR PKR LKR NPR MUR SCR', ask: 'INR PKR LKR' },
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

/** `among`: the word names no country and the person's own money is none of these. Then `minor` and `currency` are only a stand-in, and the person is asked. */
export type Parsed = Money & { among?: Money[] };
export function parseAmount(raw: string, usual = 'INR'): Parsed | null {
  let s = closed(ascii(String(raw)).toLowerCase()).replace(/\b(about|around|roughly|approx|or so|only|total|almost|nearly|cash)\b\.?/g, ' ').trim(), currency = usual, ask: string[] | undefined;
  if (!s) return null;
  for (const { re, is, family, ask: from } of SIGNS) if (re.test(s)) { const own = family?.split(' ').includes(usual); currency = own ? usual : is; ask = own ? undefined : from?.split(' '); s = s.replace(re, ' ').trim(); break; }
  const code = s.match(CODE); if (code) { ask = undefined; currency = code[1].toUpperCase(); s = s.replace(CODE, ' ').trim(); }
  const op = s.match(/^(.+?)\s*([×*/]|(?<=\d\s?)x(?=\s?\d)|(?<=\s)x(?=\s))\s*(.+)$/);                             // the x in "sixteen" multiplies nothing
  let v = op ? null : number(s, currency);
  if (op) { const a = number(op[1], currency), b = number(op[3], currency); if (a === null || b === null || (op[2] === '/' && b === 0)) return null; v = op[2] === '/' ? a / b : a * b; }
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
    else if (t in UNIT && (cur !== null || ALONE.has(t))) { total += ((cur ?? 1) + shift) * UNIT[t]; cur = null; shift = 0; scaled = true; }
    else return null;                                              // anything unknown: refuse, never guess
  }
  if (cur !== null) total += cur + shift; else if (!scaled) return null;
  return Number.isFinite(total) ? total : null;
}
/** "7 240 kr": a gap for thousands, as Sweden, France and Poland write it. Only beside a word for money: "bus 7 240" is two numbers. */
const COINS = String.raw`(?:kr\b|sek|nok|dkk|€|euros?|eur|zł|francs?|chf|usd|\$|£)`, GAPS = new RegExp(String.raw`(?<![\d.,])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?=(?:,\d{1,2})?[ \u00a0\u202f]?${COINS})|(?<=(?:€|£|\$|kr\.?|zł)[ \u00a0]?)\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)`, 'giu');
const closed = (s: string): string => s.replace(GAPS, (m) => m.replace(/\D/g, ''));
/** Every amount in a sentence. Always the longest phrase: "two thousand three hundred" is one sum. A sentence that ends parts two numbers, and so does a comma before a figure. */
export function amountsIn(text: string, usual = 'INR'): Parsed[] {
  const w = closed(ascii(text).toLowerCase()).replace(/(?<=\d)[.,;](?=\s)|[,;](?=\s+\d)/g, ' ; ').replace(/[?!:"“”()|]|[.,](?=\s|$)/g, ' ').split(/\s+/).filter(Boolean), out: Parsed[] = [];
  const fits = (x: string) => /[\d×*/]/.test(x) || x === 'x' || x === 'and' || x.split('-').every((y) => y in NUM || y in UNIT || y in SHIFT || y in HALVES) || CODE.test(x) || SIGNS.some(({ re }) => re.test(x));
  for (let i = 0; i < w.length; i++) { let n = 0; while (n < 12 && i + n < w.length && fits(w[i + n])) n++; for (; n > 0; n--) { const a = parseAmount(w.slice(i, i + n).join(' '), usual); if (a) { out.push(a); i += n - 1; break; } } }
  return out;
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
    const dot = rest[0] === 'point' ? rest.slice(1).findIndex((x) => !(x in NUM) || NUM[x] > 9) : -2, far = dot === -1 ? rest.length - 1 : dot; if (far > 0) return [`${v}.${rest.slice(1, far + 1).map((x) => NUM[x]).join('')}`, ...rest.slice(far + 1)].join(' '); return [String(v), ...rest].join(' '); }
  return s;
}
/** A reading, not money: 64.2 kg, 5.2 km, 110, 101.4, 140/90. A pair is kept as said: nothing is divided. */
export function parseMeasure(raw: string): Measure | null {
  const text = figured(ascii(raw).toLowerCase().trim()), pair = text.match(/^(\d{2,3})\s*(?:\/|over|by)\s*(\d{2,3})/); if (pair) return { text: `${pair[1]}/${pair[2]}` };
  const m = text.match(/^(\d[\d,]*(?:\.\d+)?)\s*([a-z°%]*)/); if (!m) return null;
  const n = +m[1].replace(/,/g, ''), unit = SCALE.find(([re]) => re.test(m[2]));
  if (unit) return { text, n: Math.round(n * unit[2]), unit: unit[1] };
  return Number.isInteger(n) ? { text, n, unit: 'count' } : { text, n: Math.round(n * 10), unit: 'tenth' };
}
