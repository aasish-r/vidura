// Money is { minor: integer, cur: 'INR' }. Never a float, never a bare number.
// Minor units come from this pinned ISO 4217 table, NOT from Intl: Intl gives display habits (HUF 0, IDR 0, IQD 0),
// and they can change with a browser update, which would silently change what a stored integer means.
const NOT_TWO = { 0: 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF', 3: 'BHD IQD JOD KWD LYD OMR TND', 4: 'CLF UYW' };
const DIGITS = new Map(Object.entries(NOT_TWO).flatMap(([d, list]) => list.split(' ').map((c) => [c, Number(d)])));
export const digitsOf = (cur) => DIGITS.get(cur) ?? 2;

const SYMBOLS = { '₹': 'INR', 'rs': 'INR', 'rs.': 'INR', 'inr': 'INR', '$': null }; // "$" alone is ambiguous on purpose

// "1,23,456.78" / "1,234.5" / "500" -> minor units, from the text itself. Rejects what it cannot read exactly.
export function parseMinor(text, cur) {
  const d = digitsOf(cur);
  const t = text.replace(/[\s,]/g, '');
  const m = /^(\d+)(?:\.(\d+))?$/.exec(t);
  if (!m) return null;
  const frac = m[2] ?? '';
  if (frac.length > d && /[1-9]/.test(frac.slice(d))) return null;
  const minor = Number(m[1] + frac.slice(0, d).padEnd(d, '0'));
  return Number.isSafeInteger(minor) ? minor : null;
}
export function currencyOf(token) {
  const k = token.trim().toLowerCase();
  if (k in SYMBOLS) return SYMBOLS[k];
  return /^[a-z]{3}$/.test(k) ? k.toUpperCase() : null;
}

// rate is a decimal STRING, "one unit of from = rate units of to". Rounds half away from zero, once.
export function convert(minor, from, to, rate) {
  const [i, f = ''] = rate.split('.');
  const num = BigInt(i + f) * BigInt(minor) * 10n ** BigInt(digitsOf(to));
  const den = 10n ** BigInt(f.length + digitsOf(from));
  const neg = num < 0n, a = neg ? -num : num;
  const q = (a * 2n + den) / (den * 2n);
  return Number(neg ? -q : q);
}

// Split without losing a paisa: largest remainder first, ties by position.
export function split(minor, weights) {
  const W = weights.reduce((a, b) => a + b, 0), s = Math.sign(minor) || 1, abs = Math.abs(minor);
  const raw = weights.map((w) => (BigInt(abs) * BigInt(w)));
  const out = raw.map((r) => Number(r / BigInt(W)));
  let left = abs - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r % BigInt(W), i]).sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] > b[0] ? -1 : 1))
    .slice(0, left).forEach(([, i]) => out[i]++);
  return out.map((x) => x * s);
}

export function show(minor, cur, { exact = false, locale = 'en-IN' } = {}) {
  const d = digitsOf(cur), p = 10 ** d;
  const digits = exact && minor % p !== 0 ? d : 0;
  return new Intl.NumberFormat(locale, { style: 'currency', currency: cur, minimumFractionDigits: digits, maximumFractionDigits: digits })
    .format(minor / p); // the only float in the file, and it goes straight to the screen
}
