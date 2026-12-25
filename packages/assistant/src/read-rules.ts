// What a sentence says plainly wins over what a model read in it: sums, whose they are, what is ticked off, and what was never said.
import { type Act, type Reading, UNSURE, VERBS } from './acts.ts';
import { amountsIn, decimals, goalIn, parseAmount, parseMeasure } from './amounts.ts';
import { parts } from './limits.ts';
import { everyday, weekdays } from './tongues.ts';

const FIELDS = ['what', 'gloss', 'who', 'amount', 'day', 'time', 'until', 'repeat'] as const;
const REPEATS = ['', 'daily', 'weekdays', 'weekly', 'monthly'];
/** No act here has a number that is money. */
const MEASURED = new Set(['log', 'track']);
/** A figure that is read off something, and no price: what was logged, and a goal in kilos or kilometres. */
const measured = (a: Act, said: string) => MEASURED.has(a.do) || (a.do === 'goal' && !!goalIn(a, said));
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
  // Whoever says nothing about a doubt has not said that there is none.
  if (typeof o.unsure !== 'string') return null;
  return { acts, unsure: UNSURE.find((u) => u === String(o.unsure).toLowerCase()) ?? 'none' };
}

/** One amount said and one amount read: code's own reading of the words wins. Models slip on "paune do sau"; code does not. */
export function settle(r00: Reading, said: string, usual: string): Reading { return settled(outOf(r00, said, usual), said, usual); }
const OF = /^\s*(?:is |was )?(?:out |only )?(?:of|from|de|von|di|sur|su|av|van|z|из)(?: (?:the|a|total|los|las|der|den|les|i|un total de|insgesamt|full))*\s*$/iu, PART_OF = /^\s*(?:mein se|me se|mai se|में से)(?: (?:sirf|bas|abhi))?\s*$/iu;
/** "84,300 of 1.1 lakh came through": what moved is the first, and the second is the whole it is a part of. Hindi says the whole first: "1.1 lakh mein se 84,300". */
function outOf(r: Reading, said: string, usual: string): Reading {
  const low = said.toLowerCase().replace(/[“”"]/g, ' '), all = amountsIn(said, usual).filter((x) => x.sure); if (all.length < 2) return r;
  let at = 0; const stand = all.map((x) => { const from = low.indexOf(x.text, at), i = from < 0 ? -1 : from; if (i >= 0) at = i + x.text.length; return { ...x, from: i, to: i + x.text.length }; }), pairs: [typeof stand[number], typeof stand[number]][] = [];
  stand.forEach((x, i) => { const y = stand[i + 1]; if (!y || x.from < 0 || y.from < 0) return; const gap = low.slice(x.to, y.from); if (OF.test(gap) && x.minor < y.minor) pairs.push([x, y]); else if (PART_OF.test(gap) && y.minor < x.minor) pairs.push([y, x]); });
  return pairs.length ? { ...r, acts: r.acts.map((a) => { const got = a.amount && !MEASURED.has(a.do) ? parseAmount(a.amount, usual) : null, p = got && pairs.find(([, whole]) => whole.minor === got.minor); return p && !r.acts.some((b) => b !== a && parseAmount(b.amount, usual)?.minor === p[0].minor) ? { ...a, amount: p[0].text } : a; }) } : r;
}
function settled(r0: Reading, said: string, usual: string): Reading {
  // "2 pens 1,780" was copied whole: the price is the larger figure.
  const price = (a: Act) => { if (!a.amount || measured(a, said) || parseAmount(a.amount, usual)) return a; const all = amountsIn(a.amount, usual).filter((x) => x.sure).sort((x, y) => y.minor - x.minor); return all.length > 1 && all[0].minor > all[1].minor ? { ...a, amount: all[0].text } : a; };
  const r = { ...r0, acts: r0.acts.map(price) };
  const heard = amountsIn(said, usual).filter((h) => h.sure), money = r.acts.filter((a) => a.amount && !measured(a, said));
  if (heard.length !== 1 || money.length !== 1 || r.acts.some((a) => a.amount && measured(a, said)) || /[×*/]|\dx\d|\d ?x ?\d| x /.test(money[0].amount)) return r;
  const got = parseAmount(money[0].amount, usual); if (got && got.minor === heard[0].minor && got.currency === heard[0].currency) return r;
  // Two readings of a sum in words, and nobody can tell which is right: a slip in the first or the last word of it looks like nothing at all. It is asked, with both to tap. Figures are figures, and there the phone's own reading stands.
  if (got && !/\d/.test(heard[0].text)) return { ...r, acts: r.acts.map((a) => (a === money[0] ? { ...a, amount: '', offers: got.among || heard[0].among ? [] : [got, heard[0]].map(({ minor, currency }) => ({ minor, currency })) } : a)) };
  // "Do sau aravai", of which only "do sau" can be read: the smaller half of what the reader copied is not the sum.
  const copied = money[0].amount.toLowerCase(), more = !got && copied.includes(heard[0].text) ? copied.replace(heard[0].text, ' ').match(/[\p{L}\p{M}]{3,}/gu) ?? [] : []; if (more.some((w) => !everyday(w) && !parseAmount(`1 ${w}`, usual))) return r;
  return { ...r, acts: r.acts.map((a) => (a === money[0] ? { ...a, amount: heard[0].among ? heard[0].text : `${heard[0].minor / 10 ** decimals(heard[0].currency)} ${heard[0].currency.toLowerCase()}` } : a)) };
}

/** Who owes whom, from the plainest way of saying it. A reading that has it backwards would be the worst kind of wrong, so code reads it too. */
export function owed(r: Reading, said: string): Reading {
  const turned = (a: Act): Act => {
    // "Paid Kiran back" is money that went out, whichever way the model took it.
    if ((a.do !== 'receive' && a.do !== 'lend' && a.do !== 'borrow') || !a.who) return a;
    const who = a.who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), says = (words: string) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${words}(?![\\p{L}\\p{M}\\p{N}])`, 'iu').test(said);   // a name may end in a letter that \b does not know: Zoë, मीरा
    // Read as borrowed, it is that only where nothing else in the sentence is about a debt: "Borrowed 600 from Kiran, paid Kiran back 200".
    if (says(`(?:paid|gave|returned) ${who} back`) && (a.do !== 'borrow' || !/\b(?:borrow\w*|ow(?:e|es|ed|ing)|loan|lent|took|got)\b/i.test(said))) return { ...a, do: 'spend' }; if (a.do === 'receive') return a;
    const theirs = says(`${who} (?:still )?owes? me`), mine = says(`i (?:still )?owe ${who}`);
    return theirs === mine ? a : { ...a, do: theirs ? 'lend' : 'borrow' };
  };
  return { ...r, acts: r.acts.map(turned) };
}

const MOVED = new Set(['spend', 'receive', 'lend', 'borrow']);
/** Asked about money that may already have moved: that is for the records to answer. Anything else is a choice still open. */
const BEFORE = /\b(did|have|has|had|was|were|paid|spent|bought|gave|got|received|lent|borrowed|how much|how many|kitn[aei]|tha|thi|kab|liya|liye|diya|diye|kiya|kiye|hua|hue|gaya|gaye)\b/i;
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
/** Where one thing said ends and the next begins. */
export const clauses = (said: string) => said.split(/[,;\n]|[.!?](?=\s|$)|\b(?:and|then|but|aur|phir|lekin|y|e)\b/i);
const SOLD = /(?<!\p{L})(?:sold(?! (?:me|us|out|at)\b)|becha|bechi|beche|bech (?:di|diya|diye|dali|dala)|vendí|vendi|vendimos|vendemos|vendu|verkauft|niliuza|nimeuza)(?!\p{L})/iu, BOUGHT = /\b(bought|paid|spent|kharid\w*|khareed\w*|compré|comprei)\b/i;
/** What was sold brought money in, whichever way the model took it. "He sold me a bike" is still a purchase. */
export function sold(r: Reading, said: string, usual: string): Reading {
  if (!SOLD.test(said)) return r; const sale = clauses(said).filter((c) => SOLD.test(c) && !BOUGHT.test(c)), all = !BOUGHT.test(said);
  const brought = (a: Act) => all || (a.amount ? sale.some((c) => amountsIn(c, usual).some((x) => x.minor === parseAmount(a.amount, usual)?.minor)) : false); return { ...r, acts: r.acts.map((a) => (a.do === 'spend' && brought(a) ? { ...a, do: 'receive' as const } : a)) };
}
const LATER = /\b(push(?:ed|ing)?(?![ -]?ups?\b)|postpone[ds]?|defer|delay|reschedule|shift|aage (?:kar|badha)\w*|khiska\w*|taal (?:do|de))\b/i, OFF = /\b(cancel\w*|drop|skip|delete|remove|scrap|forget|off|hata\w*|chhod\w*|rehne do|cancel kar\w*)\b/i;
/** To push a thing is to do it later. A task that was pushed and then dropped would be gone without anybody saying so. With no day it is asked for. */
export function pushed(r: Reading, said: string): Reading {
  const later = clauses(said).filter((c) => LATER.test(c) && !OFF.test(c)); if (!later.length) return r;
  const of = (a: Act) => !OFF.test(said) || later.some((c) => (`${a.what} ${a.who}`.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? []).some((w) => c.toLowerCase().includes(w))); return { ...r, acts: r.acts.map((a) => (a.do === 'drop' && of(a) ? { ...a, do: 'move' as const } : a)) };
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
  if (measured(a, said)) { const n = parseMeasure(a.amount)?.text.match(/^\d[\d,]*(?:\.\d+)?/)?.[0].replace(/,/g, ''); if (!/\d/.test(a.amount) && said.toLowerCase().includes(a.amount.toLowerCase())) return true; return Boolean(n && said.replace(/(\d),(?=\d)/g, '$1').includes(n)) || Boolean(got && all.includes(got.minor)); }
  if (!got) return false;
  const parts = a.amount.split(/[x×*/]/).map((p) => parseAmount(p, usual)?.minor ?? 0);                   // a sum: its larger part must have been said
  return all.includes(got.minor) || (parts.length > 1 && all.includes(Math.max(...parts)));
}
