// Of several things said in one breath, whose words are whose (#107, #108). Fetched only for a sentence that holds more than one thing.
import type { Day } from '@vidura/core';
import type { Act } from './acts.ts';
import type { Rhythm } from './rhythm.ts';
import { SMALL } from './small-words.ts';

const WD = '(?:mon|tues|wednes|thurs|fri|satur|sun)days?', AT = String.raw`\d{1,2}(?::\d\d)?\s?[ap]\.?m\.?|\d{1,2}(?:st|nd|rd|th)`;
/** "Mondays and Thursdays", "at 8 am and 8 pm", "Monday, Wednesday and Friday": a list of days or of hours is one piece. A day behind anything else opens something new: "every day at 9 pm, and on Sundays, buy milk". */
const LISTED = String.raw`(?!(?<=(?:${WD}),?\s+)(?:(?:and|aur)\s+)?(?:on\s+)?${WD}(?=\s*(?:[,;.]|$|(?:and|aur|at|every|each)\s))|(?<=(?:${AT}),?\s+)(?:(?:and|aur)\s+)?(?:at\s+)?(?:${AT})(?=\s*(?:[,;.]|$|(?:and|aur|every|each)\s)))`;
const TOGETHER = new RegExp(String.raw`(?<=[,;])\s+${LISTED}|(?<=[.!?])\s+(?=\p{Lu})|\s+${LISTED}(?=(?:and|then|aur|phir)\s)`, 'iu'), OPENS = /^(?:(?:and|then|aur|phir|also)\s+)+/iu;
/** Of several things said in one breath, the words that belong to each: "paid 900 for dinner on Monday, and remind me to call Asha at 5 pm" says Monday of the dinner and nothing of the call (#107).
 *  It is cut at commas, full stops and "and", and each piece goes to the one whose name it shares most words with. Of several with as many it is the one whose whole name stands in it: Vitamin D is not Vitamin B12 (#110). Nothing where that is not sure: then nobody may take a day out of it.
 *  `tail`: what stands behind the last of them and names none, "both on Sundays". It goes with the last one, and may be meant for all. */
export function wordsEach(said: string, acts: Act[]): Own {
  const plain = (x: string) => ` ${(x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/\p{L}+|\d+/gu) ?? []).join(' ')} `, whole = acts.map((a) => plain(a.what).replace(/^ (?:take|have|the|my) /, ' '));
  const stems = (x: string) => new Set((x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/\p{L}+|\d+/gu) ?? []).filter((w) => !SMALL.test(w) && (w.length > 2 || /\d/.test(w))).map((w) => w.slice(0, 5)));
  const names = acts.map((a) => stems([a.what, a.who, a.gloss, a.amount].join(' '))), none = acts.map(() => undefined), own: string[][] = acts.map(() => []), tail: string[] = []; let last = -1, loose = false;
  for (const piece of said.normalize('NFC').replace(/(\s)\s+/gu, '$1').split(TOGETHER)) {
    const has = stems(piece), points = names.map((n) => [...n].filter((w) => has.has(w)).length), most = Math.max(...points), in0 = plain(piece), named = whole.flatMap((w, k) => (w.length > 2 && points[k] === most && in0.includes(w) ? [k] : [])), full = named.filter((k) => !named.some((o) => o !== k && whole[o].includes(whole[k]))), i = full.length === 1 ? full[0] : points.indexOf(most);
    if (!most && full.length !== 1) { if (last < 0) return none; loose = true; own[last].push(piece); tail.push(piece); continue; }                  // "on January 9, at 5 pm": it goes on with the one before
    if ((full.length !== 1 && points.lastIndexOf(most) !== i) || (loose && i !== last)) return none; own[i].push(piece); last = i; loose = false; tail.length = 0;
  }
  return Object.assign(own.map((x) => (x.length ? x.join(' ').replace(OPENS, '').replace(/[,;.\s]+$/, '') : undefined)), { last, tail: tail.join(' ') });
}
/** The words of each act of a reader, in their order. */
export type Own = (string | undefined)[] & { last?: number; tail?: string; /** Which of them stood behind one "take" and share what is said behind them (one-take.ts). */ shared?: number[]; /** Those of them that share it word for word: what a reader wrote with one of them is said of each. */ run?: number[]; /** One that says its days and no hour, behind another one with both: that hour is offered for it first, and never filed (#114). */ lent?: { of: number; time: string } };
/** Every day, said in so many words. */
export const DAILY = /(?<!\p{L})(?:daily|(?:every|each) ?(?:single )?(?:day|morning|evening|night|afternoon)|everyday|(?:once|twice|thrice|(?:\d+|two|three|four) times) (?:a|per|each|every) day|roz|rozana|rozaana|har (?:din|roz|subah|shaam|raat))(?!\p{L})(?! (?:but|except))/iu;
const SURELY = /(?<!\p{L})(?:daily|(?:every|each) ?(?:single )?day|everyday|a day|per day|roz|rozana|rozaana|har (?:din|roz))(?!\p{L})/iu, AROUND = new RegExp(String.raw`^(?:please |remind me )*(?:(?:on|every|each|har|alternate)\s+(?!(?:day|morning|evening|night|afternoon|din|roz)(?!\p{L}))|weekly|monthly|${WD}(?!\p{L}))|(?<!\p{L})(?:${WD}|weekly|monthly|weekends?|weekdays?|(?:a|per|every|each|other|alternate) (?:week|month|day))(?:,? (?:please|thanks|thank you))?[\s.!,]*$`, 'iu');
/** An end that is said as so many days. */
const SPAN = /(?<!\p{L})for (?:the )?(?:next )?(?:\d+|an?|one|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?|months?)(?!\p{L})/iu;
/** What takes days away or ends them. It may be meant for all that was said before it, wherever it stands. */
export const LESS = /(?<!\p{L})(?:except|excluding|but|not|skip\p{L}*|only|unless|until|till|til|up to|from|starting|for (?:the )?(?:next )?(?:\d+|an?|one|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?|months?)|chhod\p{L}*|nahi+n?|sirf|tak)(?!\p{L})/iu;
/** "Every day except Sunday", with or without the hour in between. "Both except Sunday" and "but not on Sundays" further on are none. */
const EACH_BUT = new RegExp(String.raw`(?<!\p{L})(?:daily|(?:every|each) ?day|everyday)( at (?:${AT}|\d{1,2}(?::\d\d)?))? (?:except|excluding|but|other than|apart from)(?: (?:for|on))? ${WD}(?:(?:,| and|, and) ${WD})*(?!\p{L})`, 'giu');
/** The words that say on which days a medicine rings, of several things said in one breath. Its own ones count alone only where they say how often themselves, where the reader says no more than they do, and where nothing stands behind that may be meant for all.
 *  Else it is the whole sentence, and it is asked: "Every Sunday call Asha at 9 pm and take Methotrexate at 8 pm" is no tablet for every day. */
export function dayWords(x: Act, whole: string, each: Own | undefined, i: number, today: Day, daysOf: (said: string, today: Day) => Rhythm & { odd?: string } | undefined): string {
  const own = each?.[i]; if (!own) return whole; const said = daysOf(own, today), some = !!said && !!(said.on || said.every || said.weeks || said.months || said.odd);
  if (!some && !DAILY.test(own) && !(x.repeat === 'daily' && SPAN.test(own))) return whole;
  // "Every evening" beside a Sunday that begins or ends the sentence may be the evening of each Sunday.
  const rest = whole.replace(own, '').replace(/(?<![\s,;.])[\s,;.]+(?:and|aur|then)?\s*$/iu, '');
  if (!some && !SURELY.test(own) && AROUND.test(rest) && daysOf(rest, today)) return whole;
  if ((!some && (/^(?:weekly|monthly)$/.test(x.repeat) || (!!x.day && x.day !== 'today' && !said?.from))) || (x.until && !said?.until && !SPAN.test(own))) return whole;
  // "Methotrexate every Sunday, and Folic acid every day except Sunday": the exception is said of every day, so it is none of what has days of its own (#110).
  // Whatever has days of its own is said back in full and asked, so nothing is filed by this. Beside another "every day" the exception has to follow at once.
  if (LESS.test(whole.replace(own, ' ').replace(EACH_BUT, (x, hour?: string) => (some || (!hour && SURELY.test(own)) ? ' ' : x))) && !LESS.test(own)) return whole;
  return each.tail && i !== each.last && (DAILY.test(each.tail) || daysOf(each.tail, today)) ? whole : own;
}

/** Several medicines in one breath, each with an hour and its own days, on the phone alone: "Metformin every day at 8 pm and Methotrexate every Sunday at 8 pm". Every part has to be a medicine with an hour, and one of them says days of its own, or there is no reading here.
 *  `own`: it says an end, several hours or "three times a day", which is its own days as well (#114). `part` takes one of them apart. What it gives goes the way of any reading, and is looked at again there. */
export function dosesEach(said: string, part: (x: string, k: number) => { what: string; time: string; days?: Rhythm; own?: true } | undefined): Act[] | undefined {
  const parts = said.normalize('NFC').replace(/[.!\s]+$/, '').split(TOGETHER).map((x) => x.replace(OPENS, '').replace(/[,;\s]+$/, '')).filter(Boolean); if (parts.length < 2 || parts.length > 4) return undefined;
  const all = parts.map((x, k) => ({ d: part(x, k), daily: DAILY.test(x) })).map((x) => x.d && { ...x.d, daily: x.daily }); if (!all.every((d) => !!d) || !all.some((d) => d!.days || d!.own) || new Set(all.map((d) => d!.what.toLowerCase())).size < all.length) return undefined;
  return all.map((d) => ({ do: 'task', what: d!.what, gloss: '', who: '', amount: '', day: '', time: d!.time, until: '', repeat: d!.days?.months ? 'monthly' : d!.days?.on || d!.days?.weeks ? 'weekly' : d!.daily || d!.days || d!.own ? 'daily' : '' }) as Act);
}
