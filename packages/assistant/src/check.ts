// What the phone checks before it believes a model. A failed check never writes anything: the sentence is kept as words.
import { type Act, type Reading, UNSURE, VERBS } from './acts.ts';
import { amountsIn, decimals, goalIn, parseAmount, parseMeasure } from './amounts.ts';
import { claimed } from './abroad.ts';
import { oversteps, parts } from './limits.ts';
import { smallSaid } from './numbers.ts';
import { foreign } from './tongues.ts';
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

/** Counts and days written out as words. The model gets them behind ids, so one it was not given is its own. "One" and the Hindi "do" are left out: both are everyday words.
 *  Each language has its own list, and a line is read with its own only: "das" is ten in Hindi, "the" in German and "of the" in Portuguese. */
const HINDI_COUNTS = 'teen|chaar|char|paanch|panch|chhe|chhah|chah|saat|aath|nau|das|dus|gyarah|barah|bees|dono baar', COUNTS: Record<string, RegExp> = { en: /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|thousand|twice|thrice|half)\b/gi };
COUNTS.hi = new RegExp(`${COUNTS.en.source.slice(0, -3)}|${HINDI_COUNTS})\\b`, 'gi');
const DAYS = /\b(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|January|February|March|April|June|July|August|September|October|November|December|tomorrow|yesterday)\b/g;
/** What a small count is worth, so that "teen baar" is right when the fact says "the last three times", and "three" when it says 3. */
const WORTH = new Map('two do dono twice|three teen thrice|four chaar char|five paanch panch|six chhe chhah chah|seven saat|eight aath|nine nau|ten das dus|eleven gyarah|twelve barah'.split('|').flatMap((row, i) => row.split(' ').map((w) => [w, i + 2] as const)));
/** The Hindi "do" is two only before something that is counted. In "what do I owe" it is not. */
const DO_IS_TWO = /\bdo (?=(?:baar|din|dino|dinon|raat|raaton|hafte|mahine|saal|ghante|minute|log|logon|cheez\w*|kaam|chai|dafa|jagah|bacche|goli)\b)/;
const worths = (seen: string): Set<number> => new Set([...seen.replace(/\bdo\b/g, ' ').matchAll(/[\p{L}\p{M}]+|(?<![\d.,/:])\d{1,2}(?![\d.,/:]*\d)/gu)].map((m) => WORTH.get(m[0]) ?? (/^\d/.test(m[0]) ? +m[0] : 0)).concat(DO_IS_TWO.test(seen) ? 2 : 0));
/** The same for a few other languages, from two on. "Dos" is two in Spanish and "of the" in Portuguese. */
const ELSEWHERE: Record<string, string> = { es: 'dos tres cuatro cinco seis siete ocho nueve diez once doce quince veinte cien mil', pt: 'dois tres quatro cinco seis sete oito nove dez onze doze quinze vinte cem mil duas três', fr: 'deux trois quatre cinq six sept huit neuf dix onze douze quinze vingt cent mille', de: 'zwei drei vier fünf sechs sieben acht neun zehn elf zwölf fünfzehn zwanzig hundert tausend', it: 'due tre quattro cinque sei sette otto nove dieci undici dodici quindici venti cento mille' };
for (const [lang, row] of Object.entries(ELSEWHERE)) COUNTS[lang] = new RegExp(`(?<!\\p{L})(${row.split(' ').join('|')})(?!\\p{L})`, 'giu');
/** "Dos" is worth 2 when the fact says 2. */
const worth = (w: string, lang: string): number => { const i = ELSEWHERE[lang]?.split(' ').indexOf(w) ?? -1; return i < 0 ? WORTH.get(w) ?? 0 : w === 'duas' ? 2 : w === 'três' ? 3 : i < 11 ? i + 2 : [15, 20, 100, 1000][i - 11] ?? 0; };
/** A word with a digit in it that is the name of a thing: a test, a vitamin, a quarter. */
const NAMED_SO = /^(hba1c|a1c|spo2|t3|t4|b6|b12|d2|d3|h1n1|q[1-4]|co2|mp3|4g|5g|3d)$/i;
/** Sentences, not counting a short answer that opens the line: "Not yet." */
const sentences = (s: string): number => s.split(/[.?](?:\s|$)/).filter((x) => x.trim()).filter((x, i) => i > 0 || x.trim().split(/\s+/).length > 3).length;
/** voice.md says about 30. A little over is not worth losing a good line for. */
export const LONGEST_LINE = 36;
const TELLS = /^(?:at|by|on|in|to|from|for|since|till|until|about|around|only|just|of|and|or|is|was|are|were|the|over|under|than|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*|(?:sun|mon|tue|wed|thu|fri|sat)\p{L}*)$/iu;
/** A line a model wrote for Vidura to say. `ids`: what it may name. `quotes`: their own words, which may be repeated exactly. `given`: the texts it was shown, where a name such as "Q4 plan" may hold a digit. Returns what is wrong. */
export function lineFaults(line: string, ids: Iterable<string>, quotes: string[] = [], given: string[] = [], lang?: string, typed = ''): string[] {
  const bad: string[] = [], seen = given.join(' ').toLowerCase(), shown = new Set(seen.match(/[\p{L}\p{N}]+/gu)), known = new Set([...ids, 'address']); let bare = line;
  for (const m of line.matchAll(/\{([^}]*)\}/g)) if (!known.has(m[1])) bad.push(`unknown id ${m[1]}`);
  for (const m of line.matchAll(/["“]([^"”]+)["”]/g)) { const q = m[1].replace(/[.,]$/, ''); if (quotes.some((x) => x.includes(q))) bare = bare.replace(m[0], ''); else bad.push('a quotation nobody said'); }
  bare = bare.replace(/\{[^}]*\}/g, '');
  // "Class at 9", said back word for word, is theirs.
  bare = bare.replace(/(?<!\p{L})(\p{L}{3,}) at \d{1,2}(?::\d{2})?(?![\p{N}%]|[.,:]\d)/giu, (m) => (new RegExp(`(?<!\\p{L})${m}(?!\\p{N}|[.,:]\\d)`, 'iu').test(seen) ? '' : m));
  // A small number that they typed themselves, "8 tonight", "he is only 3", is theirs and no figure of the writer's.
  bare = bare.replace(/(?<![\p{L}\p{N}.,:])(\d{1,2})(?![\p{L}\p{N}%]|[.,:]\d)( (?:min|h|hours?|days?|weeks?|months?|years?|times|km|k|percent|rupees|euros?|dollars|pounds|ghante|din|hafte|mahine|saal|baar|horas?|d[ií]as?|semanas?|mes(?:es)?|a[nñ]os?|anos?|heures?|jours?|semaines?|mois|ans|stunden?|tagen?|wochen?|monaten?|jahren?|ore|giorni|settimane|mesi|anni)\p{L}*)?/giu, (m, n: string, unit = '') => (new RegExp(`(?<![\\p{N}.,:])${n}(?![\\p{N}%]|[.,:]\\d)${unit}`, 'iu').test(typed) ? '' : m));
  // The 8 of "class 8" is part of a name when the same two words stand in what was given. "At 8" is not.
  bare = bare.replace(/(?<!\p{L})(\p{L}{2,}) (\d{1,2})(?![\p{N}%]|[.,:]\d)/gu, (m, w: string) => (!TELLS.test(w) && new RegExp(`(?<!\\p{L})${w} ${m.slice(w.length + 1)}(?!\\p{N}|[.,:]\\d)`, 'iu').test(seen) ? w : m));
  // "No 40 wants her gutters done": a house by its number, and the line may call it that.
  bare = bare.replace(/(?<!\p{L})(?:number|no\.?|house|flat|room|nr\.?|numéro|número|hausnummer) (\d{1,4})(?![\p{N}%]|[.,:]\d)/giu, (m, n: string) => (new RegExp(`(?<!\\p{L})(?:number|no\\.?|house|flat|room|nr\\.?|n[uú]m[eé]ro|hausnummer|#) ?${n}(?!\\p{N}|[.,:]\\d)`, 'iu').test(seen) ? '' : m));
  if (!line.trim()) bad.push('empty');
  if (/\p{Nd}/u.test(bare.replace(/(?<![\p{L}\p{N}])(?=\p{N}*\p{L})[\p{L}\p{N}]+/gu, (w) => (/^(?:P|N|PLACE)\d{1,2}$/.test(w) || NAMED_SO.test(w) || shown.has(w.toLowerCase()) ? '' : w)))) bad.push('a figure of its own');
  if (/https?:|www\.|\]\(|[<>*_#`]/.test(bare)) bad.push('a link or markup');
  if (/[!;—–]|\p{Extended_Pictographic}/u.test(bare)) bad.push('punctuation Vidura does not use');
  if ((line.match(/\{address\}/g) ?? []).length > 1 || /\b(madam|sir|ma'am)\b/i.test(bare)) bad.push('address');
  // Three short sentences are read as fast as two long ones, so words are counted, and sentences only when there are many words.
  const long = line.trim().split(/\s+/).length, parts = sentences(bare); if (long > LONGEST_LINE || parts > 4) bad.push('too long');
  if (/\b(an?|saying) (no|yes) gives? up\b/i.test(bare)) bad.push('a worn phrase');
  // "You two sat till late" counts nobody, and "you said you must pay" is their own order to themselves.
  bare = bare.replace(/\b(you|we|they|these|those|the) two\b(?= (?:of|sat|went|had|were|have|are|did|spoke|talked|met|ate|sang|walked)\b)/gi, '$1').replace(/\b(you (?:said|wrote|told me|thought|noted)(?: that)?) (?:you|it|this) (?:must|should|had to|have to|has to|needed to|needs? to)\b/gi, '$1');
  // "Las dos cosas": the pair that was just named, and no count.
  bare = bare.replace(/(?<!\p{L})(?:las|los|as|os|les|die|le|i) (?:dos|duas|dois|deux|beiden|zwei|due)(?! (?:d[ií]as|dias|jours|tage|giorni|noches|noites|nuits|n[aä]chte|notti|semanas|semaines|wochen|settimane|mes(?:es)|mois|monate|mesi|a[nñ]os|anos|ans|jahre|anni|horas|heures|stunden|ore|veces|vezes|fois|mal|volte|euros?|reais|mil)(?!\p{L}))(?!\p{L})/giu, '');
  // "Since jan" in the question lets the answer say January.
  const months = [...seen.matchAll(/\b(jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|mon|tues?|wed|thur?s?|fri|sat|sun)\b/g)].map((m) => m[1].slice(0, 3)), short = (w: string) => months.includes(w.toLowerCase().slice(0, 3));
  const own = (re: RegExp) => (bare.match(re) ?? []).some((w) => !seen.includes(w.toLowerCase()) && !(re === DAYS && short(w))), told = new Set([...worths(seen), ...(typed && foreign(typed) ? smallSaid(typed) : [])]);
  const list = COUNTS[lang ?? 'hi'];                                                                      // no language named: English or Hindi
  if (list && (bare.match(list) ?? []).map((w) => w.toLowerCase().split(' ')[0]).some((w) => !shown.has(w) && !told.has(worth(w, lang ?? 'hi')))) bad.push('a count of its own'); if (own(DAYS)) bad.push('a day of its own');
  if (lang && weekdays(lang).some((d) => bare.toLowerCase().includes(d.toLowerCase()) && !seen.includes(d.toLowerCase()))) bad.push('a day of its own');
  const o = oversteps(claimed(lang) ? line.replace(/["“][^"”]+["”]/g, '') : bare, lang); if (o) bad.push(o);
  return bad;
}
