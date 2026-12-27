// Money is a whole number of the currency's smallest unit, plus its ISO code. Never a decimal number, never a bare figure.
// The number of decimals comes from this pinned table (ISO 4217, list of 17 September 2026) and not from Intl: Intl gives display
// habits (HUF 0, IDR 0, IQD 0), and a browser update could change them, which would change what a stored number means.
export interface Money { n: number; unit: string }

const ISO: Record<number, string> = {
  0: 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF',
  2: `AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BMD BND BOB BOV BRL BSD BTN BWP BYN BZD CAD CDF CHE CHF CHW CNY COP COU CRC CUP CVE CZK DKK DOP DZD EGP ERN
    ETB EUR FJD FKP GBP GEL GHS GIP GMD GTQ GYD HKD HNL HTG HUF IDR ILS INR IRR JMD KES KGS KHR KPW KYD KZT LAK LBP LKR LRD LSL MAD MDL MGA MKD MMK MNT MOP MRU MUR
    MVR MWK MXN MXV MYR MZN NAD NGN NIO NOK NPR NZD PAB PEN PGK PHP PKR PLN QAR RON RSD RUB SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT
    TOP TRY TTD TWD TZS UAH USD USN UYU UZS VED VES WST XAD XCD XCG YER ZAR ZMW ZWG`,
  3: 'BHD IQD JOD KWD LYD OMR TND',
  4: 'CLF UYW',
};
const DIGITS = new Map(Object.entries(ISO).flatMap(([d, codes]) => codes.split(/\s+/).map((c) => [c, Number(d)] as const)));
export const isCurrency = (code: string) => DIGITS.has(code);
/** How many decimals a currency has. Throws on a code that is not on the list: a guess here would be a wrong amount. */
export function digitsOf(unit: string): number {
  const d = DIGITS.get(unit); if (d === undefined) throw new Error('not a currency'); return d;
}

/** "1,23,456.78" to 12345678, from the text's own digits. Null for anything it cannot read exactly: "1.234,56" where the point is the decimal mark, "1.005" in rupees. */
export function parseMinor(text: string, unit: string, decimal: '.' | ',' = '.'): number | null {
  const d = digitsOf(unit), group = decimal === '.' ? ',' : '.';
  const [whole, frac = '', more] = text.replace(/[\s'\u00a0\u202f]/g, '').split(decimal);
  if (more !== undefined || !/^\d*$/.test(frac) || frac.length > d || (text.includes(decimal) && !frac)) return null;
  const parts = whole.split(group);
  const grouped = parts.length === 1 ? /^\d+$/.test(whole) : /^\d{1,3}$/.test(parts[0]) && parts.slice(1, -1).every((p) => /^\d{2,3}$/.test(p)) && /^\d{3}$/.test(parts.at(-1)!);
  if (!grouped) return null;
  const n = Number(parts.join('') + frac.padEnd(d, '0'));
  return Number.isSafeInteger(n) ? n : null;
}

const DECIMAL = /^\d+(\.\d+)?$/;
/** n × mul ÷ div, moved from one currency's decimals to another's, and rounded once, half away from zero. BigInt only in here. */
function scale(n: number, from: string, to: string, mul: string, div = '1'): number {
  if (!DECIMAL.test(mul) || !DECIMAL.test(div) || !/[1-9]/.test(div)) throw new Error('not a rate');
  const [mi, mf = ''] = mul.split('.'), [di, df = ''] = div.split('.');
  const num = BigInt(n) * BigInt(mi + mf) * 10n ** BigInt(digitsOf(to) + df.length), den = BigInt(di + df) * 10n ** BigInt(digitsOf(from) + mf.length);
  const abs = num < 0n ? -num : num, q = Number((abs * 2n + den) / (den * 2n));
  if (!Number.isSafeInteger(q)) throw new Error('too large');
  return num < 0n && q ? -q : q;
}
/** One currency into another at a dated rate. `rate` is text: one unit of the money's own currency is worth that many of `to`. */
export const convert = (m: Money, to: string, rate: string): Money => ({ n: scale(m.n, m.unit, to, rate), unit: to });

/** A day's table, fetched whole so that the request does not show where someone travelled. `per`: how many of each currency one `base` buys. */
export interface Rates { day: string; base: string; source: string; per: Record<string, string> }
/** An estimate, always to be shown with "about": a card's own rate has a markup in it. Undefined when the table does not have the currency. */
export function estimate(m: Money, to: string, r: Rates): Money | undefined {
  if (m.unit === to) return m;
  const of = (u: string) => (u === r.base ? '1' : r.per[u]), a = of(m.unit), b = of(to);
  return a && b ? { n: scale(m.n, m.unit, to, b, a), unit: to } : undefined;
}

/** Shares that add up to exactly the whole: ₹100 in three is 33.34, 33.33, 33.33. The leftover goes to the largest remainders, first come first. */
export function split(n: number, weights: number[]): number[] {
  const W = weights.reduce((a, b) => a + b, 0), abs = BigInt(Math.abs(n));
  if (!weights.length || !weights.every((w) => Number.isSafeInteger(w) && w >= 0) || W <= 0) throw new Error('weights must be whole numbers, with one above zero');
  const raw = weights.map((w) => abs * BigInt(w)), out = raw.map((r) => Number(r / BigInt(W)));
  const left = Math.abs(n) - out.reduce((a, b) => a + b, 0), rest = raw.map((r, i) => [r % BigInt(W), i] as const).sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] > b[0] ? -1 : 1));
  for (const [, i] of rest.slice(0, left)) out[i]++;
  return n < 0 ? out.map((x) => (x ? -x : 0)) : out;
}
