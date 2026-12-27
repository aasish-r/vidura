// What somebody wants counted, said in plain words: set up, mentioned, and asked for, on the device alone (#178). Until now "Count my coffees" was promised without a model, and "2 coffees" and "How many coffees this week?" were not read.
// Each is read by its whole sentence or not at all. Count and remind: nothing here says what a number means. The file is fetched only when one of these may have been said (`COUNTS` in turn.ts, or something is being counted).
import { addDays, type Day, fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { cap, plainVoice, whenText } from './confirm.ts';
import type { Answer, Hands, Named } from './hands.ts';
import type { Voice } from './lines.ts';
import { SPAN, spanIn } from './plain-asks.ts';
import { seven } from './seven.ts';
import { TODO } from './shapes.ts';
import { nothing } from './shared.ts';
import { commit } from './turn.ts';

// en, hi, es, pt, fr, de, it
const BOTH = ['I will count from today: {x}. Say it when it happens.', 'Aaj se gina jayega: {x}. Jab ho, bata dijiye.', 'Cuento desde hoy: {x}. Dilo cuando ocurra.', 'Conto a partir de hoje: {x}. Diga quando acontecer.', 'Je compte à partir d’aujourd’hui : {x}. Dites-le quand cela arrive.', 'Ich zähle ab heute: {x}. Sag es, wenn es vorkommt.', 'Conto da oggi: {x}. Dillo quando succede.'];
const ALREADY = ['I am counting that already: {x}.', 'Yeh pehle se gina ja raha hai: {x}.', 'Eso ya lo cuento: {x}.', 'Isso já estou contando: {x}.', 'Je le compte déjà : {x}.', 'Das zähle ich schon: {x}.', 'Lo conto già: {x}.'];
const LEFT = ['I did not understand “{x}”. It stays in your words.', '“{x}” samajh nahi aaya. Yeh aapke shabdon mein hai.', 'No entendí «{x}». Queda en tus palabras.', 'Não entendi “{x}”. Fica nas suas palavras.', 'Je n’ai pas compris « {x} ». Cela reste dans vos mots.', '„{x}“ habe ich nicht verstanden. Es bleibt in deinen Worten.', 'Non ho capito «{x}». Resta nelle tue parole.'];
const TOLD = ['{x}, {s}: {n}, counted from what you told me.', '{x}, {s}: {n}, jitna aapne bataya.', '{x}, {s}: {n}, según lo que me dijiste.', '{x}, {s}: {n}, pelo que você me disse.', '{x}, {s} : {n}, d’après ce que vous m’avez dit.', '{x}, {s}: {n}, nach dem, was du mir gesagt hast.', '{x}, {s}: {n}, da quello che mi hai detto.'];
const ONCE = ['{x}: {s} is counted already.', '{x}: {s} pehle se gina hua hai.', '{x}: {s} ya está contado.', '{x}: {s} já está contado.', '{x} : {s} est déjà compté.', '{x}: {s} ist schon gezählt.', '{x}: {s} è già contato.'];
const NONE = ['{x}, {s}: you have told me of none.', '{x}, {s}: aapne kuch nahi bataya.', '{x}, {s}: no me has dicho nada.', '{x}, {s}: você não me disse nada.', '{x}, {s} : vous ne m’avez rien dit.', '{x}, {s}: Du hast mir nichts gesagt.', '{x}, {s}: non mi hai detto nulla.'];
const EVER = ['since you began', 'shuru se', 'desde que empezaste', 'desde que você começou', 'depuis le début', 'seit du begonnen hast', 'da quando hai iniziato'];

/** What is measured and not counted, or is money, a medicine's matter or a page of its own: it goes its usual way. */
const MEASURED = /\b(?:health|fitness|diet|food|mood|habits?|progress|life|body|symptoms?|things?|everything|tests?|results?|labs?|medicines?|money|spending|expenses?|spends|budget|order|parcel|package|flight|bus|cab|sleep|steps|weight|time|hours?|minutes?|calories|period|periods|cycle|pressure|sugar|temperature|pulse|down)\b/i;
const NOT = /[?"“”\d:;]|(?<!\p{L})(?:should|can|could|would|if|but|not|no|never|until|unless|before|after|maybe|except|or|because|than|he|she|they|we|you|him|her|them|his|their|until|to|remind|call|me)(?!\p{L})/iu;
const UNIT = /^(nights?|days?|mornings?|evenings?|times)(?!\p{L})/iu, CLAUSE = /^(?:nights?|days?|mornings?|evenings?|times)(?: that| when| on which)? (?:i(?:['’]m| am)?|without) \p{L}[\p{L} ]{1,30}$/iu;
const UNITS = new Set(['night', 'day', 'morning', 'evening'].map(fold));
const errand = new RegExp(`^(?:${TODO}|pay|book|text|send|order|move|cancel|add|put|take|save|plan) `, 'i');
const item = (s: string): string | undefined => {
  const x = s.trim().replace(/^(?:and|also|plus) /i, '').replace(/^(?:(?:the|my|any|all|every|each|how many|how often)(?: of)?(?: the| my)? )+/i, '').replace(/^times i /i, 'times I ').replace(/\bi(?=['’ ])/g, 'I').trim();
  if (!/^[\p{L}\p{M}'’ -]{3,40}$/u.test(x) || MEASURED.test(x) || NOT.test(x) || errand.test(x)) return undefined; return CLAUSE.test(x) || (x.split(' ').length <= 3 && !/(?<!\p{L})(?:i|am|is|are|was|were|have|had|the|my|a|an|and|it|that|this|day|days)(?!\p{L})/iu.test(x)) ? x : undefined;
};
const SET = /^(?:please )?(?:(?:i (?:want|need|would like|['’]?d like) to|i wanna|can you|could you|let['’]?s|help me) )?(?:please )?(?:count|track|keep (?:a )?(?:count|track|tally) of) (.+)$/iu, AND = /\s*,\s*(?:and |also |plus )?|\s+(?:and|plus|&)\s+/i;

const LEMMA: Record<string, string> = { am: 'be', was: 'be', were: 'be', woke: 'wake', drank: 'drink', ran: 'run', ate: 'eat', smoked: 'smoke', cried: 'cry', slept: 'sleep', swam: 'swim', went: 'go', walked: 'walk', trained: 'train', skipped: 'skip', fell: 'fall' };
const SMALL = new Set(['the', 'a', 'an', 'my', 'any', 'some', 'i', 'im', 'be', 'that', 'when', 'of', 'have', 'had', 'has', 'been', 'got', 'there', 'did', 'on', 'which', 'and', 'again', 'too', 'also', 'more', 'another', 'just', 'now', 'already', 'log', 'note', 'hai', 'hua', 'hui', 'tha', 'thi', 'pi', 'piya', 'li', 'liya', 'aur', 'maine', 'phir']);
const wordsIn = (s: string): string[] => s.toLowerCase().replace(/['’]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map((w) => LEMMA[w] ?? w).filter((w) => !SMALL.has(w)).map((w) => fold(w.length > 3 ? w.replace(/(?<=[^s])s$/, '') : w));
const same = (a: string[], b: string[]): boolean => a.length > 0 && a.length === b.length && a.every((w) => b.includes(w)) && b.every((w) => a.includes(w));
/** Which of them is meant: by all of its words, or, of "nights I am up", by what was done on them. Two that fit are none. */
const meant = (said: string[], all: Named[], clause: boolean): { it: Named; unit: boolean } | undefined => {
  const fit = all.flatMap((it) => { const w = wordsIn(it.name), of = UNIT.test(it.name) && w.length > 1; return same(said, w) ? [{ it, unit: of }] : of && clause && same(said, w.slice(1)) ? [{ it, unit: true }] : []; }); return fit.length === 1 ? fit[0] : undefined;
};
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], HINDI: Record<string, number> = { ek: 1, teen: 3, char: 4, chaar: 4, paanch: 5 };

/** "2 coffees", "another migraine", "I was up last night". Nothing but what is counted, how many, and today or yesterday. */
export function mention(text: string, all: Named[], today: Day): Deed | undefined {
  let s = ` ${text.trim().toLowerCase().replace(/[’]/g, "'").replace(/[.!]+$/, '').replace(/,/g, ' ').replace(/\s+/g, ' ')} `, day = today, dated = false; if (/[?;:"“”\n₹€£$]/.test(s) || s.length > 70) return undefined;
  for (const [re, back] of [[/ (?:yesterday(?: morning| evening| afternoon| night)?|last night|kal(?= .*(?:tha|thi|hua|hui|pi|li|piya)\b)) /, 1], [/ (?:today|tonight|this (?:morning|evening|afternoon)|aaj) /, 0]] as const) if (re.test(s)) { if (dated) return undefined; s = s.replace(re, ' '); dated = true; day = addDays(today, -back); }
  const one = /(?<!\p{L})i(?:'m| was| am| woke| \p{L}+)/iu.test(s), told = s.split(' ').map((w) => (NUMBERS.includes(w) ? `${NUMBERS.indexOf(w)}` : HINDI[w] ? `${HINDI[w]}` : w)), nums = told.filter((w) => /^\d+$/.test(w)).map(Number); if (nums.length > 1 || nums[0] === 0 || nums[0] > 30) return undefined;
  const left = wordsIn(told.join(' ')).filter((w) => !/^\d+$/.test(w)), x = meant(left, all, dated || one); if (!x || (x.unit && nums.length)) return undefined; const n = nums[0] ?? 1;   // "up three times" is one night
  return { do: 'log', what: x.it.name, id: x.it.id, when: { day }, ...(n > 1 ? { measure: { text: `${n}`, n, unit: 'count' as const } } : {}) };
}
/** What was mentioned, filed. A night is one night, however often it is told. */
export async function counted(d: Deed, h: Hands, v: Voice, keep: string): Promise<Answer> {
  const day = d.when.day!, had = UNIT.test(d.what) && !/^times/i.test(d.what) ? (await h.look({ do: 'ask_records', what: d.what, when: { day }, said: d.what })).sums.find((y) => y.of?.includes(d.id!)) : undefined;
  return had && !/^0\b/.test(had.value) ? { ...nothing(keep), state: 'done', line: seven(ONCE, plainVoice(v), { x: cap(d.what), s: whenText({ day }, h, v) }), show: [d.id!] } : commit([d], h, v, keep, []);
}
/** "How many coffees did I have this week?" */
export async function howMany(text: string, h: Hands, v: Voice): Promise<{ line: string; show: string[] } | undefined> {
  const m = /^(?:so |and |ok |please )*(?:how (?:many|often)(?: times)?|kitn[aei](?: baar)?) (.{2,80}?)[?？.! ]*$/iu.exec(text.trim()), all = h.me.counts; if (!m || !all?.length) return undefined;
  const { span, rest } = spanIn(m[1], h.me.today), left = wordsIn(rest.replace(/(?<!\p{L})(?:do|does|drink|drank|smoked?|so far|in all|in total|altogether|total|time|times)(?!\p{L})/giu, ' ')), x = meant(left, all, true)?.it ?? (left.length === 1 && UNITS.has(left[0]) ? all.filter((y) => wordsIn(y.name)[0] === left[0]) : []).reduce<Named | undefined>((_, y, __, a) => (a.length === 1 ? y : undefined), undefined); if (!x) return undefined;
  const l = await h.look({ do: 'ask_records', what: x.name, when: span ? { day: span.from, ...(span.to > span.from ? { untilDay: span.to } : {}) } : { day: '2000-01-01' as Day, untilDay: h.me.today }, said: x.name }), sum = l.sums.find((y) => y.of?.includes(x.id)), slots = { x: cap(x.name), s: span ? seven(SPAN[span.k], v).replace(/^./u, (c) => c.toLowerCase()) : seven(EVER, v).replace(/^./u, (c) => c.toLowerCase()) };
  return sum && !/^0\b/.test(sum.value) ? { line: seven(TOLD, v, { ...slots, n: sum.value }), show: [x.id] } : { line: seven(NONE, v, slots), show: [x.id] };
}
/** "Count the nights I am up, and any blood", and right after it "And any lost sleep". `sure`: one that the patterns of the reader have already is theirs. */
export async function setUp(text: string, h: Hands, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer | undefined> {
  let s = text.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/,? (?:and )?(?:nothing else|nothing more|that['’]?s all|only that|please)$/i, '').replace(/ (?:from|starting|beginning) (?:today|now)(?: on)?$/i, ''), before = ''; if (/[?？\n]/.test(s) || s.length > 200) return undefined;
  const two = /^([^.!]{2,60})[.!] (.+)$/.exec(s); if (two && !SET.test(two[1]) && SET.test(two[2])) { before = two[1]; s = two[2]; }
  const more = !before && h.me.counts?.some((c) => c.fresh) ? /^(?:and|also|plus)(?: also| count)? (.+)$/iu.exec(s)?.[1] : undefined, lately = /^(.+), the last one (today|yesterday)$/i.exec(SET.exec(s)?.[1] ?? ''), of = lately?.[1] ?? SET.exec(s)?.[1] ?? more; if (!of || /[.!]/.test(of)) return undefined;
  const items = of.split(AND).filter(Boolean).map(item); if (!items.length || items.length > 5 || !items.every((x) => x !== undefined)) return undefined;
  const names = items as string[]; if (names.some((x) => h.me.people.some((p) => wordsIn(x).includes(fold(p.name))))) return undefined;   // somebody else's nights are not counted by these rules
  const had = names.flatMap((x) => h.me.counts?.find((c) => same(wordsIn(c.name), wordsIn(x))) ?? []), fresh = names.filter((x, i) => !h.me.counts?.some((c) => same(wordsIn(c.name), wordsIn(x))) && names.findIndex((y) => same(wordsIn(y), wordsIn(x))) === i);
  const left = before ? [seven(LEFT, plainVoice(v), { x: before })] : [], old = had.length ? [seven(ALREADY, plainVoice(v), { x: had.map((c) => c.name).join(', ') })] : []; if (!fresh.length) return { ...nothing(keep), state: 'done', sent, line: [...old, ...left].join(' ') };
  const a = await commit(fresh.flatMap((what): Deed[] => [{ do: 'track', what, when: {} }, ...(lately ? [{ do: 'log' as const, what, when: { day: addDays(h.me.today, /^y/i.test(lately[2]) ? -1 : 0) } }] : [])]), h, v, keep, sent); return a.change && !a.question ? { ...a, line: [fresh.length > 1 ? seven(BOTH, plainVoice(v), { x: fresh.join(', ') }) : a.line, ...old, ...left].filter(Boolean).join(' ') } : a;
}
