// What the phone checks before it believes a model. A failed check never writes anything: the sentence is kept as words.
import { type Act, type Reading, UNSURE, VERBS } from './acts.ts';
import { amountsIn, decimals, parseAmount, parseMeasure } from './amounts.ts';
import { oversteps } from './limits.ts';

const FIELDS = ['what', 'gloss', 'who', 'amount', 'day', 'time', 'until', 'repeat'] as const;
const REPEATS = ['', 'daily', 'weekdays', 'weekly', 'monthly'];
/** No act here has a number that is money. */
const MEASURED = new Set(['log', 'track']);
const clip = (s: string) => s.replace(/\p{Cc}/gu, ' ').trim().slice(0, 200);

/** The shape, whatever wrote it. Verbs may come back in another case: the API promises the shape, not the capitals. */
export function toReading(out: unknown): Reading | null {
  const o = out as { acts?: unknown; unsure?: unknown } | null; if (!o || !Array.isArray(o.acts) || o.acts.length > 8) return null;
  const acts: Act[] = [];
  for (const x of o.acts as Record<string, unknown>[]) {
    const verb = VERBS.find((v) => v === String(x?.do).toLowerCase()); if (!verb) return null;
    const a = { do: verb } as Act; for (const f of FIELDS) { if (typeof x[f] !== 'string') return null; a[f] = clip(x[f] as string); }
    a.repeat = a.repeat.toLowerCase(); if (!REPEATS.includes(a.repeat)) a.repeat = '';
    acts.push(a);
  }
  return { acts, unsure: UNSURE.find((u) => u === String(o.unsure).toLowerCase()) ?? 'none' };
}

/** One amount said and one amount read: code's own reading of the words wins. Models slip on "paune do sau"; code does not. */
export function settle(r: Reading, said: string, usual: string): Reading {
  const heard = amountsIn(said, usual).filter((h) => h.sure), money = r.acts.filter((a) => a.amount && !MEASURED.has(a.do));
  if (heard.length !== 1 || money.length !== 1 || r.acts.some((a) => a.amount && MEASURED.has(a.do)) || /[x×*/]/.test(money[0].amount)) return r;
  const got = parseAmount(money[0].amount, usual); if (got && got.minor === heard[0].minor) return r;
  return { ...r, acts: r.acts.map((a) => (a === money[0] ? { ...a, amount: `${heard[0].minor / 10 ** decimals(heard[0].currency)} ${heard[0].currency.toLowerCase()}` } : a)) };
}

/** Who owes whom, from the plainest way of saying it. A reading that has it backwards would be the worst kind of wrong, so code reads it too. */
export function owed(r: Reading, said: string): Reading {
  const turned = (a: Act): Act => {
    if ((a.do !== 'lend' && a.do !== 'borrow') || !a.who) return a;
    const who = a.who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), theirs = new RegExp(`\\b${who}\\b (still )?owes? me\\b`, 'i').test(said), mine = new RegExp(`\\bi (still )?owe ${who}\\b`, 'i').test(said);
    return theirs === mine ? a : { ...a, do: theirs ? 'lend' : 'borrow' };
  };
  return { ...r, acts: r.acts.map(turned) };
}

/** Every amount was said, or is a sum over one that was. `said` is the masked sentence the model saw. Returns what is wrong. */
export function doubts(r: Reading, said: string, usual: string): string[] {
  const bad: string[] = [], heard = amountsIn(said, usual).map((h) => h.minor), digits = said.replace(/(\d),(?=\d)/g, '$1');
  for (const a of r.acts) {
    if (!a.amount) continue;
    if (MEASURED.has(a.do)) { const m = parseMeasure(a.amount), n = m?.text.match(/^\d[\d,]*(?:\.\d+)?/)?.[0].replace(/,/g, ''); if (!m || !n || !digits.includes(n)) { if (!heard.includes(parseAmount(a.amount, usual)?.minor ?? -1)) bad.push(`reading ${a.amount}`); } continue; }
    const got = parseAmount(a.amount, usual); if (!got) { bad.push(`amount ${a.amount}`); continue; }
    if (heard.includes(got.minor)) continue;
    const parts = a.amount.split(/[x×*/]/).map((p) => parseAmount(p, usual)?.minor ?? 0);               // a sum: its larger part must have been said
    if (parts.length < 2 || !heard.includes(Math.max(...parts))) bad.push(`amount ${a.amount}`);
  }
  return bad;
}

/** A line a model wrote for Vidura to say. `ids`: what it may name. `quotes`: their own words, which may be repeated exactly. Returns what is wrong. */
export function lineFaults(line: string, ids: Iterable<string>, quotes: string[] = []): string[] {
  const bad: string[] = [], known = new Set([...ids, 'address']); let bare = line;
  for (const m of line.matchAll(/\{([^}]*)\}/g)) if (!known.has(m[1])) bad.push(`unknown id ${m[1]}`);
  for (const m of line.matchAll(/["“]([^"”]+)["”]/g)) { const q = m[1].replace(/[.,]$/, ''); if (quotes.some((x) => x.includes(q))) bare = bare.replace(m[0], ''); else bad.push('a quotation nobody said'); }
  bare = bare.replace(/\{[^}]*\}/g, '');
  if (!line.trim()) bad.push('empty');
  if (/\p{Nd}/u.test(bare.replace(/\b(?:P|N|PLACE)\d{1,2}\b/g, ''))) bad.push('a figure of its own');
  if (/https?:|www\.|\]\(|[<>*_#`]/.test(bare)) bad.push('a link or markup');
  if (/[!;—–]|\p{Extended_Pictographic}/u.test(bare)) bad.push('punctuation Vidura does not use');
  if ((line.match(/\{address\}/g) ?? []).length > 1 || /\b(madam|sir|ma'am)\b/i.test(bare)) bad.push('address');
  if ((bare.match(/[.?](\s|$)/g) ?? []).length > 2 || line.split(/\s+/).length > 40) bad.push('too long');
  const o = oversteps(bare); if (o) bad.push(o);
  return bad;
}
