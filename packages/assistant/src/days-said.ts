// On which days: "every Monday and Thursday", "every day but Sunday", "every other day", "from Monday", "until Friday", in the languages we read.
// The person's own words decide it and no reader, because one act of a model has room for one day. What stands here is read word for word; what does not is nobody's guess.
// No native speaker has read this list.
import { addDays, type Day, dow } from '@vidura/core';
import { bare } from './daywords.ts';
import { dayOf, isTomorrow, LANGS, monthOf, MONTHS, TOMORROW } from './day-names.ts';
export { dayOf, isTomorrow, monthOf };
/** For what looks at a sentence once more beside these rules (left-behind.ts). */
export { clocked } from './clock.ts';
export { bare, daySaid, partOf } from './daywords.ts';
import { resolveDay } from './days.ts';
import { HOURS } from './clock.ts';
import { later } from './later.ts';
import type { Rhythm } from './rhythm.ts';

/** `rest`: the sentence without the words that said it. `dates`: several days by their names, and no word that they come again: "on Thursday and Friday" may be two dates. `month`: which day of the month is what nobody understood. `odd`: words that say how often or on which days, and no rule here understood them. Nothing may then be called "every day". */
export interface Said extends Rhythm { rest: string; odd?: string; dates?: true; month?: true }
/** Something comes again: "every", "weekly", "twice a week". */
export const TOO = /(?<!\p{L})(?:every|each|daily|weekly|monthly|yearly|annually|fortnightly|quarterly|alternate|(?:once|twice|thrice|\d+ times|two times|three times) (?:an?|per|in an?|every)|on (?:week(?:day|end)s|(?:mon|tues|wednes|thurs|fri|satur|sun)days))(?!\p{L})/iu;

/** A week, a month and a year in every language the platform knows, one, two and many of them, with how people write them besides. For a sentence they are one sign each. */
const UNITS = later((): Map<string, 'WK' | 'MO' | 'YR'> => {
  const out = new Map<string, 'WK' | 'MO' | 'YR'>([...'hafta hafton hafte haphte haphta varam vaaram varaniki vaaraniki varalu vaaraalu varala vaarala varattirku vaarathukku varattil athvada athvadya athvadyat athvadyatun soptaho shoptaho soptahe semanas'.split(' ').map((w) => [w, 'WK'] as const), ...'mahina mahinon mahine mahinya mahinyat nela nelaku nelalu nelala masam maasam masattirku tingalu tingalige mash mase monats monatlich'.split(' ').map((w) => [w, 'MO'] as const), ...'saal varsham jahres'.split(' ').map((w) => [w, 'YR'] as const)]);
  for (const code of LANGS) for (const [unit, as] of [['week', 'WK'], ['month', 'MO'], ['year', 'YR']] as const) { const f = new Intl.NumberFormat(code, { style: 'unit', unit, unitDisplay: 'long' }); for (const n of [1, 2, 3, 5]) for (const w of f.format(n).split(/[\s\u00a0]+/)) { const b = bare(w).replace(/[\p{Nd}.,]/gu, ''); if (b.length > 2 && !/^(?:sal|nam|ano|mas|let|vit|any|leto|leta|luna|mesa)$/.test(b) && !out.has(b)) out.set(b, as); } }
  for (const w of ['ano', 'anos']) out.set(w, 'YR'); return out;
});
/** The same with their endings, in the languages that put them on the word. */
const STEMS: [RegExp, 'WK' | 'MO'][] = [[/^(?:tygodn|tydn|nedel|недел|тижн|hafta|viiko|heten|heti|saptah|soptah|varatt|varani|athvad|settiman|seman|semain|vecko|wochen|sedmic|εβδομαδ|שבוע|اسبوع|أسبوع|هفت|ہفت|mingg|lingg)/, 'WK'], [/^(?:miesia|mesic|mesiac|месяц|месяч|місяц|щомісяц|kuukau|kuussa|havi|havonta|honap|ayda|aylik|bulan|buwan|mwezi|شهر|ماه|مہین|חודש|μην[αε])/, 'MO']];
const unitOf = (w: string): string | undefined => {
  const all = UNITS(), had = all.get(w) ?? (w.length > 3 ? STEMS.find(([re]) => re.test(w))?.[1] : undefined); if (had || w.length < 4) return had;
  // "Veckan", "კვირაში", "շաբաթը": the word with something behind it. In Latin letters only a long one, because "week" also begins "weekend".
  const least = /\p{Script=Latin}/u.test(w) ? 5 : 3; for (let n = w.length - 1; n >= Math.max(least, w.length - 5); n--) { const x = all.get(w.slice(0, n)); if (x) return x; } return undefined;
};
/** The same where no space stands between the words. */
const ODD_INSIDE = /隔日|週|周|주\s?\d|주일|주간|[每毎][月年]|[一二两三\d]\s?(?:か月|ヶ月|個月|个月)|[月火水木金土日]曜|星期[一二三四五六日天]|[周週][一二三四五六日]|日おき|天一次|격일|[매격]\s?[주월달년]|\d\s?(?:주|개월)|[월화수목금토일]요일|สัปดาห์|อาทิตย์|เดือน|วันเว้นวัน|วัน(?:จันทร์|อังคาร|พุธ|พฤหัส|ศุกร์|เสาร์)/u;
/** "Weekly", in one word. */
const ADVERBS: [RegExp, 'weeks' | 'months', number][] = [[/^(?:weekly|semanal(?:mente)?|hebdomadaires?|wochentlich|settimanal\w*|saptahik|haftawar|haftalik)$/, 'weeks', 1], [/^(?:fortnightly|quinzenal(?:mente)?|quincenal(?:mente)?|vierzehntagig|quindicinal\w*|pakshik)$/, 'weeks', 2], [/^(?:monthly|mensual(?:mente)?|mensal(?:mente)?|mensuel\w*|monatlich|mensil\w*|masik|mahinevar)$/, 'months', 1], [/^(?:quarterly|trimestral(?:mente)?|trimestriel\w*|vierteljahrlich|trimestral\w*)$/, 'months', 3], [/^(?:yearly|annually|anual(?:mente)?|annuel\w*|jahrlich|annual\w*|varshik|salana)$/, 'months', 12]];

const ALWAYS = /^(?:lunes|martes|miercoles|jueves|viernes)$/;
const DAY = String.raw`(?:D\d)`, ART = String.raw`(?:on|the|los|el|las|le|la|les|am|an|den|os|o|as|aos|nos|no|na|nas|di|il|i|ai) `, AND = String.raw`(?: (?:and|or|y|e|et|und|o|ou|oder|aur|ya|mariyu|matrum|marrum|mattu|&|\/))`, LIST = `${DAY}(?:(?: ,)?(?:${AND} (?:${ART})?| (?:(?!o )${ART})?)${DAY})*`;
const NOT = '(?:but not|but never|and not|and never|not|never|except for|except|excluding|apart from|other than|but|menos|excepto|salvo|exceto|sauf|pas|ausser|aber nicht|nicht|tranne|eccetto|non|nunca|jamais|mai|behalve|no(?= (?:los|el) ))', OFF = String.raw`(?: (?:ko|ke|ka|din|nu))*(?: (?:nahi+n?|na+hi+n?|chh?o[dr]\w*|mat|band|vad+u|tap+a|beda|venda))(?: (?:kar|ke|karke|siva+y))?`;
const EACH = '(?:only on|every|each|only|just|sirf|keval|har|nur|solo|somente|apenas|seulement|cada|todos los|todas las|todos os|todas as|toda|todo|chaque|tous les|toutes les|jeden|jede|jedes|ogni|tutti i|tutte le|prati|elke|iedere)', COUNT: Record<string, number> = { two: 2, second: 2, other: 2, alternate: 2, three: 3, third: 3, four: 4, dos: 2, tres: 3, dois: 2, deux: 2, trois: 3, zwei: 2, zweiten: 2, drei: 3, dritten: 3, due: 2, tre: 3, do: 2, doosre: 2, dusre: 2, teen: 3 };
const n = (w: string) => +w || COUNT[w] || (/^(?:alternate|autre|altro|otro|outro)$/.test(w) ? 2 : HOURS().get(w)) || 0, NUM = `(\\d{1,3}|${Object.keys(COUNT).join('|')})`;
const re = (s: string) => new RegExp(`(?<=^| )(?:${s})(?= |$)`, 'gu');
const DAILY = '(?:(?:every ?day|each day|daily|all days|roz|rozana|har din|har roz|todos los dias|cada dia|todos os dias|tous les jours|chaque jour|jeden tag|taglich|ogni giorno|tutti i giorni)(?: ,)? )?';
const SKIPS = re(`${DAILY}${NOT} (?:${ART})?(?:${ART})?(${LIST})|${DAILY}(${LIST})${OFF}(?: ${DAILY.trim()})?`), RANGE = re(`(?:${EACH} |from |von |de |del |du |da |dal )?(?:${ART})?(${DAY}) (?:to|through|thru|till|se|bis|a|al|ate|au|-|–) (?:${ART})?(${DAY})(?: tak)?`), ON = re(`(${EACH} )?(?:${ART})?(${LIST})(?: (?:ko|ke din))?( only)?`);
const EVERY = re(`(?:every|each|once every|once in|once in every) ${NUM} days?|(?:on )?alternate days?|ek din chh?o[dr]\\w*(?: (?:kar|ke))?(?: ek din)?|har ${NUM} (?:din|dino)(?: (?:mein|me|par|pe))?(?: ek baar)?|(?:prati|har|dar|proti) ${NUM} (?:rojulaku|rojulu|roju|divasala\\w*|divas\\w*|din)|ovvoru ${NUM} (?:nalukku|natkalukku|nal)|roju vidichi roju|roju marchi roju|oru nal vittu oru nal|ek divas aad|ek divas sodun|ekdin antar|ekdin por por|cada ${NUM} dias|(?:un )?dia si (?:y )?(?:otro |un )?(?:dia )?no|dia sim (?:, )?dia nao|a cada ${NUM} dias|un jour sur ${NUM}|tous les ${NUM} jours|jeden ${NUM} tag|alle ${NUM} tage|ogni ${NUM} giorni|un giorno si e uno no|a giorni alterni`);
const ONCE = '(?:once|one time|1 time|ek baar|una vez|uma vez|une fois|einmal|una volta)', EV = '(?:every|each|har|cada|a cada|toda|todas as|todos os|todas las|todos los|todo|tous les|toutes les|chaque|jeden|jede|jedes|alle|ogni|tutti i|tutte le|tutti gli|prati|dar|proti|ovvoru|ella|elke|iedere|om de|varje|var|hver|joka|co|kazdy|kazda|her|setiap|moi|tuwing|kila)';
const UNITED = re(`(?:${ONCE} )?(?:in )?${EV}(?: (?!WK|MO|YR)(\\S+))? (WK|MO|YR)(?: (?:mein|me|ko|okasari|oru murai))?(?: (?:${ONCE}|ek din))?`), ONCE_A = re(`${ONCE} (?:a|per|in a|por|a la|al|par|pro|die|in der|pro|im|alla|al|ao) (WK|MO|YR)|(WK|MO|YR)(?: (?:mein|me|ko))? (?:ek (?:baar|bar|din|dafa)|okasari)|${ONCE} (?:in )?(?:every )?(\\d{1,2}) (WK|MO|YR)`), FORTNIGHT = re(`(?:${ONCE} )?(?:${EV}|a|per) fortnight`);
const NTH = re(`(?:on )?(?:the |el |le |il |am |dia )?(\\d{1,2})(?:st|nd|rd|th|er)? (?:of |de |di |del |do |da )?${EV} MO|${EV} MO (?:on )?(?:the |el |le |il |dia |am )?(\\d{1,2})(?:st|nd|rd|th|er)|${EV} MO (?:ki |ke |ko )?(\\d{1,2}) (?:tareekh|tarikh|taareekh|tarik)(?: ko)?`), TURN = re(`(?:on )?(?:(?:every|each|har|jeden|ogni|cada|un) (?:other|alternate|second|2nd|doosre|dusre|zweiten|secondo)|alternate) (${DAY})`);
/** "On the last day of every month", and the first. 31 is the last day in the records, so February has one as well. */
const DAYW = '(?:day|date|din|dina|tareekh|tarikh|taareekh|tarik|roju\\w*|tedi\\w*|tedhi\\w*|thedi\\w*|dia|jour|tag|giorno)', EACH_OF = new RegExp(`(?:^| )${EV} `);
const ofMonth = (nth: string, alone: string, u = `(?:(?:${nth}) ${DAYW}|${alone})`): RegExp => re(`(?:${EV} )?(?:(?:on|at|en|no|am|an dem) )?(?:(?:the|el|le|l|il|o) )?${u}(?: (?:of|in|de|del|di|du))?(?: (?:the|${EV}))? MO(?:(?: ,)? ${EV} MO)?|${EV} MO(?: ,)?(?: (?:on|at|ke|ki|ka|ko|lo))?(?: the)? ${u}(?: ko)?(?: of (?:the|${EV}) MO)?`);
const LASTS = ofMonth('last|final|akhiri|akhri|aakhri|aakhiri|aakhari|akhari|antim|chivari|ultimo|dernier|letzten|letzter', 'end'), FIRSTS = ofMonth('first|pahali|pehli|pahli|pehle|modati|primer|primeiro|premier|ersten|erster|primo', 'first');
/** A day of the month was said, and none of these: "the last Friday", "the second last day", "in the middle of every month". */
const SOME_DAY_OF = re(`(?:(?:on|at|in) )?(?:the )?(?:(?:last|final|first|second|third|fourth|fifth|other|next|akhiri|akhri|aakhri|aakhiri|antim|chivari|ultimo|ultima|dernier\\w*|letzte\\w*) (?:\\S+ )?(?:${DAYW}|D\\d|WK|weekend)|(?:end|middle|mid|beginning|start))(?= |$)`);
/** The last day of one month: "of this month", "of February", "at month end". The group is the month's name, or nothing for this one. */
export const END_OF_MONTH = /(?<!\p{L})(?:(?:on|at|by) )?(?:the )?(?:(?:last|final) (?:day|date) (?:of|in) |end of )(?:(?:the|this) month|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*)(?!\p{L})|(?<!\p{L})(?:at |on )?(?:the )?month[- ]end(?!\p{L})/iu;
export const endOf = (name: string | undefined, today: Day): Day | undefined => { const m = name ? monthOf(name) ?? MONTHS().get(name.toLowerCase()) : +today.slice(5, 7); if (!m) return undefined; const y = +today.slice(0, 4) + (m < +today.slice(5, 7) ? 1 : 0); return addDays(`${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}-01` as Day, -1); };
/** What turns a day into something else than its date: "next Friday", "by Friday", "the Friday before". */
const TURNS = /(?<!\p{L})(?:next|last|previous|past|by|before|until|till|after|since|from|ago|every|each|not|never|no|than|proximo|proxima|pasado|pasada|passado|passada|que vem|prochaine?|derniere?|nachsten?|letzten?|prossim[oa]|scors[oa]|bis|vor|nach|seit|ab|avant|apres|depuis|jusqu|des|antes|despues|depois|desde|ate|hasta|prima|dopo|fino|tak|se|pehle|baad|agle|agla|pichhl[ea]|varaku|munde|tarvata)(?!\p{L})/u;
/** October and September in Portuguese and Italian, and two of the commonest English words: "take out 2 chairs", "set 4 plates". A month only where its day stands in front: "5 de out", "12 set" (#106). */
const AWORD = /^(?:out|set)$/;
/** "Take 2 out of the box", "at 5 set the table" (#130): beside a bare figure it is a month only where something Portuguese or Italian stands around it, "dia 5 out", "12 set alle 10", or nothing at all. */
const aMonth = (w: string, lead: string, before: string, behind: string): boolean => !AWORD.test(bare(w)) || (!lead && !behind) || /^(?:de|di|[ºª])$/i.test(before) || (/^\d{1,2}$/.test(before) && (/^(?:dia|em|no|ate|para|il|el|del|dal|al|lo|entro|segunda|terca|quarta|quinta|sexta|sabado|domingo|lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)$/.test(bare(lead)) || /^(?:as|alle|ore|20\d\d)$/.test(bare(behind))));
/** The one day that a sentence says: a day of the week, tomorrow, or a date. Two of them, or one with a word that turns it, are none, and neither is a name: "Black Friday". */
export function oneDay(raw: string, today: Day): { day: Day; as: string } | undefined {
  const said = raw.normalize('NFC'), t = [...said.replace(/(?<!\d)\d{1,2}:\d{2}(?!\d)/g, ' at ').matchAll(/[\p{L}\p{M}]+|\d+/gu)].map((m) => m[0]), all: { day: Day; as: string }[] = []; if (TURNS.test(bare(said.replace(/(?<!\p{L})no (?=dia(?!\p{L}))/giu, '')))) return undefined;   // "no dia 5" is "on the 5th"
  for (const [i, w] of t.entries()) {
    const d = /^sat$/i.test(w) && /^ba?je/i.test(t[i + 1] ?? '') ? undefined : dayOf(w), b = bare(w), before = t[i - 1] ?? '', behind = t[i + 1] ?? '', month = b.length > 2 && aMonth(w, t[i - 2] ?? '', before, behind) ? MONTHS().get(b) : undefined;
    // "At 5 pm on March 14", "March the 14th": the figure behind the month is the day, where the one in front of it is an hour or there is none. "Le 1er mars 17h" stays the first.
    const follows = /^\d{1,2}$/.test(behind) ? behind : /^the$/i.test(behind) && /^(?:st|nd|rd|th)$/.test(t[i + 3] ?? '') ? t[i + 2] : '', first = /^(?:on|at|am|pm|m|clock|baje|uhr|h|hrs?)$/i.test(before) || ![2, 3].some((k) => /^\d{1,2}$/.test(t[i - k] ?? ''));
    if (d && !d.many) { if (/^(?:sat|sun|wed|mar)$/i.test(w) && !/^(?:on|this)$/i.test(before)) return undefined; if (i && /^\p{Lu}/u.test(before) && i > 1) return undefined; all.push({ day: addDays(today, ((d.i - dow(today) + 7) % 7) || 7), as: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][d.i] }); }
    else if (TOMORROW().has(b)) all.push({ day: addDays(today, 1), as: 'tomorrow' });
    else if (month && (/^\d{1,2}$/.test(before) || /^(?:st|nd|rd|th|of|de|er|di|del|do|ten|te|[ºª]|tareekh|tarikh)$/i.test(before) || follows)) { const n = /^\d{1,2}$/.test(before) ? +before : follows && first ? +follows : /^\d{1,2}$/.test(t[i - 2] ?? '') ? +t[i - 2] : /^\d{1,2}$/.test(t[i - 3] ?? '') ? +t[i - 3] : +behind, day = n ? dateOf(n, month, today) : undefined; if (!day || /^\d{4}$/.test(behind)) return undefined; all.push({ day, as: day }); }
  }
  return all.length === 1 ? all[0] : undefined;
}
/** The answer to "which day": a date and nothing beside it. "5 January", "January 5th", "the 5th". */
export function dateAlone(text: string, today: Day): Day | undefined {
  const m = /^(?:on )?(?:the )?(?:(\d{1,2})(?:st|nd|rd|th)?(?: of)? (\p{L}{3,})|(\p{L}{3,}) (?:the )?(\d{1,2})(?:st|nd|rd|th)?|(\d{1,2})(?:st|nd|rd|th))$/iu.exec(text.trim()); if (!m) return undefined;
  const name = m[2] ?? m[3], month = name ? monthOf(name) : undefined; return name && !month ? undefined : dateOf(+(m[1] ?? m[4] ?? m[5]), month, today);
}
const TILL = '(?:until|till|til|up to|hasta|ate|jusqu au|jusqu a|jusqu|bis|bis zum|fino al|fino a)';
/** What says that it is not simply every day, when nothing above has used it: a week, a month, a day by its name, so many days, "alternate", "twice a week". */
const ODD = new RegExp(`(?<=^| )(?:(?:twice|thrice|\\S+ times|\\S+ days?) (?:an?|per|in an?|in the|in|every|each) (?:WK|MO|YR)|(?:${EV} |on )?(?:the )?(?:first|second|third|fourth|last|1st|2nd|3rd|4th) D\\d(?: (?:of|in) (?:${EV} |the )?MO)?|WK|MO|YR|D\\d|${TILL} \\S+|(?:${EV} )?(?:other|alternate\\w*|alternating|second|third|zweiten|dritten|doosre|dusre|biweekly|bimonthly|fortnight\\w*|twice weekly|odd|even)|(?:${EV} )?\\d{1,3} (?:days?|din|dias|jours|tage?n?|giorni|dagen|dagar|dage|dni|dnu|napon?|zile|днеи|дня|дни|днів|дні|gun|gunde|hari|ngay|araw|siku|roju\\w*|natkal\\w*|nal\\w*|dina\\w*|divas\\w*|يوم|ايام|روز|دن|ימים|μερες|ημερες|日|天|일|วัน))(?= |$)`, 'g');
const WEEKDAYS = re('(?:(?:on|every) )?(?:the )?(?:weekdays?|working days?)'), WEEKENDS = re('(?:(?:on|every|at) )?(?:the )?weekends?|(?:los )?fines de semana|(?:nos |aos )?fins de semana|(?:le |les )?week ends?|am wochenende|(?:nel |nei )?weekend');
const FROM = re(`(?:from|starting|beginning|start|desde|a partir de|a partir del|a partir do|ab|dal|da|a partir du|des) (?:on )?(?:${ART})?(?:next )?(${DAY}|next WK|tomorrow|morgen|manana|amanha|demain|domani)(?: on| onwards?)?|(${DAY}|kal|parson?) se(?: (?:shuru|le kar|lekar))?`), UNTIL = re(`(?:until|till|til|up to|hasta|ate|jusqu a|jusqu au|bis|fino a) (?:${ART})?(?:next )?(${DAY})|(${DAY}) tak`);

/** The next such date there is. A day that this month does not have is none. */
export function dateOf(day: number, month: number | undefined, today: Day): Day | undefined {
  const [y, m] = [+today.slice(0, 4), +today.slice(5, 7)]; for (let i = 0; i < (month ? 2 : 13); i++) { const at = month ? new Date(Date.UTC(y + i, month - 1, day)) : new Date(Date.UTC(y, m - 1 + i, day)), text = at.toISOString().slice(0, 10); if (at.getUTCDate() === day && text >= today) return text; } return undefined;
}
const END = re(`${TILL} (?:the |el |le |il |zum |o |dia )?(?:(\\d{1,2})(?:st|nd|rd|th|er)?(?: (?:of |de )?(\\p{L}{3,}))?|(\\p{L}{3,}) (\\d{1,2})(?:st|nd|rd|th)?)(?: (\\d{4}))?|(\\d{1,2}) (?:tareekh|tarikh|(\\p{L}{3,})) tak`), LAST = re(`${TILL} (today|tonight|tomorrow|hoy|manana|hoje|amanha|heute|morgen|oggi|domani)|(aaj|kal) tak`);
const DATED = /(?<=(?<!\p{L})(?:except|excluding|but|not|excepto|exceto|salvo|menos|sauf|außer|ausser|tranne|eccetto)(?: for)?(?: (?:on|el|le|la|il|am|em|na|no|den|dem))? )(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|(?:segunda|ter[cç]a|quarta|quinta|sexta)(?:-feira)?|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|(?:luned|marted|mercoled|gioved|venerd)[iì]|sabato|domenica),? (?=(?:(?:the|den|dem|dia|día|le|el|il) )?\d{1,2}(?:st|nd|rd|th|er|\.)? (?:(?:of|de) )?(?:jan|feb|f[eé]v|mar|m[aä]r|apr|abr|avr|may|mai|mag|jun|juin|giu|jul|juil|lug|aug|ago|ao[uû]|sep|set|oct|okt|out|ott|nov|dec|dez|dic|d[eé]c|ene|gen|jän)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}* \d)/giu;
/** "Sunday evenings" are all of them. */
const EVENINGS = /(?<!\p{L})(?<!(?:every|each|and|or|to|next|this|last|,) )(?:on )?(?=(?:mon|tues|wednes|thurs|fri|satur|sun)day (?:mornings|afternoons|evenings|nights)(?!\p{L}))/giu;
/** What the sentence says about its days, or nothing. Two answers that do not go together are `odd`. */
export function rhythmIn(raw: string, today: Day): Said | undefined {
  // "Except Friday 1 January" is that one day, and not every Friday.
  const said = raw.normalize('NFC').replace(DATED, '').replace(EVENINGS, 'every ');
  const at: { from: number; to: number }[] = [], many = new Set<number>(); let line = '';
  // Each word in small plain letters, and each day as one sign, with the place it came from.
  for (const m of said.matchAll(/[\p{L}\p{M}\p{N}:.]*[\p{L}\p{M}\p{N}]|[,&/–-]/gu)) { const d = /^sat$/i.test(m[0]) && /^\s+ba?je/i.test(said.slice(m.index + m[0].length)) ? undefined : dayOf(m[0]), plain = bare(m[0]).replace(/[^\p{L}\p{N}:.,&/–-]/gu, ''), w = d ? `D${d.i}` : /^[\s-]?ends?\b/i.test(said.slice(m.index + m[0].length)) ? plain : unitOf(plain) ?? plain; if (!w) continue; for (const x of w.split(' ')) { if (line) { line += ' '; at.push({ from: m.index, to: m.index }); } if (d?.many || (d && ALWAYS.test(bare(m[0])) && /(?:^| )los $/.test(line.endsWith(' ') ? line : `${line} `))) many.add(line.length); for (let i = 0; i < x.length; i++) at.push({ from: m.index, to: m.index + m[0].length }); line += x; } }
  const out: Rhythm = {}, cut: [number, number][] = [], days = (s: string) => [...s.matchAll(/D(\d)/g)].map((x) => +x[1]); let bad = false, dates = false;
  const take = (r: RegExp, use: (m: RegExpExecArray) => boolean) => { for (const m of line.matchAll(r)) if (use(m)) { cut.push([at[m.index].from, at[m.index + m[0].length - 1].to]); line = `${line.slice(0, m.index)}${'#'.repeat(m[0].length)}${line.slice(m.index + m[0].length)}`; } };
  const only = (on: number[]) => { if (out.on || out.every || out.months) bad = true; out.on = [...new Set(on)].sort((a, b) => a - b); return true; }, next = (i: number) => addDays(today, ((i - dow(today) + 7) % 7) || 7); let off: number[] = [];
  const often = (sign: string, count: number): boolean => { if (!count || out.weeks || out.months || out.every) return false; if (sign === 'WK') out.weeks = count; else out.months = sign === 'YR' ? 12 * count : count; return true; };
  take(NTH, (m) => { const day = +(m[1] ?? m[2] ?? m[3]); if (day < 1 || day > 31 || out.months) return false; out.months = 1; out.monthDay = day; return true; });
  for (const [r, day] of [[LASTS, 31], [FIRSTS, 1]] as const) take(r, (m) => { if (out.months || !EACH_OF.test(m[0])) return false; out.months = 1; out.monthDay = day; return true; });
  take(TURN, (m) => { if (out.weeks || out.on) return false; out.weeks = 2; out.on = days(m[1]); return true; });
  for (const [r, unit, count] of ADVERBS) take(re(`(?:${ONCE} )?${r.source.slice(1, -1)}`), () => often(unit === 'weeks' ? 'WK' : 'MO', count));
  take(FORTNIGHT, () => often('WK', 2)); take(re(`(?:${ONCE} )?(?:${EV}|a|per) (?:quarter|trimestre|quartal|trimestral)`), () => often('MO', 3)); take(UNITED, (m) => often(m[2], m[1] ? n(m[1]) : 1)); take(ONCE_A, (m) => (m[4] ? often(m[4], +m[3]) : often(m[1] ?? m[2], 1)));
  take(EVERY, (m) => { const each = m.slice(1).map((x) => n(x ?? '')).find((x) => x) ?? 2; if (out.every || out.weeks || out.months) bad = true; out.every = each; return each > 1; });
  take(SKIPS, (m) => { off = [...off, ...days(m[1] ?? m[2] ?? '')]; return true; });
  take(UNTIL, (m) => { if (out.until) bad = true; out.until = next(days(m[1] ?? m[2])[0]); return true; });
  take(RANGE, (m) => { const [a, b] = days(`${m[1]}${m[2]}`), all: number[] = []; for (let i = a; ; i = (i + 1) % 7) { all.push(i); if (i === b) break; } return only(all); });
  take(LAST, (m) => { if (out.until) bad = true; out.until = /^(?:today|tonight|hoy|hoje|heute|oggi|aaj)$/.test(m[1] ?? m[2]) ? today : addDays(today, 1); return true; });
  // "Till the 24th", "until 31 March". "Till 8" is an hour, and nobody's date.
  take(END, (m) => { const day = +(m[1] ?? m[4] ?? m[6]), name = m[2] ?? m[3] ?? m[7], month = name ? MONTHS().get(name) : undefined; if ((name && !month) || (!name && !m[6] && !/\d(?:st|nd|rd|th|er)\b|the \d/.test(m[0]))) return false; const last = m[5] && month ? `${m[5]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : dateOf(day, month, today); if (!last || last < today || out.until) { bad = true; return true; } out.until = last; return true; });
  take(FROM, (m) => { if (out.from) bad = true; const x = m[1] ?? m[2]; out.from = x === 'next WK' ? next(1) : /^(?:tomorrow|morgen|manana|amanha|demain|domani|kal)$/.test(x) ? addDays(today, 1) : /^parson?$/.test(x) ? addDays(today, 2) : next(days(x)[0]); return true; });
  // "On the last day of every month, starting January": its first day. Without a day of the month, who asked decides what the month says.
  take(re('(?:from|starting|beginning|starting from|starting in|beginning in|desde|ab|a partir de|a partire da) (\\p{L}{3,})(?! \\d)'), (m) => { const month = MONTHS().get(m[1]), y = +today.slice(0, 4); if (!month || out.from || !out.monthDay) return false; const d = (n: number) => `${n}-${String(month).padStart(2, '0')}-01` as Day; out.from = d(y) >= today ? d(y) : d(y + 1); return true; });
  take(WEEKDAYS, () => only([1, 2, 3, 4, 5])); take(WEEKENDS, () => only([0, 6]));
  // One day alone is a date, "on Monday", unless a word or its form says that it comes again.
  take(ON, (m) => { const all = days(m[2]), again = !!m[1] || !!m[3] || all.length > 1 || [...many].some((i) => i >= m.index && i < m.index + m[0].length); if (again && !m[1] && !m[3] && ![...many].some((i) => i >= m.index && i < m.index + m[0].length)) dates = true; return (again || !!out.weeks) && only(all); });
  if (off.length) { if (out.every) bad = true; out.on = (out.on ?? [0, 1, 2, 3, 4, 5, 6]).filter((i) => !off.includes(i)); if (!out.on.length) bad = true; }
  if (out.months && !out.monthDay && !bad) { const some = SOME_DAY_OF.exec(line); SOME_DAY_OF.lastIndex = 0; if (some) return { rest: said, odd: said.slice(Math.min(at[some.index].from, ...cut.map(([a]) => a)), Math.max(at[some.index + some[0].length - 1].to, ...cut.map(([, b]) => b))).trim(), month: true }; }
  // "Every day" beside it changes nothing. A day by its name, a week or a number of days that is still there does: one plain day may be a date, and that is for whoever asked.
  const left = [...line.matchAll(ODD)].map((m) => said.slice(at[m.index].from, at[m.index + m[0].length - 1].to)), one = left.length === 1 && /^D\d$/.test([...line.matchAll(ODD)][0][0]) && !cut.length;
  if (bad) return { rest: said, odd: left.join(', ') || cut.map(([a, b]) => said.slice(a, b)).join(', ') }; if (left.length && !one) return { rest: said, odd: left.join(', '), ...(/ MO(?: |$)| MO(?: |$)/.test(` ${line}`) && [...line.matchAll(ODD)].some((m) => /MO/.test(m[0])) ? { month: true as const } : {}) };
  const inside = ODD_INSIDE.exec(said); if (inside) return { rest: said, odd: inside[0] };
  if (!cut.length) return undefined; if (out.on?.length === 7) delete out.on; if (out.weeks === 1 && out.on) delete out.weeks; if (out.from && out.until && out.until < out.from) out.until = addDays(out.until, 7);
  const rest = cut.sort((a, b) => b[0] - a[0]).reduce((s, [a, b]) => `${s.slice(0, a)} ${s.slice(b)}`, said).replace(/\s+([,.])/g, '$1').replace(/(?:\s*,)+\s*$/, '').replace(/\s+/g, ' ').trim(); return { ...out, rest, ...(dates && !out.weeks && !off.length && !/(?:^| )(?:every|each|daily|roz|har) /.test(line) ? { dates: true as const } : {}) };
}
const TODAY = /^(?:today|tonight|aaj|hoy|hoje|heute|oggi)$/, TURNED = /^(?:proxim[oa]|que|prochaine?|nachste[nr]?|prossim[oa]|agle|last|letzten?|pasad[oa]|passad[oa]|scors[oa])$/, BESIDE = /^(?:the|st|nd|rd|th|of|de|den|der|dem|le|el|dia|il|o|am|ko|ki|ka)$/, SHORT_ON = /^(?:on|this|to|from|next|ko|se)$/;
const NEXT = /^(?:next|agle|agla|proxim[oa]|prochaine?|nachste[nrs]?|prossim[oa])$/, WEEK = /^(?:week|hafte|hafta|semana|semaine|woche|settimana)$/, VIENE = /^(?:proxim[oa]|prochaine?|prossim[oa]|viene|vem)$/;
/** A time that a sentence names by itself, and where it stands in it. `twice`: a weekday that is today, so it may be today or the one in a week. `whole`: a week or a month, and not one day. `plain`: a weekday by its name alone, which may be all of them. `in`: the languages in which its own word is one, so that "ab Mittwoch" is "from" and "ab Wednesday" is "now". `back`: the words in front of it, the nearest first, `ahead`: those behind it. `lead`: the first in front that is no article. `dash`: a line joins it to the next one. A mark of the sentence, as a comma, stands among them as ",". */
export interface Place { i: number; end: number; from: Day; to: Day; twice?: true; whole?: true; plain?: true; dash?: true; in: Tongue[]; back: string[]; ahead: string[]; lead: string }
export type Tongue = 'en' | 'hi' | 'es' | 'pt' | 'fr' | 'de' | 'it';
const OWN: Record<Tongue, string> = { en: 'today tonight tomorrow week next this st nd rd th', hi: 'aaj kal hafte hafta', es: 'hoy semana', pt: 'hoje semana', fr: 'demain semaine', de: 'heute woche', it: 'oggi domani settimana' };
/** The names of the days and months, language by language. Whoever writes Hindi in Latin letters says "Wednesday" and "January" as well. */
const tongues = later((): Record<Tongue, Set<string>> => Object.fromEntries((Object.keys(OWN) as Tongue[]).map((code) => [code, new Set([...OWN[code].split(' '), ...(['long', 'short'] as const).flatMap((as) => [...Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(code, { weekday: as, timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i))), ...Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(code, { month: as, timeZone: 'UTC' }).format(Date.UTC(2026, i, 15)))]).flatMap((w) => [bare(w), bare(w).split(/[\s-]/)[0]].map((x) => x.replace(/[^\p{L}]/gu, '')))])])) as Record<Tongue, Set<string>>);
const HINDI = /^(?:ko|ka|ki|ke|nahi+n?|nahim|hoga|hogi|hai|hain|karo|kar|mein|se|tak|mat|band|pehle|pahale|mera|meri)$/;
/** All of them in their order, in the languages whose days are read: "6 January", "the 13th", "Wednesday", "tomorrow", "next week", "January". A weekday beside its date is one with it: "Thursday 7 January". `loose`: figures that none of them has used. */
/** `given`: the day a reader has. It says which figure is the month where a date is only figures: "6/1". */
export function placesIn(said: string, today: Day, given?: Day): { places: Place[]; loose: number[] } {
  const t = [...said.normalize('NFC').matchAll(/[\p{L}\p{M}]+|\d+/gu)].map((m) => m[0]), low = t.map(bare), num = (i: number) => (/^\d{1,2}$/.test(t[i] ?? '') ? +t[i] : undefined), used = new Set<number>(), out: Omit<Place, 'in' | 'back' | 'ahead' | 'lead'>[] = [];
  const put = (a: number, b: number, from: Day, to: Day = from, more: Partial<Place> = {}) => { for (let k = a; k <= b; k++) used.add(k); out.push({ i: a, end: b, from, to, ...more }); }, at = (i: number) => dayOf(t[i] ?? '');
  // "On 6/1", "from 6/1 to 8/1": the day stands first, unless it cannot be one, or the reader has it the other way round. Only behind a word that leads to a day: "24/7" and "1/2" are none.
  const figures = t.flatMap((w, i) => (/^\d{1,2}$/.test(w) && /^\d{1,2}$/.test(t[i + 1] ?? '') && new RegExp(`(?<!\\d)${w}/${t[i + 1]}(?![\\d/])`).test(said) && (/^(?:on|to|from|till|until|by|am|vom|zum|bis|el|al|del|le|au|du|il|dal|and|except|before|after|starting)$/.test(low[i - 1] ?? '') || /^(?:ko|se|tak)$/.test(low[i + 2] ?? '')) ? [[i, +w, +t[i + 1]] as const] : [])), read = (a: number, b: number) => (a <= 31 && b <= 12 && b > 0 && a > 0 ? dateOf(a, b, today) : undefined);
  const turned = figures.some(([, a, b]) => !read(a, b)) || (!!given && !figures.some(([, a, b]) => read(a, b) === given) && figures.some(([, a, b]) => read(b, a) === given)); for (const [i, a, b] of figures) { const day = turned ? read(b, a) : read(a, b); if (day) put(i, i + 1, day); }
  // "28 December - 4 January": a line between two times joins them, as "to" does.
  const gaps = said.normalize('NFC').split(/[\p{L}\p{M}]+|\d+/gu), dash = (i: number) => /^\s*[-–—]\s*$/.test(gaps[i] ?? '');
  // Dates first. A weekday in front of one belongs to it, and so does one behind it when nothing leads on from there: "6 January, Wednesday".
  t.forEach((w, i) => {
    const m = monthOf(w); if (!m || used.has(i) || !aMonth(w, t[i - 2] ?? '', t[i - 1] ?? '', t[i + 1] ?? '')) return; const back = [1, 2, 3].find((k) => num(i - k) !== undefined && low.slice(i - k + 1, i).every((x) => BESIDE.test(x))), n = back ? i - back : num(i + 1) !== undefined ? i + 1 : -1, found = n < 0 || used.has(n) ? undefined : dateOf(num(n)!, m, today); if (!found) return; let day: Day = found;
    let a = Math.min(n, i), b = Math.max(n, i); if (/^(?:st|nd|rd|th)$/.test(low[b + 1] ?? '')) b++; const k = [a - 1, a - 2].find((x) => at(x) && !at(x)!.many && low.slice(x + 1, a).every((y) => BESIDE.test(y))); if (k !== undefined) a = k; const year = /^20\d\d$/.test(t[b + 1] ?? '') ? `${t[b + 1]}${day.slice(4)}` : ''; if (year && !Number.isNaN(Date.parse(year)) && new Date(year).toISOString().startsWith(year)) { b++; day = year as Day; } put(a, b, day);
    // "From 4 to 10 January": the first figure is of the same month.
    const link = [a - 1, a - 2].find((x) => /^(?:to|till|until|through|bis|a|al|au|ate|se)$/.test(low[x] ?? '')) ?? (dash(a) ? a : undefined), first = link === undefined ? undefined : num(link - 1), start = first && first < num(n)! && !used.has(link! - 1) ? (`${day.slice(0, 8)}${String(first).padStart(2, '0')}` as Day) : undefined; if (start && start >= today) put(link! - 1, link! - 1, start);
    // "On 24 and 25 December": both are of that month, and so is a third in front of them.
    for (let k = a; ;) { const and = /^(?:and|und|y|e|et|aur|or|o|ou|oder|ya)$/.test(low[k - 1] ?? '') ? k - 1 : /[,&]\s*$/.test(said.normalize('NFC').split(/(?<=[\p{L}\p{M}\d])(?![\p{L}\p{M}\d])/u)[k - 1] ?? '') ? k : -1, one = and < 0 ? undefined : num(and - 1), also = one && one < num(n)! && !used.has(and - 1) ? (`${day.slice(0, 8)}${String(one).padStart(2, '0')}` as Day) : undefined; if (!also || also < today) break; put(and - 1, and - 1, also); k = and - 1; }
  });
  t.forEach((w, i) => {
    if (used.has(i)) return; const d = at(i), before = low[i - 1] ?? '', behind = low[i + 1] ?? '', monday = addDays(today, -((dow(today) + 6) % 7)), n = num(i);
    if (TODAY.test(low[i])) put(i, i, today); else if (isTomorrow(w)) put(i, i, addDays(today, 1));
    else if (WEEK.test(low[i])) { const next = NEXT.test(before) || VIENE.test(behind) || VIENE.test(low[i + 2] ?? ''); if (next || /^(?:this|is|esta|cette|diese|questa)$/.test(before)) { const from = next ? addDays(monday, 7) : monday; put(i - (NEXT.test(before) || !next ? 1 : 0), i, from, addDays(from, 6), { whole: true }); } }
    else if (n && /^(?:st|nd|rd|th)$/.test(behind)) { const day = dateOf(n, undefined, today); if (day) put(i, i + 1, day); }
    else if (d && !d.many && !TURNED.test(behind) && (NEXT.test(before) ? before === 'next' : !TURNED.test(before)) && !(/^(?:sat|sun|wed|mar)$/.test(low[i]) && !SHORT_ON.test(before))) {
      const ahead = (d.i - dow(today) + 7) % 7; if (before === 'next') put(i - 1, i, addDays(monday, 7 + ((d.i + 6) % 7))); else if (!ahead && before === 'this') put(i, i, today); else put(i, i, addDays(today, ahead || 7), undefined, { ...(before === 'this' ? {} : { plain: true as const }), ...(ahead ? {} : { twice: true as const }) });
    } else { const m = monthOf(w); if (m && ((low[i].length > 3 && low[i] !== 'march') || SHORT_ON.test(before) || /^(?:in|until|till|by|of|for)$/.test(before))) { const y = +today.slice(0, 4) + (m < +today.slice(5, 7) ? 1 : 0), k = `${y}-${String(m).padStart(2, '0')}`; put(i, i, `${k}-01` as Day, addDays(`${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}-01` as Day, -1), { whole: true }); } }
  });
  // The words with the marks between them: what a comma parts does not touch.
  const marked = [...said.normalize('NFC').replace(/(?<=\d)\.(?= ?\p{L})/gu, ' ').matchAll(/[\p{L}\p{M}]+|\d+|[,;:.!?…–—()।]+/gu)].map((m) => m[0]), at0: number[] = []; marked.forEach((w, k) => { if (/^[\p{L}\p{M}\d]/u.test(w)) at0.push(k); }); const low0 = marked.map((w) => (/^[\p{L}\p{M}\d]/u.test(w) ? (/^dès$/i.test(w) ? 'dès' : bare(w)) : ','));
  const ART = /^(?:the|on|this|el|la|le|il|den|dem|der|am|s|o|a|os|as)$/, hindi = low.some((w) => HINDI.test(w)) && !low.some((w) => /^(?:el|la|le|il|der|die|das|kein\w*|nicht|no|yo|se\w+)$/.test(w)), own = (x: { i: number; end: number }): Tongue[] => { const ws = low.slice(x.i, x.end + 1).filter((w) => /\p{L}/u.test(w)), all = (Object.keys(OWN) as Tongue[]).filter((code) => ws.some((w) => tongues()[code].has(w))); return hindi ? ['hi', ...all.filter((c) => c === 'en')] : all.length ? all : ws.length ? ['hi'] : []; };
  // "24 and 25 December": a figure alone is of the language of the month behind it.
  out.sort((a, b) => a.i - b.i); const inTongue = (k: number): Tongue[] => { const x = own(out[k]); return x.length || !out[k + 1] ? x : inTongue(k + 1); };
  return { places: out.map((x0, k) => { const x = dash(x0.end + 1) && out[k + 1]?.i === x0.end + 1 ? { ...x0, dash: true as const } : x0; const back = low0.slice(Math.max(0, at0[x.i] - 4), at0[x.i]).reverse(), ahead = low0.slice(at0[x.end] + 1, at0[x.end] + 5); return { ...x, in: inTongue(k), back, ahead, lead: back.find((w) => !ART.test(w)) ?? '' }; }),
    // A figure counts only where it can be a day by itself: "the 13", "el 13", and not "6 people".
    loose: t.flatMap((_, i) => (num(i) && !used.has(i) && /^(?:the|on|from|of|el|le|il|dia|am|vom|del|du|dal|den)$/.test(low[i - 1] ?? '') && /^(?:|to|a|al|au|auf|ao|ko|se|s)$/.test(low[i + 1] ?? '') ? [num(i)!] : [])) };
}
