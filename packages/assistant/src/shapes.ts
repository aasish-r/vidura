// Simple sentences about time, read without a model: an appointment, a thing to do, a tablet, something to count, something to save for, a night.
// They are what a person says in the first minute, when nobody has been asked yet whether words may leave. Like every pattern each must be sure on
// its own: a sentence that asks, doubts, tells what happened or names a second thing is left alone (evals/assistant/traps.txt).
import type { Day } from '@vidura/core';
import { act, type Act } from './acts.ts';
import { parseAmount } from './amounts.ts';
import { clocked } from './clock.ts';
import { isRequest } from './door.ts';
import type { byDay } from './last-day.ts';

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const HOUR = String.raw`((?:(?:half past |quarter (?:past|to) )?(?:\d{1,2}(?::[0-5]\d)?|${NUMBERS.join('|')})(?: thirty)?)(?: ?[ap]\.?m\.?)?|noon)`;
const DAYS = '(?:mon|tues|wednes|thurs|fri|satur|sun)day';
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DATE = String.raw`(?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTHS.map((x) => `${x}|${x.slice(0, 3)}`).join('|')})`;
const NTH = String.raw`(?:on )?the (\d{1,2})(?:st|nd|rd|th)`;
const DAY = String.raw`(?:(?:on |this |next )?${DAYS}|today|tonight|tomorrow|tmrw|tmw)`;

/** "at four" is the afternoon, "at eight" the morning, unless it is an evening's thing. The answer names the hour, so a wrong guess is seen at once. */
type Kind = 'ahead' | 'evening' | 'night' | 'bed' | 'up';
export function hour(s: string, kind: Kind = 'ahead'): string | null {
  const t = s.trim().toLowerCase().replace(/\./g, ''); if (t === 'noon') return '12:00';
  const m = t.match(/^(half past |quarter past |quarter to )?(\d{1,2}|[a-z]+?)(?::(\d\d)| (thirty))? ?(am|pm)?$/); if (!m || (m[1] && (m[3] || m[4]))) return null;
  const named = /^\d/.test(m[2]) ? +m[2] : NUMBERS.indexOf(m[2]) + 1, back = m[1] === 'quarter to ', n = back ? named === 1 ? 12 : named - 1 : named; if ((!named && !/^0/.test(m[2])) || named > 23 || (m[1] && named > 12)) return null;
  const past = m[4] || m[1] === 'half past ' ? '30' : back ? '45' : m[1] ? '15' : m[3] ?? '00', at = (h: number) => `${String(h).padStart(2, '0')}:${past}`; if (m[5]) return n >= 1 && n <= 12 ? at((n % 12) + (m[5] === 'pm' ? 12 : 0)) : null;
  if (n === 0 || n > 12 || /^0/.test(m[2])) return at(n);
  if (kind === 'night') return at(n === 12 ? 0 : n < 5 ? n : n + 12);
  if (kind === 'bed') return at(n === 12 ? 0 : n >= 7 ? n + 12 : n); if (kind === 'up') return at(n);
  return at(n === 12 ? 12 : n < 7 || kind === 'evening' ? n + 12 : n);
}
/** "Wake up at 6" is never the evening's. */
export const UP = /(?<!\p{L})(?:wake|woken|get) (?:me |us |her |him |them )?up(?!\p{L})/iu;
const EVENING = /\b(dinner|drinks|film|movie|party|concert|bed)\b/i;
const short = (d: string) => { if (/^(tmrw|tmw)$/i.test(d.trim())) return 'tomorrow'; const m = d.toLowerCase().match(new RegExp(`(next )?(${DAYS})$`)); return m ? (m[1] ? 'next-' : '') + m[2].slice(0, 3) : d.toLowerCase().trim(); };

/** What stands at the end about when: "on Tuesday at four", "every morning", "at eight". The rest is what it is about. */
export function ending(words: string, today?: Day): { what: string; day?: string; until?: string; time?: string; repeat?: Act['repeat'] } | null {
  let what = clocked(words).replace(/,? (?:please|pls)$/i, ''), day: string | undefined, said: string | undefined, repeat: Act['repeat'] | undefined, part: string | undefined, loose = false;
  for (let m: RegExpMatchArray | null, i = 0; i < 3; i++) {
    m = !said ? what.match(new RegExp(String.raw`^(.+?),? (?:at|by) ${HOUR}$`, 'i')) ?? what.match(/^(.+?),? (\d{1,2}(?::[0-5]\d)? ?[ap]m)$/i) : null;
    if (m) { what = m[1]; said = m[2]; continue; }
    m = !said ? what.match(new RegExp(String.raw`^(.+?),? at ${HOUR} (?:in the (morning|afternoon|evening)|at (night))$`, 'i')) : null;
    if (m) { what = m[1]; said = m[2]; part = (m[3] ?? m[4]).toLowerCase(); continue; }
    m = !day && !repeat ? what.match(new RegExp(String.raw`^(.+?),? (?:every (day|morning|evening|night|${DAYS})|(daily))$`, 'i')) : null;
    if (m) { what = m[1]; const e = (m[2] ?? 'day').toLowerCase(); if (/day$/.test(e) && e !== 'day') { repeat = 'weekly'; day = short(e); } else { repeat = 'daily'; if (e !== 'day' || !part) part = e; } continue; }
    m = !day && !repeat && today ? what.match(new RegExp(String.raw`^(.+?),? ${DATE}$`, 'i')) : null;
    if (m && today) {
      const month = String(MONTHS.findIndex((x) => x.startsWith(m![3].toLowerCase())) + 1).padStart(2, '0'), date = `${month}-${m[2].padStart(2, '0')}`; what = m[1]; day = `${+today.slice(0, 4) + (date < today.slice(5) ? 1 : 0)}-${date}`; continue;
    }
    m = !day && !repeat && today ? what.match(new RegExp(String.raw`^(.+?),? ${NTH}$`, 'i')) : null;
    if (m && today && +m[2] >= 1 && +m[2] <= 28) {                     // the next one there is. The 29th to the 31st are not in every month, and are left alone
      const later = m[2].padStart(2, '0') > today.slice(8), month = +today.slice(5, 7) + (later ? 0 : 1); what = m[1]; day = `${+today.slice(0, 4) + (month > 12 ? 1 : 0)}-${String(((month - 1) % 12) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`; continue;
    }
    // "On Friday evening": the day is said, and the hour is still to be asked.
    m = !day && !repeat && !part ? what.match(new RegExp(String.raw`^(.+?),? ((?:on |this |next )?(?:${DAYS}|tomorrow|tmrw|tmw)|(?<!(?:^| )(?:for|of|by|until|till|before|after|since|from),? )this(?= afternoon| evening)) (morning|afternoon|evening|night)$`, 'i')) : null;
    if (m) { what = m[1]; day = /^this$/i.test(m[2]) ? 'today' : short(m[2]); part = m[3].toLowerCase(); loose = true; continue; }
    m = !day && !repeat ? what.match(new RegExp(String.raw`^(.+?),? (${DAY})$`, 'i')) : null;
    if (m) { what = m[1]; day = short(m[2]); continue; }
    break;
  }
  const time = said ? hour(said, part === 'morning' || UP.test(what) ? 'up' : part === 'night' || day === 'tonight' ? 'night' : part === 'evening' || part === 'afternoon' || EVENING.test(what) ? 'evening' : 'ahead') : loose ? part : part === 'morning' ? '08:00' : part === 'evening' ? '19:00' : part === 'night' ? '21:00' : undefined;
  if (time === null || (part === 'morning' && said && !/m$/i.test(said) && time?.startsWith('12'))) return null; if (day === 'tonight') day = 'today';   // "twelve in the morning" is said of either
  // "By Friday" is its last day and not its day. Any other small word left at the end belongs to a sentence that was not understood.
  const by = day && !time && !repeat && /^(.+?),? by$/i.exec(what); if (by) return { what: by[1].trim(), until: day }; if (day && /\b(by|before|until|till|after|since|from|than|the|a|an|every)$/i.test(what)) return null;
  return { what: what.trim(), ...(day ? { day } : {}), ...(time ? { time } : {}), ...(repeat ? { repeat } : {}) };
}

/** "On Friday at five, haircut" is "haircut on Friday at five". Only when a day stands first. */
const LEADS = new RegExp(String.raw`^((?:${DAY}|${DATE}|${NTH})(?:,? at ${HOUR}(?![\w:]))?),? (.+)$`, 'i');
const ordered = (t: string): string => { const m = t.match(LEADS); return m ? `${m.at(-1)} ${m[1]}` : t; };
/** An hour that is as often in the morning as in the evening, when the words do not say which. The answer is then asked for, and not guessed. `any`: whatever it is about. */
const EITHER = /^(?:the |my )?(gym|run|running|jog|walk|swim|swimming|yoga|cycling|workout|practice|train|flight|bus|class|lesson|tuition)\b/i, SAYS = /\b\d{1,2}(?::\d\d)? ?[ap]\.?m\b|\b(morning|afternoon|evening|night|tonight|noon|am|pm)\b/i;
export function eitherHour(what: string, time: string, said: string, any = false): [string, string] | undefined {
  const h = +time.slice(0, 2) % 12, at = (x: number) => `${String(x).padStart(2, '0')}${time.slice(2)}`; return (any || EITHER.test(what)) && h >= 5 && h <= 8 && !SAYS.test(said) && !/\b(0\d|1[3-9]|2[0-3]):\d\d\b/.test(said) ? [at(h), at(h + 12)] : undefined;
}

/** Things to do that are Vidura's to remember and not to carry out. "Pay", "book", "text" and "order" ask for more than that, and are not here. */
export const TODO = '(?:call(?! with )|phone|ring|buy|renew|fix|clean|wash|water|return|collect|pick up|print|submit|repair|replace|prepare|pack|apply for|get(?! (?:well|up|out|back|over|on|off|in|ready|going|lost|married|better|away|along|rid|through|together|some|a life)\\b))';
const PLACES = /\b(dentist|doctor|physio|appointment|meeting|class|lesson|exam|interview|flight|train|haircut|gym|wedding|party|visit|check-?up|scan|blood test|(?:lunch|dinner|breakfast|coffee|drinks|call) with)\b/i;
/** "Return flight", "Call centre interview": it is on, and nothing is to be returned or called. */
const ON = /^\p{L}+ (?!(?:the|my|our|a|an|for|to) )(?:\p{L}+ )?(?:flight|train|interview|meeting|class|exam|party|wedding|seminar|workshop|webinar|conference|concert|festival)$/iu;
/** Something to do, by its form: a word, perhaps a small one, and then "the", "my" or "a" with a thing: "take out the bins". It rings, as every task with an hour does. Where people meet is an appointment, and rings only
 *  when that is asked for. "In" and "on" say mostly where something is ("Concert in the park"), so they count only behind a word that takes them ("bring in the washing"). */
const CHORE = /^(?!(?:meet|see|visit|watch|attend|join|play|have|celebrate|host|lunch|dinner|breakfast|brunch|coffee|tea|drinks|party|at|in|on|with|for|to|from|all|half|both)\b)(?:\p{L}{2,}(?: (?:up|out|off|down|away|back|over|through))?|(?:put|turn|switch|bring|hand|take|fill|check|log|work) (?:in|on)) (?:the|my|our|a|an) \p{L}/iu;
/** What is paid by its day. It is a thing to remember: Vidura pays nobody, so "pay Kiran 500" is not here. */
const DUE = /^pay (?:the |my )?(?:\p{L}+ )?(?:rent|bills?|emi|fees?|premium|insurance|tax(?:es)?|loan|maintenance|subscription|dues)$/iu;
/** A question, a doubt, something that happened, a change to what is there, or a second person speaking. */
const NOT = /[?;"“‘0-9]|(?:^|\s)['’]|\bat (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|\b(by|next|last|every|daily|weeks?|months?|years?|hours?|minutes?|morning|afternoon|evening|night|today|tonight|tomorrow|yesterday|kal|parso|aaj|subah|shaam|baje|later|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|should|can|could|would|will|worth|if|but|not|no|never|when|until|unless|before|after|maybe|instead|except|or|because|than|is|are|was|were|am|been|had|has|did|does|do|it|that|this|them|him|her|he|she|they|we|i|you|us|me)\b/i;
const OTHER = /^(still|too|so|very|just|already|always|really|feeling|thinking|going|coming|working|trying|having|getting|sleeping|eating|waiting|leaving|woke|felt|sat|began|broke|lost|found|heard|gave|told|said|wrote|drove|flew|fell|held|kept|knew|cut|hit|let|quit|spoke|thought|won|ran|went|met|saw|ate|got|took|slept|paid|spent|bought|came|left|made|(?!feed\b)\w+ed|move|shift|cancel|skip|push|drop|delete|remove|reschedule|change|plan|undo|show|find|list|what|who|how|why|where|which|tell|ask|note|remember|forget|good|bad|pay|book|text|send|order|message|email|transfer)\b/i;
/** "And" joins two sentences only when the second begins like one. "Buy milk and eggs" is one thing to do. */
const AND = String.raw`\s+and\s+(?=(?:${TODO}|remind me|paid|spent|count|i (?:get|take)) )`, SECOND = new RegExp(AND, 'i');
export const JOINED = new RegExp(String.raw`,\s*(?:and |aur )?(?!\d)|;\s*|${AND}`, 'i');
/** "Kiran called": it has happened. */
const PAST = /\b(?!(?:feed|bed|red|shed|need|seed|speed)\b)\p{L}{2,}ed\b|\b(went|came|said|told|gave|took|got|left|broke|fell|lost|won|died|ran|made|met|saw)\b/iu;
const sure = (what: string) => what.length > 1 && what.length <= 50 && !NOT.test(what) && !OTHER.test(what) && !PAST.test(what) && !SECOND.test(what);

const MEDICINE = String.raw`(?:tablets?|pills?|medicines?|capsules?|drops|syrup|insulin|inhaler|injection|dawai|goli)`;
/** Something to take, by its own name: "take my blood pressure tablet" is "blood pressure tablet". */
export const medicineIn = (what: string): string | undefined => what.match(new RegExp(String.raw`^(?:take|have) (?:my |the |an? |one )?((?:[\p{L}-]+ ){0,3}${MEDICINE})$`, 'iu'))?.[1];
const SYMPTOMS = '(?:migraines|headaches|backaches|cramps|dizzy spells|nosebleeds|panic attacks|hot flushes|palpitations)';

/** One simple sentence, or null. `today` turns "by March" into a month of a year. */
/** `last`: the rules for something to do and its last day, once they are there (`lastDayFor` in reader.ts). */
export const shape = (raw: string, today?: Day, last?: typeof byDay): Act | null => last?.(raw, today) ?? plainly(raw, today);
function plainly(raw: string, today?: Day): Act | null {
  if (!isRequest(raw)) return null;
  const t = (/^(?:make a |take a )?note:/i.test(raw.trim()) ? raw : clocked(raw)).trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '').replace(/^please /i, ''); let m: RegExpMatchArray | null;
  m = t.match(new RegExp(String.raw`^(?:i )?slept (?:from |at )?${HOUR} (?:to|till|until|-) ${HOUR}$`, 'i'));
  if (m) { const time = hour(m[1], 'bed'), until = hour(m[2], 'up'); return time && until ? act('log', { what: 'slept', day: 'today', time, until }) : null; }
  m = t.match(/^(?:i )?slept (?:for )?(\d{1,2}(?:\.\d)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (?:hours?|hrs?)(?: last night)?$/i);
  if (m) return +m[1] > 24 ? null : act('log', { what: 'slept', day: 'today', amount: `${m[1]} hours` });
  m = t.match(/^(?:count|track|keep (?:a )?count of|keep track of) (?:(?:any|all|every) )?(?:my |the )?([\p{L} -]{3,30})$/iu);
  if (m) return sure(m[1]) && !/\b(and|money|spending|expenses?|budget|order|parcel|package|flight|bus|cab|sleep|steps|weight|time|days?|to)\b/i.test(m[1]) ? act('track', { what: m[1] }) : null;
  m = t.match(new RegExp(`^i (?:get|keep getting|am getting) (?:bad |frequent |a lot of )?(${SYMPTOMS})$`, 'i'));
  if (m) return act('track', { what: m[1] });
  m = t.match(new RegExp(String.raw`^i take ((?:my |the |an? |one )?(?:[\p{L}-]+ ){0,3}${MEDICINE}) (every .+|daily.*)$`, 'iu'));
  if (m) { const e = ending(`take ${m[1]} ${m[2]}`); return e?.repeat === 'daily' && medicineIn(e.what) ? act('task', { ...e }) : null; }
  m = t.match(new RegExp(String.raw`^(?:i )?(?:(?:want|need|have|would like) to )?save(?: up)?(?: ([₹€£$]?\d[\d,. ]*(?:k|lakh|lac|thousand)?))? for (?:an? |the |my |our )?([\p{L} ]{3,40}?)(?: (?:by|before) (?:the end of )?(${MONTHS.join('|')})(?: (\d{4}))?)?$`, 'iu'));
  if (m) {
    if (NOT.test(m[2]) || (m[1] && !parseAmount(m[1])) || (m[3] && !today)) return null; const by = m[3] && MONTHS.indexOf(m[3].toLowerCase()) + 1, now = today ?? '', year = m[4] ?? (by && by < +now.slice(5, 7) ? +now.slice(0, 4) + 1 : now.slice(0, 4));
    return act('goal', { what: m[2], amount: (m[1] ?? '').trim(), day: by ? `${year}-${String(by).padStart(2, '0')}` : '' });
  }
  // "Save 10,000 a month for Goa": what goes in each time. The day is the first of the next month, unless they say another later.
  m = t.match(new RegExp(String.raw`^(?:i )?(?:(?:want|need|have|would like) to )?(?:save|put (?:aside|away|by)|set aside)(?: up)? ([₹€£$]?\d[\d,. ]*(?:k|lakh|lac|thousand)?) (?:a|per|each|every) (month|week) (?:for|towards) (?:an? |the |my |our )?([\p{L} ]{3,40}?)$`, 'iu'));
  if (m) return NOT.test(m[3]) || !parseAmount(m[1]) ? null : act('goal', { what: m[3], amount: m[1].trim(), repeat: m[2].toLowerCase() === 'month' ? 'monthly' : 'weekly' });
  m = t.match(/^(?:make a |take a )?note:\s*(\S.{1,300})$/iu);
  if (m) return act('note', { what: raw.trim().slice(raw.trim().indexOf(':') + 1).trim() });
  const e = ending(ordered(t), today); if (!e) return null; const { what, ...when } = e; if (DUE.test(what)) return act('task', { what, ...when });
  if (!sure(what)) return null; const todo = new RegExp(`^${TODO} `, 'i').test(what) && !ON.test(what);
  if (medicineIn(what)) return when.repeat || when.time ? act('task', { what, ...when }) : null;
  if (todo) return act(when.repeat && when.time ? 'event' : 'task', { what, ...when });
  if (when.time && (when.day || when.repeat) && CHORE.test(what) && !PLACES.test(what)) return act('task', { what, ...when });
  // A name alone needs a day and an hour before it is an appointment, unless the word itself says so.
  return (when.day && when.time) || ((when.day || when.time) && PLACES.test(what)) || (when.repeat && when.time) ? act('event', { what, ...when }) : null;
}
