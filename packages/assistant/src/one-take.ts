// "Take Metformin and Xyzol every day except Sunday": one "take", several names, and a condition behind them that is meant for each (#151).
import type { Act } from './acts.ts';
import type { Answer, Hands, Me } from './hands.ts';
import type { Deed } from './acts.ts';
import type { Own } from './own-words.ts';
import { hoursSaid, saysNo } from './dose-alone.ts';
import { ownerOf } from './alike.ts';
import { doseIn, saysMedicine, namedIn, namesOne, strange } from './medicine.ts';
import { namesOf } from './turn.ts';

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
/** Several medicines behind one "take", each with the condition that is meant for all of them (one-take.ts): each is looked at alone, and each has its own question. Asked about together, two are one record with both names, or the second is lost (#151). */
export async function looks(secondLook: typeof import('./dose-said.ts').secondLook, whole: string, acts: Act[], own: Act[], h: Hands, each: Own): Promise<{ of: Act[]; deeds: Deed[]; a: Answer }[]> {
  const shared = own.filter((a) => each.shared?.includes(acts.indexOf(a))), rest = own.filter((a) => !shared.includes(a)), got: { of: Act[]; deeds: Deed[]; a: Answer }[] = [];
  for (const a of shared) { const x = await secondLook(each[acts.indexOf(a)]!, [a], [a], h, undefined, bare(a.what)); if (x) got.push({ of: [a], ...x }); }
  if (rest.length) { const x = await secondLook(whole, acts, rest, h, each); if (x) got.push({ of: rest, ...x }); }
  return got;
}
/** A date that begins the sentence may be meant for all of it: "On 5 January call Asha at 9 pm and take Methotrexate at 8 pm". One further on is the other thing's. */
export const DATE_FIRST = /^(?:please |remind me )*(?:on |this |next |coming )*(?:the )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tonight|tomorrow|kal|aaj|\d{1,2}(?:st|nd|rd|th)?(?: of)? \p{L}{3,}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}* \d)(?!\p{L})/iu;
/** "Never give Xyzol to Amma at 8 am", and the reader left the no out: it would ring every day for what is not to be given (#152). Only where the no is said of this very name: in its own part of the sentence, with no condition and nothing asked for beside it. "Do not give it before food", "don't stop giving", "if she has no fever" say when, and are left to the question. */
const REFUSE = /(?:(?<!\p{L})(?:(?:never|do not|don['’]?t|(?:must|should) (?:not|never)|mustn['’]?t|shouldn['’]?t|not to|never to)(?: ever)?(?: (?:at|on) [\p{N}:]+ ?(?:[ap]\.?m\.?)?)? (?:give|take|swallow)|(?:never|(?:must|should) (?:not|never)|mustn['’]?t|shouldn['’]?t) (?:get|have|be given)|(?:can['’]?t|cannot|can not) (?:give|take|swallow)|(?:do not|don['’]?t|never) let (?:my )?\p{L}+ (?:take|have|get)|(?:stop(?:ped)?|quit|discontinued|cancelled|avoid)(?: (?:giving|taking))?|skip|no more|(?:no|nunca|jam[aá]s)(?: le)? (?:des|dar|darle|tomes|tomar)|dej[ae] de (?:dar|darle|tomar)|give (?:my )?\p{L}+ no)|^no)(?!\p{L})(?<between>[^,;.]*)$/iu;
/** The no ends where something else begins: "Stop Metformin and start Xyzol", "the doctor stopped Metformin so I take Xyzol" (#159). */
const BEGINS = /(?<!\p{L})(?:start|begin|began|begun|resum|continu|switch|chang|replac|prescrib|shuru|empe[zc]|comen[cz]|comien[cz]|so(?!\p{L})|put(?!\p{L})|add|us(?:e|ing)(?!\p{L})|only|just|because|due(?!\p{L})|(?:and|then|aur|y) (?:\p{L}+ )?(?:takes?|gives?|needs?|gets?|has|have|wants?)(?!\p{L}))\p{L}*/iu;
/** The no behind the name: "Xyzol stop at 8 am", "Xyzol is stopped", "Xyzol: don't give to Amma". Only where nobody takes it before that. */
const STOPS = /^\s*(?:(?:(?:is|was|has been|should be|must be|to be) )?(?:stop(?:ped)?|discontinued|cancelled)|(?:is )?not (?:to be given|to be taken|allowed)|(?:must|should) (?:not|never) be (?:given|taken)|[:–-]\s*(?:never|do not|don['’]?t) (?:give|take))(?: (?:now|please|today|for good|from now on))?(?:\s+(?:at|to|for|on)\s.*)?$/iu, TAKEN = /(?<!\p{L})(?:take|taking|give|giving|swallow|start\p{L}*)(?!\p{L})/iu;
const STOPPED = /(?<!\p{L})(?:(?:mat|nah[ií]n?|na)\s+(?:len|den|khan|khilan)[aei](?:\s+h(?:ai|ain))?|band\s+kar(?:o|\s*do|\s+dena|na)?)\s*$/iu;
const NOT_A_NO = /(?<!\p{L})(?:(?:never|not|cannot|nobody|(?:do|does|did|ca|wo|must|should|would|could|has|have|had|is|was)n['’]?t|no)(?: \p{L}+){0,3} (?:stop|skip|quit|forget|miss|fail|dej)\p{L}*|olvid\p{L}*|bh[ou]+l\p{L}*|if|when|unless|while|until|till|before|after|without|more than|less than|but|instead|only|except|si|cuando|hasta|antes|despu[eé]s|sin|pero|agar|jab|bina|pehle|baad|with|empty stomach|together|late|early|later|earlier|twice|double|for (?:the )?(?:next )?(?:\d+|an?|one|two|three|four|five|six|seven|ten))(?!\p{L})/iu, ASKED_TOO = /(?<!\p{L})(?:and|then|y|e|aur|phir)\s+(?:(?:please|then|also|just)\s+)*(?:give|take|remind|call|buy|pay|do|dar|dale|tomar|toma)(?!\p{L})/iu;
export function refused(words: string, acts: Act[], me: Me): Act[] {
  // "Never give M, X and E": a comma between two names parts nothing, and one that is refused takes along those it is named with, also where a reader wrote no rhythm.
  const any = acts.map((a) => bare(a.what)).filter((x) => x.length > 1).map(quoted).sort((a, b) => b.length - a.length).join('|'), said = any ? words.replace(new RegExp(String.raw`(?<=(?<!\p{L})(?:${any}))\s*,\s*(?:(?:and|aur|y|or)\s+)?(?=(?:${any})(?![\p{L}\p{N}]))`, 'giu'), ' and ') : words;
  if (hoursSaid(said).length > 1) return [];   // "No thyroid tablet at 6 am and BP tablet at 9 pm": what the no is meant for is asked
  const sure = acts.filter((a) => refusedOne(said, a, me)); return sure.length ? acts.filter((a) => sure.includes(a) || refusedOne(said, { ...a, repeat: a.repeat || 'daily' }, me)) : sure;
}
function refusedOne(words: string, a: Act, me: Me): boolean {
  const name = bare(a.what), said = words.normalize('NFC').trim().replace(/[.!\s]+$/, ''), names = namesOf(me); if ((a.do !== 'task' && a.do !== 'event') || name.length < 2 || NOT_A_NO.test(said) || ASKED_TOO.test(said) || namedIn(name, me.medicines ?? []).length || DOES.test(name)) return false;
  const all = [...said.matchAll(new RegExp(String.raw`(?<![\p{L}\p{N}])${quoted(name)}(?![\p{L}\p{N}])`, 'giu'))]; if (all.length !== 1 || !(namesOne(name) || saysMedicine(name) || (!!a.repeat && !/\s/.test(name) && strange(name, names)))) return false;
  const after = said.slice(all[0].index + all[0][0].length); const ahead = said.slice(0, all[0].index), no = REFUSE.exec(ahead);
  return !/[,;.]\s*\p{L}/u.test(after) && ((!!no && !BEGINS.test(no.groups!.between)) || STOPPED.test(after) || (STOPS.test(after) && !TAKEN.test(ahead)));
}
