// A number, an hour, a sum or a share that somebody said and that stands in nothing that was made of the sentence (#182, A1). "Up six times in the night" was kept as "up in the night", and nobody heard of the six.
// It decides nothing about what was meant. A count goes back into its entry, since the words leave no doubt; everything else is named in the answer. In doubt a figure counts as kept: a line that is wrong here costs trust as well.
// Fetched only after a model has read a sentence with a figure in it. No native speaker has read the words that are not English.
import type { Deed } from './acts.ts';
import { decimals } from './amounts.ts';
import { clocked } from './clock.ts';
import { hoursIn } from './which.ts';

const L = '(?<![\\p{L}\\p{M}\\p{N}])', E = '(?![\\p{L}\\p{M}\\p{N}])', bare = (s: string): string => s.normalize('NFD').replace(/(?<=\p{Script=Latin})\p{M}+/gu, '').toLowerCase();
/** Words for a number that are hardly anything else. "One", "do", "ek", "seis" (Italian "sei") and the like are left out on purpose. */
const WORDS: Record<string, number> = Object.fromEntries(['', '', 'two dos deux zwei', 'three tres trois drei tre teen', 'four cuatro quatro quatre vier quattro chaar char', 'five cinco cinq funf cinque paanch panch', 'six seis sechs chhe chhah', 'seven siete sete sept sieben sette saat', 'eight ocho oito huit acht otto aath', 'nine nueve nove neuf neun', 'ten diez dez dix zehn dieci', 'eleven onze elf undici', 'twelve doce doze douze zwolf dodici'].flatMap((x, n) => x.split(' ').filter(Boolean).map((w) => [w, n]).concat([])).concat([['fifteen', 15], ['twenty', 20], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90]]));
const NUMBER = `(?:\\d+(?:[.,:]\\d+)*|${Object.keys(WORDS).join('|')})`, SCALE = '(?: ?(?:k|lakhs?|lacs?|crores?|cr|thousand|million|mil|mila|tausend|hazaa?r))?';
/** An hour that can be nothing else. */
const HOUR = new RegExp(`${L}(?:(?:at|by|till|until|from|before|after|around|um|bis|gegen|a las?|hasta las?|as|ate as?|alle|fino alle|vers|a|jusqu'a) )?(?:(?:half|quarter) (?:past|to) ${NUMBER}|\\d{1,2}(?:[:.]\\d\\d)? ?(?:am|pm|a\\.m\\.?|p\\.m\\.?|baje|uhr|o'?clock)|\\d{1,2}:\\d\\d|\\d{1,2}h(?:\\d\\d)?|noon|midday|midnight|mediodia|medianoche|meio-?dia|meia-?noite|mittag|mitternacht|minuit|mezzogiorno|mezzanotte)(?! (?:snack|meal|train|bus))${E}`, 'gu');
const COUNTED = new RegExp(`${L}(${NUMBER}) (times|veces|vezes|fois|mal|volte|baar|bar)${E}`, 'gu'), SHARED = new RegExp(`${L}(?:(?:only |just )?(?:half|a third|a quarter|two thirds) (?:is |was |has been |already )?(?:paid|owed|left|due|pending|still)|(?:mitad|metade|moitie|halfte|meta) (?:pagad[oa]|pag[oa]|payee?|bezahlt|pagat[oa]))${E}`, 'gu');
/** Behind a number: a length of time, which stands in a day or an hour that was worked out from it. */
const SPAN = /^ (?:minutes?|mins?|hours?|hrs?|h|days?|nights?|weeks?|months?|years?|yrs?|ghant\p{L}*|din|raat\p{L}*|hafte|mahin\p{L}*|saal|minutos?|horas?|dias?|semanas?|mes(?:es)?|anos?|minuten|stunden?|tagen?|wochen?|monaten?|jahren?|minutes?|heures?|jours?|semaines?|mois|ans?|minuti|or[ae]|giorni|settiman[ae]|mesi|anni)(?!\p{L})/u;
/** A number of several words, "sadhe char sau", "two hundred and forty": the sum has it, and a part of it alone says nothing. */
const MORE = /^[ -](?:and )?(?:sau|hundreds?|cien\p{L}*|cent\p{L}*|hundert\p{L}*|(?:one|two|three|four|five|six|seven|eight|nine|half)(?!\p{L})|\d)/u, BEFORE = /(?<!\p{L})(?:sadhe|saadhe|sava|paune|hundred(?: and)?|sau|thousand|hazaa?r|lakh|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[ -]$/u;
const worthOf = (w: string): number => WORDS[w] ?? Number(/^\d{1,3}(?:,\d{2,3})+$/.test(w) ? w.replace(/,/g, '') : /^\d{1,3}(?:\.\d{3})+$/.test(w) ? w.replace(/\./g, '') : w.replace(',', '.'));

interface Piece { from: number; to: number; kind: 'hour' | 'count' | 'share' | 'number'; n?: number }
function piecesOf(s: string): Piece[] {
  const out: Piece[] = [], free = (a: number, b: number) => !out.some((p) => a < p.to && b > p.from);
  for (const m of s.matchAll(HOUR)) out.push({ from: m.index, to: m.index + m[0].length, kind: 'hour' });
  for (const m of s.matchAll(COUNTED)) if (free(m.index, m.index + m[0].length)) out.push({ from: m.index, to: m.index + m[0].length, kind: 'count', n: worthOf(m[1]) });
  for (const m of s.matchAll(SHARED)) if (free(m.index, m.index + m[0].length)) out.push({ from: m.index, to: m.index + m[0].length, kind: 'share' });
  for (const m of s.matchAll(new RegExp(`${L}${NUMBER}${SCALE}${E}`, 'gu'))) if (free(m.index, m.index + m[0].length)) out.push({ from: m.index, to: m.index + m[0].length, kind: 'number', n: worthOf(/^[\d.,:]+|^\p{L}+/u.exec(m[0])![0]) });
  return out.sort((a, b) => a.from - b.from);
}
const textOf = (d: Deed): string => [d.what, d.gloss, d.who?.name, d.dose, d.note, d.clause, d.measure?.text, d.work?.text, d.byPlace?.name].filter(Boolean).join(' | ');
/** Every figure that stands anywhere in what was made, however deep: hours, days, sums, counts. */
function figures(ds: Deed[]): Set<number> {
  const out = new Set<number>([ds.length]), put = (x: unknown): void => { if (typeof x === 'number') out.add(x); else if (typeof x === 'string') { for (const m of bare(x).matchAll(new RegExp(`${NUMBER}`, 'gu'))) { out.add(worthOf(m[0])); for (const y of m[0].split(/[:.,]/)) if (/\d/.test(y)) out.add(+y); } } else if (x && typeof x === 'object') for (const y of Object.values(x)) put(y); };
  const all = ds.filter((d) => d.money); if (all.length > 1) out.add(all.reduce((n, d) => n + d.money!.minor / 10 ** decimals(d.money!.currency), 0) / 1000).add(all.reduce((n, d) => n + d.money!.minor / 10 ** decimals(d.money!.currency), 0));
  for (const d of ds) { const { id: _, turn: __, turns: ___, ...rest } = d; put(rest); if (d.money) { const n = d.money.minor / 10 ** decimals(d.money.currency); for (const by of [1, 1e3, 1e5, 1e6, 1e7]) out.add(n / by); } for (const m of [d.measure, d.work]) if (m?.n) for (const by of [1, 10, 60, 1000]) out.add(m.n / by); if (d.when.at) out.add((+d.when.at.slice(0, 2) + 11) % 12 + 1); if (d.when.untilAt) out.add((+d.when.untilAt.slice(0, 2) + 11) % 12 + 1); }
  return out;
}
/** Minutes and hours are kept as a length, or in an hour that was counted from now. */
const SHORT = /^ (?:min|h(?:ou)?rs?|h |hour|ghant|hora|stunde|heure|or[ae] )/u, within = (d: Deed): boolean => !!d.work || !!d.ahead || d.measure?.unit === 'min' || !!d.when.untilAt || (!!d.when.at && d.do !== 'log' && d.do !== 'done');
const timed = (d: Deed): boolean => !!(d.when.day || d.when.week || d.when.month || d.when.untilDay || d.when.untilAt || d.repeat || d.work || d.measure || d.ahead);
const MAKES = /^(?:task|event|log|track|goal|remember|note|spend|receive|lend|borrow)$/;
/** What was said and stands nowhere, in the person's own words. `whole`: the sentence as it may be stored, never as it was typed. What puts something right names the old figure too, and is not looked at. */
export function leftOutOf(whole: string, ds: Deed[]): string[] {
  if (whole.includes('•') || !ds.some((d) => MAKES.test(d.do)) || ds.some((d) => /^(?:correct|move|drop|forget)$/.test(d.do))) return []; const said = whole.normalize('NFC'), s = [...said].map((c) => { const b = bare(c); return b.length === c.length ? b : c; }).join(''), all = piecesOf(s); if (!all.length || s.length !== said.length) return [];
  const text = bare(ds.map(textOf).join(' | ')), has = figures(ds), hours = new Set(ds.flatMap((d) => [d.when.at, d.when.at ? d.when.untilAt : undefined, d.pause?.at, d.stays, ...d.rests ?? []].filter((x) => x !== undefined) as string[])), out: string[] = [];
  // "38 litre, 62 ke bhaav se" is a sum that both figures went into.
  const ns = all.flatMap((p) => (p.n ? [p.n] : [])), worked = (n: number): boolean => ns.some((m) => m !== n && [n * m, n / m, m / n, n + m].some((x) => x > 1 && [...has].some((y) => Math.abs(x - y) < 0.01)));
  for (const p of all) {
    const words = s.slice(p.from, p.to); if (text.includes(words.replace(/^(?:at|by|um|a las?|alle|vers|as) /, ''))) continue;
    if (p.kind === 'hour') { const may = hoursIn(clocked(said.slice(p.from, p.to))).flat(); if (may.some((h) => hours.has(h)) || (!may.length && hours.size)) continue; if (/noon|midday|mediodia|meio|mittag|mezzogiorno/.test(words) && hours.has('12:00')) continue; if (/midnight|medianoche|meia|mitternacht|minuit|mezzanotte/.test(words) && (hours.has('00:00') || hours.has('23:59'))) continue; }
    else if (p.kind === 'share') { if (ds.some((d) => d.owes || d.part) || (ds.some((d) => d.do === 'receive' || d.do === 'spend') && ds.some((d) => d.do === 'lend' || d.do === 'borrow'))) continue; }
    else if (p.n === undefined || Number.isNaN(p.n) || has.has(p.n) || worked(p.n) || (p.kind === 'number' && (MORE.test(s.slice(p.to)) || BEFORE.test(s.slice(0, p.from)) || hours.has(words.replace('.', ':').padStart(5, '0')))) || (p.kind === 'number' && SPAN.test(s.slice(p.to)) && ds.some(SHORT.test(s.slice(p.to)) ? within : timed))) continue;
    if (/\d{7}/.test(words)) continue;                                                                          // a long row of digits is never said back
    // "6 eggs" says more than "6".
    const next = p.kind === 'number' ? /^ (?!(?:and|or|for|to|from|this|that|the|over|liye|mein|me|se|hai|the|tha|ho|in|on|at|of|is|was|by|with|aur|ko|ka|ke|ki|y|e|et|und|de|en|para|por|pour|fur)(?!\p{L}))\p{L}+/u.exec(s.slice(p.to))?.[0].length ?? 0 : 0; out.push(said.slice(p.from, p.to + next).trim());
  }
  return out;
}
/** What needs no question: a count that was said goes back into its entry, and nothing but its number. No words go from the sentence into a record here: some of them may have been held back (mask.ts). Only where the sentence made one thing: else nobody can tell whose it is. */
export function putBack(whole: string, ds: Deed[]): Deed[] {
  if (ds.length !== 1) return ds; const [d] = ds, left = leftOutOf(whole, ds); if (!left.length) return ds;
  const s = bare(whole.normalize('NFC')), counts = [...s.matchAll(COUNTED)], own = d.measure?.n !== undefined && d.measure.unit === 'count' && new RegExp(`${L}${d.measure.n}${E}`, 'u').test(s);
  if ((d.do === 'log' || d.do === 'track') && !d.dose && !d.money && counts.length === 1 && !own && left.length === 1 && bare(left[0]) === counts[0][0]) { const n = worthOf(counts[0][1]); return [{ ...d, do: 'log', measure: { text: String(n), n, unit: 'count' }, when: d.when }]; }
  return ds;
}
