// The one gate before a medicine rings. It takes the sentence apart: what was asked, on which days, until when, on which date, what is refused, and what is left over that nobody understood.
// It is what stays over that decides, and no list of exceptions. Whoever read the sentence, the phone or a model, asks here before a dose is filed or a button is drawn. No native speaker has read the words.
import { addDays, type Day } from '@vidura/core';
import { daySaid } from './daywords.ts';
import { resolveDay } from './days.ts';
import { doseAlone, dosesAlone, saysNo, wordsLeft } from './dose-alone.ts';
import { mealed, plain } from './meals.ts';
import type { Medicine } from './hands.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { type Rhythm, rhythmIn } from './rhythm.ts';
import { ending } from './shapes.ts';

/** To be asked for a reminder, wherever it stands. "Do not let me forget" is a request and no no. */
const ASKED = /(?<!\p{L})(?:(?:please |pls )?(?:(?:can|could|will|would) you )?(?:do not|don['’]?t|never) (?:let me |you )?forget(?: about| of)?(?: to)?(?: (?:take|taking|give)(?!\p{L}))?|(?:please |pls )?remind me(?! not)(?: (?:to|about|of|for|that))?(?: (?:take|taking)(?!\p{L}))?|no me dejes olvidar(?:me)?(?: de)?(?: tomar)?|no (?:te )?olvides(?: de)?|não me deixe? esquecer(?: de)?(?: tomar)?|não (?:se )?esqueças?(?: de)?|ne me laisse[sz]? pas oublier(?: de prendre)?|n['’]oublie[sz]? pas(?: de prendre)?|lass mich(?= )|nicht vergessen(?! zu)|vergiss nicht|vergessen(?= *[.!]*$)|non farmi dimenticare(?: di prendere)?|non dimenticare(?: di prendere)?|(?:mujhe )?bhoo?ln[ea] (?:mat|nahi+n?)(?: den[ae])?|(?:mujhe )?bhoo?l(?:na)? na ja[au]\w*|yaad dilan[ae]|marchipo\p{L}*|marichipo\p{L}*|మర్చిపో[\p{L}\p{M}]*|మరచిపో[\p{L}\p{M}]*|भूल(?:ना|ने)? (?:मत|नहीं)(?: देना)?|याद दिलाना)(?!\p{L})[, ]*/giu;
/** "De la mañana" is in the morning, and not tomorrow. */
export const withoutAsking = (said: string): string => said.replace(ASKED, ' ').replace(/(?<!\p{L})(?:de|por) la mañana(?!\p{L})/giu, 'am').replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, '');

const AND = String.raw`(?<!\p{L})(?:and|but|aur|lekin|par|y|pero|e|mas|et|mais|und|aber|ma)(?!\p{L})`, BUT = /^(?:but|lekin|par|pero|mas|mais|aber|ma)$/i;
/** A condition begins here, and all of it belongs together: "if I have not eaten", "as long as it hurts". */
const WHEN = /^(?:if|unless|when|whenever|while|as long as|as soon as|because|since|in case|provided|agar|jab|jab tak|cuando|mientras|wenn|falls|solange|quando|quand|lorsque|mentre|caso)(?!\p{L})/iu, STARTS = new RegExp(String.raw`\s+(?=${WHEN.source.slice(1)})`, 'giu');
/** So does a no with what it is about: "not at 7", "never with milk". "Do not take" is one verb. */
const NOT = /(?<!(?<!\p{L})(?:do|does|did|should|will|must|can|may|would|could|and|but)) (?=(?:not|never)(?!\p{L}))/giu, HINDI = /\s+(?=((?:sirf |bas )?\p{L}+) ko (?:nahi+n?|mat|band)(?!\p{L}))/giu;
const NO_OBJECT = /^(?:no|not|dont|don't|do|does|never|stop\w*|skip\w*|avoid|take|taking|taken|have|it|this|that|them|any|more|anymore|now|please|again|longer|today|for|the|my|to|on|at|in|mat|nahi+n?|na|lena|leni|lene|le|kha\w*|abhi|aaj|band|karo|kar|do|dena|tomar|tomarla|nao|prendre|pas|plus|nicht|mehr|nehmen|non|prendere|will|would|i|ill|won't|want|wont|chahiye|hai|hain|remind|me|should|must)$/;
interface Part { x: string; no: boolean; drug: boolean; but: boolean; aside: boolean }
/** Which of it is refused. 'none', or it stands beside something else. 'all': the medicine is not to be taken. "..., mat lena" has nothing of its own to refuse, so it is about the medicine.
 *  `only`: of two medicines this one is not refused. `which`: "no thyroid tablet at 6 and BP tablet at 9", where nobody can tell how far the no reaches. */
export type Refused = 'none' | 'all' | { only: string } | { which: string[] };
function parts(said: string, medicines: Medicine[]): Part[] {
  const drug = (x: string) => saysMedicine(x) || namesOne(x) || namedIn(x, medicines).length > 0;
  const all = said.replace(STARTS, ', ').split(/(?<=, )/).map((x) => (WHEN.test(x) ? x : x.replace(NOT, ', '))).join('').replace(HINDI, (gap, x: string) => (daySaid(x) ? ', ' : gap)).split(new RegExp(`([,;]|${AND})`, 'iu'));
  return all.flatMap((x, i) => (i % 2 || !x.trim() ? [] : [{ x: x.trim(), no: saysNo(mealed(plain(x))), drug: drug(x), but: BUT.test(all[i - 1] ?? ''), aside: WHEN.test(x.trim()) }]));
}
const bareNo = (p: Part): boolean => !p.drug && !p.aside && !plain(p.x).split(/[^\p{L}\p{N}']+/u).some((w) => (w.length > 1 || /\d/.test(w)) && !NO_OBJECT.test(w));
function refusal(all: Part[]): Refused {
  const against = all.filter((p) => p.no && !p.aside); if (against.some(bareNo)) return 'all'; if (!against.some((p) => p.drug)) return 'none';
  const free = all.filter((p) => !p.no && p.drug); if (!free.length) return 'all';
  // Said after it, or set against it with "but", the no is about its own medicine alone.
  return free.every((f) => f.but || all.indexOf(f) < all.findIndex((p) => p.no && !p.aside)) ? { only: free.map((f) => f.x).join(', ') } : { which: all.filter((p) => p.drug).map((p) => p.x) };
}

const COUNT = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], LONG = new RegExp(String.raw`(?<!\p{L})(?:for )?(?:the )?(?:next )?(\d{1,2}|${COUNT.join('|')}) (days?|weeks?|din|hafte|hafton)(?: (?:tak|ke liye))?(?!\p{L})(?! (?:a|per|in a) )`, 'iu');
const TODAY = /(?<!\p{L})(?:(?:only|just|sirf|solo|nur|seulement|só) )?(?:today|tonight|this (?:morning|afternoon|evening)|aaj|hoy|hoje|heute|oggi|aujourd['’]hui)(?: only)?(?!\p{L})/iu, TOMORROW = /(?<!\p{L})(?:(?:only|just|sirf|solo|nur|seulement|só) )?(?:tomorrow|kal|amanhã|demain|domani)(?: only)?(?!\p{L})/iu, WEEKDAY = /(?<!\p{L})(?:on |this |coming )?(sun|mon|tues|wednes|thurs|fri|satur)day(?!\p{L})/iu;
/** The words of it that no rule used. Where every word was understood there are none, and what the medicine is called is not one of them. */
const left = (kept: string, medicines: Medicine[], names: string[]): string => (dosesAlone(kept, medicines, names) ?? dosesAlone(`remind me ${kept}`, medicines, names) ? '' : wordsLeft(kept, [doseAlone(kept, medicines, names, true)?.act.what, ...kept.split(/\s+/).filter((x) => namesOne(x) || namedIn(x, medicines).length > 0)].filter(Boolean).join(' ')));
export interface Apart {
  refused: Refused;
  /** Which days, in the person's own words (rhythm.ts). */
  days?: Rhythm;
  /** For so many days, counted from the first dose. */
  last?: number;
  /** One date, and no more than that. */
  once?: Day;
  /** The sentence without all of that: the medicines, their hours, and what nobody understood. */
  rest: string;
  /** What nobody understood, as it was said. */
  over: string;
}
export function takenApart(said: string, today: Day, medicines: Medicine[] = [], names: string[] = []): Apart {
  const days = rhythmIn(withoutAsking(said.trim().replace(/[.!]+$/, '')), today); let rest = days?.rest ?? withoutAsking(said.trim().replace(/[.!]+$/, '')), last: number | undefined, once: Day | undefined;
  const cut = (re: RegExp) => { const m = re.exec(rest); if (m) rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`.replace(/\s+([,.])/g, '$1').replace(/\s+/g, ' ').replace(/[ ,]+$/, '').trim(); return m; };
  if (!days?.until) { const m = LONG.exec(rest); if (m) { last = (+m[1] || COUNT.indexOf(m[1].toLowerCase()) + 1) * (/^(?:week|haft)/i.test(m[2]) ? 7 : 1); cut(LONG); } }
  if (!days && !last) {
    if (cut(TODAY)) once = today; else if (cut(TOMORROW)) once = addDays(today, 1); else { const m = parts(rest, medicines).some((p) => (p.no || p.aside) && daySaid(p.x)) ? null : WEEKDAY.exec(rest); if (m && !new RegExp(`${m[0]}s?\\b.*${WEEKDAY.source}`, 'iu').test(rest.slice(m.index + 1))) { once = resolveDay(m[1].toLowerCase().slice(0, 3), today)?.day; if (once) cut(WEEKDAY); } }
    if (!once) { const e = ending(rest, today); if (e?.day && !e.repeat && /^\d{4}-/.test(e.day)) { once = e.day as Day; rest = `${e.what}${e.time ? ` at ${e.time}` : ''}`; } }
  }
  const all = parts(rest, medicines), refused = refusal(all), asides = all.filter((p) => p.aside || (p.no && !p.drug)), kept = asides.length && typeof refused !== 'object' ? all.filter((p) => !asides.includes(p)).map((p) => p.x).join(', ') : typeof refused === 'object' && 'only' in refused ? refused.only : rest;
  const over = typeof refused === 'object' ? asides.map((p) => p.x).join(', ') : [left(kept, medicines, names), ...asides.map((p) => p.x)].filter(Boolean).join(', ');
  return { refused, ...(days ? { days: (({ rest: _, ...d }) => d)(days) } : {}), ...(last ? { last } : {}), ...(once ? { once } : {}), rest: kept, over };
}
