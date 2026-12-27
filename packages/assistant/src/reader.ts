// The on-device reader: no model, no network. It returns the shape the model returns, or null when it is not sure.
//   command: the whole sentence is one of a closed list. Safe to act on at once, online or not.
//   pattern: a shape such as "lunch 400". Used only when the model cannot be reached, marked "as heard", and read again later,
//            because shapes are fooled by sentences nobody thought of (evals/assistant/traps.txt).
import { asksWhatICan } from './tongues.ts';
import { type Day, fold, latin } from '@vidura/core';
import { act, type Act, type Reading } from './acts.ts';
import { parseAmount } from './amounts.ts';
import { OWN_CARD } from './numbers.ts';
import { clocked } from './clock.ts';
import { byAnother, known, spentOn, toSomebody } from './spent.ts';
import { dayOf, monthOf } from './day-names.ts';
import { isRequest } from './door.ts';
import { dosesAlone } from './dose-alone.ts';
import type { Medicine } from './hands.ts';
import { advice } from './limits.ts';
import type { Rhythm } from './rhythm.ts';
import { ending, JOINED, shape } from './shapes.ts';

/** Things only the app can open or start. The engine turns each into a page or a command. */
export type Opens = 'could' | 'leaves' | 'reads' | 'known' | 'export' | 'forgetEverything' | 'person';
/** `days`: how often, taken out of the words before they were read. `over`: words about when that nobody understood. `lost`: no day is known, and it is asked. `dates`: several days that may be dates. `could`: beside `lost`, the days it may be, and `both`: all of them were said. All from when-said.ts.
 *  `doses`: for each act its own words and the hours in them, as they were said. `wide`: they asked for a task to be made of it, so an hour that can be read two ways is asked whatever it is about. */
export interface Read extends Reading { tier: 'command' | 'pattern'; opens?: Opens; address?: string; doses?: { said: string; hours: string[][] }[]; wide?: true; days?: Rhythm; over?: string; lost?: true; dates?: number[]; could?: Day[]; both?: true;
  /** Somebody says that they took it, and every word of that was understood. No rule for a new medicine looks at it. */
  took?: true;
  /** The total they said beside several sums, when the sums do not make it. */
  total?: string }

const command = (a: Act | null, more: Partial<Read> = {}): Read => ({ acts: a ? [a] : [], unsure: 'none', tier: 'command', ...more });

// ---- Commands

/** "Get my records" alone may be an errand, so those two words need the rest beside them. */
const EXPORT = new RegExp(String.raw`^(?:please )?(?:(?:can|could|will|would) you |(?:can|could|may) i |how (?:do|can|could) i |i (?:want|need|wish|would like|'?d like) to |let me |i want )?(?:please )?(?:(?:export|download|give me|send me) ALL(?: out)?(?: REST)?|(?:get|take) ALL(?: out)? REST)(?: please)?$`.replaceAll('ALL', '(?:everything|(?:all )?(?:of )?my (?:data|records))').replaceAll('REST', '(?:with me|as (?:a )?files?|(?:to|in|into) (?:a )?files?)'));
const COMMANDS: [RegExp, () => Read][] = [
  [/^(undo|undo (that|it|this|all|all of it|the last one)|put it back|take (that|it) back|wapas kar(o| do)|pehle jaisa kar do)$/, () => command(act('undo'))],
  [/^(what now|what next|what should i do( now)?|now what|ab kya|ab kya karu+n?|abhi kya karu+n?|kya karu+n? ab|(?:¿ ?)?y ahora qué|e agora|et maintenant|was jetzt|e adesso)$/, () => command(act('plan_now'))],
  [/^(plan|re-?plan|place) (my |the |this )?week$|^place them$|^(mera )?hafta plan kar(o| do)$/, () => command(act('plan_week', { day: 'this-week' }))],
  [/^(plan|re-?plan) (my )?next week$/, () => command(act('plan_week', { day: 'next-week' }))],
  [/^(plan|re-?plan) (my |the |rest of )*(today|evening|day)$|^aaj ka (din |baaki din )?plan kar(o| do)$/, () => command(act('plan_day', { day: 'today' }))],
  [/^(plan|re-?plan) tomorrow$|^kal ka (din )?plan kar(o| do)$/, () => command(act('plan_day', { day: 'tomorrow' }))],
  [/^what do you know about me$|^mere baare? mein kya jaante ho$/, () => command(act('ask_known'), { opens: 'known' })],
  [/^(?:what|which|who|whom|is|are|am|does|do|can|could|may|should|kya|kaun|kis\w*)\b(?!.*\b(?:tests?|tablets?|pills?|medicines?|doctor|clinic|appointment|season|book|buy|pay|cost)\b).*(?:all?er[gjz]|intoleran)/, () => command(act('ask_known'))],
  [/^what (can|do) you read( about me)?$/, () => command(act('help', { what: 'reads' }), { opens: 'reads' })],
  [/^(what leaves (this|my) (phone|device|laptop|computer)( and when)?|what do you send|who can read (this|my (words|records)))$/, () => command(act('help', { what: 'leaves' }), { opens: 'leaves' })],
  // Everything as a file: not possible yet, and that is said here, whatever way they ask for it (the owner, 25 December).
  [EXPORT, () => command(act('help', { what: 'export' }), { opens: 'export' })],
  [/^(forget everything|delete everything|delete my (account|data|records)|erase everything)$/, () => command(act('help', { what: 'forget' }), { opens: 'forgetEverything' })],
  [/^(are you|is this) (an? )?(ai|human|bot|robot|real( person)?|person|machine|program)$/, () => command(act('help', { what: 'ai' }))],
];

const TITLE = "(?:sir|madam|ma'?a?m|mam|sar|maidam|maim|saheb|sahab|saab|sahib|memsa(?:ha|a)b)(?: ?ji)?";
/** A whole sentence that asks for a title to stop. `T` is any title, or the one Vidura uses now. Nothing may stand after it but "please", "every time" and the like. */
const NO_TITLE = [
  String.raw`(?:(?:can|could|will|would) you )?(?:please |just )?(?:stop|quit|don'?t|do not|never|no need (?:to|for|of)|(?:there'?s|there is) no need (?:to|for)|you (?:don'?t|do not) (?:have|need) to|you (?:can|may) stop|enough (?:of|with)|no more) (?:(?:always|keep|even|please) )?(?:(?:calling|call|addressing|address) me (?:as )?|(?:say|saying|use|using|add|adding|write|writing|with) )?(?:(?:the|that|this|all the|all this|a|an) )?(?:word )?T(?: (?:or|and|and all the) T)?(?: (?:thing|stuff|business|word|bit))?`,
  String.raw`(?:drop|skip|leave out|cut|lose) (?:the|that|this|all the) (?:word )?T(?: (?:or|and) T)?(?: (?:thing|stuff|business|word|bit))?`,
  String.raw`i(?:'m| am) (?:not (?:a |your |an )?|no )T`, String.raw`i (?:don'?t|do not|hate|dislike) ?(?:like |want |need )?(?:being |to be |it when you )?(?:called|call me|say|the word) (?:a )?T`,
  String.raw`(?:mujhe |mujhko |muje |humein |hume |yeh |ye |yaar |vidura )*(?:(?:baar baar|har baar|hamesha|har baat pe|har baat mein) )?T(?: (?:ya|aur) T)?(?: T)? (?:mat|na|nahi|nahin) (?:bol|kah|keh|kaho|bul|pukar|likh)\w*(?: (?:karo|kar|karna|kariye|kijiye|na|mujhe|mujhko))*`,
  String.raw`(?:mujhe |mujhko |muje |yeh |ye |baar baar |har baar )*T(?: (?:ya|aur) T)? (?:bol|kah|keh|bul|pukar|likh)\w* (?:(?:ki|ka) (?:zarurat|jarurat|zaroorat) nahi(?:n)?(?: hai)?|band kar\w*(?: (?:do|dijiye|de))?|chh?od\w*(?: (?:do|dijiye|de))?|rehne (?:do|dijiye|de))`,
  String.raw`mat (?:bolo|kaho|bulao|boliye|kahiye|bulaiye) (?:mujhe |mujhko )?T`,
];
const TAIL = String.raw`(?:,? (?:please|pls|plz|yaar|na|every time|every single time|each time|all the time|so much|so often|again|any ?more|now|from now on|at all|always|to me|in every (?:line|sentence|message)|baar baar|har baar|ab|aage se))*`;
const quietly = (current = '') => { const own = current.toLowerCase().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), t = own ? `(?:${TITLE}|${own})` : TITLE; return new RegExp(`^(?:please |pls |plz |kindly |hey |ok |okay |and )*(?:${NO_TITLE.map((x) => x.replace(/\bT\b/g, () => t)).join('|')})${TAIL}$`); };
/** "Call me Kaku", "stop saying sir", "mujhe madam mat bolo". Empty: no address at all. undefined: the sentence is not about that. `current`: what Vidura says now. */
export function addressAsked(text: string, name = '', current = ''): string | undefined {
  if (!isRequest(text)) return undefined;
  // "Stop saying sir. Call me Raghav." Every sentence has to be about it, and a name wins over silence.
  const each = text.trim().split(/[.!]+\s+/).filter((x) => x.trim()); if (each.length > 1) { const all = each.map((x) => addressAsked(x, name, current)); return all.some((x) => x === undefined) ? undefined : all.findLast((x) => x) ?? ''; }
  const t = text.trim().replace(/[.!।?]+$/, '').replace(/[’‘]/g, "'"), s = latin(t).toLowerCase().replace(/["“”]/g, '').replace(/\s+/g, ' ');
  if (quietly(current).test(s) || /^(please )?(don'?t|dont|stop|do not|never) call(ing)? me (anything|that)( please)?$/.test(s)) return '';
  if (/^(please )?(call|address) me by (my )?(first )?name(,? (not|instead of) (sir|madam))?( please)?$/.test(s)) return name;
  const m = t.match(new RegExp(`^(?:please )?(?:just )?call me ([\\p{L}\\p{M}][\\p{L}\\p{M}.' -]{0,24}?)(?:,? (?:not|and not|instead of) ${TITLE})?(?:,? (?:please|from now on|instead))?$`, 'iu')); if (!m) return undefined;
  if (/^(an?|the|at|back|when|later|if|on|in|after|before|tomorrow|today|tonight|once|again|crazy|old|stupid|by|to|about|for|and|or|every|mon|tue|wed|thu|fri|sat|sun)\b/i.test(m[1]) || m[1].split(' ').length > 3) return undefined;
  return /^(nothing|nothing at all)$/i.test(m[1]) ? '' : m[1].trim();
}

// ---- Patterns

const AMOUNT = String.raw`(?:₹|rs\.? ?|€|£|\$|ksh ?)?\d[\d,]*(?:\.\d+)?(?: ?(?:k|lakh|lac|crore|hazaar|hazar|thousand))?(?: ?[x×*] ?\d+)?(?: ?(?:rupees?|rs|euros?|pounds?))?`;
const WEEKDAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day';
const day = (s: string): string | null => {
  const t = s.trim(); if (/^(today|tonight|aaj)$/.test(t)) return 'today'; if (/^(tomorrow|tmrw|tmw)$/.test(t)) return 'tomorrow';
  const m = t.match(new RegExp(`^(?:on |this )?(next )?(${WEEKDAY})$`)); return m ? (m[1] ? 'next-' : '') + m[2].slice(0, 3) : null;
};
const clock = (s: string): string | null => { const m = s.trim().match(/^(\d{1,2})(?::(\d{2}))? ?(am|pm)$/); return m && +m[1] <= 12 ? `${String((+m[1] % 12) + (m[3] === 'pm' ? 12 : 0)).padStart(2, '0')}:${m[2] ?? '00'}` : null; };
/** A sentence that asks, doubts, joins, refuses or shares is not for a pattern. */
const HARD = /\?|\b(should|can i|could|would|worth|ok(?:ay)? if|and|aur|but|lekin|not|no|nahi|nahin|if|half|split|owes?|owe|udhaar|back|refund\w*|except|instead|maybe|shayad|kal|parso|for me|gift)\b|[;'"“‘]/i;
/** Words that make a figure about when, how many or whom. */
const LOOSE = /\b(at|in|by|on|to|from|with \d|last|yesterday|ago|night|morning|week|month|year|hours?|minutes?|mins|us|people|share|returned?|each|per|number|litres?|kg|am|pm|or|when|until|unless|after|before|then|him|her|it|this|that|them|everything|all|i|we|he|she|they|will|bill was)\b/i;
const SPENDS = /\b(breakfast|lunch|dinner|chai|tea|coffee|auto|cab|taxi|uber|ola|petrol|diesel|groceries|sabzi|vegetables|doodh|milk|snacks|parking|metro|bus|medicines|haircut|swiggy|zomato)\b/;
/** "Chai 2", "Haircut 7", "Bus 15": a small bare number is as likely a count, an hour or a route. */
const SMALL = 2000;
const NOT_MONEY = /\b(weight|bp|slept|sleep|ran|walked|run|gym|flat|room|meeting|call|dentist|train|bus no|pnr|salary|refund|received|got|got paid|came|pension|stipend|interest|mil ga\w+|mila|mile|aa ga\w+|aay[aei]|aaye)\b/;
const PAID = /\b(paid|spent|spend|bought|cost|diye|diya|kharch|kharcha|lagaye|lage)\b/i;

const spend = (amount: string, what: string) => { const ahead = /^(.+?),? tomorrow$/i.exec(what.trim()); return parseAmount(amount) && !LOOSE.test(what) && !/,.*\d/.test(what) ? act('spend', { what: ahead ? ahead[1] : what.trim(), amount: amount.trim(), day: ahead ? 'tomorrow' : 'today' }) : null; };
const dayTime = (s: string): Partial<Act> | null => {
  const d = day(s); if (d) return { day: d };
  const m = s.match(/^(.+?)(?: at|,)? (\d{1,2}(?::\d{2})? ?(?:am|pm))$/), a = m && day(m[1]), c = m && clock(m[2]); return a && c ? { day: a, time: c } : null;
};
function task(rest: string, today?: Day): Act | null {
  const m = rest.match(/^(.+?) ((?:on |next |this )?\w+(?:(?: at|,)? \d{1,2}(?::\d{2})? ?(?:am|pm))?)$/i), w = m && dayTime(m[2].toLowerCase());
  if (m && w && !/\b(by|before|until|till|after|since|from|than)$/i.test(m[1])) return act('task', { what: m[1], ...w });
  const e = ending(rest, today); if (e && (e.day || e.until || e.time || e.repeat)) return /\b(when|if|unless|until|before|after|every|him|her|it|them)\b/i.test(e.what) ? null : act('task', { ...e });
  return /\b(tonight|morning|evening|night|week|month|year|every|daily|before|after|by|when|if|unless|until|at \d|the \d|\d+(?:st|nd|rd|th)|(?:mon|tue|wed|thu|fri|sat|sun)\w*day)\b/.test(rest) ? null : act('task', { what: rest });
}
/** "Done with ..." and "Move ..." count only when exactly one open thing holds all the words. */
const only = (what: string, open: string[]): boolean => {
  const w = what.split(/\W+/).filter((x) => x.length > 2).map(fold); return w.length > 0 && open.filter((o) => { const all = o.split(/\W+/).map(fold); return w.every((x) => all.includes(x)); }).length === 1;
};
/** A word that a last day may be said with. Only then its rules are fetched; without one they would find nothing. */
const DATED = /\d|day|week|month|year|eod|tonight|tomorrow|tmr?w|aaj|kal|parso|haft|mahin|din/i;
export type LastDay = typeof import('./last-day.ts').byDay;
/** What `read` needs for "Finish the report by Thursday" (last-day.ts). */
export const lastDayFor = async (text: string): Promise<{ last?: LastDay }> => text.length <= 160 && (DATED.test(text) || text.split(/\s+/).some((w) => dayOf(w) || monthOf(w))) ? { last: (await import('./last-day.ts')).byDay } : {};
function pattern(raw: string, open: string[], today?: Day, last?: LastDay): Act | null {
  const t = clocked(raw).trim().replace(/\s+/g, ' ').replace(/[.!]+$/, ''), s = t.toLowerCase(); let m: RegExpMatchArray | null; const is = (re: string | RegExp) => (m = s.match(re instanceof RegExp ? re : new RegExp(re, 'u')));
  const simple = shape(raw, today, last); if (simple && !/\?/.test(raw)) return hanging(simple);
  // "I took it", "I skipped my tablet": the whole sentence, and nothing beside it. What it was taken or left out of is for the records to say.
  if (is(/^(?:i )?(?:have |just |already )*(?:took|taken|skipped|missed|didn['’]?t take|did not take) (?:(it|them)|(?:the|my) (tablets?|pills?|medicines?|capsules?|insulin))(?: (?:now|just now|already|today))?$/)) return act('log', { what: m![1] ? 'it' : m![2], day: 'today' });
  if (HARD.test(t) || (TOTAL.test(t) && (t.match(/\d[\d,.]*/g) ?? []).length > 1)) return null;
  if (is(`^(?:paid|spent) (${AMOUNT}) (?:for|on|at) (?:the |a |my )?(.{2,40})$`)) return spend(m![1], m![2]);
  if (is(`^(?:paid|spent) (${AMOUNT})$`)) return spend(m![1], '');
  if (is(`^(?:paid|spent) (?:for )?(?:the |a |my )?([a-z][a-z ]{1,30}?) (${AMOUNT})(?: in cash| cash)?$`)) return spend(m![2], m![1]);
  if (is(`^([\\p{L}][\\p{L} ]{1,40}?),? (?:ke |ka |ki |was |pe |par )?(${AMOUNT})(?: diye| diya| kharch(?: kiye| hue| ho gaye)?| lage| rupaye diye)?$`) && (PAID.test(s) || /,(?!\d)/.test(t) || SPENDS.test(m![1])) && !NOT_MONEY.test(m![1]) && !toSomebody(t) && !byAnother(t) && (PAID.test(s) || (parseAmount(m![2])?.minor ?? 0) >= SMALL)) return spend(m![2], m![1].replace(/^aaj /, ''));
  if (is(/^remind me (?:to not|not to) (.{3,60})$/)) return task(`do not ${t.slice(-m![1].length)}`, today);
  if (is(/^(?:remind me to|yaad dilana) (?!never|not)(.{3,60})$/)) return task(t.slice(-m![1].length), today);
  if (is(/^(?:move|shift|push) (?:the |my )?(.{2,40}?) to (.{3,30})$/)) { const w = only(m![1], open) && dayTime(m![2]); return w ? act('move', { what: m![1], ...w }) : null; }
  if (is(/^(?:done with|finished|completed) (?:the |my )?(.{2,40})$/)) return only(m![1], open) ? act('done', { what: m![1] }) : null;
  if (is(/^(?:weight|weighed) (\d{2,3}(?:\.\d)?)(?: ?(kgs?|kilos?|lbs?|pounds))?(?: this morning| today)?$/)) return act('log', { what: 'weight', amount: [m![1], m![2]].filter(Boolean).join(' '), day: 'today' });
  if (is(/^(ran|walked) (\d{1,3}(?:\.\d{1,2})? ?km)$/)) return act('log', { what: m![1] === 'ran' ? 'run' : 'walk', amount: m![2], day: 'today' });
  if (is(/^(?:took (?:the|my) (?:tablet|medicine|pill)|dawai (?:le li|kha li))$/)) return act('log', { what: 'tablet', day: 'today' });
  return null;
}

/** "Petrol 2000 on my HDFC card": what it was paid with is kept in the words, and is no part of what it was for. Only behind a sum, only a card of one's own, and not when somebody is named who paid: "Kiran bought groceries 900 on my card". */
const WITH_CARD = new RegExp(String.raw`(?<=\p{L}.*(?<![\p{L}\d])(?:rs\.? ?|₹ ?)?\d[\d,]*(?:\.\d\d?)?(?:\/-)?(?: for [\p{L} ]{2,30}?)?) (?:on|with|by|via|from) ${OWN_CARD}(?=(?: today)?[.!]*$)`, 'iu'), SOMEBODY_PAID = /^(?!(?:i|we|just|today|yesterday|have|i['’]ve)\s)\P{Nd}*?\S\s+(?:paid|spent|bought|gave)(?!\p{L})/iu;
const paidWith = (said: string): string => said.length > 160 || SOMEBODY_PAID.test(said) ? said : said.replace(WITH_CARD, '');
/** "Call the bank after 3 pm": it is asked for at three. Not "10 minutes after 3 pm", and not "after the 3 pm meeting". */
const fromHour = (said: string): string => said.replace(/(?<!\d |minutes? |mins? |hours? |hrs? |an |soon |right |just |only |shortly |bit |little |long |well |straight |directly |immediately |days? |weeks? |not |never |until |till )(?<![\p{L}\p{N}])(?:(?:any ?time |some ?time )?(?:after|from)|around|about)(?= \d{1,2}(?:[:.]\d\d ?(?:[ap]\.?m\.?)?| ?[ap]\.?m\.?)(?:[.!]*$|,? (?:tomorrow|on|every|this|next|please|pls)(?!\p{L})))/iu, 'at')
  // "At 3 pm tomorrow" is "tomorrow at 3 pm".
  .replace(/(?<=\S) at (\d{1,2}(?:[:.]\d\d)? ?[ap]\.?m\.?) ((?:on |this |next )?(?:today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day))(?=[.!]*$)/iu, ' $2 at $1');
/** "Call the bank before", at three: what stands before the hour belongs to when. Rather unread, and asked. */
export const hangs = (what: string): boolean => /(?:^| )(?:before|until|till|after|since|from|than|past|around|about|between)$/i.test(what);
const hanging = (x: Act | null): Act | null => (x && ['task', 'event'].includes(x.do) && x.time && hangs(x.what) ? null : x);
/** "Kiran paid 120": what stands before is who, or what it was for. */
const PAYER = / (?:paid|spent|gave|bought)$/i;
const TOTAL = /\b(?:total|totals|altogether|together|kul|in all|makes|sab milake|mila ?kar)\b/i, FILLER = /\b(?:so|that|this|which|it|is|was|the|a|grand|in|all|of|comes? to|came to|makes|total|totals|altogether|together|kul|sab|milake|mila ?kar|hua|hue|hai|for|both|everything|just|only)\b|['’]s\b|[=:]/gi;
/** "I paid ...": how a sentence in English begins, and one that puts the thing before its sum. */
const VERB = /^(?:(?:i|we)(?:['’]ve| have)? )?(?:(?:just|also|already|then) )*(?:paid|spent) /i, THING_FIRST = /^(?:(?:i|we)(?:['’]ve| have)? )?(?:(?:just|also|already|then) )*(?:paid|spent) \p{L}/iu;
const POLITE = /^(?:please |pls |plz )?(?:(?:note|write|put|keep)(?: (?:it|this|that|them|both))?(?: down| in)?|likh (?:lo|do|lena)|note kar (?:lo|do|lena)|thanks?|thank you|ok(?:ay)?|please|pls|plz)(?: please)?$/i;
/** "Paid 640 for him", "640 cash and 120 card", "120 more", "120 left": not a second thing that was bought. */
const NO_THING = /\b(?:me|you|myself|cash|cards?|upi|gpay|online|more|less|extra|left|due|pending|still|again|change|discount|deposit|advance|loan|rent back|for|wrong|total)\b/i;
/** Money that came in, is owed or is still to go, or a day that is to come or is not said: then none of the sentence is read. One word for it is enough, wherever it stands. */
const NOT_GONE = /\b(?:receiv\w*|got|get|gets|earned|won|refund\w*|returned|cashback|borrow\w*|lent|lend|owed?|owes|owing|loan|debt|credit|unpaid|due|dues|pending|outstanding|remaining|balance|not|never|yet|later|soon|will|would|shall|going to|have to|need to|must|should|plan\w*|tomorrow|tonight|next|coming|upcoming|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun|(?:mon|tues|wednes|thurs|fri|satur|sun)day|parso|agle|agla|udhaar|udhar|wapas|vapas|baa?ki|den[aei]|mil[aei]|milenge|denge|dunga|dungi)\b|n['’]t\b|['’]ll\b/i;
/** One of several sums, with its own word for spending or, behind the first, without one. Nothing but the sum and a thing in a few plain words.
 *  Behind the first a number is a sum only when something says so: a sign or a word for money, "for", "at" or "on", or paying said again. "2 coffees" are two of them, and "sugar 140" is a reading. "Paid the chemist 640 and the rickshaw 120" says it by its form, for what money is known to go to. */
function oneOf(bit: string, first: boolean, names: string[], lead = ''): Act | null {
  const said = VERB.exec(bit); if (first && !said) return null;
  const s = bit.slice(said?.[0].length ?? 0), W = String.raw`(?:(?:the|a|an|my|our) )?(\p{L}[\p{L}\p{M} -]{1,38})`, m = new RegExp(`^(${AMOUNT})(?: (for|at|on))? ${W}$`, 'iu').exec(s), n = m ? undefined : new RegExp(`^(?:(for|on) )?${W} (${AMOUNT})$`, 'iu').exec(s), what = (m?.[3] ?? n?.[2])?.trim(), amount = m?.[1] ?? n?.[3], sure = !!said || !!(m?.[2] ?? n?.[1]) || /[₹€£$]|\b(?:rs|rupees?|euros?|pounds?|ksh)\b/i.test(amount ?? '');
  if (!what || !amount || /\d{7}/.test(amount) || (!sure && !(n && THING_FIRST.test(lead) && known(what))) || NOT_MONEY.test(what.toLowerCase())) return null;
  if (what.split(' ').length > 4 || LOOSE.test(what) || HARD.test(what) || NO_THING.test(what) || names.some((x) => x.toLowerCase().split(' ').some((w) => w.length > 1 && what.toLowerCase().split(' ').includes(w)))) return null; const sum = parseAmount(amount); return sum && !sum.among && sum.minor > 0 && (first || said || /[₹€£$]|rs|rupee|euro|pound|ksh/i.test(amount) || sum.minor >= SMALL) ? act('spend', { what, amount: amount.trim(), day: 'today' }) : null;
}
/** "Rickshaw ko 120", behind "chemist ko 640 diye": only for a thing that money is known to go to. "84 patthar" beside "3 toot gaye" are stones. */
const carried = (bit: string): Act | null => { if (!/ (?:ko|ka|ke|ki|pe|par|me|mein)(?= |$)/i.test(bit)) return null; const a = spentOn(`${bit} diye`); return a && known(a.what) ? a : null; };
/** "I paid 640 at the chemist and 120 for the rickshaw. Total 760, please note." Several things, each with its own sum, and no word that nobody understood. A total that agrees is no third sum; one that does not is handed on, and asked about. */
function sumsIn(raw: string, names: string[], open: string[], today?: Day): Read | null {
  if (/[?"“”]/.test(raw) || raw.length > 240) return null;
  if (NOT_GONE.test(raw)) return null; let bits = raw.trim().replace(/(\d)\/[-=]/g, '$1').replace(/\s*=\s*/g, '. total ').split(/\s*[;।]\s*|\s*[.,:](?!\d)\s*|\s+(?:and|aur|plus|&|\+)(?=\s)\s+/i).map((x) => x.trim().replace(/^(?:and|aur|plus) /i, '').replace(/ (?:please|pls|plz)$/i, '')).filter((x) => x && !POLITE.test(x));
  const totals = bits.filter((x) => TOTAL.test(x)), total = totals.map((x) => x.replace(FILLER, ' ').replace(/\s+/g, ' ').trim()); if (totals.length > 1 || (total[0] !== undefined && !parseAmount(total[0]))) return null;
  bits = bits.filter((x) => !totals.includes(x)); if (bits.length < 2 || bits.length > 6) return null;
  const DAY = /^(today|yesterday|aaj|kal) | (today|yesterday)$/i, at = bits.map((x) => DAY.exec(x)), days = at.flatMap((m) => (m ? [(m[1] ?? m[2]).toLowerCase()] : [])); if (days.length > 1 || (days.length && !at[0] && !at.at(-1))) return null;
  const day = /^(?:yesterday|kal)$/.test(days[0] ?? '') ? 'yesterday' : 'today'; bits = bits.map((x) => x.replace(DAY, ''));
  const own = bits.map((x, i) => oneOf(x, i === 0, names, bits[0])), english = own.every((x) => x) ? own as Act[] : undefined; if (!english && VERB.test(bits[0])) return null; const spoken = english ? [] : bits.map((x) => pattern(x, open, today) ?? spentOn(x)), acts = english ?? bits.map((x, i) => spoken[i] ?? (spoken.some((y) => y) ? carried(x) : null));
  if (!acts.every((x): x is Act => x?.do === 'spend' && !!x.what && !PAYER.test(x.what) && (english ? true : !names.some((n) => fold(n) === fold(x.what))))) return null; if (!english && totals.length === 0 && !bits.some((x) => PAID.test(x) || spentOn(x))) return null;
  const made = acts.map((x) => parseAmount(x.amount)), whole = total[0] !== undefined ? parseAmount(total[0]) : undefined; if (made.some((m, i) => !m || (!english && m.minor < SMALL && !/₹|rs|inr/i.test(acts[i]!.amount))) || (whole && made.some((m) => m!.currency !== whole.currency))) return null;
  // "I paid 760 for shopping: 640 for shoes, 120 for socks": what is all the others together is their total. Said first it is that, and said later, with a thing of its own, nobody can know: "100 for tea, 200 for milk, 300 for rice".
  if (acts.length > 2 && total[0] === undefined) { const all = made.reduce((n, m) => n + m!.minor, 0), at = made.findIndex((m) => m!.minor * 2 === all); if (at > 0) return null; if (at === 0) { acts.shift(); made.shift(); } }
  return { acts: acts.map((x) => ({ ...x, what: x.what.replace(/ (?:ko|ka|ke|ki|pe|par|me|mein)$/i, ''), day: days.length ? day : x.day })), unsure: 'none', tier: 'pattern', ...(whole && made.reduce((n, m) => n + m!.minor, 0) !== whole.minor ? { total: total[0] } : {}) };
}

/** Whether the phone can read this by itself. What is suggested to somebody who has not said yes to a model must be. */
export const readsAlone = (raw: string, o: { open?: string[]; name?: string; address?: string; today?: Day } = {}): boolean => isRequest(raw) && !advice(raw) && read(raw, o) !== null;

/** `open`: titles of open things on this phone. Danger, sealed numbers and advice are looked for before this is called. */
export function read(raw: string, o: { open?: string[]; name?: string; address?: string; today?: Day; medicines?: Medicine[]; names?: string[]; last?: LastDay } = {}): Read | null {
  if (!isRequest(raw)) return null;
  const open = o.open ?? [], s = raw.trim().toLowerCase().replace(/\s+/g, ' ').replace(/ ?[.!?]+$/, '').replace(/^(hey |ok |okay )?vidura,? /, '');
  if (asksWhatICan(s)) return command(act('help'), { opens: 'could' });
  for (const [re, make] of COMMANDS) if (re.test(s)) return make();
  const address = addressAsked(raw, o.name, o.address); if (address !== undefined) return command(null, { address });
  const dose = s.match(/^did i (?:already )?take (?!too |more |double )(?:my |the )?(it|(?:[\p{L}-]+ ){0,3}(?:tablets?|pills?|medicines?|capsules?|drops|syrup|insulin|inhaler|injection))(?: today| already| yet| this morning)?$/u); if (dose) return command(act('ask_records', { what: dose[1] === 'it' ? 'medicine' : dose[1], day: 'today' }));
  const about = s.match(/^what did i say about (?:the |my )?(.{2,40}?)$/); if (about && !LOOSE.test(about[1])) return command(act('ask_words', { what: about[1] }));
  if (/^(add|invite|share (this |it )?with) (my )?(wife|husband|partner|mother|father|mom|mum|dad|brother|sister|family|[\p{Lu}][\p{Ll}]+)$/u.test(raw.trim().replace(/[.!]+$/, '').replace(/^Add/, 'add').replace(/^Invite/, 'invite').replace(/^Share/, 'share'))) return command(act('cannot', { what: 'share' }));
  // A medicine first: any other pattern would make an errand of "Metformin at 8 after breakfast".
  const taken = dosesAlone(raw, o.medicines, o.names), drug: Read | undefined = taken && { acts: taken.map((d) => d.act), unsure: 'none', tier: 'pattern', doses: taken.map(({ said, hours }) => ({ said, hours })) }; if (drug?.doses?.some((d) => d.hours.length)) return drug;
  // Everyday words for money that went. Only what the patterns leave.
  const plain = hanging(pattern(fromHour(paidWith(raw)), open, o.today, o.last)), whole = (plain && PAYER.test(plain.what) && (o.names ?? []).some((n) => n.toLowerCase() === plain.what.replace(PAYER, '').toLowerCase()) ? null : plain) ?? spentOn(raw); if (whole) return { acts: [whole], unsure: 'none', tier: 'pattern' };
  const sums = sumsIn(raw, o.names ?? [], open, o.today); if (sums) return sums;
  if (drug) return drug;
  // "Lunch 240, auto 80, remind me to call the plumber": several sentences, each of which must be sure on its own.
  const parts = raw.split(JOINED).filter((x) => x.trim()); if (parts.length < 2 || parts.length > 6) return null;
  const all = parts.map((x) => hanging(pattern(fromHour(paidWith(x)), open, o.today, o.last))); return all.every((x) => x !== null) ? { acts: all as Act[], unsure: 'none', tier: 'pattern' } : null;
}
