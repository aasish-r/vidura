// What the phone checks before it believes a model. A failed check never writes anything: the sentence is kept as words.
import { claimed } from './abroad.ts';
import { parts } from './limits.ts'; import { oversteps } from './oversteps.ts';
import { everyday, weekdays } from './tongues.ts';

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
export function lineFaults(line: string, ids: Iterable<string>, quotes: string[] = [], given: string[] = [], lang?: string, typed = '', counted: Iterable<number> = []): string[] {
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
  const own = (re: RegExp) => (bare.match(re) ?? []).some((w) => !seen.includes(w.toLowerCase()) && !(re === DAYS && short(w))), told = new Set([...worths(seen), ...counted]);
  const list = COUNTS[lang ?? 'hi'];                                                                      // no language named: English or Hindi
  if (list && (bare.match(list) ?? []).map((w) => w.toLowerCase().split(' ')[0]).some((w) => !shown.has(w) && !told.has(worth(w, lang ?? 'hi')))) bad.push('a count of its own'); if (own(DAYS)) bad.push('a day of its own');
  if (lang && weekdays(lang).some((d) => bare.toLowerCase().includes(d.toLowerCase()) && !seen.includes(d.toLowerCase()))) bad.push('a day of its own');
  const o = oversteps(claimed(lang) ? line.replace(/["“][^"”]+["”]/g, '') : bare, lang); if (o) bad.push(o);
  return bad;
}
