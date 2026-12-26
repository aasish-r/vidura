// "Switch from Zorvex to Xyzol at 8 am": one tablet in the place of another (#159). Which of the two rings is asked, with both names on buttons, and neither rings before the answer.
// It is no list of refusals: what is found here is asked about and never silenced. What fits no form ends as if this file were not here. A file of its own, fetched when a word of change or a no stands in a sentence.
import { addDays, fold } from '@vidura/core';
import type { Act, Deed } from './acts.ts';
import type { Asks, Hands, Option } from './hands.ts';
import { say, type Voice, voiceFor } from './lines.ts';
import { plainVoice } from './confirm.ts';
import { doseIn, endsIt, namedIn, namesOne, saysMedicine, strange, timesADay, unnamed } from './medicine.ts';
import { hoursSaid, saysNo } from './dose-alone.ts';
import { KIN, ownerOf } from './alike.ts';
import { does, doseSaid, gate, namesOf, none, stops, TAKES } from './turn.ts';
import { DOES } from './one-take.ts';

const any = (...x: string[]): string => `(?:${x.join('|')})`, B = String.raw`(?<![\p{L}\p{M}])`, E = String.raw`(?![\p{L}\p{M}])`;
/** What may stand right before a name, and what may stand between the two. */
const MY = String.raw`(?:(?:my|the|her|his|our|taking|giving|using|on|mi|el|la|de|tomar|\p{L}+['’]s) )*`, SO = String.raw`(?:(?:now|only|just|and|then|so|but|start|started|begin|take|taking|takes|use|using|give|giving|to|on|with|she|he|i|we|is|it is|it's|please|should|gets?|have|has|having|ab|sirf|aur|phir|lo|lena hai|leni hai|lein|dena|do|y|empieza|empezar|toma|con|a|अब|और|फिर|सिर्फ|ఇప్పుడు|ippudu) )*`;
/** An hour that stands behind the first of them. */
const AT = String.raw`(?: (?:(?:at|a las|subah|shaam|raat|सुबह|शाम|रात) )?\d{1,2}(?::\d\d)?(?: ?(?:[ap]\.?m\.?|baje|बजे))?)?`;
const MUCH = String.raw`(?: \d{2,4}(?:\.\d+)?(?: ?(?:mg|mcg|iu|units?))?(?! ?(?:[ap]\.?m|baje|बजे|o'clock|gant|గంట|:|\d))${E})?(?: (?:tablets?|pills?|capsules?|syrup|drops|goli|dawai))?`;
/** Words of these forms are no names, however strange they look beside one. */
const NO_NAME = String.raw`(?:longer|more|need|want|not|from|with|lugar|vez|las|los|del|para|por|and|but|the|over|off|switch\p{L}*|chang\p{L}*|replac\p{L}*|stop\p{L}*|jagah|badle|badulu|instead|place|lieu|rather|only|just|now|then|start|started|begin|take|taking|takes|give|giving|use|using|please|she|should|doctor|sirf|phir|lena|leni|dena|karke|karo|kiya|subah|shaam|raat|dopahar|baje|every|daily|empieza|toma|morning|evening|night|noon|tablets?|pills?|medicines?|dawai|goli|dudh|doodh|chai|करो?|करके|करना|कीजिए|लेना|लेनी|लो|दो|देना|देनी|दिया|दी|है|हैं|था|थी|हो|गई|गया|रोज|रोज़|सुबह|शाम|रात|दोपहर|बजे|दूध|चाय|खाना|खानी|छोड़\p{L}*|भूल\p{L}*|చేయి|చెయ్యి|చెయ్యండి|చేసి|ఉదయం|సాయంత్రం|రాత్రి|గంట\p{L}*|పాలు|రోజూ|ప్రతి|కూడా|udayam|udhayam|sayantram|ratri|gantalaku|gantala)${E}`;
const slot = (name: string): string => String.raw`(?<${name}>(?:§\d+§|(?!${NO_NAME})\p{L}[\p{L}\p{M}\p{N}\u200c\u200d-]{2,})${MUCH})`, o = slot('old'), n = slot('new'), GAP = String.raw`(?:,| -| –|;|\.|:)? `;
const KI = String.raw`(?: ?(?:ki|ku|ke|ka|k|को|की|के|కి|కు))?`;
const YES_NOT_WORDS = `${B}${n}${AT}(?: now| only)?,? (?:and |but )?not ${MY}${o}(?=[.,;]| at | every |$)`;
/** So many forms at the end of the list. */
const NOES = 10, GONE = any('stopped', 'over', 'finished', 'done', 'done with', 'discontinued', 'cancelled', 'off', 'out', 'gone'), FORMS = [
  // From one to the other.
  `${B}(?:from|desde|de) ${MY}${o}${AT} (?:to|over to|on to|onto|a|para) ${MY}${n}${E}`,
  `${B}(?:switch|chang|replac|swap|exchang)(?:e|es|ed|ing|ped|ping)? (?:out |over )?${MY}${o}${AT} (?:to|with|by|for|into|over to) ${MY}${n}${E}`,
  `${B}substitut(?:e|ed|ing) ${MY}${n}${AT} for ${MY}${o}${E}`, `${B}substitut(?:e|ed|ing) ${MY}${o}${AT} (?:with|by) ${MY}${n}${E}`,
  `${B}(?:cambi|reemplaz|sustitu|reemplac)\\p{L}* ${MY}${o}${AT} (?:por|a|con) ${MY}${n}${E}`,
  `${B}${o} (?:se|से) ${n} (?:par|pe|पर|mein|में)${E}`, `${B}${o} (?:ko|को) ${n} (?:se|से) (?:badal|बदल|replace)`, `${B}${o} ?(?:nunchi|nundi|నుంచి|నుండి) ${n}${KI} ?(?:maar|maru|march|మార)`,
  `${B}${o}(?: (?:is|was|has been|gets|got|is being))+ (?:replaced|switched|changed|swapped|exchanged) (?:to|by|with|for) ${MY}${n}${E}`, `${B}${o} (?:is|became|becomes) now ${n}${E}`, `${B}(?:old|purani|purana)(?: (?:one|tablet|medicine|pill|dawai|goli))?(?: is| was|:)? ${o}${AT}${GAP}(?:and )?(?:the )?(?:new|nayi|naya)(?: (?:one|tablet|medicine|pill|dawai|goli))?(?: is|:)? ${n}${E}`,
  // One in the place of the other.
  `${B}${n}${AT},? (?:${SO})?(?:instead of|in place of|in lieu of|rather than|replaces|replaced|has replaced|is replacing|replacing|en lugar de|en vez de|em vez de|au lieu de|statt|anstatt|invece di) ${MY}${o}${E}`,
  `${B}(?:instead of|in place of|in lieu of|rather than|en lugar de|en vez de|em vez de|au lieu de|statt|anstatt|invece di) ${MY}${o}${AT}${GAP}${SO}${MY}${n}${E}`,
  `${B}${o}${KI} (?:jagah|jagha|jaga|badle|badley|bajaye|bajay|bajae|sthan par|जगह|बदले|बजाय|बजाए|स्थान पर)(?: (?:pe|par|mein|me|पर|में))?${GAP}${SO}${n}${E}`,
  `${B}${n}(?: (?:lo|lena|leni|lein|do|dena|लो|लेना|लेनी|दो|देना))?(?: h(?:ai|ain))?${AT},? ${o} (?:ki|ke|की|के) (?:jagah|jagha|badle|badley|bajaye|जगह|बदले|बजाय)`,
  `${B}${o}${KI} ?(?:badulu(?:ga)?|badhulu|bhadulu|sthanam(?:lo)?|బదులు(?:గా)?|స్థానంలో)${GAP}${SO}${n}${E}`,
  // Not this one but that one: from here on a no parts the two (UNSURE).
  `${B}(?:not|no|no more|no longer|kein|nicht|non|(?:don't|do not|does not|doesn't)(?: (?:take|need|want|give|use))?) (?:take |need |want |give |use |on |taking )?${MY}${o}${E}(?: any ?more| again)?${AT}(?:,| -| –|;|\\.)? (?:but|only|now|sino|sondern|ma|take|give|use|start)${E} ?${SO}${MY}${n}${E}`,
  `${B}(?:no|no longer|no more|(?:don't|do not) (?:take|need|want|give|use)|ya no(?: tomo)?) (?:take |need |want |use |on |taking )?${MY}${o}(?: any ?more)?[,;.] ${SO}${MY}${n}${E}`,
  YES_NOT_WORDS,
  `${B}${o}(?: (?:is|was|has been|has|got|are))? ${GONE}(?: now)?(?:,|;|\\.| and| so| -| –)? ${SO}${MY}${n}${E}`,
  `${B}${o} (?:did not|didn't|does not|doesn't|never) (?:suit|agree|work|help)\\p{L}*(?: \\p{L}+){0,3}(?:,|;|\\.| and| so) ${SO}${MY}${n}${E}`,
  `${B}(?:stop|drop|leave|no more|quit) (?:taking |giving )?${MY}${o}(?:,|;|\\.| and) ${SO}${MY}${n}${AT} instead${E}`,
  `${B}(?:stop|stopped|stopping|quit|quitting|discontinued|finished|left|deja|dejé|dejo) (?:de )?(?:taking |giving |with )?${MY}${o}${AT}(?:,|;|\\.| and| then| y| so)(?: and| then)? (?:now|only|start|started|starting|begin|take|taking|use|switch to|switched to|empieza|empezar|toma|it is|it's|on)${E} ?${SO}${MY}${n}${E}`,
  `${B}${o} (?:nahi|nahin|nahii|mat|na|नहीं|नही|मत)(?: (?:lena|leni|lene|lo|lein|lena hai|leni hai|khana|khani|dena|deni|लेना|लेनी|लो|देना|देनी|खाना|खानी))?(?: h(?:ai|ain)| है)?${GAP}${SO}${n}${E}`,
  `${B}${o}(?: ko| को)? (?:band|bandh|khatam|khatm|chhod|chod|chhor|hata|बंद|बन्द|खत्म|ख़त्म|छोड़|छोड़|हटा)\\p{L}*(?: ?(?:kar|karke|karo|kiya|kar ke|kar do|ke|kar diya|ho gayi|ho gaya|ho gai|hai|di|do|diya|कर|करके|करो|कर के|कर दो|के|हो गई|हो गया|है|दी|दो|दिया))*${GAP}${SO}${n}${E}`,
  `${B}${o}${KI} ?(?:kaadu|kadu|vaddu|oddu|(?:aapesi|apesi|aapi|apesina|manesi|maanesi|nilipi|nilipesi|teesesi)|కాదు|వద్దు|ఆపేసి|ఆపి|మానేసి|నిలిపి|నిలిపేసి|తీసేసి)${GAP}${SO}${n}${E}`,
].map((x) => new RegExp(x, 'giu')), YES_NOT = FORMS.find((x) => x.source === new RegExp(YES_NOT_WORDS, 'giu').source);
const UNSURE = new Set(FORMS.slice(-NOES));
/** One name, and it is said that it has had its time: "I don't need Xyzol any more", "Xyzol is over", "Stop Metformin and Xyzol for a week". */
const ENDS = [
  String.raw`^(?:(?:please|now|and|so|i|we|she|he|\p{L}+) )?(?:(?:do not|don't|does not|doesn't) (?:need|want|take|use)|no longer (?:needs?|wants?|takes?|uses?)|(?:am|is|are|'m) no longer on|(?:am|is|are|have|has) (?:done|finished)(?: with)?) ${MY}${o}(?: any ?more| now| again)*$`,
  String.raw`^${MY}${o} (?:is|has|are)(?: now)? (?:over|finished|done|ended|no longer needed|not needed(?: any ?more)?)(?: now)?$`,
  String.raw`^(?:please )?(?:stop|pause|skip|hold|no) (?:taking |giving |with )?${MY}${o}(?:,? (?:and|or|plus|aur) ${MY}${n})? (?:for|till|until) [\p{L}\p{N} ]+$`,
  String.raw`^${o} (?:khatam|khatm|ख़त्म|खत्म) ho (?:gay[ai]|gai|गई|गया)(?: h(?:ai|ain)| है)?$`,
].map((x) => new RegExp(x, 'giu'));
/** Two names, a word of change, and no form that says which of the two goes. */
const LOOSE = new RegExp(`${B}(?:instead|badulu|badle|jagah|బదులు|बदले|जगह)${E}(?! of${E})`, 'iu');
const bare = (x: string): string => x.trim().replace(/^(?:take|taking|swallow|have|give) (?:(?:my|the) )?/iu, ''), quoted = (x: string): string => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), small = (x: string): string[] => fold(x).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const KINSHIP = new RegExp(`^(?:${KIN})$`, 'iu');
export interface Changed { of: Act[]; deeds: Deed[]; questions: Asks[] }

/** `acts`: what a reader made of it; none where the phone reads it alone. Nothing where the sentence speaks of no such change, or where the reader has left the old one out by itself. */
export async function changed(words: string, acts: Act[], h: Hands): Promise<Changed | undefined> {
  const me = h.me, meds = me.medicines ?? [], people = namesOf(me), drug = (x: string): boolean => namesOne(x) || saysMedicine(x) || namedIn(x, meds).length > 0, tasks = acts.filter((a) => a.do === 'task' || a.do === 'event');
  const known = [...new Set([...tasks.map((a) => bare(a.what)), ...meds.map((m) => m.name)])].filter((x) => x.length > 2).sort((a, b) => b.length - a.length), sign: string[] = [];
  let said = words.normalize('NFC').replace(/’/g, "'").replace(/(\p{Script=Latin})(?=[\p{Script=Telugu}\p{Script=Devanagari}])/gu, '$1 ').trim().replace(/[.!\s]+$/, '').replace(/\s+/g, ' ');
  if (known.length) said = said.replace(new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}])(?:${known.map(quoted).join('|')})(?![\p{L}\p{N}])`, 'giu'), (x) => { sign.push(x); return `§${sign.length - 1}§`; });
  const plain = (x: string): string => x.replace(/§(\d+)§/g, (_, i: string) => sign[+i]).trim();
  const about = (a: Act, x: string): boolean => { const w = small(bare(a.what)), y = small(x); return w.length > 0 && y.length > 0 && (y.every((z) => w.includes(z)) || w.every((z) => y.includes(z)) || namedIn(x, [{ id: '', name: bare(a.what) }]).length > 0); };
  /** `sure`: the form says that a name stands here. Behind a mere no any word may stand, so there one that nobody read as a tablet is a name only where it is written as one. */
  const fits = (x: string, sure = true): boolean => { const w = x.replace(new RegExp(`${MUCH}$`, 'iu'), '').trim(); return !unnamed(w) && (sure || drug(w) || tasks.some((a) => about(a, w)) || /^\p{Lu}\p{Ll}/u.test(w) || (!/^\p{Script=Latin}/u.test(w) && !said.endsWith(w))) && !DOES.test(w) && !people.some((p) => fold(p) === fold(w)) && (drug(x) || strange(w.toLowerCase(), people)); };
  let two: { old: string; new?: string; from: number; to: number } | undefined;
  let lasts = false; find: for (const [forms, both] of [[FORMS, true], [ENDS, false]] as const) for (const re of forms) for (const m of said.matchAll(re)) {
    const x = { old: plain(m.groups!.old), ...(m.groups!.new ? { new: plain(m.groups!.new) } : {}), from: m.index, to: m.index + m[0].length }; const sure = !both || !UNSURE.has(re); if (!fits(x.old, sure) || (both && !x.new) || (x.new && (!fits(x.new, sure) || fold(x.new) === fold(x.old)))) continue;
    // Behind a mere no, where one of the two is only a word that nobody read as a tablet, a tablet that was read and stands in neither place says that these are not the two.
    if (!sure && [x.old, x.new!].some((y) => !drug(y) && !/^\p{Lu}\p{Ll}/u.test(y) && !tasks.some((t) => about(t, y))) && tasks.some((t) => sign.some((y) => about(t, y)) && !about(t, x.old) && !about(t, x.new!))) continue;
    // "I haven't stopped Zorvex": that one goes on.
    if (/(?:n't|(?<!\p{L})(?:not|never))\s*$/iu.test(said.slice(0, m.index)) && /^(?:stop|quit|finish|discontinu)/i.test(m[0])) continue;
    // Of a medicine that is known the gate hears these by itself, and "Take Metformin, not Xyzol" too: a certain no is silent and a certain yes rings.
    if ((!both && [x.old, x.new].every((y) => !y || drug(y))) || (re === YES_NOT && drug(x.new!))) continue;
    // A name that is said again further on has more said of it than this form knows.
    if (both && [x.old, x.new!].some((y) => plain(said).toLowerCase().split(y.toLowerCase()).length > 2 && !fold(x.new!).startsWith(fold(x.old)) && !fold(x.old).startsWith(fold(x.new!)))) continue;
    two = x; lasts = !both; break find;
  }
  // A name nobody can place is a tablet's where it comes every day or is taken: "Switch from Airtel to Jio" is none.
  const pills = tasks.filter((a) => drug(bare(a.what)) || ((!!a.repeat || TAKES.test(words)) && !!doseIn({ ...a, repeat: 'daily', what: `Take ${bare(a.what)}` }, meds, people) && (strange(bare(a.what), people) || (!!two && small(bare(a.what)).every((w) => small(`${two!.old} ${two!.new ?? ''}`).includes(w)))))); let open = false;
  if (!two && LOOSE.test(said) && pills.length === 2 && pills.every((a) => fits(bare(a.what)) && !meds.some((m) => m.at && namedIn(a.what, [m]).length)) && fold(bare(pills[0].what)) !== fold(bare(pills[1].what))) { two = { old: bare(pills[0].what), new: bare(pills[1].what), from: 0, to: 0 }; open = true; }
  if (!two) return undefined;
  // The phone reads it alone, and a third tablet is named, or a word that may be one: a question about two of them would lose it, so the one about the whole sentence stays.
  if (!acts.length && plain(`${said.slice(0, two.from)} ${said.slice(two.to)}`).replace(/\u200c|\u200d/g, '').split(/[^\p{L}\p{M}\p{N}-]+/u).some((w) => w && !new RegExp(`^${NO_NAME}$`, 'iu').test(w) && !unnamed(w) && !people.some((p) => fold(p) === fold(w)) && (namesOne(w) || namedIn(w, meds).length > 0 || strange(w.toLowerCase(), people)))) return undefined;
  const old = two.old, next = two.new, its = pills.filter((a) => about(a, old)), hers = next ? pills.filter((a) => about(a, next)) : [];
  // Said in one script and read in another, and nobody can see which is which: then it is asked as well.
  const away = next && /[^\p{Script=Latin}\p{M}\p{N}\s.§-]/u.test(old + next) ? pills.filter((a) => !its.includes(a) && !hers.includes(a) && !sign.some((x) => about(a, x))) : []; if (away.length) { if (!its.length) its.push(away.shift()!); if (!hers.length && away.length) hers.push(away.shift()!); }
  const mine = [...new Set([...its, ...hers])]; if (acts.length ? !mine.length : !drug(old) && !(next && drug(next))) return undefined;
  const v = voiceFor(me.address, words), quiet = plainVoice(v), same = (x: string) => meds.find((m) => m.at && fold(m.name) === fold(x)), rings = same(old) ?? (next && same(next) ? undefined : meds.find((m) => m.at && namedIn(old, [m]).length > 0 && small(m.name).every((w) => small(old).includes(w)))), hour = (a?: Act): string => (a?.time ? ` at ${a.time}` : '');
  // The old one rings already: it rings on until somebody says that it ends, and that is asked. What asks already asks alone.
  if (rings && endsIt(words, rings.name) && (its.length || !acts.length)) return undefined;
  // The reader named only the new one, and the old one rings nowhere: that is what was wanted.
  const only = acts.length > 0 && !its.length && !rings, others = next ? pills.filter((y) => !mine.includes(y) && !meds.some((m) => m.at && namedIn(y.what, [m]).length)) : []; if (only && !others.length) return undefined;
  if (rings && !next) return undefined;
  // What is said of something else that was read is none of theirs: "and call Asha at 5 pm".
  const elses = new Set(acts.filter((a) => !mine.includes(a)).flatMap((a) => small(`${a.what} ${a.who}`)).filter((w) => w.length > 2)), pieces = (x: string): string[] => x.split(/[,;]|\.(?=\s)|(?<!\p{L})(?:and|aur|y|और|మరియు)(?![\p{L}\p{M}])(?! (?:at )?\d)/iu), ours = (x: string): string => pieces(x).filter((y) => !small(plain(y)).some((w) => elses.has(w))).join(', ');
  /** What is said of when, without the two names. For somebody else's tablet the owner stands before the name. */
  const tidy = (x: string): string => x.replace(/^[\s,;.]+|(?<!\p{L})(?:please|instead|(?:as|like) before|as usual|as always|lena|leni|lo|hai|karo|switch|kar|take|give)(?!\p{L})/giu, ' ').replace(/§\d+§/g, ' ').replace(/\s+/g, ' ').trim(), rest = open || !next ? hoursIn(said) : tidy(`${ours(WHEN.test(said.slice(0, two.from)) ? said.slice(0, two.from) : '')} ${ours(said.slice(two.to))}`);
  const who = [...words.matchAll(/(?<!\p{L})(?<before>(?:give|for|switch|move|put) (?:my )?)?(?<w>\p{L}[\p{L}\p{M}]*)(?<its>['’]s(?!\p{L}))?/giu)].map((m) => m.groups!).find(({ w, its, before }) => !small(`${old} ${next ?? ''}`).includes(fold(w)) && !drug(w) && ownerOf(`${w}'s tablet`) !== undefined && (!!its || KINSHIP.test(w) || people.some((x) => fold(x) === fold(w)) || (!!before && /^\p{Lu}\p{Ll}/u.test(w))))?.w, named = (x: string): string => (who && ownerOf(x) === undefined ? `${who}'s ${x}` : x);
  const { aboutDose } = await doseSaid(), { takenApart } = await gate(), dry: Hands = { ...h, async commit() { return { change: '' }; } };
  const alone = async (x: string, a?: Act, when = rest): Promise<{ over: string; options: Option[]; ask?: Asks }> => {
    const name = named(x), its0 = small(name), read = (t: string) => { const g = takenApart(`Take ${name} ${t}`.trim(), me.today, meds, people); return { t, g: { ...g, over: g.over.split(/,\s*/).map((y) => (y.toLowerCase().startsWith(name.toLowerCase()) ? y.slice(name.length).trim() : y)).filter((y) => !/^(?:from|to|on|at|for)?$/i.test(y)).filter((y) => small(y).some((w) => !its0.includes(w) && !(timesADay(t) && /^(?:once|twice|thrice)$/.test(w)))).join(', ') } }; };
    // "Switch to Xyzol tomorrow" is the day on which it begins, and not the only one.
    const one = read(hoursSaid(when).length ? when : `${when}${hour(a)}`), begins = one.g.once && !one.g.days ? [...Array(7).keys()].find((i) => addDays(me.today, i) === one.g.once) : undefined, from = begins !== undefined ? read(`every day from ${['today', 'tomorrow'][begins] ?? WEEK[new Date(`${one.g.once}T00:00Z`).getUTCDay()]} ${hoursIn(one.t)}`) : one, { t, g } = from.g.over || from.g.once ? one : from;
    const got = await aboutDose(`Take ${name} ${t}`.trim(), dry, g, name, name), q = got.question;
    return { over: g.over, options: (q?.options ?? []).map((y) => { const [d, more] = y.deeds ?? []; return d?.when.at && !more && (d.repeat || d.days) ? { ...y, label: does(h.f.clock(`${me.today}T${d.when.at}`), d, h, v) } : y; }), ...(q ? { ask: q } : {}) };
  };
  // The other tablets of the sentence, each with its own words: a no that stands beside these two is none for them.
  const third: Changed = { of: [], deeds: [], questions: [] }; for (const a of others) {
    const its0 = pieces(`${said.slice(0, two.from)} , ${said.slice(two.to)}`).filter((y) => small(plain(y)).some((w) => small(bare(a.what)).includes(w))), own = its0.map((y) => tidy(y)).join(' ').trim(); if (saysNo(own)) continue; const x = await alone(bare(a.what), a, own), sole = x.options.filter((y) => y.deeds);
    if (a.time && !x.over && sole.length === 1 && hoursSaid(own).length) third.deeds.push(...sole[0].deeds!); else if (x.ask) third.questions.push(x.ask); else continue; third.of.push(a);
  }
  const with3 = (x: Changed): Changed => ({ of: [...x.of, ...third.of], deeds: [...x.deeds, ...third.deeds], questions: [...x.questions, ...third.questions] });
  // Only the new one was read, and others beside it: it rings as it is said, and so does each of them.
  if (only) { const [a] = hers, x = await alone(next!, a), sole = x.options.filter((y) => y.deeds); return third.of.length ? with3(a?.time && !x.over && sole.length === 1 && hoursSaid(rest).length ? { of: mine, deeds: sole[0].deeds!, questions: [] } : { of: [], deeds: [], questions: [] }) : undefined; }
  if (rings) {
    const g = await stops(), deed: Deed = { do: 'drop', what: rings.name, dose: rings.name, when: {}, id: rings.id }, sure = g.stopSure(g.firstHeard([deed], words, h, v).deeds, words, h, v);
    const stop: Asks = 'question' in sure ? { text: sure.question.text, options: sure.question.options } : { text: say('endReminder', { thing: rings.name }, quiet), options: [{ key: 'end', label: say('endIt', {}, v), deeds: [deed] }, { key: 'leave', label: say('leaveIt', {}, v) }] };
    if (same(next!)) return with3({ of: mine, deeds: [], questions: [stop] });
    const [a] = hers, x = await alone(next!, a), sole = x.options.filter((y) => y.deeds);
    // The reader named the new one, its hour is clear, and nothing else was said: it rings, as it did before.
    if (a && !x.over && sole.length === 1 && a.time && hoursSaid(rest).length) return with3({ of: mine, deeds: sole[0].deeds!, questions: [stop] });
    return with3(drug(next!) || !a ? { of: mine, deeds: [], questions: [...(x.ask ? [x.ask] : []), stop] } : { of: its, deeds: [], questions: [stop] });   // an hour that may be two is read as it is without the change
  }
  const all: Option[] = [], over: string[] = []; for (const [x, a] of [...(next && !lasts ? [[next, hers[0] ?? its[0]] as const] : []), [old, its[0] ?? hers[0]] as const, ...(next && lasts ? [[next, hers[0] ?? its[0]] as const] : [])]) {
    const one = await alone(x, a), name = named(x), sure = one.options.filter((y) => y.deeds).slice(0, 2); if (one.over) over.push(one.over); if (!next) return one.ask ? { of: mine, deeds: [], questions: [one.ask] } : undefined;
    if (sure.length && (a?.time || hoursSaid(rest).length)) all.push(...sure.map((y) => ({ ...y, label: `${name}, ${y.label}` }))); else { const p = one.ask?.pending ?? one.options.find((y) => y.pending)?.pending, { rings: _, ...pending } = p?.need === 'time' ? p : { deed: { do: 'task', what: name, dose: name, when: {} } satisfies Deed, need: 'time' as const, rings: [] }; all.push({ key: '', label: name, pending }); }
  }
  const lost = [...new Set(over)].join(', ');
  // Nobody answers: then the question itself rings at the hour of the tablet, and at the first usual one where none was said (open-hour.ts). A doubt never ends in silence.
  const hours = [...new Set(all.flatMap((y) => (y.deeds ?? []).flatMap((d) => (d.when.at ? [d.when.at] : []))))].sort().slice(0, 4);
  return with3({ of: mine, deeds: [], questions: [{ text: [lost && say('notUnderstood', { words: lost }, quiet), say('ringsWhich', {}, quiet)].filter(Boolean).join(' '), rings: hours, aside: words, options: [...all.map((y, i) => ({ ...y, key: `w${i}` })), ...none({ deed: { do: 'task', what: words, dose: words, when: {} }, need: 'time', rings: [] }, v)] }] });
}
const hoursIn = (x: string): string => /(?:(?:at|a las|subah|shaam|raat) )?\d{1,2}(?:(?::\d\d)(?: ?[ap]\.?m\.?)?| ?[ap]\.?m\.?| ?baje)|(?:at|a las) \d{1,2}/iu.exec(x)?.[0] ?? '';
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WHEN = /\d|(?<!\p{L})(?:every|daily|roz|subah|raat|shaam|morning|evening|night|tomorrow|today|tonight|kal|aaj|(?:mon|tues|wednes|thurs|fri|satur|sun)days?)(?!\p{L})/iu;
