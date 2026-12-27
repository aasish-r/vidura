// The one gate before a medicine rings. It takes the sentence apart: what was asked, on which days, until when, on which date, what is refused, and what is left over that nobody understood.
// It is what stays over that decides, and no list of exceptions. Whoever read the sentence, the phone or a model, asks here before a dose is filed or a button is drawn. No native speaker has read the words.
export { otherHour } from './other-hour.ts';
export { besideLine, besideOf, planned } from './dose-beside.ts';
import { addDays, type Day } from '@vidura/core';
import { clocked } from './clock.ts';
import { daySaid } from './daywords.ts';
import { resolveDay } from './days.ts';
import { isAmount, isMeasure } from './amount.ts';
import { doseAlone, dosesAlone, hoursSaid, isHour, isPart, ROUND, saysNo, wordsOf } from './dose-alone.ts';
import { mealed, plain } from './meals.ts';
import type { Medicine } from './hands.ts';
import { namedIn, namesOne, saysMedicine, saysWhich } from './medicine.ts';
import { isNumber } from './which.ts';
import { inPlace } from './in-place.ts';
import { owned } from './whose.ts';
import { END_OF_MONTH, endOf, placesIn, rhythmIn, type Said, TOO } from './days-said.ts';
import type { Rhythm } from './rhythm.ts';
export { dayOfIt, rhythmOf } from './when-said.ts';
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
  // Two or more that are wanted, each with its own hour and name: each is offered, and all of them. As one name with two hours, a third was lost without a word (#164).
  const timed = all.filter((p) => !p.no && !p.aside && hoursSaid(p.x).length); if (timed.length > 1 && free.length > 1 && timed.every((p) => p.drug || /^\p{Lu}\p{L}{3}/u.test(p.x))) return { which: timed.map((p) => p.x) };
  return free.every((f) => f.but || all.indexOf(f) < all.findIndex((p) => p.no && !p.aside)) ? { only: all.filter((p, i) => free.includes(p) || (free.includes(all[i - 1]) && /^(?:at |um )?\d/.test(p.x))).map((f) => f.x).join(', ') } : { which: all.filter((p) => p.drug).map((p) => p.x) };
}

const COUNT = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], SPAN = String.raw`(\d{1,3}|${COUNT.join('|')}) (days?|nights?|mornings?|evenings?|weeks?|din|raat|raaton|hafte|hafton|días?|dias?|noches|noites|semanas?|jours?|nuits|semaines?|tagen?|nächte|wochen?|giorni|notti|settimane)`, LONG = new RegExp(String.raw`(?<!\p{L})(?:(?:for|over|por|durante|pendant|für|per)(?: the| os| los| les| die| i)?(?: next| próximos| prochains| nächsten| prossimi)? |(?:the )?next )${SPAN}(?!\p{L})(?! (?:a|per|in a) )|(?<!\p{L})(?<!(?:every|each|har) )${SPAN} (?:tak|ke liye|long)(?!\p{L})`, 'iu'),
  /** "In 3 days", "3 din baad": one day, counted from today. "Once in 3 days" is how often. */
  AWAY = new RegExp(String.raw`(?<!\p{L})(?<!once )(?:in|after|en|dentro de|em|daqui a|dans|tra|fra) ${SPAN}(?!\p{L})(?! time)|(?<!\p{L})(?<!har )${SPAN} (?:baad|ke baad|from now|later)(?!\p{L})`, 'iu');
/** How many days such a piece is. */
const span = (m: RegExpExecArray): number => { const [n, unit] = m[1] ? [m[1], m[2]] : [m[3], m[4]]; return (+n || COUNT.indexOf(n.toLowerCase()) + 1) * (/^(?:week|haft|seman|semain|woche|settiman)/i.test(unit) ? 7 : 1); };
const TODAY = /(?<!\p{L})(?:(?:only|just|sirf|solo|nur|seulement|só) )?(?:today|tonight|this (?:morning|afternoon|evening)|aaj|hoy|hoje(?: à (?:noite|tarde))?|heute(?: (?:abend|nachmittag|nacht))?|oggi(?: pomeriggio)?|aujourd['’]hui|esta (?:noche|tarde|noite)|ce soir|cet apr[eè]s[- ]midi|stasera|stanotte|questa (?:sera|notte)|questo pomeriggio)(?: only)?(?!\p{L})/iu, TOMORROW = /(?<!\p{L})(?:(?:only|just|sirf|solo|nur|seulement|só) )?(?:tomorrow|kal|amanhã|demain|domani)(?: only)?(?!\p{L})/iu, WEEKDAY = /(?<!\p{L})(?:on |this |coming )?(sun|mon|tues|wednes|thurs|fri|satur)day(?!\p{L})/iu;
/** To ask for a reminder, to take, every day, please and thank you, in the other languages, as `plain` writes them. They say nothing that a medicine would have to keep to. No word for "not" and none for a day is here. No native speaker has read them. */
const ASKING = new Set((
  'naku maku gurtu cheyi cheyandi cheyyi cheyyandi cheyu gurtucheyi gurtucheyandi vesukovali vesukovalani tisukovali tisukovalani prati roju pratiroju dayachesi ki ku gantalaku gantaku ani undi '
  + 'enakku en napakappatuttu napakappatuttunkal napakappatuttavum ninaivuttu ninaivuttunkal ninaivupatuttu ninaivupatuttunkal chappit etukk pot tinamum tinam ovvoru nalum nal tayavucheytu ventum etuttukkoll '
  + 'nanage nanna nenapisu nenapisi nenapu madu madi tagobeku tegedukollabeku tegedukollalu tagollalu prati dina pratidina dayavittu '
  + 'enikk enre ormmippikkanan ormmippikku ormmippikkuka ormmappetuttanan kalikkanan kalikkan etukkanan ella divasavun divasena dayavayi '
  + 'mala majhi majhe athavan kar kara karun de dya ghyayachi ghyayala ghenyachi dararoj roj dar divashi kripaya '
  + 'amake amar mane kariye karabe dio dao debe diyo khete khaoyar khabo habe roj pratidin prati din daya kare '
  + 'mane mari yad karavajo karavo karav apavajo apavo levani leva levi dararoj roj dar divase kripa karine '
  + 'mainun meri yad karao karauna karava dio divao laini lain roj har din rojana kirapa karake '
  + 'mujhe meri yad dilana dilao dila dena do leni lena lene khana khani khane hai ke lie roj rojana har din ki kripaya '
  + 'مجھے میری یاد دلانا دلاو دلا دینا لینی لینا کھانی ہے روز روزانہ ہر دن کی کے لیے '
  + 'thank you thanks thankyou kindly dhanyavad shukriya gracias porfavor obrigado obrigada merci danke grazie bitte favor eraan herinner mij mijn nemen innemen elke dag dagelijks graag paminn mig om att ta varje tack przypomnij mi wziac codziennie dziekuje prosze'
  // The word beside an hour, where the languages of India and of Europe have theirs above.
  + ' gurthu gurtuku gurthuku cheyyandi gnapakam nyabagam nyabagapaduthu nyapakapaduthu nenapu ormippikku ormippikkanam clock hrs hour الساعة ሰዓት ማታ ጠዋት saat jam gio час часа часов годині годин ωρα ora hodin hodiny godzina godzinie klokken kl klo kello').split(' '));
/** What was said and has no place in what would ring, as it was written: "not on Sunday", "every other day", "Amma's". `name`: what the medicine is called. */
export function wordsLeft(raw: string, name = ''): string {
  const s = mealed(plain(raw.trim().replace(/[.!]+$/, ''))), w = wordsOf(s), own = new Set(wordsOf(plain(name))), as = raw.match(/(?:[\p{L}\p{M}\p{N}'-]|\u200c|\u200d)+/gu) ?? [];
  // "Thyroid and BP tablet": both say which. The "other" of "every other day" does not.
  const names = (i: number): boolean => saysWhich(w[i]) && w.slice(i + 1, i + 4).some((y, k, near) => saysMedicine(y) && near.slice(0, k).every((z) => saysWhich(z) || /^(?:and|aur|y|e|et|und|ki|ka)$/.test(z)));
  const odd = new Set(w.filter((x, i) => !ROUND.has(x) && !ASKING.has(x) && !isPart(x) && !isHour(w, i) && !(isAmount(w, i, isNumber) && (isMeasure(w[i + 1] ?? '') || saysMedicine(w[i + 1] ?? ''))) && !isMeasure(x) && !own.has(x) && !saysMedicine(x) && !names(i) && (/^\d/.test(x) ? !isAmount(w, i, isNumber) : x.length > 1)));
  const at = as.map((x) => odd.has(plain(x))), runs: string[] = []; for (let i = 0; i < as.length; i++) {
    if (!at[i]) continue; let a = i, b = i; while (a > 0 && /^(?:for|on|not|but|only|from|until|every|each|in|with|a|the|next|to|\d+)$/i.test(as[a - 1])) a--;
    for (let k = b + 1; k <= b + 4 && k < as.length && !/^\d/.test(as[k]); k++) if (at[k]) b = k; if (/^(?:other|alternate|second|third)$/i.test(as[b]) && /^days?$/i.test(as[b + 1] ?? '')) b++; runs.push(as.slice(a, b + 1).join(' ')); i = b;
  } return runs.join(', ').slice(0, 80);
}
/** The words of it that no rule used. Where every word was understood there are none, and what the medicine is called is not one of them. */
const left = (kept: string, medicines: Medicine[], names: string[]): string => (dosesAlone(kept, medicines, names) ?? dosesAlone(`remind me ${kept}`, medicines, names) ? '' : wordsLeft(kept, [doseAlone(kept, medicines, names, true)?.act.what, ...kept.split(/\s+/).filter((x) => namesOne(x) || namedIn(x, medicines).length > 0)].filter(Boolean).join(' ')));
const HOURLY = new RegExp(String.raw`(?<!\p{L})(?:every|each|har|cada|a cada|toutes les|alle|ogni|prati|once every) (\d{1,2}|${COUNT.join('|')}|twelve|chaar|char|chhe|cheh|aath|barah|cuatro|seis|ocho|doce|quatro|oito|doze|quatre|six|huit|douze|vier|sechs|acht|zwolf|zwölf|quattro|sei|otto|dodici) ?(?:hours?|hourly|hrs?|h|ghant[ea]|horas?|heures?|stunden?|ore|gantal\w*)(?: (?:mein|me|ki|ke))?(?!\p{L})`, 'iu'), HOURS_OF: Record<string, number> = { twelve: 12, chaar: 4, char: 4, chhe: 6, cheh: 6, aath: 8, barah: 12, cuatro: 4, seis: 6, ocho: 8, doce: 12, quatro: 4, oito: 8, doze: 12, quatre: 4, huit: 8, douze: 12, vier: 4, sechs: 6, acht: 8, zwolf: 12, zwölf: 12, quattro: 4, sei: 6, otto: 8, dodici: 12 };
/** The days of a medicine alone. "In 3 days" and "for 3 days" are no "every 3 days". */
export const daysOf = (said: string, today: Day): Said | undefined => rhythmIn(said.replace(AWAY, ' ').replace(LONG, ' '), today);
export interface Apart {
  refused: Refused;
  /** Which days, in the person's own words (rhythm.ts). */
  days?: Rhythm;
  /** Words that say how often, or on which days, and that nobody understood: "twice a week". Then it is not every day's, and how often is asked. */
  often?: string;
  /** For so many days, counted from the first dose. */
  last?: number;
  /** Every so many hours: "every 8 hours". When the first one is has to be asked. */
  step?: number;
  /** One date, and no more than that. */
  once?: Day;
  /** The sentence without all of that: the medicines, their hours, and what nobody understood. */
  rest: string;
  /** What nobody understood, as it was said. */
  over: string;
}
/** "Except 25 December", "but not from 28 to 30 December": a date that is taken out. Weekdays are read with the rhythm. */
const WITHOUT = /[,;]?\s*(?<!\p{L})(?:except|excluding|but not|other than|apart from|excepto|salvo|exceto|sauf|außer|ausser|aber nicht|tranne|eccetto)(?!\p{L})[^,;]*\d[^,;]*/iu;
/** A day that is taken out is not left out by a medicine's rule yet. It is named as not understood, and is never offered as the day itself. */
export function takenApart(said: string, today: Day, medicines: Medicine[] = [], names: string[] = []): Apart {
  const text = said.trim().replace(/[.!]+$/, ''), end = LAST_DAY.test(text) || SO_LONG.test(text) ? undefined : SOME_END.exec(text)?.[0].replace(/^[,;\s]*(?:(?:and|then|but|i)\s+)*/iu, '');
  if (end && !namesOne(end) && !namedIn(end, medicines).length) { const g = takenApart(text.slice(0, text.length - SOME_END.exec(text)![0].length), today, medicines, names); return { ...g, over: [g.over, end].filter(Boolean).join(', ') }; }
  const but = WITHOUT.exec(said), tail = but?.[0].replace(/^[,;\s]+|[\s.!]+$/g, ''); if (!but || !tail || !placesIn(tail, today).places.length || /\d ?(?:[ap]\.?m\b|baje|o'?clock)|\d:\d\d/i.test(tail)) return apart(said, today, medicines, names);
  const g = apart(`${said.slice(0, but.index)}${said.slice(but.index + but[0].length)}`, today, medicines, names); return { ...g, over: [tail, g.over].filter(Boolean).join(', ') };
}
/** "Don't stop giving Amma Ecosprin", "I must never miss Metformin", "it is not optional": a no to leaving it out asks for it (#159). */
const KEPT = /(?<!\p{L})(?:(?:(?:i|we|you|he|she|\p{Lu}\p{L}+) )?(?:must|should|can) never|(?:(?:i|we|you|he|she) )?(?:must not|mustn['’]?t|cannot|can['’]?t)|do not|don['’]?t|never)(?: ever)?(?: let (?:me|him|her|(?:my )?\p{L}+))? (?:stop|skip|miss|quit)(?: (?:taking|take))?(?!\p{L})(?: giving(?=\s))?|(?<!\p{L})(?:(?:it|this|that)(?:['’]s| is) )?not optional\s*[:,;–-]?/iu;
/** "Never give Amma Ecosprin without food at 8 am": the no is about the food, and the hour stands. It is asked with the condition named, and is neither refused nor filed (#159). */
const ON_TERMS = /(?<!\p{L})(?<no>do not|don['’]?t|never|(?:must|should) (?:not|never)|mustn['’]?t|shouldn['’]?t)(?: ever)? (?<verb>give|take|swallow)(?<mid>(?: (?!or(?!\p{L}))[^\s,;.]+)+?) (?<terms>(?:without|before|after|with|on) (?:(?:an?|any|the|his|her|my|your) )?(?:food|meals?|eating|breakfast|lunch|dinner|milk|water|alcohol|tea|coffee|juice|empty stomach))(?!\p{L}| or(?!\p{L}))(?<tail>.*)$/iu;
/** "Start Metformin tomorrow at 8 pm": from then on, and not once. */
const BEGUN = /^(?:start|begin)(?: (taking|giving|with))? (?!from |on |at |it |again)((?:(?!(?<!\p{L})(?:again|tomorrow|from)(?!\p{L})).)+?)(?: (?:on )?(tomorrow|(?:next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?!\p{L})|(?= (?:at )?\d))/iu;
/** "Start Prednisolone 8 am, stop on Saturday": of one that begins, the stop is its last day. It is asked with that day and its date, as "until Saturday" is (#167). Only behind an hour, and only at the end. */
const BEGINS = String.raw`(?<=^(?:please )?(?:i )?(?:take|give|start|begin)(?!\p{L}).*\d.*?)(?:\s*[,;]\s*(?:and |then |and then |but )?|\s+(?:and then|and|then|but)\s+)(?:i )?(?:stop|end|finish)(?: (?:it|taking it))?`;
const LAST_DAY = new RegExp(String.raw`${BEGINS} (?:on |after )?(?<day>(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:the )?\d{1,2}(?:st|nd|rd|th)?(?: (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*))$`, 'iu');
/** "Stop after 5 days" is "for 5 days". */
const SO_LONG = new RegExp(String.raw`${BEGINS} after (?<long>(?:\d{1,3}|an?|one|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?))$`, 'iu');
/** "Stop after 5 tablets", "stop when the strip is over", "stop if my stomach hurts": an end that no day is known for. It is no refusal of the tablet, so it is asked about, and the end is named as not understood. */
const SOME_END = new RegExp(String.raw`${BEGINS} (?:after|when|once|if|as soon as) [^,;.]+$`, 'iu');
function apart(said: string, today: Day, medicines: Medicine[] = [], names: string[] = []): Apart {
  let rest = ((x) => inPlace(x, medicines)?.said ?? x)(withoutAsking(clocked(said.trim()).replace(/[.!]+$/, ''))).replace(BEGUN, (_, how: string | undefined, what: string, day: string | undefined) => `${/giv/i.test(how ?? '') ? 'Give' : 'Take'} ${what}${day ? ` from ${day}` : ''}`).replace(LAST_DAY, ' until $<day>').replace(SO_LONG, ' for $<long>'), step: number | undefined, last: number | undefined, once: Day | undefined;
  if (hoursSaid(rest).length === 1 && !medicines.some((m) => m.at && namedIn(rest, [m]).length)) {
    rest = owned(rest.replace(KEPT, (x) => (/optional/i.test(x) ? ' ' : new RegExp(`[,;]|${AND}`, 'iu').test(rest) ? x : /giving$/i.test(x) ? 'give' : ' ')), names).replace(/\s+/g, ' ').trim();
    const on = ON_TERMS.exec(rest), x = on?.groups; if (on && x) { const g = apart(`${rest.slice(0, on.index)}${x.verb}${x.mid}${x.tail.replace(/^[\s,;]*(?:(?:but|and) )?(?:give|take) (?:it|them)(?= )/iu, '')}`, today, medicines, names); return { ...g, over: [`${x.no} … ${x.terms}`, g.over].filter(Boolean).join(', ') }; }
  }
  const cut = (re: RegExp) => { const m = re.exec(rest); if (m) rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`.replace(/\s+([,.])/g, '$1').replace(/\s+/g, ' ').replace(/[ ,]+$/, '').trim(); return m; };
  // "Also at 8" says that it is one more hour (other-hour.ts reads that), and is no word that nobody understood.
  if (medicines.some((m) => m.at)) cut(/(?<!\p{L})(?:also|too|as well|bhi)(?!\p{L})/iu);
  rest = rest.replace(/(?<!\p{L})(?:(?:once|one time) (?:a|per|every|each|in a) day|(?:once|one time) daily|una vez (?:al|por) día|uma vez (?:ao|por) dia|une fois par jour|einmal (?:am Tag|täglich|pro Tag)|una volta al giorno|(?:din mein|roz) ek baar|ek baar roz)(?!\p{L})/giu, 'every day');
  // For how long and in how many days come first, so that neither is taken for how often.
  { const m = LONG.exec(rest); if (m) { last = span(m); cut(LONG); } else { const away = AWAY.exec(rest); if (away) { once = addDays(today, span(away)); cut(AWAY); } } }
  // "On the last day of February", "of this month": that one date. "Of the month" and "at month end" may be every one, so for a medicine that is asked.
  if (!once && !TOO.test(rest)) { const m = END_OF_MONTH.exec(rest), day = m && (m[1] || /this/i.test(m[0])) ? endOf(m[1], today) : undefined; if (day) { once = day; cut(END_OF_MONTH); } }
  const read = rhythmIn(rest, today), days = read?.odd ? undefined : read, often = read?.odd; if (days) rest = days.rest;
  { const m = HOURLY.exec(rest), n = m ? +m[1] || HOURS_OF[m[1].toLowerCase()] || COUNT.indexOf(m[1].toLowerCase()) + 1 : 0; if (n >= 4 && 24 % n === 0) { step = n; cut(HOURLY); rest = rest.replace(/(?<!\p{L})(?:starting|beginning|start|first|from|ab|desde|a partir de|depuis|da|dalle|se shuru|shuru)(?: (?:at|a las|as|um|alle|one at|dose at))?(?= \S)/giu, 'at').replace(/(?:at\s+)+at(?!\p{L})/giu, 'at'); } }
  if (days?.until) last = undefined;
  if (!days && !last && !often && !once) {
    if (cut(TODAY)) once = today; else if (cut(TOMORROW)) once = addDays(today, 1); else { const m = parts(rest, medicines).some((p) => (p.no || p.aside) && daySaid(p.x)) ? null : WEEKDAY.exec(rest); if (m && !new RegExp(`${m[0]}s?\\b.*${WEEKDAY.source}`, 'iu').test(rest.slice(m.index + 1))) { once = resolveDay(m[1].toLowerCase().slice(0, 3), today)?.day; if (once) cut(WEEKDAY); } }
    if (!once) { const e = ending(rest, today); if (e?.day && !e.repeat && /^\d{4}-/.test(e.day)) { once = e.day as Day; rest = `${e.what}${e.time ? ` at ${e.time}` : ''}`; } }
  }
  const all = parts(rest, medicines), refused = refusal(all), asides = all.filter((p) => p.aside || (p.no && !p.drug)), kept = asides.length && typeof refused !== 'object' ? all.filter((p) => !asides.includes(p)).map((p) => p.x).join(', ') : typeof refused === 'object' && 'only' in refused ? refused.only : rest;
  const over = typeof refused === 'object' ? asides.map((p) => p.x).join(', ') : [left(kept, medicines, names), ...asides.map((p) => p.x)].filter(Boolean).join(', ');
  return { refused, ...(days ? { days: (({ rest: _, odd: __, dates: ___, ...d }) => d)(days) } : {}), ...(often ? { often } : {}), ...(step ? { step } : {}), ...(last ? { last } : {}), ...(once ? { once } : {}), rest: kept, over };
}
