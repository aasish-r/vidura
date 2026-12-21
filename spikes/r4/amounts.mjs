// Turns the words of an amount into integer minor units. No model does this sum.
// "1.2 lakh", "1,20,000", "18k", "2 x 350", "840/2", "dhai hazaar", "paune do sau", "45 euros"
const UNIT = { sau: 100, hundred: 100, k: 1e3, hazaar: 1e3, hazar: 1e3, hajar: 1e3, thousand: 1e3, lakh: 1e5, lac: 1e5, lakhs: 1e5, l: 1e5, crore: 1e7, cr: 1e7, m: 1e6, million: 1e6 };
const NUM = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10, bees: 20, tees: 30, pachas: 50,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, fifty: 50 };
const CUR = [[/₹|\brs\b\.?|\binr\b|rupees?|rupaye?|rupiya|रुपये|रुपए/iu, 'INR'], [/€|\beuros?\b|\beur\b/i, 'EUR'], [/£|\bpounds?\b|\bgbp\b/i, 'GBP'], [/\$|\bdollars?\b|\busd\b/i, 'USD']];
const DIGITS = 2; // INR, EUR, GBP and USD all have two; R5 owns the full table

export function parseAmount(raw, fallback = 'INR') {
  let s = String(raw).toLowerCase().replace(/\b(about|around|roughly|approx|or so|only|total)\b\.?/g, ' ').trim(), currency = fallback;
  if (!s) return null;
  for (const [re, c] of CUR) if (re.test(s)) { currency = c; s = s.replace(re, ' '); }
  const op = s.match(/^(.+?)\s*([x×*/])\s*(.+)$/);
  let v;
  if (op) {
    const a = plain(op[1]), b = plain(op[3]);
    if (a == null || b == null || (op[2] === '/' && b === 0)) return null;
    v = op[2] === '/' ? a / b : a * b;
  } else v = plain(s);
  return v == null ? null : { minor: Math.round(v * 10 ** DIGITS), currency };
}

function plain(s) {
  s = s.replace(/(\d),(?=\d)/g, '$1').replace(/(\d)([a-z])/g, '$1 $2');
  let total = 0, cur = null, shift = 0, mult = null; // shift: sadhe +.5, sava +.25, paune -.25
  for (const t of s.split(/[\s-]+/).filter(Boolean)) {
    if (/^\d+(\.\d+)?$/.test(t)) cur = +t;
    else if (t in NUM) cur = NUM[t];
    else if (/^(dhai|dhaai)$/.test(t)) cur = 2.5;
    else if (/^(dedh|derh)$/.test(t)) cur = 1.5;
    else if (/^(sadhe|saadhe)$/.test(t)) shift = 0.5;
    else if (/^(sava|sawa)$/.test(t)) shift = 0.25;
    else if (/^(paune|pone)$/.test(t)) shift = -0.25;
    else if (t in UNIT) { mult = UNIT[t]; total += ((cur ?? 1) + shift) * mult; cur = null; shift = 0; }
    else return null; // anything unknown: refuse, never guess
  }
  if (cur != null) total += cur + shift;
  else if (mult == null) return null;
  return total;
}

// Every amount in a sentence, as values. Always the longest phrase: "paune do sau" is 175 and never also "do sau", 200.
export function amountsIn(text) {
  const w = String(text).toLowerCase().replace(/(\d),(?=\d)/g, '$1').replace(/[?!;:"“”()]|[.,](?=\s|$)/g, ' ').split(/\s+/).filter(Boolean), out = [];
  for (let i = 0; i < w.length; i++) for (let n = Math.min(6, w.length - i); n > 0; n--) {
    const a = parseAmount(w.slice(i, i + n).join(' '));
    if (a) { out.push(a.minor); i += n - 1; break; }
  }
  return out;
}
