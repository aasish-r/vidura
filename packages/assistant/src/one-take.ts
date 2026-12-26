// "Take Metformin and Xyzol every day except Sunday": one "take", several names, and a condition behind them that is meant for each (#151).
import type { Act } from './acts.ts';
import type { Answer, Hands, Me } from './hands.ts';
import type { Deed } from './acts.ts';
import type { Own } from './own-words.ts';
import { hoursSaid, saysNo } from './dose-alone.ts';
import { KIN, ownerOf } from './alike.ts';
import { doseIn, saysMedicine, namedIn, namesOne, strange, timesADay } from './medicine.ts';
import { daysWords, namesOf } from './turn.ts';

/** What stands before the first name: "Take", "I have to take my", "Remind Amma to take", "Give Amma", which stands here as "Amma's" (whose.ts). */
const VERB = /(?<!\p{L})(?:take|taking|swallow|pop|tomar|tomarme|tomo|toma|(?:dar(?:le)?|dale) a (?:mi )?\p{L}+|give (?:(?:my|our) )?\p{L}+(?:['’]s)?|(?<=^|[,;.]\s*)\p{L}+['’]s)(?:\s+(?:my|the|mi|el|la))?\s*$/iu;
/** "Metformin aur Xyzol 10 din tak lena": the verb stands behind them. */
const VERB_LAST = /(?<!\p{L})(?:len[aei]|khan[aei])(?: h(?:ai|ain|oga|ogi))?\s*$/iu;
/** "Take both ...", and "Give Metformin and Xyzol to Amma ...", which is "Amma's Metformin and Xyzol ..." (whose.ts). */
const BOTH = /(?<!\p{L})both(?: of)?(?:\s+(?:my|the))?\s*$/iu, GIVE = /(?<!\p{L})give(?:\s+the)?\s*$/iu, TO = /(?<!\p{L})to (?:my )?(?!(?:me|us|him|her|them|it|eat|take)(?!\p{L}))(\p{L}+)(?=\s*$|,?\s+(?:every|each|daily|everyday|at|for|on|until|till|once|twice|thrice|(?:after|before|with) (?:food|meals?|eating|breakfast|lunch|dinner|bed|water|milk)|\d))/iu;
/** How much of it, before the name or behind it. An hour has an "at" or an "am", and is none. */
const N = String.raw`(?:\d+(?:[.,/]\d+)?|half(?: an?)?|one|two|three|four)`, UNIT = String.raw`(?:\s?(?:mg|mcg|µg|g|ml|iu|units?|tablets?|tabs?|pills?|capsules?|drops?|puffs?|spoons?|teaspoons?|tsp))`;
const BEFORE = String.raw`(?:(?:${N}${UNIT}?|a|an)\s+(?:of\s+)?)?`, BEHIND = String.raw`(?:\s+(?:${N}${UNIT}?|tablets?|pills?|capsules?)(?!\s?(?:[ap]\.?m|o['’]?clock|times|days?|weeks?|hours?|din|hafte|mahine|baar|baje|d[ií]as|semanas|veces)(?!\p{L}))(?![\p{L}\p{N}:]|-\d))?`;
const BETWEEN = new RegExp(String.raw`^(${BEHIND})\s*(?:[,&+]|,?\s*(?<!\p{L})(?:and|plus|y|e|aur|as well as|along with|together with)(?!\p{L}))\s*(?:(?:and|also|then|my|the|mi|el|la)\s+)*(${BEFORE})$`, 'iu'), FIRST = new RegExp(String.raw`(?<![\p{L}\p{N}])(${BEFORE})$`, 'iu'), LAST = new RegExp(String.raw`^${BEHIND}`, 'iu');
/** Something that is done and never swallowed, beside a medicine: "and pray". */
export const DOES = /^(?:pray|meditate|stretch|journal|read|write|walk|run|jog|swim|cycle|exercise|breathe|relax|rest|cook|bake|study|learn|clean|tidy|draw|paint|sing|dance|practi[sc]e|train|bathe|wash|brush|floss|shave|sleep|wake|eat|drink|hydrate|call|text|email|check|weigh|log|note|record|track|think|reflect|plan|review|work|play|go|do|skip|avoid|stop|be|get|make|smile|gargle|fast|steam|knit|garden|hike|ride|climb|row|code|blog|budget|moisturi[sz]e|drive)(?!\p{L})/iu;
/** Words that part the names again, or that take one of them out. */
const APART = /(?<!\p{L})(?:respectively|former|latter|first|second|one of|either|or|instead|one (?:each|at|in|for)|in (?:that|this) order|alternat\w+ between|whichever)(?!\p{L})/iu;
const PLAIN = /^(?:[\s,.!]|(?<!\p{L})(?:i|we|please|pls|remind me|need|have|want|should|must|to|and|also|then|tengo que|debo)(?!\p{L}))*$/iu;
const bare = (x: string): string => x.trim().replace(/^(?:take|taking|swallow|have) (?:(?:my|the) )?/iu, '');
const quoted = (x: string): string => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "Remind me to give Amma", "Do not forget to give Amma": Amma's. */
const GIVEN = /^\s*(?:please\s+)?(?:remind me to|(?:do not|don['’]?t|never) (?:forget|miss|fail) to)\s+give\s+(?:my\s+)?(\p{L}+)(?:['’]s)?\s*$/iu, ASKS = /^\s*(?:please\s+)?(?:remind me to|(?:do not|don['’]?t|never) (?:forget|miss|fail) to)?\s*$/iu;
const BUT_NOT = /^(.+?),?\s+but not (?:the |my )?(.+?) on ((?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|weekends?|weekdays?|,|and|or|\s)+)$/iu;
/** The words of each of them, as if they had been said one by one: "Take Metformin every day except Sunday", "Take Xyzol every day except Sunday". What is something else keeps its own words.
 *  `each`: whose words are whose among several other things (own-words.ts); a file that is fetched by itself, so it is handed in.
 *  Nothing where that is not sure: then it stays with the road that asks about the sentence as a whole. */
export function oneTake(said: string, acts: Act[], me: Me, each?: (said: string, acts: Act[]) => Own): Own | undefined {
  // "... every day but not Xyzol on Sunday": the exception is that one's alone, and the rest is said of both.
  const not = BUT_NOT.exec(said.trim().replace(/[.!\s]+$/, '')), its0 = not ? acts.findIndex((a) => bare(a.what).toLowerCase() === not[2].trim().toLowerCase()) : -1;
  if (not && its0 >= 0) { const all = oneTake(not[1], acts, me, each); if (!all?.shared?.includes(its0)) return undefined; all[its0] += /weekend/i.test(not[3]) ? ' except Saturday and Sunday' : /weekday/i.test(not[3]) ? ' on weekends' : ` except ${not[3].replace(/(?<!\p{L})or(?!\p{L})/giu, 'and')}`; return all; }
  const names = namesOf(me), whole = said.normalize('NFC').trim().replace(/[.!\s]+$/, ''), found = (text: string) => acts.map((a) => {
    const name = bare(a.what), longer = acts.map((b) => bare(b.what).toLowerCase()).filter((x) => x.length > name.length && x.includes(name.toLowerCase())), all = name.length > 1 ? [...text.matchAll(new RegExp(String.raw`(?<![\p{L}\p{N}])${quoted(name)}(?![\p{L}\p{N}])`, 'giu'))].filter((m) => !longer.some((l) => [...text.toLowerCase().matchAll(new RegExp(quoted(l), 'gu'))].some((x) => x.index <= m.index && x.index + l.length >= m.index + name.length))) : [];
    return all.length === 1 ? { from: all[0].index, to: all[0].index + all[0][0].length } : undefined;
  });
  // "Call Kiran at 5 pm and take ...": what was said before the verb has its own words, and this begins at the verb. Only where the medicines say themselves how often, and nothing before them may be meant for all.
  const cut = [...whole.matchAll(/(?:\s*(?:[,;.]|(?<!\p{L})(?:and|then|y|e)(?!\p{L})))+\s*(?=(?:take|tomar|give)\s)/giu)].at(-1), front = cut ? whole.slice(0, cut.index) : '', ahead = !!cut && found(whole).some((x) => x && x.to <= cut.index) && !MAYBE.test(front) && !saysNo(front) && !saysMedicine(front) && !namesOne(front) && !namedIn(front, me.medicines ?? []).length && OFTEN.test(whole.slice(cut.index));
  const text = ahead ? whole.slice(cut!.index + cut![0].length) : whole, at = found(text), before = ahead ? found(front) : [];
  const pill = acts.map((a, i) => !!at[i] && (a.do === 'task' || a.do === 'event') && !DOES.test(bare(a.what)) && !!doseIn({ ...a, repeat: 'daily', what: `Take ${bare(a.what)}` }, me.medicines, names)), order = acts.map((_, i) => i).filter((i) => at[i]).sort((a, b) => at[a]!.from - at[b]!.from);
  const start = order.findIndex((i) => pill[i]); if (start < 0) return undefined;
  const run = [order[start]], much: [string, string][] = [[FIRST.exec(text.slice(0, at[order[start]]!.from))?.[1] ?? '', '']];
  for (const i of order.slice(start + 1)) { const m = pill[i] ? BETWEEN.exec(text.slice(at[run.at(-1)!]!.to, at[i]!.from)) : null; if (!m) break; much.at(-1)![1] = m[1]; much.push([m[2], '']); run.push(i); }
  if (run.length < 2) return undefined;
  // "Give Amma Metformin and my Xyzol": two people's.
  if (ownerOf(text.slice(0, at[run[0]]!.from)) && run.some((i, k) => k && /(?<!\p{L})(?:my|mi)(?!\p{L})/iu.test(text.slice(at[run[k - 1]]!.to, at[i]!.from)))) return undefined;
  const first = at[run[0]]!, head = text.slice(0, first.from - much[0][0].length), after = text.slice(at[run.at(-1)!]!.to); much.at(-1)![1] = LAST.exec(after)?.[0] ?? '';
  let tail = after.slice(much.at(-1)![1].length), lead = head.replace(BOTH, ''); const others = acts.map((_, i) => i).filter((i) => !run.includes(i) && !before[i]);
  const drug = (x: string) => saysMedicine(x) || namesOne(x) || namedIn(x, me.medicines ?? []).length > 0;
  let rest = '';
  if (others.length) {
    // Something else stands behind them: it begins at the last "and" before its name. What takes days away there may be meant for all, and then nothing is sure.
    const from = Math.min(...others.map((i) => at[i]?.from ?? begins(acts[i], text, at[run.at(-1)!]!.to))) - (text.length - tail.length), end = from > 0 ? [...tail.slice(0, from).matchAll(/(?:\s*(?:[,;.]|(?<!\p{L})(?:and|then|y|e)(?!\p{L})))+/giu)].at(-1)?.index : undefined; if (end === undefined || !PLAIN.test(lead.replace(GIVE, '').replace(VERB, ''))) return undefined;
    rest = tail.slice(end); tail = tail.slice(0, end); if (MAYBE.test(rest)) return undefined;
  }
  // "Take Kiran and Asha to school": nobody swallows them.
  if (/^\s+to\s/iu.test(tail) && !GIVE.test(lead) && !run.some((i) => drug(bare(acts[i].what)))) return undefined;
  const given = GIVEN.exec(lead); if (given && !/^(?:me|us|him|her|them)$/i.test(given[1])) lead = `${given[1]}'s `;
  const to = GIVE.test(lead) && (ASKS.test(lead.replace(GIVE, '')) || /[,;.]\s*$/.test(lead.replace(GIVE, ''))) ? TO.exec(tail) : null; if (to && (ownerOf(`${to[1]}'s tablet`) !== undefined || /^\p{Lu}/u.test(to[1]))) { lead = `${/[,;]\s*$/.test(lead.replace(GIVE, '')) ? lead.replace(GIVE, '') : ''}${to[1]}'s `; tail = `${tail.slice(0, to.index).trimEnd()}${tail.slice(to.index + to[0].length)}`; }
  // "To Amma, not to Kiran", "to Amma at 8 and to Kiran at 9": whose is whose is not for us to say. And an owner's name swallows the H of Telma H (whose.ts).
  if ((to && /(?<!\p{L})(?:to|not)(?!\p{L})/iu.test(tail)) || ((to || BOTH.test(head) || /(?<!\p{L})a (?:mi )?\p{L}+\s*$/iu.test(lead)) && (to || ownerOf(lead)) && run.some((i) => run.some((k) => k !== i && bare(acts[k].what).toLowerCase().includes(bare(acts[i].what).toLowerCase()))))) return undefined;
  if (!VERB.test(lead) && !(!lead.trim() && !others.length && VERB_LAST.test(tail))) return undefined;
  // The days may stand before them: "Every Sunday I take Metformin and Xyzol".
  if ((!tail.trim() && (others.length || PLAIN.test(lead.replace(VERB, '')))) || (others.length && /[,;.]\s*\S/.test(tail)) || drug(tail) || drug(lead.replace(VERB, '')) || APART.test(`${lead} ${tail}`) ) return undefined;
  // "At 8 am and 8 pm" may be both hours for each, or one for each: the reader who wrote none leaves it open, and then each is asked for its own.
  // The same one for all, or three hours for two, is no "one for each": then all hours are each one's.
  if (hoursSaid(tail).length > 1 && hoursSaid(tail).length === run.length && new Set(run.map((i) => acts[i].time).filter(Boolean)).size !== 1) { tail = tail.replace(HOURS, ' '); if (run.some((i) => acts[i].time) || hoursSaid(tail).length || /(?<!\p{L})(?:on|today|tonight|tomorrow|kal|aaj)(?!\p{L})/iu.test(tail)) return undefined; tail = tail.trimEnd() || ' every day'; }
  tail = tail.replace(ALL, ''); const next = lead.replace(/\s+(?:my|the|mi|el|la)\s*$/iu, ' ');
  const its = others.length > 1 ? (each ?? (() => [] as Own))(rest, others.map((i) => acts[i])) : [rest.replace(/^[\s,;.]*(?:(?:and|then|y|e)\s+)*/iu, '')];
  // "... at 8 am and Zorvex at 9 pm": the verb is said once and meant for this one too, where nothing else stands before a name that is a medicine's or nobody's word.
  const also = others.filter((i) => { const x = its[others.indexOf(i)], n = bare(acts[i].what); return pill[i] && !!x && hoursSaid(x).length === 1 && !ownerOf(lead) && !/(?<!\p{L})to(?!\p{L})/iu.test(x) && x.toLowerCase().startsWith(n.toLowerCase()) && (namesOne(n) || saysMedicine(n) || namedIn(n, me.medicines ?? []).length > 0 || (acts[i].do === 'task' && acts[i].repeat === 'daily' && !/\s/.test(n) && strange(n, names))); });
  const own: Own = acts.map((_, i) => { const k = run.indexOf(i); return before[i] ? (before.filter(Boolean).length > 1 ? each?.(front, acts.filter((_, j) => before[j]))[before.slice(0, i).filter(Boolean).length] : front) : k < 0 ? `${also.includes(i) ? next : ''}${its[others.indexOf(i)] ?? ''}` || undefined : `${k ? next : lead}${much[k][0]}${text.slice(at[i]!.from, at[i]!.to)}${much[k][1]}${tail}`.trim(); });
  return Object.assign(own, { last: run.at(-1)!, tail: '', shared: [...run, ...also], run });
}
/** Where something begins whose name does not stand there word for word: "Pay Divya" in "pay 500 to Divya". Nothing of it may stand before. */
const begins = (a: Act, text: string, from: number): number => { const at = (a.what.match(/\p{L}{3,}/gu) ?? []).map((w) => text.search(new RegExp(String.raw`(?<!\p{L})${w}(?!\p{L})`, 'iu'))).filter((i) => i >= 0); return at.length && at.every((i) => i >= from) ? Math.min(...at) : -1; };
const HOURS = /\s*(?<!\p{L})at\s+\d{1,2}(?::\d\d)?\s?(?:[ap]\.?m\.?)?(?:(?:\s*,|\s+and|\s*,\s*and)\s+(?:at\s+)?\d{1,2}(?::\d\d)?\s?(?:[ap]\.?m\.?)?)+(?![\p{L}\p{N}])/iu;
/** It says itself how often, or for how long. */
const OFTEN = /(?<!\p{L})(?:every|each|daily|everyday|on|for|until|till|(?:once|twice|thrice|times) an?|todos|cada)(?!\p{L})/iu;
/** "Both except Sunday": it says that the condition is meant for each. */
const ALL = /(?<!\p{L})(?:both(?: of them)?|all of them|each of them)\s+/giu;
const MAYBE = /(?<!\p{L})(?:except|excluding|but|not|both|all|each of|them|these|those|only|unless|until|till|for (?:the )?(?:next )?(?:\d+|an?|one|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?|months?))(?!\p{L})/iu;
/** "Take Folic acid at 8 pm for 10 days and Methotrexate at 9 pm until 5 January": each says its own days and nothing stands behind them for all, and one of them holds what a look at both together cannot keep apart, an end or "three times a day". Then each is looked at alone, as behind one "take" (#114). */
export async function eachAlone(secondLook: typeof import('./dose-said.ts').secondLook, said: string, acts: Act[], own: Act[], h: Hands, each: Own | undefined): Promise<Own | undefined> {
  if (!each || each.shared) return each;
  // "Take Xyzol every day at 8 am and take Metformin every day": nobody knows Xyzol, and it is swallowed all the same. The hour of a call is none for a tablet.
  if (own.length === 1) { const lent = lentHour(each, acts); return lent && acts[lent.of] === own[0] && /(?<!\p{L})(?:take|swallow|tomar)(?!\p{L})/iu.test(each[1 - lent.of]!) ? Object.assign([...each], { last: each.last, tail: '', shared: [lent.of], lent }) : each; }
  if (!await free(said, acts, own, h, each)) return each;
  const lent = lentHour(each, acts); if (lent) return Object.assign([...each], { last: each.last, tail: '', shared: own.map((a) => acts.indexOf(a)), lent });
  // Of two with one hour between them the hour is meant for both (#116), so only "three times a day" is asked for hours of its own.
  const at = own.map((a) => acts.indexOf(a)), often = own.some((a, k) => !a.time && !!timesADay(each[at[k]]!)); if (own.some((a) => a.time) && own.some((a, k) => !a.time && !timesADay(each[at[k]]!) && !hoursSaid(each[at[k]]!).length)) return each;
  const alone = often || (await Promise.all(own.map((a, k) => secondLook(each[at[k]]!, [a], [a], h, undefined, bare(a.what))))).some((x) => x); return alone ? Object.assign([...each], { last: each.last, tail: '', shared: at }) : each;
}
/** Two medicines of one's own, each with its own words, and nothing in the sentence that takes days from the other one, ends it, or may stand for both. A closed form, because a reader found what an open one lets through: an end that is lost, my tablet under Amma's name, and "avoid Telma" that rings. What does not fit stays with the question about the whole sentence. */
export const free = async (said: string, acts: Act[], own: Act[], h: Hands, each: Own): Promise<boolean> => {
  const names = own.map((a) => bare(a.what)), somebody = [...namesOf(h.me).filter((x) => x.trim()).map(quoted), KIN].join('|'), odd = (x: string) => { const [first, ...rest] = x.split(/\s+/); return NOT_NOW.test(x) || (!namesOne(first) && namesOne(rest.join(' '))); };
  if (new Set(names.map((x) => x.toLowerCase())).size !== 2 || each.tail || names.some(odd) || LINKED.test(said) || OTHERS.test(said) || ownerOf(said) !== undefined || new RegExp(String.raw`(?<!\p{L})(?:${somebody})(?!\p{L})`, 'iu').test(said)) return false;
  return (await Promise.all(own.map(async (a) => { const x = each[acts.indexOf(a)]; return !!x && !(EXCEPT.test(x) && FOR.test(x)) && await daysWords(a, said, each, acts.indexOf(a), h) !== said; }))).every((x) => x);
};
/** One begins where the other ends, or a beginning is said that may be both's. */
const LINKED = /(?<!\p{L})(?:from|starting|starts?|beginning|begins?|then|after that|afterwards|phir|instead|se|desde|luego)(?!\p{L})/iu;
/** Somebody else takes it, whoever that is. */
const OTHERS = /(?<!\p{L})(?:takes|needs|give|gives|(?:remind|tell|ask) (?!me(?!\p{L}))\p{L}+)(?!\p{L})/iu;
/** Not to be taken now, said with a word that is no plain no. */
const NOT_NOW = /^(?:avoid|pause|hold|withhold|suspend|leave|finish|end|quit|stop|skip|drop|cancel|reduce|refuse|miss|pausa|evita\p{L}*)(?!\p{L})/iu;
const EXCEPT = /(?<!\p{L})(?:except|excluding|but|other than|apart from)(?!\p{L})/iu, FOR = /(?<!\p{L})for (?:the )?(?:next )?(?:\d+|an?|one|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?|months?)(?!\p{L})/iu;
/** Several medicines behind one "take", each with the condition that is meant for all of them (one-take.ts): each is looked at alone, and each has its own question. Asked about together, two are one record with both names, or the second is lost (#151). */
export async function looks(secondLook: typeof import('./dose-said.ts').secondLook, whole: string, acts: Act[], own: Act[], h: Hands, each: Own): Promise<{ of: Act[]; deeds: Deed[]; a: Answer }[]> {
  const shared = own.filter((a) => each.shared?.includes(acts.indexOf(a))), rest = own.filter((a) => !shared.includes(a)), got: { of: Act[]; deeds: Deed[]; a: Answer }[] = [];
  for (const a of shared) { const x = await secondLook(each[acts.indexOf(a)]!, [a], [a], h, undefined, bare(a.what)); if (x) got.push({ of: [a], ...x }); }
  if (rest.length) { const x = await secondLook(whole, acts, rest, h, each); if (x) got.push({ of: rest, ...x }); }
  return got;
}
/** A date that begins the sentence may be meant for all of it: "On 5 January call Asha at 9 pm and take Methotrexate at 8 pm". One further on is the other thing's. */
export const DATE_FIRST = /^(?:please |remind me )*(?:on |this |next |coming )*(?:the )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tonight|tomorrow|kal|aaj|\d{1,2}(?:st|nd|rd|th)?(?: of)? \p{L}{3,}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}* \d)(?!\p{L})/iu;
/** "Never give Xyzol to Amma at 8 am", and the reader left the no out: it would ring every day for what is not to be given (#152). A refusal is heard only where the WHOLE sentence is one, in a closed form, with each name in its place: § stands for a name, ¶ for a person.
 *  The first form heard a no anywhere and kept a list of what it is not. An independent reader found 75 sentences in which it silenced a tablet somebody wants: "stop skipping Xyzol", "the doctor stopped Zorvex and gave me Xyzol". What does not fit is read and asked about as if this file were not here. */
const TIME = String.raw`(?:(?:at|by|a las?|subah|shaam|raat)(?: ko)? )?\d{1,2}(?::\d\d)?(?: ?[ap]\.?m\.?| ?baje)?`, NAMES = String.raw`§(?:(?:, §)*,? (?:and|or|plus|&|aur|y|e|o|as well as|along with|together with) §)?`;
const LEAD = String.raw`(?:(?:please|pls|kindly|remind ¶|i|we|you|he|she|¶|(?:the|my|her|his) doctor(?: has| says| said)?|doctor(?: has| says| said)?|i want ¶ to|${TIME},?) )*`, MIDST = String.raw`(?:(?:¶|a ¶|both|my|the|any|her|his) )*`, END = String.raw`(?:,? (?:(?:to|for|a|ko) (?:my )?¶|${TIME}|every day|daily|cada día|roz|any ?more|again|now|please|for good))*`;
const NEVER = String.raw`(?:(?:(?:must|should|may|can) (?:not|never)|cannot|(?:must|should|ca)n't|never|not to|never to)(?: ever)?(?: ${TIME})? (?:give|take|swallow|get|have|be given)|(?:do not|don't|does not|doesn't|never)(?: ever)?(?: ${TIME})? (?:give|take|swallow)|(?:do not|don't|never) let ¶ (?:take|have|get)|(?:no|nunca|jam[aá]s)(?: le)? (?:des|dar|darle|tomes|tomar)|dej[ae] de (?:dar|darle|tomar))`, STOP = String.raw`(?:(?:stop|stopped|quit|discontinued|cancelled|avoid)(?: (?:giving|taking))?)`;
const KINSHIP = new RegExp(`^(?:me|us|him|her|them|${KIN})$`, 'iu');
const REFUSALS = [
  `${LEAD}(?:${NEVER}|${STOP}|skip|no more|no|give ¶ no) ${MIDST}(?<off>${NAMES})${END}`,
  `${LEAD}(?<off>${NAMES}) (?:(?:(?:is|are|was|were|has been|have been|should be|must be) )?(?:stop|stopped|discontinued|cancelled)|(?:is|are) not allowed)${END}`,
  `(?<off>${NAMES}) ?[:–-] ?${NEVER}${END}`,
  `(?:¶ ko )?(?<off>${NAMES})(?: ${TIME})? (?:(?:mat|nah[ií]n?|na) (?:len|den|khan|khilan)[aei](?: h(?:ai|ain))?|band kar(?:o| ?do| dena|na)?)`,
  // One ends and another begins: only the first is refused.
  `${LEAD}${STOP} ${MIDST}(?<off>${NAMES}),?(?: and| then| and then)? (?:start|started|begin|began)(?: (?:giving|taking))? ${MIDST}${NAMES}${END}`,
  `${LEAD}(?:start|started|begin|began)(?: (?:giving|taking))? ${MIDST}${NAMES}(?: ${TIME})?,?(?: and)? ${STOP} ${MIDST}(?<off>${NAMES})${END}`,
].map((x) => new RegExp(`^${x}$`, 'iud'));
export function refused(words: string, acts: Act[], me: Me): Act[] {
  const its: Act[] = [], names = acts.map((a) => bare(a.what)), any = [...new Set(names)].filter((x) => x.length > 1).sort((a, b) => b.length - a.length).map(quoted).join('|'); if (!any) return [];
  const people = namesOf(me), somebody = (w: string, at: number): boolean => KINSHIP.test(w) || people.some((x) => x.toLowerCase() === w.toLowerCase()) || (at > 0 && /^\p{Lu}\p{Ll}/u.test(w) && !drugName(w, me));
  // Each name becomes one sign, in its order, and each person another.
  const said = words.normalize('NFC').replace(/’/g, "'").trim().replace(/[.!\s]+$/, '').replace(new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${any})(?![\p{L}\p{N}'])`, 'giu'), (x) => { its.push(acts[names.findIndex((n) => n.toLowerCase() === x.toLowerCase())]); return '§'; }).replace(/(?<![\p{L}'])(?:my )?(\p{L}+)(?![\p{L}'])/gu, (x, w: string, at: number) => (somebody(w, at) && !/^(?:I|Kal|Aaj|No|Never)$/.test(w) ? '¶' : x)).replace(/\s+/g, ' ');
  if (new Set(its).size !== its.length) return [];
  for (const re of REFUSALS) {
    const m = re.exec(said), at = m?.indices?.groups?.off; if (!at) continue;
    const from = said.slice(0, at[0]).split('§').length - 1, off = its.slice(from, from + said.slice(at[0], at[1]).split('§').length - 1), sure = off.some((a) => unknownDose(a, me)); return sure ? off.filter((a) => unknownDose({ ...a, repeat: a.repeat || 'daily' }, me)) : [];
  }
  return [];
}
const drugName = (x: string, me: Me): boolean => namesOne(x) || saysMedicine(x) || namedIn(x, me.medicines ?? []).length > 0;
/** Is it a medicine that is not on record yet? One that rings already keeps its own answer. */
function unknownDose(a: Act, me: Me): boolean { const name = bare(a.what); return (a.do === 'task' || a.do === 'event') && !namedIn(name, me.medicines ?? []).length && !DOES.test(name) && (namesOne(name) || saysMedicine(name) || (!!a.repeat && !/\s/.test(name) && strange(name, namesOf(me)))); }
const RHYTHM = String.raw`(?:every ?day|each day|daily|(?:every|each|on) (?:mon|tues|wednes|thurs|fri|satur|sun)days?(?:(?:,| and|, and) (?:mon|tues|wednes|thurs|fri|satur|sun)days?)*)`;
/** "Vitamin B12 every day": its name, its days and not a word more. "Every day too" and "every day after dinner" are not this. */
export const daysOnly = (own: string, name: string): boolean => new RegExp(String.raw`^(?:(?:please|take|have|my)\s+)*${quoted(name.replace(/^(?:take|my) /i, ''))}\s+${RHYTHM}(?:,? please)?$`, 'iu').test(own.trim());
/** "Vitamin D every Sunday at 9 am and Vitamin B12 every day": nobody said an hour for the second, and the first has its own days and its hour. So that hour is asked about (the LEAD, 26 December, #114).
 *  "Metformin and Telma every day at 9" and "Metformin every day and Telma every day at 9" are one hour for both, as #116 has it. */
function lentHour(own: Own, acts: Act[]): Own['lent'] {
  const of = own.last ?? -1, mine = own[of], other = own[1 - of]; if (own.length !== 2 || own.tail || !mine || !other || ownerOf(`${mine} ${other}`) !== undefined || !daysOnly(mine, bare(acts[of].what)) || !new RegExp(String.raw`(?<!\p{L})${RHYTHM}(?!\p{L})`, 'iu').test(other)) return undefined;
  // "At 8 pm Metformin every day and Telma every day": an hour before both is meant for both.
  const name = other.toLowerCase().indexOf(bare(acts[1 - of].what).toLowerCase()), hours = hoursSaid(other); if (name < 0 || name > other.search(/\d{1,2}(?::\d\d)?\s?[ap]\.?m/iu)) return undefined;
  return hours.length === 1 && hours[0].length === 1 ? { of, time: hours[0][0] } : undefined;
}
/** "Amma's Telma every day at 8 pm", "my Telma H at 9 pm every Sunday": whose, which, its days once and one hour, and not a word more. The hour is the one the reader wrote too. */
function wholeOne(own: string, who: string, name: string, time: string): boolean {
  const at = String.raw`at \d{1,2}(?::\d\d)? ?[ap]\.?m\.?`, hours = hoursSaid(own);
  return new RegExp(String.raw`^(?:(?:please|take|have|remind me to(?: take)?)\s+)*${who} ${quoted(name)}\s+(?:${RHYTHM}\s+${at}|${at}\s+${RHYTHM})$`, 'iu').test(own.trim()) && hours.length === 1 && hours[0].length === 1 && hours[0][0] === time;
}
/** "Take Amma's Telma every day at 8 pm and my Telma H every Sunday at 9 pm": each is whole by itself, so each goes to its own person (#114). The names with their owner, or nothing, and then the sentence is asked about as a whole.
 *  A closed form, because an independent reader found what an open one files unasked: hours that a reader exchanged, and a dose of one's own that was lost beside the same one of Amma's. `wordsEach`: from own-words.ts, handed in. */
export function setApart(acts: Act[], said: string, drug: (a: Act) => boolean, wordsEach: (said: string, acts: Act[]) => Own): Act[] | undefined {
  if (acts.length !== 2 || !acts.every(drug)) return undefined; const bareName = (a: Act) => bare(a.what).replace(/^\p{L}+['’]s /u, ''), whose = /(?<!\p{L})(\p{L}+)['’]s /u.exec(said)?.[1]; if (!whose || ownerOf(`${whose}'s tablet`) === undefined) return undefined;
  for (const hers of [0, 1]) {
    const called = acts.map((a, i) => ({ ...a, what: i === hers ? `${whose}'s ${bareName(a)}` : bareName(a) })), own = wordsEach(said, called), theirs = own[hers], mine = own[1 - hers];
    if (theirs && mine && !own.tail && wholeOne(theirs, `${whose}['’]s`, bareName(acts[hers]), acts[hers].time) && wholeOne(mine, 'my', bareName(acts[1 - hers]), acts[1 - hers].time)) return called;
  }
  return undefined;
}
