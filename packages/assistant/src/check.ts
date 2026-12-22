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
  const got = parseAmount(money[0].amount, usual); if (got && got.minor === heard[0].minor && got.currency === heard[0].currency) return r;
  return { ...r, acts: r.acts.map((a) => (a === money[0] ? { ...a, amount: `${heard[0].minor / 10 ** decimals(heard[0].currency)} ${heard[0].currency.toLowerCase()}` } : a)) };
}

/** Who owes whom, from the plainest way of saying it. A reading that has it backwards would be the worst kind of wrong, so code reads it too. */
export function owed(r: Reading, said: string): Reading {
  const turned = (a: Act): Act => {
    // "Paid Kiran back" is money that went out, whichever way the model took it.
    if ((a.do === 'receive' || a.do === 'lend') && a.who && new RegExp(`\\b(i )?(paid|gave|returned) ${a.who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} back\\b`, 'i').test(said)) return { ...a, do: 'spend' };
    if ((a.do !== 'lend' && a.do !== 'borrow') || !a.who) return a;
    const who = a.who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), theirs = new RegExp(`\\b${who}\\b (still )?owes? me\\b`, 'i').test(said), mine = new RegExp(`\\bi (still )?owe ${who}\\b`, 'i').test(said);
    return theirs === mine ? a : { ...a, do: theirs ? 'lend' : 'borrow' };
  };
  return { ...r, acts: r.acts.map(turned) };
}

const MOVED = new Set(['spend', 'receive', 'lend', 'borrow']);
/** Asked about money that may already have moved: that is for the records to answer. Anything else is a choice still open. */
const BEFORE = /\b(did|have|has|had|was|were|paid|spent|bought|gave|got|received|lent|borrowed|how much|how many|kitn[aei]|tha|thi|kab|liya|liye|diya|diye|kiya|kiye|hua|hue|gaya|gaye)\b/i;
/** The parts of a sentence that ask. A question mark ends one, and so does a "kya" with no mark. A comma does not part them: "paid 600, can I still go?" asks as a whole. */
const parts = (said: string): { text: string; asks: boolean }[] => (said.match(/[^.!?\n;؟？]+[.!?;؟？]*(?:(?<=\d\.)\d[^.!?\n;؟？]*[.!?;؟？]*)*/g) ?? [said]).map((text) => ({ text, asks: /[?؟？]\s*$/.test(text) || /\bkya\s*[.!]*\s*$/i.test(text) || /^\s*(should|shall|can|could) i\b/i.test(text) }));
/** A question never files money. "Lend Kiran 50,000?" once became a loan nobody had made. What asks is weighed, or looked up, and only a plain statement beside it is filed. */
export function unasked(r: Reading, said: string, usual: string): Reading {
  const all = parts(said), asking = all.filter((p) => p.asks); if (!asking.length || !r.acts.some((a) => MOVED.has(a.do))) return r;
  const told = all.filter((p) => !p.asks).map((p) => p.text).join(' . '), about = asking.map((p) => p.text).join(' '), acts: Act[] = [], has = (text: string, a: Act) => amountsIn(text, usual).length > 0 && heard(a, text, usual);
  // The amount stands in a plain statement. When the question holds the same amount, the thing itself must be in the statement and not in the question.
  const words = (a: Act) => (`${a.what} ${a.who}`.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? []), there = (a: Act) => words(a).some((w) => told.toLowerCase().includes(w)) && !words(a).some((w) => about.toLowerCase().includes(w));
  const stated = (a: Act) => (a.amount ? has(told, a) && (!has(about, a) || there(a)) : there(a));
  for (const a of r.acts) {
    if (!MOVED.has(a.do) || stated(a)) { acts.push(a); continue; }
    if (r.acts.some((x) => ['choice', 'ask_records', 'ask_words', 'ask_known', 'cannot', 'care'].includes(x.do)) || acts.some((x) => x.do === 'choice' || x.do === 'ask_records')) continue;   // already asked
    acts.push({ ...a, do: BEFORE.test(about) ? 'ask_records' : 'choice' });
  }
  return { acts, unsure: acts.some((a) => MOVED.has(a.do)) ? r.unsure : 'none' };
}
const FILLER = /^(the|my|our|for|and|pay|paid|bill|bills|book|call|order|money|ka|ki|ke|ko|wala|wali|aaj|today|done)$/;
const named = (s: string) => (s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => w.length > 2 && !FILLER.test(w));
/** "Bijli ka bill bhar diya", with no amount, ticks off the open bill. It is not spending with the amount left out. `open`: titles of what is open on this phone. */
export function ticked(r: Reading, said: string, open: string[], usual: string): Reading {
  if (amountsIn(said, usual).some((x) => x.sure) || /[?]/.test(said)) return r;
  const one = (a: Act) => { const w = [...new Set([...named(a.what), ...named(a.gloss)])], bill = /\b(bills?|rent|fees?|premium|emi|recharge|kiraya|tax)\b/i, of = open.filter((o) => { const t = named(o); return w.some((x) => t.includes(x)); }); return of.length === 1 && (bill.test(`${a.what} ${a.gloss}`) || bill.test(of[0])); };
  const acts = r.acts.map((a) => (a.do === 'spend' && !a.amount && one(a) ? { ...a, do: 'done' as const, day: '' } : a));
  return { acts, unsure: ['what', 'amount'].includes(r.unsure) && acts.every((a) => a.do === 'done' && one(a)) ? 'none' : r.unsure };
}

/** Was this amount said, or is it a sum over one that was? An amount nobody said is taken out, and Vidura asks. */
export function heard(a: Act, said: string, usual: string): boolean {
  if (!a.amount) return true;
  const all = amountsIn(said, usual).map((h) => h.minor), got = parseAmount(a.amount, usual);
  if (MEASURED.has(a.do)) { const n = parseMeasure(a.amount)?.text.match(/^\d[\d,]*(?:\.\d+)?/)?.[0].replace(/,/g, ''); return Boolean(n && said.replace(/(\d),(?=\d)/g, '$1').includes(n)) || Boolean(got && all.includes(got.minor)); }
  if (!got) return false;
  const parts = a.amount.split(/[x×*/]/).map((p) => parseAmount(p, usual)?.minor ?? 0);                   // a sum: its larger part must have been said
  return all.includes(got.minor) || (parts.length > 1 && all.includes(Math.max(...parts)));
}

/** Counts and days written out as words. The model gets them behind ids, so one it was not given is its own. "One" and the Hindi "do" are left out: both are everyday words. */
const COUNTED = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|thousand|twice|thrice|half|teen|chaar|paanch|chhe|saat|aath|nau|das|dono baar)\b/gi, DAYS = /\b(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|January|February|March|April|June|July|August|September|October|November|December|tomorrow|yesterday)\b/g;
/** Sentences, not counting a short answer that opens the line: "Not yet." */
const sentences = (s: string): number => s.split(/[.?](?:\s|$)/).filter((x) => x.trim()).filter((x, i) => i > 0 || x.trim().split(/\s+/).length > 3).length;
/** voice.md says about 30. A little over is not worth losing a good line for. */
export const LONGEST_LINE = 36;
/** A line a model wrote for Vidura to say. `ids`: what it may name. `quotes`: their own words, which may be repeated exactly. `given`: the texts it was shown, where a name such as "Q4 plan" may hold a digit. Returns what is wrong. */
export function lineFaults(line: string, ids: Iterable<string>, quotes: string[] = [], given: string[] = []): string[] {
  const bad: string[] = [], known = new Set([...ids, 'address']); let bare = line;
  for (const m of line.matchAll(/\{([^}]*)\}/g)) if (!known.has(m[1])) bad.push(`unknown id ${m[1]}`);
  for (const m of line.matchAll(/["“]([^"”]+)["”]/g)) { const q = m[1].replace(/[.,]$/, ''); if (quotes.some((x) => x.includes(q))) bare = bare.replace(m[0], ''); else bad.push('a quotation nobody said'); }
  bare = bare.replace(/\{[^}]*\}/g, '');
  if (!line.trim()) bad.push('empty');
  if (/\p{Nd}/u.test(bare.replace(/\b\p{L}+\d+\b/gu, (w) => (/^(?:P|N|PLACE)\d{1,2}$/.test(w) || given.some((g) => g.includes(w)) ? '' : w)))) bad.push('a figure of its own');
  if (/https?:|www\.|\]\(|[<>*_#`]/.test(bare)) bad.push('a link or markup');
  if (/[!;—–]|\p{Extended_Pictographic}/u.test(bare)) bad.push('punctuation Vidura does not use');
  if ((line.match(/\{address\}/g) ?? []).length > 1 || /\b(madam|sir|ma'am)\b/i.test(bare)) bad.push('address');
  if (sentences(bare) > 2 || line.split(/\s+/).length > LONGEST_LINE) bad.push('too long');
  const seen = given.join(' ').toLowerCase(), own = (re: RegExp) => (bare.match(re) ?? []).some((w) => !seen.includes(w.toLowerCase()));
  if (own(COUNTED)) bad.push('a count of its own'); if (own(DAYS)) bad.push('a day of its own');
  const o = oversteps(bare); if (o) bad.push(o);
  return bad;
}
