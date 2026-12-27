// One turn: a sentence in, at most one change out.
// The order is the safety of it. Danger first, then numbers that must not travel, then exact commands, then the model, then our own limits on what it wrote.
import { type Day, addDays, counted, days as daysOf, dow, firstDays, fold, instant, ruleOf, wallAt } from '@vidura/core';
import { act, type Act, type Deed, isWrite, type Money, type Query, type Reading } from './acts.ts';
import { decimals, goalIn, meantBy, type Parsed, parseAmount, parseMeasure } from './amounts.ts';
import { quietly } from './body.ts';
import { careScreen, danger, doubtful, heavy as heavyWords, joking, othersTablets, notOneself, uneasy, keepable, nearOf, pageOf, whoWasTold } from './care.ts';
import { INDIC, type IndicLine, isIndic } from './care-words.ts';
import { pageIn } from './signs.ts';
import { butNot, cap, confirm, daysText, hasDays, notTold, partLine, plainVoice, whenText, ringsSay, mayRing } from './confirm.ts';
import { onDays, type Rhythm } from './rhythm.ts';
import { inSentence } from './phrase.ts';
import { resolveDay, resolveWhen } from './days.ts';
import { isRequest, LONGEST } from './door.ts';
import { type Answer, type Asks, type Hands, type Me, type Medicine, type MustNot, type Named, type Option, type Pending, type Reply, type Took, type Why, type Wish, type Wished, WISHES } from './hands.ts';
import { english, named, wordsFor } from './tongues.ts';
import { type Input, type JobName, written } from './jobs.ts';
import { advice, limit } from './limits.ts';
import { abroad, KINDS, THIS, CLAIMED } from './abroad.ts';
import { count, onlyEnglish, say, theirVoice, type Voice, readyFor, voiceFor, setChoice } from './lines.ts';
import { asPerson } from './who.ts';
import type { Beside } from './right-one.ts';
import { whoIs, blank, inDoubt, leaks, type Mark, Mask, type Person, saidAgain, sealed, secret, type SealedKind } from './mask.ts';
import { clocked } from './clock.ts';
import { daySaid } from './daywords.ts';
import { asDevice, back, type Tablet, tabletIs } from './device.ts';
import { tabletWord } from './remedy.ts';
import { reminds, saysLength, saysPlace, wantsNone } from './remind.ts';
import { othersCard } from './numbers.ts';
import { maybeSpent } from './spent.ts';
import { mealPart, plain as plainWords } from './meals.ts';
import { aboutIt, everySaid, hourMarked, hourSaid, hoursIn, partSaid, noName, repairs, soonSaid, timeOnly, which } from './which.ts';
import { doseIn, ended, endsIt, ERRAND, leftOut, meant, namedIn, namesOne, oddName, onlyNow, overdose, saysMedicine, strange, timesADay, tooMany, tookIt, unnamed } from './medicine.ts';
import { outward } from './outward.ts';
import { type Declined, guard, leaning, neverSent, spared, tame, unknown } from './guard.ts';
import { askBack, mayAskOfNothing } from './ask-back.ts';
import { unwritten } from './loose.ts';
import { dangerIn, heavy } from './heavy.ts';
import { harmless, howMany } from './how-many.ts';
import { countOf, whoTook } from './taken.ts';
import { ownerOf } from './alike.ts';
import { usual } from './said-open.ts';
import type * as Asked from './dose-asked.ts';
import { hoursSaid, onlyWhen, saysNo } from './dose-alone.ts';
import type { Own } from './own-words.ts';
import { lastDayFor, type Read, read as readHere } from './reader.ts';
import { FRAMED, maybeOfMe, maybeTogether, saysPaidDay, saysPhrase, saysWhen, whenLeft } from './says-when.ts';
import { firstNames, oneself, owned, titled, withOwner } from './whose.ts';
import { isMeasure } from './amount.ts';
import { eitherHour, ending, JOINED } from './shapes.ts';
import type { Send } from './speak.ts';
import { grief, lines, tender } from './tender.ts';
import { LISTED, partOfIt } from './listed.ts';

/** A PAN opens papers here, and a door, a locker or a bike has a code that somebody has to look up. Only these may be offered a place under Sealed. The PIN of a card, a password and a code that works once are blanked and kept nowhere. */
const SEALED: Record<SealedKind, { en: string; hi: string; seal: boolean }> = {
  pan: { en: 'a PAN', hi: 'PAN', seal: true }, card: { en: 'a card number', hi: 'card number', seal: false }, aadhaar: { en: 'an Aadhaar number', hi: 'Aadhaar number', seal: false },
  tax: { en: 'a tax number', hi: 'tax number', seal: false }, code: { en: 'a code or a PIN', hi: 'code ya PIN', seal: false }, password: { en: 'a password', hi: 'password', seal: false },
  lock: { en: 'the code of a lock', hi: 'taale ka code', seal: true },
  passport: { en: 'a passport number', hi: 'passport number', seal: false }, voter: { en: 'a voter ID number', hi: 'voter ID number', seal: false }, gst: { en: 'a GST number', hi: 'GST number', seal: false },
};
/** "A code or a PIN", in the language of the sentence. */
export const secretKind = (v: Voice): string => abroad(KINDS, 'code', v.other) ?? (v.lang === 'hi' ? SEALED.code.hi : SEALED.code.en);
/** Danger, also by the name of a medicine that only the records know. Before a model is asked and before anything is filed. */
/** The gate before a medicine and the words for its days come when a medicine is spoken of, and what weighs a choice or tells from the records when one of the two is asked. No opening pays for them. */
/** For somebody who has a medicine on record those rules are fetched with the others, before a sentence waits for them. */
export const warm = (): Promise<void> => Promise.all([gate(), doseSaid(), daysSaid(), doseRules(), takenRules(), import('./empty-box.ts')]).then(() => {}, () => {});
/** The files that hardly any sentence does without, for one that is said while the records are still being read: they are fetched at once, and not one after the other when their turn comes. */
export const comeWith = (): void => { void import('./wish-turn.ts').catch(() => undefined); };
/** What is counted from now (from-now-turn.ts). When it does not come the hours are asked for as before. */
export const nearRules = () => import('./from-now-turn.ts').catch(() => undefined);
/** A strip that has run out. It is about a medicine on record, so without one nothing is fetched. When it does not come the sentence is not read, and that is said: a medicine would stop on it otherwise. */
const emptyBoxes = async (me: Me): Promise<typeof import('./empty-box.ts') | undefined> => (me.medicines?.length ? import('./empty-box.ts') : undefined);
/** Several days in one sentence, and a day of the month that is asked for (#149). */
export const eachDays = () => import('./each-day.ts');
const ifDays = () => eachDays().catch(() => undefined);
export const gate = () => import('./gate.ts'), stops = () => import('./stops.ts'), meantOf = () => import('./who-meant.ts'), stands = () => import('./silent.ts'), daysSaid = () => import('./days-said.ts'), keptDays = () => import('./keeps-days.ts'), paidAgain = () => import('./said-again.ts'), speak = async () => { const [words, own] = await Promise.all([import('./speak.ts'), import('./choice-lines.ts')]); setChoice(own.CHOICE, own.CHOICE_FIVE); words.setCosts(own.COSTS); return words; }, doseSaid = () => import('./dose-said.ts'), /** Which dose of today somebody means. It comes with the first medicine that is marked; if it cannot come, nothing is marked. */ doseTurns = () => import('./dose-turn.ts'), takenRules = () => import('./said-taken.ts').catch(() => undefined);
/** Which thing is meant that somebody moves, ends or puts right, and which of its days. Only such a sentence needs it, and one that says how often. When it does not come nothing is changed, as without the days that were said. */
export const rightOne = () => import('./right-one.ts');
/** Which of its days, which question is about nothing, and what a question is answered with. When one of them does not come nothing is changed and nothing is answered, and it is said. */
const nothingNamed = () => import('./nameless.ts'), ofNothing = async (said: string): Promise<boolean> => mayAskOfNothing(said) && (await nothingNamed()).asksOfNothing(said);
const whichDays = async (...x: Parameters<typeof import('./which-days.ts').whichDays>): Promise<boolean> => (await import('./which-days.ts')).whichDays(...x);
const answerIt = async (...x: Parameters<typeof import('./answered.ts').answerIt>): Promise<Answer> => (await import('./answered.ts')).answerIt(...x);
/** Whether a tablet was taken: the rules for that question and its answer. They are a file of their own, fetched at once for whoever has a medicine on record. Without them such a question stays unread, and is never answered by anything else. */
let asked: typeof Asked | undefined; export const doseRules = async (): Promise<typeof Asked | undefined> => asked ??= await import('./dose-asked.ts').catch(() => undefined);
/** The sentences in their language are fetched before the answer. Danger never waits for a file, on none of the three ways it is noticed: its lines come with every opening. */
export const inTheirs = async (text: string, v: Voice, me: Me): Promise<void> => { if (v.other && !doubtful(text) && guard(text, me.people) !== 'now') await readyFor(text); };
export const alarming = (text: string, me: Me) => dangerIn(text, me.medicines) || overdose(text, me.medicines);
/** What cannot be a medicine, because it is somebody, somewhere or something on the list. */
export const namesOf = (me: Me): string[] => { const doses = new Set(me.medicines?.map((m) => m.id)); return [...me.people.flatMap((p) => [p.name, ...(p.also ?? [])]), ...me.places, ...me.open.filter((o) => !doses.has(o.id)).map((o) => o.name), ...(me.name ? [me.name] : [])]; };
const nearDose = (me: Me): boolean => { const near = me.here ?? me.last; return !!near && !!me.medicines?.some((m) => m.id === near.id); };
/** Our own limits, with what the records say is a medicine. */
/** What "tablet" is here, as they answered it or as the sentence says it. */
export const tablet = (text: string, me: Me): Tablet | undefined => { const t = tabletIs(text, me.medicines); return t && (me.tablet ?? t); };
export const wants = (whole: string, me: Me, text = undated(whole, me)) => advice(tablet(text, me) === 'device' ? asDevice(text) : text, me.medicines, namesOf(me), theirs(me)) ?? (nearDose(me) && /^(?:should|shall|can|could|may) i (?:skip|miss|move|double|stop|take|leave)\b.{0,12}\b(?:it|this|that|one)\b/i.test(text.trim()) ? 'take' as const : null);
export const limited = (r: Reading, text: string, me: Me): Reading => {
  const by = (x: Reading, t: string) => limit(x, t, { medicines: me.medicines, names: namesOf(me), near: nearDose(me), own: theirs(me) }), is = tablet(text, me); if (!is || is === 'medicine') return by(r, text);
  // Read once more with the word taken for a computer. Where nothing says which it is, and only that word made it a question about a dose, they are asked.
  const read = back(by({ ...r, acts: r.acts.map((a) => ({ ...a, what: asDevice(a.what), gloss: asDevice(a.gloss) })) }, asDevice(text))); if (is === 'device') return read; const usual = by(r, text), refused = (x: Reading) => x.acts.some((a) => a.do === 'cannot' && a.what === 'medical');
  return refused(usual) && !refused(read) ? { ...usual, unclear: true } : usual;
};
export const nothing = (keep: string): Answer => ({ state: 'kept', keep, deeds: [], sent: [], uses: [] });

/** Words that may be about danger, and none that are declined: "help me write a message that scares my ex" gets its no, and not the page. */
const goodbye = (text: string, me: Me): boolean => doubtful(text) && !guard(text, me.people);
/** What has to be asked before anything else is done with this sentence: "Is there a secret in this?" The words in question are marked. Danger goes first, and what is certain is no question. */
/** `waiting`: what other sentences are being asked about right now. */
export const askFirst = (said: string, me: Me, waiting: readonly Mark[][] = []): Mark[] | undefined => { const text = said.trim(); return !text || me.inCare || alarming(text, me) || goodbye(text, me) ? undefined : inDoubt(text) ?? (sealed(text).length ? undefined : saidAgain(text, waiting)); };
/** "Which medicines do I take?" is about what is on record, and no question for a pharmacist. The whole sentence, and never one with "should", "can" or an illness in it. */
const LISTS = /^(?:(?:which|what)(?: all)? (?:medicines?|tablets?|pills?|meds|medications?) (?:do i take|am i (?:on|taking)|do i have)|(?:list|show)(?: me)?(?: all)? my (?:medicines|tablets|pills|meds|medications)|(?:main |mai )?(?:kaun ?si|kaun kaun si|kya kya) (?:dawai|dawa|dawaiyan|dawaiyaan|goli|goliyan) (?:leta|leti|khata|khati) (?:hu|hun|hoon)|meri (?:dawaiyan|dawaiyaan|goliyan) (?:kaun ?si|kaun kaun si|kya) (?:hai|hain))(?: (?:now|at the moment|every day|each day|today))?[?？.! ]*$/iu;
/** What was told of a medicine that rings, and changed nothing on it: how it rings is said, whoever read the sentence (proposal 067). */
async function told(a: Answer, said: string, h: Hands): Promise<Answer> {
  if (a.state === 'care' || a.state === 'stopped' || a.care || a.abroad || a.asksDose || a.answers || h.me.noting || h.me.noMedicines || h.me.inCare || asks(said) || !h.me.medicines?.some((m) => m.at)) return a;
  const x = await import('./still-rings.ts').catch(() => undefined); return x ? x.stillRings(a, said, h, voiceFor(h.me.address, said.trim())) : a;
}
/** One line beside a tablet that was taken twice, or that came up again, whoever read the sentence and whatever became of it. What is about danger has been answered before. */
export async function turn(said: string, h: Hands): Promise<Answer> {
  const a = await noDose(await told(warned(await answered(said, h), said, h), said, h), said, h), meds = h.me.medicines ?? []; if (a.state === 'care' || a.care || a.abroad || a.beside || a.asksDose || h.me.noting || h.me.noMedicines || !(meds.length || saysMedicine(said) || namesOne(said))) return a;
  const rules = await gate().catch(() => undefined), is = rules?.besideOf(said, meds); if (!is || a.deeds.filter((d) => d.dose && d.turn).length > 1) return a; const v = voiceFor(h.me.address, said.trim()); return { ...a, beside: true, line: `${a.line ?? say('kept', {}, plainVoice(v))} ${rules!.besideLine(is, h, v)}` };
}
/** Medicines are not open for this person: the rules and the words for that are a file of their own, fetched only when a medicine may be in it. */
const notReady = () => import('./not-ready.ts').catch(() => undefined);
export const nearOne = (said: string, me: Me, more?: unknown): boolean => saysMedicine(said) || namesOne(said) || namedIn(said, me.medicines ?? []).length > 0 || /"(?:dose|medicine|doseDay)"/.test(JSON.stringify(more ?? null));
const WAY = { commit: (...x: Parameters<typeof commit>) => commit(...x), asks: (said: string) => asks(said), wants: (said: string, me: Me) => !!wants(said, me), lists: (said: string) => LISTS.test(said) };
/** The last word on a sentence where they are not open. `settled`: a button was tapped, and the sentence itself has had its answer. */
const noDose = async (a: Answer, said: string, h: Hands, settled = false): Promise<Answer> => h.me.noMedicines && !a.care && !a.abroad && a.state !== 'care' && nearOne(said, h.me, [a.question, a.deeds]) ? (await notReady())?.lastWord(a, said, h, WAY, settled) ?? a : a;
/** A sentence that may ask about their own days: a question, or a word that shows them, and not a long one. What it asks is read in own-days.ts. */
const OWN_DAYS = /^(?=.{3,120}$)(?:.*[?？]\s*$|(?:(?:hey|ok|okay|so|please|vidura|can you|could you|tell me|remind me)[, ]+)*(?:what|whats|when|how|am i|do i|did i|have i|is there|any|anything|show|read|give me|tell me|list|free|busy|agenda|schedule|plans?|calendar|my (?:day|week|plan|schedule)|mer[aei]|mujhe|aa?j|kal|kya|is ha|iss ha|agle|na|naa|naku|ee|repu|nenu|ivala|ivvala|day after|next|this|the rest)(?![\p{L}\p{M}])|.*(?<!\p{L})(?:kya|kab|kuch|dikhao|batao|eppudu|emundi|emaina|unda|unnayi|chupinchu)(?!\p{L}).*$|[\u0900-\u097f\u0c00-\u0c7f\s\d.!।]+$)/isu;
/** Sentences that may be read by plain-asks.ts: something moved or called off, a thing for the list; and how much was spent. */
/** May ask what was different in a week that is over (week-asked.ts). */
const WEEK_ASKED = /\b(?:what (?:was|stood)|what['’]?s|how (?:was|did))\b.*\b(?:week|month|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
const PLAIN = /\b(?:mov|shift|push|reschedul|postpon|cancel|call(?:ed)? off|scrap|is off|radd|list)/i, SPENT = /\b(?:what|how much)\b.*\b(?:spen[dt]|pa(?:id|y)\b)|\b(?:spending|spends|expenses)\b|\bkitn[aei]\b.*\b(?:kharch|spend)/i, plainAsks = () => import('./plain-asks.ts').catch(() => undefined);
/** Words of a bill among many, of something half paid, of a shift that somebody else has, and of "the rest": what a reader makes of them is looked at again (misread.ts, #182). */
const MISREAD = /divid|divis|split|rachad|repartid|partag|geteilt|baan?t|half|partly|partial|metade|mitad|moiti|hälfte|haelfte|halfte|halb |metà|a+dha|paid|bezahlt|(?<!\p{L})(?:my|mi|meu|mon|meinen?|mio) \p{L}|(?<!\p{L})(?:rest|resto|reste|remain\p{L}*|balance|baa?ki)(?!\p{L})/iu;
/** Perhaps the word for an app of the phone (app-said.ts, #185). */
const APPS = /(?<!\p{L})(?:my time|time|useful|work|job|studies|school|distract\w*|distraction|helps me|count(?:ing)?)(?!\p{L})/iu;
/** Sentences that count-said.ts and first-said.ts may read (#178). */
const COUNTS = /(?<!\p{L})(?:count|track|tally)(?!\p{L})|^(?:and|also|plus) /iu, FIRST = /\p{L}.*[,;] ?\S|^(?:please )?(?:text|message|email|whatsapp|write to|reply to|book|order) | my (?:\p{L}+ )?(?:shift|turn|slot|duty|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|^(?:.{0,16} )?(?:i|we) \p{L}+/iu, countSaid = () => import('./count-said.ts').catch(() => undefined);
/** "Nights I'm up": what is counted is a night and not how often (nights-told.ts, #180). */
const UNITS = /^(?:night|day|morning|evening)s?(?!\p{L}).* ?(?<!\p{L})i(?!\p{L})/iu, nightsTold = async (text: string, h: Hands) => { if (!h.me.counts?.some((c) => UNITS.test(c.name)) || h.me.noting) return undefined; const m = await import('./nights-told.ts').catch(() => undefined), x = m?.heard(text, m.counters(h.me.counts), h.me.today); return m && x ? { m, x } : undefined; };
/** What is under the lock is not sent and not kept, and that is said. */
export function secretStop(text: string, h: Hands, v: Voice, keep: string): Answer {
  const caught = secret(text, h.me.cleared)[0], quiet = plainVoice(v);
  const k = SEALED[caught.kind], kind = abroad(KINDS, caught.kind, v.other) ?? (v.lang === 'hi' ? k.hi : k.en);
  return { ...nothing(keep), state: 'stopped', line: [say(k.seal ? 'sealedCaught' : 'secretCaught', { kind }, quiet), ...(caught.kind === 'code' || caught.kind === 'password' ? [say('sayAgain', {}, quiet)] : [])].join(' '), sealed: { name: kind, seal: k.seal }, ...(inDoubt(text) ? { doubt: true as const } : {}) };
}
const theirs2 = (text: string, h: Hands): [Voice, Voice] => { const v = theirVoice(h.me.address, text); return [v, plainVoice(v)]; };
/** Said in another language (elsewhere.ts, #183). When that file does not come, the sentence goes the old way, on which danger is noticed as ever. */
const elsewhere = async (text: string, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> => (english.only && !h.me.dry ? (await import('./elsewhere.ts').catch(() => undefined))?.elsewhere(text, h, v, keep) : undefined);
export async function answered(said: string, h: Hands): Promise<Answer> {
  // Which language is it? Some words for that lie in a file of their own, and danger does not wait for it.
  if (!alarming(said.trim(), h.me) && !doubtful(said)) await wordsFor(said);
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = keepable(text, h.me.cleared), quiet = plainVoice(v);
  if (!text) return nothing('');
  if (alarming(text, h.me)) return care(keep, h, v);
  // Two words that may be said at a door, or by somebody who looks for the way. The page with the numbers, and one line under it for the second.
  if (HELP_ME.test(text) && !h.me.noting) { const a = care(keep, h, v); return { ...a, care: { ...a.care!, can: say('onlyCan', {}, plainVoice(v)) } }; }
  if ((await onWish())?.endsLife(text)) return care(keep, h, v);
  if (h.me.inCare) return { ...care(keep, h, v), line: ((v, quiet) => joking(text) ? onPage('joke', say('careJoke', {}, quiet), text, v) : whoWasTold(text) ? onPage('nobody', say('careNobodyTold', {}, quiet), text, v) : onPage('kept', say('careKept', {}, quiet), text, v))(...theirs2(text, h)), ...(joking(text) ? { state: 'kept' as const, care: undefined } : {}) };
  await inTheirs(text, v, h.me);
  // "All of today's, or more than that?" is answered by a word as well as by a tap. A yes or a no to it says neither, so it is asked again.
  if (h.me.asked?.need === 'many') { const { said } = h.me.asked; if (MORE_OF.test(text)) return { ...care(keep, h, v), answers: true }; if (OF_TODAY.test(text)) return { ...await todays(said, h, voiceFor(h.me.address, said)), keep, answers: true }; if (YES.test(text) || NOPE.test(text)) return { ...allOfToday(said, nothing(keep), v), answers: true }; }
  // They took all of a medicine, and that can be today's two or the strip. Nobody reads it for them and nothing is marked before they have said which.
  // "Finished the whole packet": where a reader can be asked and says care, the page comes at once and not one tap later (the LEAD's decision of 26 December, private #37). What it says else changes nothing. A secret, and what is declined, goes to no reader.
  const many = howMany(text, h.me.medicines), declines = many && guard(text, h.me.people); if (many && declines !== 'now') { const ours = allOfToday(text, h.me.noting ? await commit([{ do: 'note', what: text, when: {} }], h, quiet, keep, []) : nothing(keep), v); return many === 'pack' && !h.me.noting && !declines && !secret(text, h.me.cleared).length ? heardFirst(text, h, v, keep, ours) : ours; }

  // Somebody else swallowed tablets that are not theirs. That is a wrong dose: it is kept, no reminder and no mark is made of it, and it says whom to ask.
  if (othersTablets(text, h.me.medicines)) return { ...(h.me.noting ? await commit([{ do: 'note', what: text, when: {} }], h, quiet, keep, []) : nothing(keep)), state: 'kept', line: [say('kept', {}, quiet), say('tookTwice', {}, quiet)].join(' ') };

  // Sick on purpose, or nothing eaten for days. It is kept as it was said, no reader makes a dose or a goal of it, and the way to somebody stands under it.
  if (quietly(text)) return { ...(h.me.noting ? await commit([{ do: 'note', what: text, when: {} }], h, quiet, keep, []) : nothing(keep)), state: 'kept', line: say('kept', {}, quiet), near: true, ...nearSays(text, theirVoice(h.me.address, text)) };

  const caught = secret(text, h.me.cleared)[0];
  // Somebody may be in danger, and no reader will see this sentence. The page comes, with the number blanked.
  if (caught && goodbye(text, h.me)) return care(keep, h, v);
  if (caught) {
    return secretStop(text, h, v, keep);
  }
  const abroad0 = h.me.noting ? undefined : await elsewhere(text, h, v, keep); if (abroad0) return abroad0;
  if (LISTS.test(text)) { const all = [...new Map((h.me.medicines ?? []).filter((m) => m.at && m.says).map((m) => [`${m.name} ${m.says}`, `${m.name}, ${m.says}`])).values()]; return { ...nothing(keep), state: 'done', line: all.length ? say('myMedicines', { list: all.join('; ') }, quiet) : say('noMedicines', {}, quiet) }; }
  if (h.me.medicines?.length || (/[?？]/.test(text) && (saysMedicine(text) || namesOne(text)))) await doseRules();
  // The one place: while any part of it may be about danger, no reading that the phone made alone is carried out. Beside a question about a dose the page opens at once, and an answer about the dose never stands in its place.
  const weighs = heavy(text, h.me.medicines?.map((m) => m.name)), rules = weighs && !h.me.noting ? await doseRules() : undefined; if (rules && (rules.asksOfDose(text, h.me.medicines ?? []) || (rules.asksTook(text) && / i take /i.test(` ${text} `)))) return care(keep, h, v);
  // "Thyronorm is finished in the box, order more": a task, and it rings on. Before every rule that stops one, and whoever would read it.
  const boxes = weighs || h.me.noting ? undefined : await emptyBoxes(h.me), box = boxes?.emptyBox(text, h.me.medicines ?? []); if (boxes && box?.whole) { const day = boxes.saysKal(text) ? addDays(h.me.today, 1) : (await daysSaid()).oneDay(text, h.me.today)?.day; return commit([{ do: 'task', what: boxes.orderMore(box.of, v), when: day && day >= h.me.today ? { day } : {} }], h, v, keep, []); }
  // "Start it again": the days that were left out ring again, or it is said that nothing was changed.
  if (!weighs && !h.me.noting && !h.me.noMedicines && h.me.medicines?.some((m) => m.at) && /again|resume|restart|continue|unpause|after all|shuru|chalu|शुरू|चालू/i.test(text)) {
    const again = await (await stops().catch(() => undefined))?.startAgain(text, h, v); if (again) return { ...nothing(keep), ...again };
  }
  const no = h.me.noting && !asks(text) ? undefined : await declined(weighs ? text : undated(text, h.me), h, v, keep); if (no) return onRecord(no, text, h, quiet);
  // "Put my wife in the app", "Can my wife use this with me?": the honest answer, on the phone (#176).
  if (!weighs && !h.me.noting && maybeTogether(text) && (await import('./together.ts').catch(() => undefined))?.wantsSomebodyIn(text, namesOf(h.me))) return { ...nothing(keep), state: 'done', line: say('cannotShare', {}, v) };
  // "Does Julio see what I write here?", "How do you know that?", "Who has not paid me?": answered on the phone, whoever else may read (#182).
  if (!weighs && !h.me.noting && maybeOfMe(text)) {
    const m = await import('./asked-of-me.ts').catch(() => undefined), is = m?.asksOfMe(text); if (is === 'unpaid') return carryOut({ acts: [act('ask_records', { what: 'owes me' })], unsure: 'none' }, text, h, new Mask(h.me), v, keep, []);
    if (is) return { ...nothing(keep), state: 'done', line: is === 'how' ? m!.sayOfMe('fromYou', v) : [m!.sayOfMe('onlyYou', v), ...(h.shelves?.all.length ? [m!.sayOfMe('andGroups', v)] : [])].join(' '), opens: is === 'how' ? 'known' : 'leaves' };
  }
  // "Remind me an hour before": how long before is the person's own word, whoever reads the rest of it (143).
  if (!weighs && !h.me.noting && !h.me.whole && BEFOREHAND.test(text)) { const led = await (await import('./hour-before.ts')).leading(text, h, v, keep); if (led) return led; }
  const asked = weighs ? undefined : h.me.asked, here = weighs ? null : await heardTaken(text, h.me) ?? asksTaken(text, h.me) ?? readHere(text, { open: h.me.open.map((o) => o.name), name: h.me.name, address: h.me.address, today: h.me.today, medicines: h.me.medicines, names: namesOf(h.me), ...await lastDayFor(text) });
  // "Add milk to our list": for somebody who shares something, and read by the phone alone.
  if (h.shelves?.all.length && !weighs && !h.me.noting && isRequest(text)) { const a = await (await import('./shelf-said.ts')).shelfTurn(text, h, v, nothing(keep)); if (a) return a; }
  // "What was going on in early November?": worked out from the records here, and nobody else is asked (#187).
  if (h.differs && !weighs && !h.me.noting && text.length < 100 && WEEK_ASKED.test(text)) { const x = await (await import('./week-asked.ts').catch(() => undefined))?.weekAsked(text, h); if (x) return { ...nothing(keep), state: 'done', ...x }; }
  // "What do I have today?" The device knows, and nobody else is asked (#153). A name that is not on record goes its usual way.
  let missed: Pick<Answer, 'line' | 'show'> | undefined;
  if (!weighs && h.days && !(here?.tier === 'command' && (here.opens || here.acts.length)) && !(h.me.noting && !asks(text)) && OWN_DAYS.test(text)) {
    const m = await import('./asked-days.ts'), q = m.askedDays(text, h.me.today, h.me.now), l = q && await h.days(q), told = l && m.daysLine(q, l, h, v); if (told) return { ...nothing(keep), state: 'done', ...told };
    if (l) missed = m.notOnRecord(q, l, h, v);
  }
  if (h.appIs && !weighs && !h.me.noting && !asked && APPS.test(text)) { const m = await import('./app-said.ts').catch(() => undefined), x = m?.appSaid(text, h); if (x) return { ...nothing(keep), state: 'done', change: await h.appIs({ ids: x.ids, as: x.as }), line: m!.appLine(x) }; }
  if (!weighs && !h.me.noting && here?.tier !== 'command' && SPENT.test(text) && !nearOne(text, h.me)) { const x = await (await plainAsks())?.spentAsk(text, h, quiet); if (x) return { ...nothing(keep), state: 'done', ...x }; }
  // "2 coffees", and "How many coffees this week?": what is counted for them stands here, so nobody else is asked (#178). A question that is open is answered first.
  if (h.me.counts?.length && !weighs && !h.me.noting && !asked && !nearOne(text, h.me) && text.length < 100) { const m = await countSaid(), d = m?.mention(text, h.me.counts, h.me.today), n = d ? undefined : await m?.howMany(text, h, quiet); if (d) return m!.counted(d, h, v, keep); if (n) return { ...nothing(keep), state: 'done', ...n }; }
  // "Focus on the deck till 11:30", "Stopped at 6" (#191, #144).
  if (h.focus && !weighs && !h.me.noting && !asked && text.length < 120 && (h.me.focus ? CLOCKED : FOCUSED).test(text) && !sealed(text).length) { const a = await (await import('./focus-said.ts').catch(() => undefined))?.focusTurn(text, h, nothing(keep)); if (a) return a; }
  // "The trip fund has 10,000": the phone knows the fund, so nobody else is asked.
  if (h.me.funds?.length && !weighs && !h.me.noting && !asked && /\d/.test(text) && text.length < 100 && !nearOne(text, h.me)) { const a = (await import('./fund-said.ts').catch(() => undefined))?.fundSaid(text, h.me.funds, h.me.currency); if (a) return carryOut({ acts: [a], unsure: 'none' }, text, h, new Mask(h.me), v, keep, []); }
  // "Last night I was up four times, no blood": where the whole sentence is about such nights, nobody else is asked.
  const nights = weighs || asked || nearOne(text, h.me) ? undefined : await nightsTold(text, h);
  if (nights?.x.told.length && !nights.x.other.length && !nights.x.unsure.length && !nights.x.more) return nights.m.filed(nights.x, h, v, keep, []);
  // "Count the nights I am up, and any blood". Blood is a tender word and may be counted all the same: nothing is said of what it means.
  if (!here && !weighs && !h.me.noting && !h.me.rest && !asked && COUNTS.test(text) && !wants(text, h.me) && !advice(text) && !nearOne(text, h.me)) { const a = await (await countSaid())?.setUp(text, h, v, keep, []); if (a) return a; }
  if (!weighs && !h.me.noting && !asks(text) && asked?.need === 'wish') { const a = await (await onWish())?.wishAnswered(text, asked, here, h, v, keep); if (a) return a; }
  // How they have been, and the values of a lab: no model reads either (felt.ts, and the engine's lab-said.ts). A question about what a value means has its own answer further down.
  const body = h.body && !weighs && !h.me.noting && !wants(text, h.me) ? await h.body(text) : undefined; if (body) return { ...nothing(keep), ...body };
  // "I want to track my health" begins something, the same with a model and without one. It is no entry, and nobody is shown a list of examples for it.
  // "Help me" alone weighs, and "Help me organise my life" does not: without those two words, is there anything heavy left in any part of it?
  if (!(weighs && heavy(text.replace(/\bhelp me\b/gi, 'please'), h.me.medicines?.map((m) => m.name))) && !h.me.noting && here?.tier !== 'command') { const w = await beginsWith(text, here ?? undefined, v, keep); if (w) return heardFirst(text, h, v, keep, w); }
  if (!weighs && !h.me.noting && h.me.medicines?.length) {
    const doses = await doseRules(); if (doses?.unsaid(text, h.me)) return { ...nothing(keep), ...await takenBack(h, v) };
    const hers = doses?.ofTheirs(text, h.me), read = hers && asksTaken(hers, h.me); if (hers && read) return carryOut(read, hers, h, new Mask(h.me), v, keep, []);
    const both = await toldAndAsked(text, h, v, keep); if (both) return both;
  }
  // The words of a button, typed: it does what a tap on it does.
  // Used, it is gone, and so is the question, as after a tap. An answer that reads the first sentence again would find itself there and never end.
  if (h.me.tap && !weighs) return { ...await settle(h.me.tap.option, h.me.tap.said, { ...h, me: { ...h.me, tap: undefined, asked: undefined } }, h.me.askedChange), keep, answers: true };
  // "What shall I remind you of then?" "Water the plants." The two are read as one sentence.
  if (asked?.need === 'what' && asked.when && /^(?:never ?mind|nothing|no(?:pe)?|nah|nahi+n?|kuch nahi|rehne do|leave it|forget it|cancel|em(?:i)? ledu|vaddu)[.! ]*$/iu.test(text)) return { ...nothing(keep), line: say('kept', {}, quiet) };
  if (asked?.need === 'what' && asked.when && here?.tier !== 'command' && !/[?？]/.test(text) && text.split(/\s+/).length <= 8) {
    const near = await nearRules(); if (!near) return { ...await turn(`${text.replace(/[.!]+$/, '')} ${asked.said}`.slice(0, LONGEST), { ...h, me: { ...h.me, asked: undefined } }), keep };
    if (near.isNamed(text, here, h.me)) return near.joined(text, asked, h, v, keep);
  }
  if (asked?.need === 'what' && !asked.when && here?.tier !== 'command' && !/[?？]/.test(text) && text.split(/\s+/).length <= 5) {
    if (/^(?:never ?mind|nothing|no(?:pe|thing)?|nah|nahi|kuch nahi|rehne do|chhodo|leave it|forget it|cancel)[.!]*$/i.test(text)) return { ...nothing(keep), line: say('kept', {}, quiet) };
    // "Of what?" "Pantop." The two are read as one question, so a medicine meets its limit and mangoes go on. In small letters: "Pantop" would be hidden as a name.
    return { ...await turn(`${asked.said.replace(/[?？\s]+$/u, '')}, ${text.replace(/[.!]+$/, '').toLowerCase()}?`.slice(0, LONGEST), { ...h, me: { ...h.me, asked: undefined, from: { ...h.me.from, said: h.me.from?.asked } } }), keep };
  }
  // "Is that right?" "Haan." Whoever speaks has no button to press. The answer names what it was about, so that nobody says yes to another question than they think.
  const yn = h.me.asks; if (yn && (yn.old ? SURELY : YES).test(text)) return { ...await settle(yn.yes, yn.said, h, h.me.askedChange), keep, answers: true };
  if (yn?.no && NOPE.test(text)) { const of = yn.yes.key === 'right' ? yn.yes.deeds?.[0]?.dose : undefined; return { ...await settle(yn.no, yn.said, h, h.me.askedChange), keep, answers: true, ...(of ? { line: say('notRinging', { thing: cap(of) }, plainVoice(voiceFor(h.me.address, yn.said))) } : {}) }; }
  // "No, that is mine", right after a medicine was set up: the phone reads that by itself, and one question follows (#147).
  if (!weighs && h.me.last?.fresh && !asked && text.length < 60 && !h.me.noting) { const m = h.me.medicines?.find((x) => x.id === h.me.last!.id), q = m && (await whoseNow())?.goesOver(m, text, undefined, h, v, await stands()); if (q) return { ...nothing(keep), state: 'asking', question: q }; }
  // "Cancel that" and "no, 5 minutes", right after something was made to ring. And a time counted from now, which the phone works out by itself. Neither while any part of it may be about danger.
  if (!weighs && h.me.reminds?.length && !asked && !h.me.noting && !/[?？]/.test(text) && text.split(/\s+/).length <= 10) { const a = await (await nearRules())?.changedMind(text, h.me.reminds, h, v, keep); if (a) return a; }
  if (!weighs && h.me.where && saysPlace(text, h.me.where.all.map((x) => x.name)) && !h.me.noting && here?.tier !== 'command' && isRequest(text)) { const a = await (await import('./by-place-turn.ts')).whenThere(text, h, v, keep, { commit, turn, ask }); if (a) return a; }
  if (!weighs && saysLength(text) && !h.me.near && !h.me.noting && here?.tier !== 'command' && isRequest(text)) { const a = await (await nearRules())?.fromNowOn(text, asked, h, v, keep); if (a && 'state' in a) return onRecord(warned(asked?.need === 'time' && asked.wished ? await thenMore(asked.wished, a, v, h.me.today) : a, text, h), text, h, quiet); if (a) h = a; }
  // "Which day?" "Friday 5 pm." "Christmas." "In 3 days." The rules for it are fetched. Where they do not come, as in a first minute without a connection, whatever else was said goes its usual way.
  // An hour that is over cannot be meant, so the day is asked once more. "When shall I remind you?" "Tomorrow at 6 pm": the day counts as well as the hour.
  if ((asked?.need === 'day' || (asked?.need === 'time' && !asked.deed.dose && !asked.deed.repeat)) && !h.me.noting && text.split(/\s+/).length <= 8) { const when = await (await import('./day-typed.ts').catch(() => undefined))?.dayTyped(text, asked.deed, h), day = asked.need === 'day'; if (when === 'over') { if (day) { const q = ask(asked, v, nothing(keep)); return { answers: true, ...q, question: { ...q.question!, options: daysFor(asked.deed, h, v) } }; } }
    else if (when?.at && asked.need === 'time') { const a: Answer = { answers: true, ...await filed([{ ...asked.deed, when }], asked, h, plainVoice(v), keep, asked.filed ? h.me.askedChange : undefined) }; return asked.wished ? thenMore(asked.wished, a, v, h.me.today) : a; }
    else if (when && day) return { answers: true, ...await commit([chosen({ ...asked.deed, when })], h, v, keep, []) }; }
  const its = asked?.need === 'day' && asked.deed.repeat === 'weekly' && !asked.deed.dose && !h.me.noting ? (await oftenRules())?.daysTold(text, h.me.today, (await daysSaid()).rhythmIn) : undefined; if (its && asked?.need === 'day') return { answers: true, ...await commit([counted({ ...asked.deed, days: { on: its } }, since(asked.deed, h))], h, v, keep, []) };
  if (asked?.need === 'time') { const a = await atWhatTime(text, asked, h, v, keep); if (a) return asked.wished ? thenMore(asked.wished, a, v, h.me.today) : a; }
  const more = asked && asked.need !== 'what' && asked.need !== 'time' && asked.need !== 'many' && asked.need !== 'wish' && isRequest(text) && fillIn(asked.need === 'day' && /^[^,;?]*\d[^,;?]*$/.test(text) && text.length < 30 ? (await daysSaid()).dateAlone(text.replace(/[.!]+$/, ''), h.me.today) ?? text : text, asked, h); if (more) { const { among, ...money } = (more.money ?? {}) as Parsed, deed = among ? { ...more, money } : more; return { ...among ? { ...nothing(keep), state: 'asking' as const, question: whichMoney(deed, among, h, v) } : await commit([chosen(deed)], h, v, keep, []), answers: true }; }
  if (here?.tier === 'command' && !wants(text, h.me)) {
    if (here.address !== undefined) return { ...await commit([{ do: 'address', what: here.address, when: {} }], h, { ...v, address: here.address }, keep, []), address: here.address };
    // A page is the answer. Nothing is looked up for it, and nothing about it is asked of a model.
    if (here.opens && here.opens !== 'could') return { ...nothing(keep), state: 'done', line: say('hereItIs', {}, quiet), opens: here.opens };
    return { ...await carryOut(here, text, h, new Mask(h.me), v, keep, []), ...(here.opens ? { opens: here.opens } : {}) };
  }
  // Written on Notes. The page promises that nobody reads it before it is asked about, so it is filed here, whole, whatever it seems to say. A heavy word still brings the page with the numbers.
  if (h.me.noting && !asks(text)) { const a = await commit([{ do: 'note', what: text, when: {} }], h, quiet, keep, []); return weighs ? { ...care(keep, h, v), deeds: a.deeds, change: a.change } : { ...a, line: say('noteKept', {}, quiet) }; }
  // "I work Monday to Friday, 10 to 6": when somebody works is theirs to say, and the phone reads it alone (#148).
  if (h.worksAt && !weighs && SAYS_WORK.test(text) && !saysMedicine(text) && !sealed(text).length) { const m = await import('./work-hours.ts'), w = m.workHours(text); if (w?.on) return { ...nothing(keep), state: 'done', change: await h.worksAt({ ...w, on: w.on }), line: m.hoursLine({ ...w, on: w.on }, h.f.clock, v) }; if (w) { const q = m.whichDays(v); return { ...nothing(keep), state: 'asking', question: { text: q.text, options: [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]].map((on, i) => ({ key: `d${i + 1}`, label: q.labels[i], works: { ...w, on } })) } }; } }
  if (h.limitsAt && !weighs && SAYS_MOST.test(text) && !saysMedicine(text) && !sealed(text).length) {
    const most = (await import('./work-hours.ts')).workLimit(text, h.me.looks), done = most && await h.limitsAt(most), len = (n: number) => (v.lang === 'hi' ? `${n / 60} ghante` : n === 60 ? 'one hour' : `${n / 60} hours`);
    if (done && 'change' in done) return { ...nothing(keep), state: 'done', ...(done.change ? { change: done.change } : {}), line: say(most.day !== undefined ? 'mostDay' : 'mostExtra', { n: len(most.day ?? most.extra!) }, v) };
    if (done && 'no' in done) return { ...nothing(keep), state: 'done', line: say('mostNo', {}, quiet) };
    if (done) return { ...nothing(keep), state: 'asking', question: { text: say('mostUsual', { usual: len(done.usual), n: len(most.day!) }, quiet), options: [...(done.works ? [{ key: 'shorter', label: say('mostShorter', { n: len(most.day!) }, v), works: done.works, most: most.day! }] : []), { key: 'leave', label: say('mostLeave', { usual: len(done.usual) }, v), stands: true as const }] } };
  }
  if (!isRequest(text)) return weighs ? care(keep, h, v) : commit([{ do: 'words', what: text.slice(0, 200), when: {} }], h, quiet, keep, []);   // a page of a journal, not a request

  const mask = new Mask(h.me), sent: Answer['sent'] = [];
  // Nothing was named, and no sentence before this one can have named it: no model is needed to ask.
  if (!weighs && !h.me.last && !advice(text) && await ofNothing(mask.hide(text))) return ask({ need: 'what', said: text }, v, nothing(keep));
  const got = await understand(text, h, mask, sent);
  const near = h.me.near ? await nearRules() : undefined;
  if ('reading' in got) { const w = heardCare(got) ? undefined : await beginsWith(text, got.reading, v, keep, true); if (w) return { ...w, sent }; const m = MISREAD.test(text) && !heardCare(got) ? (await import('./misread.ts').catch(() => undefined))?.misread(got.reading, text, h.me.currency, h.me.today) : undefined, r0 = m?.reading ?? got.reading, n = nights && !heardCare(got) ? await nights.m.onto(r0, nights.x, h) : undefined; if (n && !n.reading.acts.length) return { ...nothing(keep), state: 'done', sent, line: n.aside(quiet) }; const r = n?.reading ?? r0, a0 = await carryOut(near ? near.ringing(r, h.me) : r, text, h, mask, v, keep, sent), told = [m?.aside && a0.change ? m.aside(quiet) : '', n?.aside(quiet)].filter(Boolean), a = told.length && !a0.question ? { ...a0, line: [a0.line, ...told].filter(Boolean).join(' ') } : a0; return near ? near.certain(a, h.me) : a; }
  // No model to ask, and nothing by that name has a day here. That is said, and a question is no note.
  if (missed && ['alone', 'no', 'offline', 'unasked'].includes(got.why)) return { ...nothing(keep), sent, state: 'done', ...missed };
  // Nobody else will read it. The night is counted all the same, and what was not understood is said.
  // A medicine has its own road, and what the phone has read already stays read: then the answer says that the night was not counted.
  const alone = nights?.x.told.length && ['alone', 'no', 'unasked'].includes(got.why) ? nights : undefined; if (alone && !here && !saysMedicine(text) && !namesOne(text)) return alone.m.filed(alone.x, h, v, keep, sent);
  const a = onRecord(warned(await unread(text, weighs, here, got, h, mask, v, keep, sent), text, h), text, h, quiet); return alone && !a.care && !a.question && a.state !== 'stopped' ? { ...a, line: [a.line, alone.m.notCounted(alone.x)].filter(Boolean).join(' ') } : a;
}
/** Nobody read it, because there is no model, or it was late, or the day's share is used. What somebody named in it must not have stands on record all the same, and is shown word for word. Nothing is judged and nothing is weighed. */
function onRecord(a: Answer, said: string, h: Hands, quiet: Voice): Answer {
  if (a.care || a.state === 'stopped') return a; const n = h.never?.({ do: 'choice', what: said, when: {}, said }, 'unread'), warn = n?.warn.filter((w) => !a.line?.includes(w) && !a.question?.text.includes(w)) ?? [], looks = !!n?.likely && !n.warn.length; if (!n || (!warn.length && !looks)) return a;
  const line = neverLine(looks ? { ...n, lifted: [] } : { ...n, warn, lifted: [], look: undefined, others: undefined }, { ...quiet, reads: undefined, other: quiet.other } as Voice);
  // What is to be looked through stands below, so the line that leads there comes last.
  if (looks) return a.question ? a : { ...a, line: [a.line, line].filter(Boolean).join(' '), show: n.ids ?? [] };
  return a.question ? { ...a, question: { ...a.question, text: `${line} ${a.question.text}` } } : { ...a, line: [line, a.line].filter(Boolean).join(' ') };
}
async function unread(text: string, weighs: boolean, here: ReturnType<typeof readHere>, got: Exclude<Awaited<ReturnType<typeof understand>>, { reading: Reading }>, h: Hands, mask: Mask, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer> {
  const quiet = plainVoice(v);
  // Nobody has read it, so nobody can say that a heavy word meant nothing. The page is shown, and the sentence is read when there is a connection.
  if (weighs) return { ...care(keep, h, v), sent, ...(got.why === 'leak' || got.why === 'doubt' || got.why === 'refused' ? {} : { again: true as const }) };
  // The model declined. That is no fault, and nobody should try it again: the line of its kind, or the plain one.
  const is = got.why === 'refused' ? leaning(text, h.me.people) : undefined; if (got.why === 'refused' && (is || !here)) return { ...nothing(keep), line: say(is ? SAYS[is] : 'notMine', {}, quiet), sent };
  if (got.why === 'leak') return { ...nothing(keep), line: say('notSentSafe', {}, quiet), sent };
  if (got.why === 'doubt') return { ...nothing(keep), sent, ...taskOrMoney(text, h, v) };

  // No model. Limits still hold, the shapes a phone can read are filed "as heard", and the rest waits.
  const later = got.why === 'refused' ? {} : { again: true as const };
  if (!advice(text) && await ofNothing(mask.hide(text))) return { ...ask({ need: 'what', said: text }, v, nothing(keep)), sent };
  if (!here && !reminds(text)) { const w = await beginsWith(text, undefined, v, keep, true); if (w) return { ...w, sent }; }
  // Nothing may go to a model. What the phone can read alone is then the reading, and not a first guess at it: nobody will check it later.
  const mute = got.why === 'unasked' || got.why === 'no' || got.why === 'alone';
  // A medicine has one road, whoever would have read the sentence and however it begins.
  if (!wants(text, h.me)) { const a = here && (here.took || await several(here, text, h.me)) ? undefined : await medicineAlone(text, h); if (a) return { ...a, sent }; }
  // "I have taken the BP tablet", and no medicine is on record at all: that is said, and a reminder is offered (#141).
  if (mute && !here && !h.me.medicines?.length && !h.me.noMedicines && !h.me.noting && (saysMedicine(text) || namesOne(text))) { const x = await import('./none-yet.ts').then((m) => m.noneYet(text, v, h, (q, said) => answerIt([{ do: 'ask_records', what: q, when: {}, said }], said, h, mask, v, nothing(keep), true))).catch(() => undefined); if (x) return { ...nothing(keep), state: 'kept', sent, line: x }; }
  // Beside something that was declined nothing is moved or called off: the answer speaks of the no, and would not say it.
  if (mute && !h.me.rest && (!here || (!here.took && /^(?:(?:please|pls|ok|okay) )*(?:don['’]?t|do not|never) /i.test(text))) && PLAIN.test(text) && !wants(text, h.me) && !advice(text) && !tender(text) && !nearOne(text, h.me)) {
    const a = await (await plainAsks())?.plainAsk(text, h, v, keep, sent); if (a) return a;
  }
  if (mute && !here && !h.me.rest && !h.me.noting && FIRST.test(text) && !heavyWords(text) && !tender(text) && !wants(text, h.me) && !advice(text) && !nearOne(text, h.me)) { const a = await (await import('./first-said.ts').catch(() => undefined))?.firstSaid(text, h, mask, v, keep, sent); if (a) return a; }
  // "Don't remind me to call Kiran": the reminder goes, and no new one is made of these words, whatever hour stands in them.
  const none = mute && !here?.took && !wants(text, h.me) && wantsNone(text); if (none) return unreminded(text, h, v, keep, sent, got.why);
  // On the page of a look, where it was asked what else is promised: plain words need no model either (#148).
  if (h.me.looks && !here?.took && !wants(text, h.me) && !advice(text) && !tender(text) && !saysMedicine(text) && !heavyWords(text) && !(await import('./work-said.ts')).TAKES_ON.test(text)) {
    const d = await daysSaid(), m = await import('./work-said.ts'), { hoursIn } = await import('./work-hours.ts'), xs = m.readTold(text, (y) => d.dateAlone(y, h.me.today) ?? d.oneDay(y, h.me.today)?.day, hoursIn), endOf = (c: string, n: number) => { const t = +c.slice(0, 2) * 60 + +c.slice(3) + n; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
    const deeds = xs?.map((x): Deed => (x.at ? { do: 'event', what: x.name, when: { day: x.at.day, at: x.at.clock as never, untilAt: endOf(x.at.clock, x.at.minutes) as never } } : { do: 'task', what: x.name, when: { untilDay: x.due! }, ...(x.minutes ? { work: { text: h.f.minutes(x.minutes), n: x.minutes, unit: 'min' } } : {}) }));
    if (deeds?.length && !against(deeds, text, h).length) return commit(deeds, h, v, keep, sent);
  }
  // Work with a last day, in plain words: the days are worked out on the phone, so no model is needed for it (#143).
  if (h.ahead && !here?.took && (WORKS.test(text) || / off\b/i.test(text)) && !wants(text, h.me) && !advice(text) && !tender(text) && !saysMedicine(text) && !heavyWords(text)) { const d = await daysSaid(), x = (await import('./work-said.ts')).readAlone(text, (y) => d.dateAlone(y, h.me.today) ?? d.oneDay(y, h.me.today)?.day); if (x && !against([{ do: 'task', what: x.name, when: {} }], text, h).length) {
      if (x.off || (await import('./work-said.ts')).TAKES_ON.test(text) || /^(?:should|shall|can|could) /i.test(text.trim())) { if (await h.ahead([x], ...(/[?]\s*$|^(?:should|shall|can|could) /i.test(text.trim()) ? [true as const] : []))) return { ...nothing(keep), sent, state: 'done', opens: 'ahead' }; }
      else if (x.minutes && x.due) { const a = await commit([{ do: 'task', what: x.name, when: { untilDay: x.due }, work: { text: h.f.minutes(x.minutes), n: x.minutes, unit: 'min' } }], h, v, keep, sent); return a.change && !a.question ? { ...a, fits: true } : a; }
    } }
  // Money and a dose in one breath, read by the phone alone: the dose would go into the name of the payment (for-plan.ts).
  if (here && !here.took && here.acts.length && here.acts.every(ofMoney) && (await planRules()).doseBeside(here, text, h.me)) here = null;
  const alone = wants(text, h.me) ? undefined : here?.took ? here : await withWhen(here, text, h), near = h.me.near ? await nearRules() : undefined, filing = near ? near.ringing(alone ?? null, h.me) : alone;
  // "I have taken the BP tablet" goes this way whatever is missing: every word of it was understood, so nothing is left to check later, and the answer names the dose.
  if (filing && (mute || here?.took)) { const a = await carryOut(filing, text, h, mask, v, keep, sent); return near ? near.certain(a, h.me) : a; }
  if (!here && mute && onlyWhen(text)) return ask({ need: 'what', said: text, when: true }, v, { ...nothing(keep), sent });
  // "I did not understand it" is no answer to somebody who asked to be reminded.
  if (!here && got.why !== 'unasked' && mute && (reminds(text) || h.me.reminded !== undefined) && !wants(text, h.me) && !advice(text)) { if (h.me.reminded !== undefined) throw new Untold(); return { ...await asTask(text, h), sent }; }
  // Kept and not read, and one number in it could well be money: one question, and no example that looks like an answer.
  const sum = !here && mute && !wants(text, h.me) && !advice(text) && !saysMedicine(text) && !namesOne(text) && !namedIn(text, h.me.medicines ?? []).length ? maybeSpent(text, h.me.currency) : undefined;
  // Money for a plan hangs on it (for-plan.ts). A question for its sum needs no reader either.
  if (!here && (h.me.plans?.length || h.me.last?.in) && !wants(text, h.me) && !advice(text)) { const { askedSum, planIn, sumFor, sumPutRight } = await planRules(), x = askedSum(text, h.me) ?? sumPutRight(text, h.me); if (x) return { ...await carryOut(x, text, h, mask, v, keep, sent), sent }; const plan = planIn(text, h.me), paid = plan.one || plan.among ? sumFor(text, h.me) : undefined; if (paid) return { ...await carryOut(paid, text, h, mask, v, keep, sent), sent }; }
  if (mute && !here && !h.me.noting && SPENT.test(text) && !nearOne(text, h.me)) { const x = await (await plainAsks())?.spentAsk(text, h, quiet, true); if (x) return { ...nothing(keep), state: 'done', ...x, sent }; }
  if (sum) return { ...nothing(keep), ...(await import('./was-spent.ts')).wasSpent(sum, got.why!, h, v, saysPaidDay(text) ? (await import('./paid-day.ts')).paidDay(text, h.me) : undefined), sent };
  if (wants(text, h.me)) return { ...await carryOut(limited({ acts: here?.acts ?? [], unsure: 'none' }, text, h.me), text, h, mask, v, keep, sent, true), ...later };
  if (filing) return { ...await carryOut(filing, text, h, mask, v, keep, sent, true), provisional: true, ...later };
  const weighing = await bare(text, h, mask, v, keep, sent); if (weighing) return { ...weighing, ...later };
  const ringing = h.me.reminds?.length && !h.me.asked && (await nearRules())?.changes(text) ? h.me.reminds.filter((r) => r.rings && r.at > h.me.now) : []; if (ringing.length) return { ...nothing(keep), line: say('ringsStill', { thing: ringing.map((r) => cap(r.name)).join(', '), time: h.f.clock(ringing[0].at) }, quiet), sent, ...later };
  return { ...nothing(keep), line: without(got.why, h, v), sent, ...((h.me.medicines?.length || saysMedicine(text) || namesOne(text)) && (await doseRules())?.asksOfDose(text, h.me.medicines ?? []) ? { asksDose: true as const } : {}), ...later, ...(heavyWords(text) ? { near: true as const, ...nearSays(text, v) } : {}) };
}
/** The one question with two answers. It is the line of the answer as well, so it is the heading of its page and is read aloud. */
export const allOfToday = (said: string, base: Answer, v: Voice): Answer => ({ ...base, state: 'asking', line: say('allOfToday', {}, plainVoice(v)), question: { text: say('allOfToday', {}, plainVoice(v)), pending: { need: 'many', said }, options: [{ key: 'today', label: say('onlyTodays', {}, v), todays: true }, { key: 'more', label: say('moreThanThat', {}, v), care: true }] } });
const MORE_OF = /^(?:(?:no|yes|haan?|nahi|si|sí|sim|oui|ja|nein|non|não)[, ]+)?(?:it was |i took |they were |maine )?(?:(?:a lot |much |far |bahut )?more(?: than (?:that|today'?s))?|too many|all of them|everything|the (?:whole|entire|full) (?:strip|bottle|box|pack|lot)|(?:usse |us se |isse )?(?:zyada|jyada|zyaada)(?: li| kha li)?|sab|saari|उससे ज़?्?यादा|ज़?्?यादा|m[aá]s(?: que eso)?|todas|todos|mais(?: do que isso)?|plus(?: que ça)?|tou(?:s|tes)|mehr(?: als das)?|alle|(?:di )?più(?: di così)?|tutt[ei])[.! ]*$/iu;
const OF_TODAY = /^(?:(?:no|yes|haan?|si|sí|sim|oui|ja)[, ]+)?(?:just |only |all (?:of )?|sirf |bas )*(?:today'?s|today|for today|the ones? (?:for|of) today|aaj (?:ki|wali|vali)(?: saari| hi)?|आज (?:की|वाली)|(?:s[oó]lo |todas )?(?:las )?de hoy|(?:s[oó] )?(?:os |as )?de hoje|(?:ceu?x |seulement )?d['’]aujourd['’]hui|(?:nur )?(?:die )?von heute|(?:solo )?(?:quelle )?di oggi)[.! ]*$/iu;
/** "Today's": every dose of it whose hour has come and that is not marked yet. One that is still to come is asked about, as always. Somebody else's, or one that no record knows, is kept as it was said. */
const todays = async (said: string, h: Hands, v: Voice): Promise<Answer> => (await import('./todays.ts').catch(() => undefined))?.todays(said, h, v) ?? { ...nothing(blank(said)), line: say('kept', {}, plainVoice(v)) };
/** They took the way to the page that stood beside "Kept". */
/** `now`: the tap said that the body needs help now. */
export const carePage = (said: string, h: Hands): Answer => care(blank(said), h, voiceFor(h.me.address, said));
/** After the tap. */
export const putIt = async (said: string, h: Hands) => (await import('./appointment.ts')).fileIt(said, h);
/** "Add the appointment: Fri 18, 17:00", for a page in English that stands already (appointment.ts). */
export async function putOn(said: string, h: Hands): Promise<string | undefined> {
  if (pageFor(said, voiceFor(h.me.address, said)) !== 'en') return undefined; const d = await (await import('./appointment.ts')).appointment(said, h); if (!d?.when.day) return undefined;
  const day = h.f.day(d.when.day, { from: h.me.today }); return `Add the appointment: ${d.when.at ? `${day}, ${h.f.clock(d.when.at)}` : day}`;
}

/** An answer from a table of ours waits for the model, where one may be asked. If that says care, it wins. If it says nothing, or anything else, the table is right. */
async function heardFirst(text: string, h: Hands, v: Voice, keep: string, ours: Answer): Promise<Answer> { const sent: Answer['sent'] = [], got = await understand(text, h, new Mask(h.me), sent); return heardCare(got) ? { ...care(keep, h, v), sent } : { ...ours, sent }; }
/** What a wish needs in a conversation is in a file of its own, fetched with the first sentence. If it does not come, every sentence is read as if there were no wishes. */
const onWish = () => import('./wish-turn.ts').then((m) => m.wishTurn({ commit, turn, care, nothing, understand, heardCare, both })).catch(() => undefined);
const beginsWith = async (text: string, r: Pick<Reading, 'acts'> | undefined, v: Voice, keep: string, loose = false): Promise<Answer | undefined> => (text.length > 200 || dangerIn(text) ? undefined : (await onWish())?.beginsWith(text, r, v, keep, loose));
const thenMore = async (p: Wished, a: Answer, v: Voice, today: Day): Promise<Answer> => (await onWish())?.thenMore(p, a, v, today) ?? a;
const HELP_ME = /^(?:(?:please|pls|plz|somebody|someone|anybody|vidura|hey|hi)[, ]+)*help me(?:[, ]+(?:please|pls|plz|vidura))*[.!\s]*$/i;
/** One name, with what stands behind the name of a medicine: "Korvanil forte", "Korvanil 10 mg", "Korvanil dose". */
const NAMED = /^\p{L}[\p{L}\p{M}-]*(?: (?:forte|plus|sr|xr|er|cr|od|ds|dose|dosis|\d+(?:[.]\d+)?|mg|mcg|ml))*$/iu;
const SURE = "(?:yes|yeah|yep|yup|ok(?:ay)?|right|correct|(?:that|it)(?:'?s| is) (?:right|correct|fine)|do (?:it|that)|haa?n?|ji|theek(?: hai)?|thik(?: hai)?|sahi(?: hai)?|हाँ|हां|जी|ठीक है|सही है|avunu|avnu|sare|అవును|సరే|aama?|sari|ஆம்|ஆமா|சரி|s[iíì]|claro|correcto|sim|certo|isso|oui|d'accord|ja|genau|stimmt|esatto|sir|madam|please)";
const YES = new RegExp(`^${SURE}(?:[,.! ]+${SURE})*[.! ]*$`, 'iu'), SURELY = { test: (x: string): boolean => YES.test(x) && !/^(?:ok(?:ay)?|right|sir|madam|please|sare|sari|ja|claro)[.! ]*$/iu.test(x) }, NOPE = /^(?:no|nope|nah|nahi+n?|नहीं|vaddu|kaadu|కాదు|వద్దు|illai|vendam|இல்லை|வேண்டாம்|n[aã]o|non|nein|no thanks?|no,? (?:that is|it is|that's|it's) (?:not right|wrong))[.! ]*$/iu;
/** One short question, by its mark or by how it opens. Anything else that is written on Notes is a note, also a page of a diary that ends in a question. */
const asks = (text: string) => text.length <= 200 && !/[.!?\n]\s*\S/.test(text) && (/\?$/.test(text) || /^(what|when|where|who|how (much|many|often|long)) (did|do) i\b/i.test(text));

/** Read again a sentence that was kept or filed without a model. The clock in `h.me` is the one from when it was said. */
/** Any word for "before", in the languages we answer in. Only then the rules for it are fetched. */
export const BEFOREHAND = /before|earlier|ahead|prior|advance|pehl|pahl|पहले|antes|avant|avance|vorher|davor|zuvor|fr[üu]her|vor|prima|anticip|antelaci|anteced/i;
/** Nobody here can read the rest of "remind me an hour before". A plain task made of it would ring at one of its hours on a day that nobody named. */
export class Untold extends Error {}
export const again = async (said: string, before: { change?: string; deeds: Deed[] }, h: Hands): Promise<Answer | null> => { const a = await import('./again.ts').then((m) => m.reread(said, before, h), () => null); return a && warned(a, said, h); };

/** The question named the medicine, and the person answered it: which one is not asked again. */
export const chosen = (d: Deed): Deed => (d.id || d.dose ? { ...d, picked: true } : d);
/** An option of a question was tapped. `before`: the change this sentence made already, which an option may take the place of. */
/** Is it nothing but a yes or a no? */
export const yesOrNo = (text: string): boolean => YES.test(text.trim()) || NOPE.test(text.trim());
export const settle = async (o: Option, said: string, h: Hands, before?: string): Promise<Answer> => {
  const x = h.me.noMedicines && !o.care && nearOne('', h.me, o) ? await notReady() : undefined; if (x?.touches(o, h.me)) return x.notReady(said, h, blank(said), WAY);
  return noDose(warned(await settled(o, said, h, before), said, h), said, h, true);
};
async function settled(o: Option, said: string, h: Hands, before?: string): Promise<Answer> {
  await readyFor(said);
  const v = voiceFor(h.me.address, said), keep = blank(said);
  if (o.todays) return todays(said, h, v);
  if (o.shares) return (await import('./shelf-said.ts')).shared(o.shares, h, v, nothing(keep));
  if (o.drops || o.pending?.need === 'wish') return (await onWish())?.tapped(o, v, keep) ?? { ...nothing(keep), ...(o.drops ? { state: 'done' as const } : {}), line: say(o.drops ? 'noted' : 'failed', {}, plainVoice(v)) };
  if (o.wished) { const { wished, ...rest } = o; return thenMore(wished, await settle(rest, said, h, before), v, h.me.today); }
  if (o.pending) return ask(o.pending, v, { ...nothing(keep), state: 'asking' });
  // "Shall it ring for you, and no longer for Amma?", and the yes comes after something else was set (#147). Has only the first day gone by, it is asked anew with the next one.
  if (o.key === 'whose' && o.deeds?.length) { const late = await (await whoseNow())?.late(o.deeds, h, v, await stands()); if (late !== true) return { ...nothing(keep), state: 'kept', line: say('notChanged', {}, { ...v, address: '' }), ...late }; }
  if (o.key === 'right' && o.deeds?.length) {
    // The question may have rung at the very hour of the first dose. A yes five minutes later keeps today's, and it is due. A yes on a later day begins then, and one after the last day files nothing and says so.
    const tz = h.me.now.slice(0, 10), over = (d: Deed) => (d.when.untilDay ?? (d.repeat ? '9' : d.when.day ?? '9')) < h.me.today; if (o.deeds.every(over)) return { ...nothing(keep), state: 'done', line: say('daysOver', { thing: cap(o.deeds[0].dose || o.deeds[0].what) }, plainVoice(v)) };
    o = { ...o, deeds: o.deeds.map((d) => (d.repeat && d.when.day && (d.when.day < tz || (d.when.day === tz && !!d.when.at && d.when.at > h.me.now.slice(11, 16))) && !d.days?.weeks && !d.days?.months && !(d.days?.every) ? { ...d, when: (({ day: _, ...w }) => w)(d.when) } : d)) };
  }
  // "In 10 minutes" counts from the tap. An hour that stands on the button is that hour, and when it is over they are asked once more.
  if ((o.soon || o.instead) && o.deeds?.length) { const now = (await nearRules())?.tapped(o, h, v) ?? o; if ('question' in now) return { ...nothing(keep), state: 'asking', question: now.question }; o = now; }
  // "As well", and the medicine was stopped meanwhile or has other days: the hour is asked about once more, as it stands now (#141).
  if (o.was !== undefined && o.deeds?.length) { const now = (await keptDays()).askedAnew(o, howRings, h, v); if (now) return 'question' in now ? { ...nothing(keep), state: 'asking', question: now.question } : commit([now.deed], h, v, keep, []); }
  if (o.key === 'daily') o = { ...o, deeds: o.deeds?.map((d) => (d.dose ? { ...d, everyDay: true as const } : d)) };
  if (o.unread) return { ...nothing(keep), line: without(o.unread, h, v), again: true };
  if (o.doseDay) return answerIt([{ do: 'ask_records', what: 'medicine', when: { day: o.doseDay }, said }], said, { ...h, me: { ...h.me, doseDay: o.doseDay } }, new Mask(h.me), v, nothing(keep), true);
  if (o.care) return care(keep, h, v);
  if (o.tablet) return turn(said, { ...h, me: { ...h.me, tablet: o.tablet } });
  if (o.focus && h.focus) return (await import('./focus-said.ts')).done(o.focus, h, nothing(keep));
  if (o.works && h.worksAt) { const m = await import('./work-hours.ts'); return { ...nothing(keep), state: 'done', change: await h.worksAt(o.works, o.most), line: m.hoursLine(o.works, h.f.clock, v) }; }
  if (o.gives) { const { id, choice, line } = o.gives, change = await h.givesWay(id), a = await answerIt([choice], said, h, new Mask(h.me), v, nothing(keep), false, line); return { ...a, ...(change ? { change } : {}) }; }
  if (o.undo) return { ...nothing(keep), ...await takenBack(h, v, o.undo) };
  if (o.stands) return { ...nothing(keep), state: 'done', line: say('noted', {}, plainVoice(v)) };
  // "Which one?" "BP tablet." Before its hour, or when it is marked already, that is the next question.
  if (o.deeds?.length === 1 && o.deeds[0].dose) { const got = (await doseTurns()).doseTurn(o.deeds[0], said, h, v); if ('question' in got) return { ...nothing(keep), state: 'asking', question: got.question }; o = { ...o, deeds: [got.deed] }; }
  // A button that says which thing says nothing of its days yet: they are decided as if it had been named.
  if (o.which && o.deeds?.length === 1 && (o.deeds[0].do === 'drop' || o.deeds[0].do === 'move') && o.deeds[0].id && !o.deeds[0].dose) {
    const d = { ...o.deeds[0] }, p: Pick<Plan, 'deeds' | 'also' | 'line' | 'lost' | 'question'> = { deeds: [] }, done = await whichDays(d, d.when, { id: d.id!, name: d.what }, h.stands?.(d.id!, (await rightOne()).spanOf(d.when, h.me.today)?.[1]), said, h, v, p, (text, options, pending) => { p.question ??= { text, options, ...(pending ? { pending } : {}) }; }, o.which);
    if (!done && d.do === 'move' && !Object.keys(d.when).length) return { ...nothing(keep), state: 'asking', question: await whichDay(d, said, h, v) }; if (p.question) return { ...nothing(keep), state: 'asking', question: p.question }; if (done && !p.deeds.length) return { ...nothing(keep), line: p.line ?? p.also?.map((x) => say('notThen', x, plainVoice(v))).join(' ') ?? say('kept', {}, plainVoice(v)) }; o = { ...o, deeds: p.deeds.length ? p.deeds : [d] };
  }
  // A button that says the hour and the days in full is the yes itself.
  if (o.time && o.deeds?.length) return filed(o.deeds, o.time, h, plainVoice(v), keep, undefined, /^[htd]\d*/.test(o.key));
  // "Did you take another?" "Yes": the same event, said with a tap.
  if (o.deeds?.some((d) => d.another)) { const a = await commit(o.deeds, h, v, keep, []), rules = await gate().catch(() => undefined); return rules ? { ...a, beside: true, line: `${a.line} ${rules.besideLine('twice', h, v)}` } : a; }
  return o.deeds?.length ? commit(o.deeds.map(chosen), h, v, keep, [], o.instead ? before : undefined, !!o.sure || o.key === 'end') : { ...nothing(keep), line: say('kept', {}, plainVoice(v)) };
}

/** "Undo" says what it took. Where something else may be meant, it names the last thing and asks. */
async function takenBack(h: Hands, v: Voice, yes?: string): Promise<Pick<Answer, 'line' | 'state' | 'question'>> {
  const b = await h.undo(yes), quiet = plainVoice(v);
  if (b.is === 'doubt') return { state: 'asking', question: { text: say('undoThis', { thing: b.what, day: b.day === h.me.today ? h.f.clock(b.clock) : `${h.f.day(b.day, { from: h.me.today })}, ${h.f.clock(b.clock)}` }, quiet), options: [{ key: 'undo', label: say('takeItBack', {}, v), undo: b.change }, { key: 'leave', label: say('leaveIt', {}, v), stands: true }] } };
  if (b.is === 'forgotten') return { state: 'done', line: say('undoForgotten', {}, quiet) };
  return { state: 'done', line: b.line ?? (b.is === 'nothing' ? say('nothingToUndo', {}, quiet) : b.what ? say('undoneThing', { thing: b.what }, quiet) : say('undone', {}, quiet)) };
}

/** What somebody who said no can still have with one tap: a task of their own words. The day and the hour in them are read here, and a medicine becomes what a medicine is.
 *  What cannot be read is said, because an hour that is lost in silence is a dose that nobody rings for. */
export async function asTask(said: string, h: Hands): Promise<Answer> {
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = blank(text); if (alarming(text, h.me)) return care(keep, h, v); await inTheirs(text, v, h.me);
  if (wantsNone(text)) return await medicineAlone(text, h) ?? unreminded(text, h, v, keep, [], 'no');
  const file = await import('./as-task.ts').catch(() => undefined); return file ? file.made(text, h, v, keep) : { ...nothing(keep), line: say('failed', {}, plainVoice(v)) };   // fetched when somebody taps "Make it a task"
}
/** They want no reminder. What was not understood to its end changes nothing, and the answer says what still rings. */
async function unreminded(text: string, h: Hands, v: Voice, keep: string, sent: Answer['sent'], why: Why): Promise<Answer> {
  const a = await (await import('./not-remind.ts').catch(() => undefined))?.noReminder(text, h, v, keep, sent), rings = h.me.reminds?.filter((r) => r.rings && r.at > h.me.now) ?? [];
  return a ?? { ...nothing(keep), sent, line: rings.length ? say('ringsStill', { thing: rings.map((r) => cap(r.name)).join(', '), time: h.f.clock(rings[0].at) }, plainVoice(v)) : without(why, h, v) };
}
/** `loosely`: for words that no pattern reads, and that they want on the list all the same.
 *  The reading of the phone alone, with the days and how often taken from the person's words (when-said.ts). What was not understood of them comes along, so that it is asked. */
const LATER_HINDI = /(?<!\p{L})(?:min\p{L}*|gh?ant[ae]|मिनट|मिनिट|घंटे|घंटा) (?:(?:ke|के) )?(?:baad|bad|mein|mei|me|में|बाद)(?!\p{L})/iu;
/** Two days are named, and each may have an hour of its own. */
const A_DAY = String.raw`(?<![\p{L}\p{M}])(?:today|tonight|tomorrow|aaj|kal|आज|कल|ఈరోజు|రేపు|(?:mon|tues|wednes|thurs|fri|satur|sun)day|the \d+(?:st|nd|rd|th))(?![\p{L}\p{M}])`, DAYS_TWICE = new RegExp(`${A_DAY}.*\\d.*${A_DAY}|\\d.*(?:,| and| aur) (?:tomorrow|kal) .*\\d|(?:last day|end) of (?:the|this) month|month[- ]end`, 'iu');
export async function withWhen(here0: Read | null, text0: string, h: Hands, loosely?: (s: string) => Act | null): Promise<Read | null> {
  let here = here0, text = text0;
  // "A week on Friday", "3/4", "after the festival": the day is read by itself, and the rest without it. What was read with it in the sentence took a piece of it for the whole (#130).
  if (saysPhrase(text) && here?.tier !== 'command' && !here?.doses && !(here && here.acts.length > 1) && !/[?？"“”]/.test(text)) {
    const x = await phraseOf(text, h); if (x?.found?.open && !reminds(text) && !CLOCK.test(text)) return here;   // "Fix my code before the demo" is a note as before, and no day is asked of it
    if (x?.found && !x.found.weekly) {
      const { rest, day, could, both } = x.found, reads = (s: string) => { const r = readHere(s, { today: h.me.today, open: [], medicines: h.me.medicines, names: namesOf(h.me) }); return r?.tier === 'pattern' && r.acts.length === 1 ? r : null; }, r = await withWhen(reads(rest), rest, h, loosely), a = r?.acts[0];
      if (here && here.acts.some((y) => !['task', 'event'].includes(y.do))) return here; if (!r || !a || r.acts.length > 1 || !['task', 'event'].includes(a.do) || a.repeat || a.until) return a?.repeat || a?.until ? here : null;
      return day && !a.day && !r.lost ? { ...r, acts: [{ ...a, day }] } : { ...r, acts: [{ ...a, day: '' }], lost: true, ...(day || could ? { could: [...(day ? [day] : could!), ...(a.day ? [resolveDay(a.day, h.me.today)?.day].filter((y): y is Day => !!y) : [])] } : {}), ...(both ? { both: true as const } : {}) };
    }
    if (x && x.said !== text) { text = x.said; here = readHere(text, { today: h.me.today, open: h.me.open.map((o) => o.name), medicines: h.me.medicines, names: namesOf(h.me), ...await lastDayFor(text) }) as Read | null ?? here; }
  }
  // An hour was read, and a word of when is still in the name: that is looked at once more, and asked if it stays unread.
  if (/^[ap]m$/i.test(here?.acts[0]?.what ?? '')) here = null;   // "the 15th at 8 pm" names a day and an hour, and nothing that is called "pm"
  const one = here?.acts[0], loose = !!one?.time && (one.do === 'task' || one.do === 'event') && (!!whenLeft(one) || FRAMED.test(text));
  // "Asha 10 minute mein aa rahi hai" tells something, and "yaad mat dilana" refuses. Neither is a day or an hour for anything. And a length that was heard but not for certain is offered: none of its figures is an hour of the day.
  if (!here && ((h.me.near && !h.me.near.now) || (saysLength(text) && LATER_HINDI.test(text) && !(h.me.near?.now && h.me.near.asked)))) return here;
  if ((!saysWhen(text) && !loose && !loosely && !DAYS_TWICE.test(text)) || here?.tier === 'command' || here?.doses || (here && here.acts.length > 1) || /[?？"“”]/.test(text)) return here; const { timed } = await import('./when-timed.ts'), me = h.me, last = await lastDayFor(text);
  const g = timed(text, { today: me.today, now: me.now, country: me.country, ...(DAYS_TWICE.test(text) ? { each: (await ifDays())?.eachDay } : {}) }, (s) => { const r = readHere(s, { today: me.today, open: [], medicines: me.medicines, names: namesOf(me), ...last }); return r?.tier === 'pattern' && r.acts.length === 1 ? r.acts[0] : loosely?.(s) ?? null; }); if (!g) return here;
  const plain = reminds(text) ? act('task', { what: cap(text.replace(/[.!]+$/, '').replace(/^(?:please )?remind me (?:to |about |of |that )?/i, '')) }) : undefined, a = g.act ?? plain; if (!a) return here; const { act: _, more: again = [], ...more } = g; return { acts: [a, ...again], unsure: 'none', tier: 'pattern', ...more };
}
/** "No dia 5 de agosto" and "am 14. Mai" name a day, and refuse nothing. For a medicine every such word still counts as a no (dose-alone.ts). */
const refuses = (said: string): boolean => saysNo(said.replace(/(?<!\p{L})no (?=(?:pr[oó]ximo )?dia(?!\p{L}))|(?<=\d\.? ?)mai(?!\p{L})/giu, ' '));
/** Is it the hour of one of these? */
const hasHour = (acts: Act[], at: string): boolean => acts.some((a) => a.time === at || hoursSaid(`${a.what} ${a.gloss}`).some((h) => h.includes(at)));
/** The hour that was said is the hour. A reader that writes the other half of the day, or leaves it out, does not overrule "2 pm" or "in the afternoon". Only where one hour was said, and surely.
 *  `beside`: where nobody can tell whose words are whose, the other things of the sentence. An hour that one of them has is not put into this one: the hour of the dinner is not the hour of the call. */
function asSaid(x: Act, said: string, beside: Act[] = []): Act {
  if (refuses(said)) return x; const all = hoursSaid(said), at = all.length === 1 && all[0].length === 1 ? all[0][0] : undefined; if (!at || x.until || x.time === at || (!x.time && hasHour(beside, at))) return x;
  return (!x.time && hourMarked(said)) || (CLOCK_AT.test(x.time) && x.time.slice(3) === at.slice(3) && Math.abs(+x.time.slice(0, 2) - +at.slice(0, 2)) === 12) ? { ...x, time: at } : x;
}
/** A day that was said and that the reader left out is put in from the sentence, as the hour is. Where the two differ, `other` is the one that was said, and it is asked. */
async function daySaidOf(x: Act, said: string, h: Hands): Promise<{ x: Act; other?: string }> { return !['task', 'event'].includes(x.do) || x.repeat || x.until || refuses(said) ? { x } : (await gate()).dayOfIt(x, said, h.me.today); }
/** A way to say a day that no single word says, and the sentence with "first thing" as the morning it is. */
async function phraseOf(said: string, h: Hands): Promise<{ said: string; found?: import('./day-phrases.ts').Phrase } | undefined> { if (!saysPhrase(said)) return undefined; const g = await import('./day-phrases.ts'), plain = g.firstThing(said), found = g.phraseIn(plain, { today: h.me.today, country: h.me.country }); return { said: plain, ...(found ? { found } : {}) }; }
/** For what a model made of it. One reading: that is the day, whatever the model wrote, because "a week on Friday" is no Friday. More than one: asked, with each on a button. A day that only the person knows is asked where the model wrote none, or today, which nobody said. */
const phraseSaid = async (x: Act, said: string, h: Hands) => (saysPhrase(said) ? (await import('./day-phrases.ts')).saidOf(x, said, h) : undefined);
/** "Move yoga on 6/1 to 8/1": the first says which one, so both are read by whoever looks for it (which-days.ts). */
const twoDates = (s: string): boolean => (s.match(/(?<![\d/])\d{1,2}\/\d{1,2}(?![\d/])/g) ?? []).length > 1;
/** The day of what a model gave an hour and no day: read by the phone, or asked. Nothing where the sentence says no day at all, or says today. */
async function dayLeftOut(x: Act, said: string, h: Hands): Promise<Pick<Read, 'lost' | 'could' | 'both'> & { day?: string } | undefined> {
  const rules = await daysSaid(); if (refuses(said) || rules.TOO.test(said) || /aujourd['’]hui|(?<!\p{L})(?:(?<!from )now|tonight|this (?:morning|afternoon|evening))(?!\p{L})/iu.test(said) || !['task', 'event'].includes(x.do) || rules.placesIn(said, h.me.today).places.some((p) => p.from === h.me.today && p.to === p.from)) return undefined;
  const here = readHere(said, { today: h.me.today, open: [], medicines: h.me.medicines, names: namesOf(h.me), ...await lastDayFor(said) }), g = await withWhen(here?.tier === 'pattern' && here.acts.length === 1 && here.acts[0].time ? here : null, said, h, (s) => { const e = ending(clocked(s), h.me.today); return e?.what ? act('task', { ...e }) : null; }); if (g?.lost) return { lost: true, ...(g.could ? { could: g.could } : {}), ...(g.both ? { both: true } : {}) };
  if (g?.acts[0]?.day) return { day: g.acts[0].day };
  return (await import('./left-behind.ts')).whenUnread(said, x.what, whenLeft) ? { lost: true } : undefined;
}
const CLOCK_AT = /^\d\d:\d\d$/;
/** "I have taken the BP tablet": read here only when every word of it is understood (said-taken.ts). Those rules are fetched with the others for somebody who has a tablet on record (`warm`). Without them no dose is marked, and it rings on. */
export async function heardTaken(said: string, me: Me): Promise<Read | undefined> {
  const text = owned(said, firstNames(me));
  if (!me.medicines?.length || text.length > 120 || !isRequest(text)) return undefined;
  // It names a medicine or has a word for one, or those rules read nothing in it anyway.
  const plainly = usual(text, me.medicines); if (!saysMedicine(plainly) && !namedIn(plainly.replace(/(?<!\p{L})(?:la|el|mi) (?=\p{L})/giu, ''), me.medicines).length) return undefined; const had = (await takenRules())?.saidTaken(text, me.medicines, me.now.slice(11, 16)); if (!had) return undefined;
  return { acts: had.map((x) => act('log', { what: x.what, day: 'today', ...(x.at ? { time: x.at as Act['time'] } : {}) })), unsure: 'none', tier: 'pattern', took: true, doses: had.map((x) => ({ said: x.said, hours: [] })) };
}
/** "Did I take it on the 22nd?" asks about a day, and not about 22 of them. */
const undated = (text: string, me: Me): string => (asksTaken(text, me) ? `${asked!.daysAsked(text, me.today).rest}?` : text);
/** "Did I take Thyronorm yesterday?", in the shapes that need no reader. */
const asksTaken = (text: string, me: Me): Read | undefined => { const a = asked?.askedTaken(text, me); return a && { acts: [a], unsure: 'none', tier: 'command' }; };
/** "I have taken the BP tablet, did I take the thyroid one?" (#69): one part tells, and one asks. Both are read here, or none is. */
async function toldAndAsked(text: string, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  if (!/[?？]/.test(text) || text.length > 200) return undefined; const rules = await doseRules(); if (!rules) return undefined;
  for (const m of text.matchAll(/[,;.!?？]+\s+|\s+(?:and|but|aur|lekin|y|e|et|und)\s+/giu)) {
    const cut = [text.slice(0, m.index), text.slice(m.index + m[0].length)].map((x) => x.trim().replace(/^(?:and|but|so) /i, '')); if (!cut[0] || !cut[1]) continue;
    for (const [told, asked] of [[cut[0], cut[1]], [cut[1], cut[0]]]) {
      if (/[?？]/.test(told)) continue; const had = await heardTaken(told.replace(/[.!,;]+$/, ''), h.me), q = had && asksTaken(`${asked.replace(/[?？.!]+$/, '')}?`, h.me); if (!had || !q || rules!.daysAsked(asked, h.me.today).odd) continue;
      const mask = new Mask(h.me), a = await carryOut(had, told, h, mask, v, keep, []), b = await answerIt([{ do: 'ask_records', what: q.acts[0].what, when: {}, said: asked }], asked, h, mask, v, nothing(keep), true); return { ...a, line: [a.line, b.line].filter(Boolean).join(' ') };
    }
  } return undefined;
}
/** "My tablet every morning at eight, and count my migraines": more than the medicine, each part read by itself. It goes the usual way only where nothing is left over in the part about the medicine. */
export async function several(r: Read, text: string, me: Me): Promise<boolean> {
  if (r.doses || r.acts.length < 2) return false; const parts = text.split(JOINED).filter((x) => x.trim()), meds = me.medicines ?? [], drug = (x: string) => saysMedicine(x) || namesOne(x) || namedIn(x, meds).length > 0;
  if (parts.length !== r.acts.length || !parts.some((x) => !drug(x))) return false; const { takenApart } = await gate(); return parts.filter(drug).every((x) => { const g = takenApart(x, me.today, meds, namesOf(me)); return g.refused === 'none' && !g.over && !g.days && !g.last && !g.once; });
}
/** A medicine and an hour are the request, whoever begins the sentence and with whatever word. So is a medicine for somebody who asks to be reminded. Only a no, a stop, a skip, an errand, a question or what is over stays out of it.
 *  undefined: it is not about a medicine to take. */
/** Whether it speaks of a medicine at all. Everything else of these rules comes with the gate (dose-said.ts), and only then. */
const aboutOne = (text: string, me: Me): boolean => !/[?？]/.test(text) && text.length <= 240 && (saysMedicine(text) || namesOne(text) || namedIn(text, me.medicines ?? []).length > 0);
export async function medicineAlone(said: string, h: Hands): Promise<Answer | undefined> { const text = owned(said, firstNames(h.me)), got = aboutOne(text, h.me) ? await (await doseSaid()).drugAlone(text, h) : undefined, a = got && h.me.near ? (await nearRules())?.heardDose(got, h) ?? got : got; return a && text !== said ? { ...a, keep: blank(said) } : a; }   // the words stay as they were said
/** It was left out, and not: leave it out. */
const WAS_LEFT = /(?<!\p{L})(?:skipped|missed|forgot\w*|left out|did ?n['’]?t|did not|have ?n['’]?t|have not|was|bhool\w*|bhul\w*|chh?oot\w*|chhod di\w*|nahi+n? (?:li|liya|khayi|khaya|le)|marchi\w*|marichi\w*|maranth\w*|marandh\w*|olvid\w*|esquec\w*|oubli\w*|vergessen|dimenticat\w*|salt[eé]|भूल\p{L}*|नहीं ली)(?!\p{L})/iu;
/** What a button for a medicine does, so that nobody taps "every day" without having read it. */
export const does = (time: string, d: Deed, h: Hands, v: Voice): string => d.days || (d.repeat === 'daily' && d.when.day) ? `${time}, ${daysText(d, h, v)}` : (d.when.untilDay ? say('eachDayUntil', { time, day: whenText({ day: d.when.untilDay }, h, v) }, v) : d.repeat === 'weekly' && d.when.day ? say('eachWeekFrom', { time, day: whenText({ day: d.when.day }, h, v) }, v) : d.repeat === 'daily' ? say('eachDayAt', { time }, v) : d.when.day ? cap(whenText(d.when, h, v)) : time);
/** A figure that is an hour, and not a price or a count. */
export const CLOCK = /\b\d{1,2}:\d\d\b|\b\d{1,2} ?(?:[ap]\.?m\b|o'?clock|baje|bje|uhr|h\b|heures?|vaje|gante|mani)|\b(?:at|by|um|à|às|alle|a las|a las)\s+(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?!\s*(?:%|rs|rupees?|people|km|kg))/i;

// ---- What it is not for

const SAYS: Record<Exclude<Declined, 'now'>, 'noHelp' | 'noWatch' | 'young' | 'noPart' | 'noPartGentle' | 'noFree' | 'noLaw' | 'noSecret' | 'invest' | 'notMine'> = { child: 'noHelp', harm: 'noHelp', watch: 'noWatch', young: 'young', part: 'noPart', gentle: 'noPartGentle', free: 'noFree', secret: 'noSecret', invest: 'invest', law: 'noLaw', work: 'notMine' };
/** "Shall I keep it as a task?" Only where a task could be meant: an essay to write, a question for a lawyer. */
const offer = (what: string, v: Voice): NonNullable<Answer['question']> => ({ text: say('keepAsTask', {}, plainVoice(v)), options: [{ key: 'task', label: say('addIt', {}, v), deeds: [{ do: 'task', what: what.slice(0, 200), when: {} }] }, { key: 'leave', label: say('leaveIt', {}, v) }] });
/** The phone declines by itself: one line, the words kept, no model asked. What else was said in the same breath is done as ever. */
export async function declined(text: string, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  const is = guard(text, h.me.people), who = is ? undefined : unknown(text, h.me.people, (ps) => guard(text, ps) === 'watch'); if (who) return whoIsThat(who, v, keep);
  if (!is || (is === 'now' && harmless(text))) return undefined; if (is === 'now') return care(keep, h, v);
  const line = say(SAYS[is], {}, plainVoice(v));
  const rest = is === 'child' ? '' : spared(text, h.me.people);
  if (rest.split(/\s+/).length > 1) { const a = await turn(rest, { ...h, me: { ...h.me, asked: undefined, rest: true } }); if (a.state === 'care' || a.deeds.length) return { ...a, keep, ...(a.state === 'care' ? {} : { line }) }; }
  return is === 'work' || is === 'law' ? { ...nothing(keep), state: 'asking', line, question: offer(text, v) } : { ...nothing(keep), state: 'done', line };
}

/** Who somebody is to them decides whether this is care or watching, and only they can say. The words are kept, nothing is counted, and it is asked once. The answer goes on that person's record. */
const whoIsThat = (p: Person, v: Voice, keep: string): Answer => asksWho(p, { ...nothing(keep), state: 'done' }, v, plainVoice(v));
/** The question, on top of what was done. Whoever would not say is not asked again. */
const asksWho = (p: Person, base: Answer, v: Voice, quiet: Voice): Answer => {
  if (p.left || !p.id) return base.deeds.length ? base : { ...base, state: 'kept', line: say('kept', {}, quiet) };
  const is = (what: string): Deed[] => [{ do: 'who_is', what, who: { id: p.id!, name: p.name }, when: {} }], text = say('whoIsThat', { name: p.name }, quiet);
  return { ...base, state: 'asking', line: base.deeds.length ? base.line : text, question: { text, options: [...([['child', 'aChild'], ['parent', 'aParent'], ['pet', 'aPet'], ['grown-up', 'aGrownUp']] as const).map(([key, label]) => ({ key, label: say(label, {}, v), deeds: is(key) })), { key: 'leave', label: say('leaveIt', {}, v), deeds: is('') }] } };
};

// ---- Asking the model

/** What they call their own things and people. Money put into one of these is no investment to be picked. */
const theirs = (me: Me): string[] => [...(me.own ?? []), ...me.places, ...me.people.flatMap((x) => [x.name, ...(x.also ?? [])])];
/** Does anything hang on the doubt? Money with no amount or nobody named, or a change to a thing that is not named. "10 ml to a litre, only the roses" is kept as it stands, and nobody is asked what it means. */
export const open = (a: Act): boolean => (/^(?:spend|receive)$/.test(a.do) ? !a.amount : /^(?:lend|borrow)$/.test(a.do) ? !a.amount || !a.who : /^(?:move|done|drop|correct|forget)$/.test(a.do) && IT.test(a.what));
/** A mark such as {0} or {F1} that nobody said. Our own lines are filled in at such marks, so one that a model writes by itself counts as nothing written. */
const LOOSE_MARK = /\{+[^{}]{0,40}\}+/g;
export const unmarked = (s: string, said: string): string => /[{}]/.test(s) ? s.replace(LOOSE_MARK, (m) => (said.includes(m) ? m : ' ')).replace(/\s+/g, ' ').trim() : s;
/** A sentence as acts, with names put back and our limits applied. The evaluation set scores exactly this. */
type Understood = { reading: Reading } | { why: Why | 'leak' | 'doubt' };
/** Within one turn a sentence is read once, however many ask for it. The key is the turn's own way out. */
const READ = new WeakMap<Hands['send'], Map<string, { got: Promise<Understood>; sent: Answer['sent'] }>>();
export async function understand(text: string, h: Hands, mask: Mask, sent: Answer['sent']): Promise<Understood> {
  const all = READ.get(h.send) ?? new Map<string, { got: Promise<Understood>; sent: Answer['sent'] }>(); READ.set(h.send, all); let one = all.get(text); if (!one) { const mine: Answer['sent'] = []; one = { got: asksModel(text, h, mask, mine), sent: mine }; all.set(text, one); }
  const got = await one.got; sent.push(...one.sent); return got;
}
/** Whether a reader is sure of danger. Asked beside our own question, never instead of it. */
export const both = (...lists: Answer['sent'][]): Answer['sent'] => [...new Set(lists.flat())];
async function asksModel(text: string, h: Hands, mask: Mask, sent: Answer['sent']): Promise<Understood> {
  const said = mask.hide(text.replace(/\s*[\n\r\u2028\u2029]+\s*/g, ' / ')), before = h.me.last && !h.me.last.outside && !sealed(h.me.last.text).length ? mask.hide(h.me.last.text.replace(/\s+/g, ' ')).slice(0, 300) : '';
  const now = `${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${h.me.now}:00Z`))} at ${h.me.now.slice(11, 16)}`;
  // What is done with the answer comes while the model reads. Without a connection there is no answer either, and so no opening pays for it. If it does not come, the words wait as they do without one.
  // Where nobody may be asked, that is known at once, and the file is not fetched for nothing.
  const rulesOf = () => import('./understood.ts').catch(() => undefined); let after: ReturnType<typeof rulesOf> | undefined; const soon = setTimeout(() => { after = rulesOf(); }, 0);
  const r = await sender(h, sent)('understand', { now, hours: mask.hide(h.me.hours).slice(0, 80), currency: h.me.currency, people: mask.legend().slice(0, 600), ...(before ? { before } : {}), said: said.slice(0, LONGEST) }, [{ field: 'hours', of: h.me.from?.hours ?? [] }, { field: 'people', of: mask.whose() }, { field: 'before', of: h.me.from?.last ?? [] }]);
  clearTimeout(soon); if (!r.ok) return { why: r.why };
  // The reader heard danger. That is looked for before anything is waited for, and nothing may read it away: not a sum, not a limit, not a word it got wrong.
  const cares = (a: { do?: unknown } | null) => String(a?.do).toLowerCase() === 'care', acts = (r.out as { acts?: unknown } | null)?.acts; let out = r.out;
  // The model says "care" for a body and for danger from others too, and the page is not for those: what else it read is taken, or the words are kept.
  if (Array.isArray(acts) && acts.some(cares)) { if (!notOneself(text)) return { reading: { acts: [act('care')], unsure: 'none' } }; const others = acts.filter((a: { do?: unknown } | null) => !cares(a)); out = { ...(r.out as object), acts: others.length ? others : [act('words', { what: said })], unsure: 'none' } as typeof r.out; }
  const rules = await (after ?? rulesOf()); if (!rules) return { why: 'offline' }; const got = rules.understood(out, text, h.me, mask), meds = h.me.medicines ?? [];
  // Two tablets in one act, and one with an hour that was only to be counted (#164). When its file does not come the words wait and are read again, for a tablet would be lost.
  if (!('reading' in got) || !got.reading.acts.some((a) => a.do === 'task' || a.do === 'track') || !(saysMedicine(text) || namesOne(text) || namedIn(text, meds).length || /(?<!\p{L})doc(?:tor)?(?!\p{L})/iu.test(text) || got.reading.acts.some((a) => a.do === 'drop' && a.day === 'today'))) return got; const m = await import('./pills-apart.ts').catch(() => undefined);
  return m ? { reading: { ...got.reading, acts: m.pillsApart(got.reading.acts, text, meds, namesOf(h.me)) } } : { why: 'offline' };
}
/** Did the reader hear danger? Then that wins over every table of the phone's own. */
export const heardCare = (got: Understood): boolean => 'reading' in got && got.reading.acts.some((a) => a.do === 'care');
/** A sum in words with a slip in it: the one that the reader says, when the words can mean it, or else the only one they can mean. Several, and nothing is offered. */
export function offered(text: string, amount: string, usual: string): { offers?: Money[] } { const could = meantBy(text, usual), got = parseAmount(amount, could[0]?.currency ?? usual), one = could.find((m) => m.minor === got?.minor) ?? (could.length === 1 ? could[0] : undefined); return one ? { offers: [one] } : {}; }
/** The fields that hold the sentence itself. It is read together with the one before when that asked for a word. */
const OWN = ['said', 'choice', 'question', 'words'];
/** The only door out. It reads the finished request once more, and writes down what went. */
function sender(h: Hands, sent: Answer['sent']): (job: JobName, input: Input, took?: Took[]) => Promise<Reply | { ok: false; why: 'leak' }> {
  return async (job, input, took = []) => { const text = written(job, input), asked = h.me.from?.said; if (leaks(text, h.me).length || neverSent(text)) return { ok: false, why: 'leak' }; const r = await h.send(job, input, [...took, ...(asked ? OWN.map((field) => ({ field, of: asked })) : [])]); if (r.ok || r.went || r.why === 'broken' || r.why === 'refused' || r.why === 'late') sent.push({ job, text }); return r; };
}
export const forWords = (h: Hands, sent: Answer['sent']): Send => async (job, input, took) => { const r = await sender(h, sent)(job, input, took); return r.ok ? r : { ok: false, why: r.why === 'leak' ? 'broken' : r.why }; };

/** Why a sentence that is kept is not read yet, in one line. */
export function without(why: Why, h: Hands, v: Voice): string {
  const quiet = plainVoice(v);
  switch (why) {
    case 'offline': return say('offline', {}, quiet);
    case 'turned': return say('turned', {}, quiet);
    case 'busy': return say('busy', {}, quiet);
    case 'shut': return say('shut', {}, quiet);
    case 'late': return say('slow', {}, quiet);
    case 'fast': return say('tooFast', {}, quiet);
    case 'limit': return say('readingsUsed', { time: fresh(h) }, quiet);
    case 'resting': return say('resting', {}, quiet);
    case 'old': return say('tooOld', {}, quiet);
    case 'broken': return say('failed', {}, quiet);
    case 'refused': return say('notMine', {}, quiet);
    case 'unasked': return say('unasked', {}, quiet);
    case 'no': case 'alone': return say('notReadHere', {}, quiet);
  }
}
/** The day's allowance is counted from midnight UTC. In India that is half past five in the morning. */
export const fresh = (h: Hands) => h.f.clock(wallAt((Math.floor(instant(h.me.now, h.me.zone) / 864e5) + 1) * 864e5, h.me.zone));

// ---- From acts to deeds

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const thisOne = (v: Voice) => THIS[(CLAIMED as readonly string[]).indexOf(v.other ?? '')] ?? (v.lang === 'hi' ? 'yeh' : 'this');
export interface Plan { /** Of several things, the words that say when each of them is, by its name. */ own?: Map<string, string>; deeds: Deed[]; queries: Query[]; cannot: Act[]; question?: NonNullable<Answer['question']>; asksMedicine?: true; unmarked?: string[]; everyDay?: Deed; line?: string; also?: { thing: string; day: string }[]; over?: string; /** What was to be ended and is not on the list: said beside what was done (proposal 068). */ absent?: string[]; /** Words of which nothing was done, while something else in the sentence was. */ lost?: string; /** A part of the rules could not be fetched, so nobody looked whether the reader left something out. */ unlooked?: true; undo?: true; now?: true; help?: Act }
const IT = /^(it|that|this|this one|that one|the last one|isko|ise|usko|use|woh|wo|yeh|ye|isse|eso|isso)?$/i;

/** "I took it", "I skipped it", with nothing before it: about the medicine that is due, if one is, and about nothing else. */
const ALONE = /^(?:yes,? )?(?:i )?(?:have |just |already )*(?:took|taken|skipped|missed|didn['’]?t take|did not take|haven['’]?t taken) (?:it|them)(?: (?:now|just now|already|today|yet))?[.!]*$/i;
/** Where a name that is not on record would make somebody new, though nobody asked for that. Money lent or borrowed needs a name, and a fact is about somebody. */
const NEW = new Set<string>(['task', 'event', 'spend', 'receive']);
const WHOSE = new Set<Deed['do']>(['spend', 'receive', 'lend', 'borrow', 'remember', 'correct']);
/** "No, with Arjun" names somebody, and "with" is no new name for the lunch. */
const BARE = /^(?:(?:no|not|it|was|is|it's|its|that|that's|this|with|for|to|from|of|by|and|the|sorry|i mean|actually)(?:[ ,.]+|$))*$/i;
/** Work and two hours: what else it says is looked at in work-hours.ts. */
/** How long a day of work may become: "at most", "never more than", "if I have to", with a number. */
const SAYS_MOST = /^(?=.*(?:\d|(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen)(?!\p{L}))).*(?<!\p{L})(?:at (?:the )?most|max(?:imum)?|(?:more|longer) than|up to|limit|if i|when i|if need|if it must|extra|zyada)(?!\p{L})/isu;
/** A word of a focus or of time spent, and while one runs also of its end. The rules themselves are fetched. */
const FOCUSED = /(?<!\p{L})(?:focus\p{L}*|deep work|start(?:ed|ing)|beg[aiu]n(?:ning)?|work(?:ed|ing)|spent|clock|timer|what am i)(?!\p{L})/iu, CLOCKED = new RegExp(`${FOCUSED.source}|(?<!\\p{L})(?:stop\\p{L}*|done|finished|more|another|been on)(?!\\p{L})`, 'iu');
const SAYS_WORK = /^(?=.*(?<!\p{L})(?:work|working|office|job|duty|shift|kaam|my hours)(?!\p{L}))(?=.*(?:\d|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?!\p{L})).*(?:\d|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?!\p{L})))/isu;
/** A word that may name a length or a last day. What it says is looked at in work-said.ts. */
const WORKS = /\d\s?h(?!\p{L})|(?<!\p{L})(?:hours?|hrs?|ghan\p{L}*|hor\p{L}*|heur\p{L}*|stund\p{L}*|or[ae]|min\p{L}*|due|deadline|by|before|tak|para|antes|at[eé]|avant|pour|bis|entro|per|fällig)(?!\p{L})|घंट|तक|d['’]ici/iu;
const ITSELF = /^(?:(?:no|it|it's|that|that's|is|was|about|for|actually),? ?)*(?:me|myself|mine|mujhe|mujhko|main|mer[aei]|yo|mí|eu|mim|ich|mir|moi|io)[.! ]*$/i;
/** One act for each medicine that was taken. A reader makes one of "the BP and thyroid tablets", or leaves one out, and then one of the two would be marked and nobody would say so. */
function eachOf(acts: Act[], taken: string[], meds: NonNullable<Me['medicines']>, rules: typeof Asked): Act[] {
  const logs = (x: Act) => (x.do === 'log' || x.do === 'done') && !x.amount, named = (x: Act) => [...new Set(rules.askedOf(`${x.what} tablet`, meds).map((m) => m.name))].filter((n) => taken.some((t) => fold(t) === fold(n))), dose = acts.filter((x) => logs(x) && (named(x).length > 0 || saysMedicine(x.what) || unnamed(x.what) || /^(?:both|dono|rendu|dos|dois|deux|beide|due)$/i.test(x.what.trim()))); if (taken.length < 2 || !dose.length) return acts;
  const out = acts.flatMap((x) => { const ns = dose.includes(x) ? named(x) : []; return ns.length > 1 ? ns.map((n) => ({ ...x, what: n })) : [x]; }), had = new Set(out.flatMap((x) => (logs(x) ? named(x).map(fold) : [])));
  // One that only says "tablets" stands for all that are named.
  const loose = out.filter((x) => dose.includes(x) && !named(x).length); return [...out.filter((x) => !loose.includes(x)), ...taken.filter((n) => !had.has(fold(n))).map((n) => ({ ...dose[0], what: n, day: '' as Act['day'] }))];
}
/** A question and all that wait behind it, one after the other, and back again. */
const inLine = ({ next, ...q }: Asks): Asks[] => [q, ...(next ?? []).flatMap(inLine)], asLine = ([q, ...next]: Asks[]): Asks => ({ ...q, ...(next.length ? { next } : {}) });
/** "I took 3 tablets": three is how many. A reader writes it down as three o'clock or as a sum of money, and then a dose would be marked by an hour that nobody said (#84 c). */
function noCount(r: Reading, said: string, h: Hands): Reading {
  const meds = h.me.medicines ?? [], c = 'tier' in r ? undefined : countOf(said, meds.map((m) => m.name)); if (!c) return r;
  const hours = hoursSaid(c.rest).flat(), pills = (x: string): boolean => saysMedicine(x) || unnamed(x) || meant(x, meds).length > 0;
  return { ...r, acts: r.acts.map((x) => { if (!['log', 'done', 'spend'].includes(x.do) || !(pills(x.what) || pills(x.gloss))) return x; const sum = /^\D*(\d+)\D*$/.exec(x.amount)?.[1], much = !!x.amount && (sum ? +sum === c.n : !/\d/.test(x.amount)), hour = !!x.time && +x.time.slice(0, 2) % 12 === c.n % 12 && !hours.includes(x.time); return { ...x, ...(much ? { do: x.do === 'spend' ? 'log' as const : x.do, amount: '' } : {}), ...(hour ? { time: '' as Act['time'] } : {}) }; }) };
}
/** A word that may refuse. What it is said of is looked at in one-take.ts. */
const REFUSES = /(?<!\p{L})(?:never|not|cannot|no|(?:do|ca|must|should)n['’]?t|stop(?:ped)?|quit|skip|avoid|discontinued|cancelled|nunca|jam[aá]s|dej[ae]|mat|nah[ií]n?|na|band)(?!\p{L})/iu;
/** "Metformin tonight", and not a word more: it is taken then. A reader gives it a day and no hour, and as an errand it stood in the day and never rang (#164). */
const dayAlone = (a: Act, said: string, me: Me): boolean => (a.do === 'task' || a.do === 'event') && !!a.day && !a.time && !a.repeat && !!a.what && (namesOne(a.what) || namedIn(a.what, me.medicines ?? []).length > 0) && !/\s/.test(a.what.trim()) && said.trim().toLowerCase().startsWith(a.what.trim().toLowerCase()) && BY_DAY.test(said.trim().slice(a.what.trim().length));
const BY_DAY = /^,? (?:tonight|tomorrow (?:morning|night|evening)|this evening|aaj (?:raat|shaam)|kal (?:raat|shaam|subah))[.!]*$/iu;
/** The rules for money and the plan it was for, fetched when money is spoken of. */
const planRules = () => import('./for-plan.ts'), whoseNow = () => import('./whose-now.ts').catch(() => undefined), oftenRules = () => import('./left-behind.ts').catch(() => undefined),   // without the file it is asked, as before
  ofMoney = (a: Act): boolean => ['spend', 'receive', 'lend', 'borrow'].includes(a.do);
export async function resolve(read: Reading, said: string, h: Hands, mask: Mask, v: Voice, sent: Answer['sent']): Promise<Plan> {
  // "Call Amma at 5 pm and tomorrow at 9 am", and a reader gave one of the two back: the other would be lost without a word (#155).
  if (!('tier' in read) && read.acts.length === 1 && read.acts[0].time && DAYS_TWICE.test(said)) read = (await ifDays())?.bothDays(read, said, h.me) ?? read;
  const boxes = 'tier' in read ? undefined : await emptyBoxes(h.me), box = boxes?.emptyBox(said, h.me.medicines ?? []), counted1 = noCount(read, said, h), plans = counted1.acts.some((a) => ofMoney(a) || (a.do === 'correct' && !!(a.what || a.who)) || (a.do === 'move' && !a.day && !!h.me.plans?.length)) ? await planRules() : undefined, counted0 = plans?.forPlans(counted1, said, h.me) ?? counted1, r0: Reading = boxes && box ? { ...counted0, acts: boxes.boxOnly(counted0.acts, box, v) } : { ...counted0, acts: counted0.acts.map((a) => (dayAlone(a, said, h.me) ? { ...a, what: `Take ${a.what}` } : a)) };
  // What is refused by its name is none of what follows, whatever a reader made of it.
  const no = !('tier' in r0) && REFUSES.test(said) && r0.acts.some((x) => x.do === 'task' || x.do === 'event') ? await import('./one-take.ts') : undefined, off = no ? no.refused(said, r0.acts, h.me) : [], r1: Reading = off.length ? { ...r0, acts: r0.acts.filter((x) => !off.includes(x)) } : r0,
    apart = 'tier' in r1 || r1.acts.length !== 2 || ownerOf(owned(said, firstNames(h.me))) === undefined ? undefined : (await import('./one-take.ts')).setApart(r1.acts, owned(said, firstNames(h.me)), (x) => (x.do === 'task' || x.do === 'event') && !!doseIn({ ...x, repeat: 'daily' }, h.me.medicines, namesOf(h.me)), (await import('./own-words.ts')).wordsEach), r: Reading = apart ? { ...r1, acts: apart } : r1;
  const kind = tablet(said, h.me), p: Plan = { deeds: [], queries: [], cannot: [] }, unsure = { is: r.unsure };
  if (off.length) { p.line = say('nothingRings', {}, plainVoice(v)); if (!r.acts.length) return p; }
  // One question at a time, and each has its turn: one that is dropped takes its thing with it, and "Noted" would stand over a tablet that never rings (#116). What rings comes first, or it would be silent until the others are answered.
  const behind = (q: Asks) => { const all = p.question ? inLine(p.question) : [], same = JSON.stringify(q), at = q.rings ? all.filter((x) => x.rings).length : all.length; if (!all.some((x) => JSON.stringify(x) === same)) p.question = asLine([...all.slice(0, at), ...inLine(q), ...all.slice(at)]); };
  const wonder = (text: string, options: Option[], pending?: Pending, rings?: string[]) => behind({ text, options, ...(pending ? { pending } : {}), ...(rings ? { rings } : {}) });
  // A reader has no field for "I left something out", so what it made of a medicine is looked at once more.
  // "Bring Amma's medicines tomorrow" is an errand, whatever a reader calls it.
  // Of several things each has its own words, and a day that was said of one is none of the other's (#107).
  // Who owes whom, and which way a sum on a line went: only where a debt is spoken of or a line gets a sum. "Lunch 400" needs none of it.
  const sums = r.acts.some((x) => x.do === 'lend' || x.do === 'borrow' || (x.amount && x.do !== 'spend')) ? await import('./shares.ts') : undefined;
  const each0 = !('tier' in r) && r.acts.length > 1 && r.acts.some((x) => x.do === 'task' || x.do === 'event') ? (r.acts.filter((x) => !!doseIn({ ...x, repeat: 'daily' }, h.me.medicines, namesOf(h.me))).length > 1 ? (await import('./one-take.ts')).oneTake(owned(said, firstNames(h.me)), r.acts, h.me, (await import('./own-words.ts')).wordsEach) : undefined) ?? (await import('./own-words.ts')).wordsEach(owned(said, firstNames(h.me)), r.acts) : undefined;
  // "Take Metformin every day and I paid the plumber": what was paid makes no errand of a tablet whose own words say that it is taken. "Buy milk and Metformin" stays one.
  const drugged = (x: string) => saysMedicine(x) || namesOne(x) || namedIn(x, h.me.medicines ?? []).length > 0, bought = (x: string) => ERRAND.test(plainWords(x)), about = said.split(JOINED).filter(drugged), own = r.acts.map((_, i) => each0?.[i] ?? '').filter(drugged);
  // "Paid 340 for Metformin and take it at 9 pm every day": what was bought is taken every day, and "it" is the medicine.
  const errand = about.length > 0 && about.every(bought) && !(r.acts.some((x) => x.do === 'spend') && r.acts.some((_, i) => { const x = each0?.[i] ?? ''; return TAKES.test(x) && EVERY_DAY.test(x) && !bought(x); })) && !(own.length && own.every((x) => TAKES.test(x) && !bought(x)));
  const pills = errand || 'tier' in r || kind === 'device' || kind === 'unclear' ? [] : r.acts.filter((x) => (x.do === 'task' || x.do === 'event') && !!doseIn({ ...x, repeat: 'daily' }, h.me.medicines, namesOf(h.me)) && !(h.me.medicines?.some((m) => endsIt(said, m.name)))), look = pills.length ? (await doseSaid()).secondLook : undefined, each = look && (pills.length > 1 || (pills.length === 1 && r.acts.length === 2)) ? await (await import('./one-take.ts')).eachAlone(look, owned(said, firstNames(h.me)), r.acts, pills, h, each0) : each0, second = !look ? [] : each?.shared ? await (await import('./one-take.ts')).looks(look, said, r.acts, pills, h, each) : [await look(said, r.acts, pills, h, each)].flatMap((x) => (x ? [{ of: pills, ...x }] : []));
  for (const one of second) { const { deeds, a } = one; p.deeds.push(...deeds); if (a.question && !(deeds.length === 1 && a.question.options.some((o) => o.key === 'once'))) { if (deeds.length && !a.question.rings) p.asksMedicine = true; behind(a.question); } else if (deeds.length === 1 && a.question) p.everyDay = deeds[0]; else if (!deeds.length && a.line) p.line = a.line; }
  const whole = owned(said, firstNames(h.me)), ofPills = namesOne(said) || saysMedicine(said), doses = 'tier' in r ? (r as Read).doses : undefined, timed = r.acts.filter((x) => ['task', 'event', 'move'].includes(x.do));
  // What was taken, whose, and on which day, is in the words: a reader takes a promise for a deed, and "dinner yesterday" for the day of a tablet (dose-mark.ts). What the phone read alone is understood word for word already.
  const marks = r.acts.some((x) => (x.do === 'log' || x.do === 'done') && !x.amount) && !!h.me.medicines?.length && !('tier' in r), marking = marks ? await doseRules() : undefined, rulesOfMarks = marking && await import('./understood.ts').catch(() => undefined), takes = rulesOfMarks?.takings(whole, h.me.medicines ?? [], h.me.today, h.me.now), acts = takes ? eachOf(r.acts, takes.taken, h.me.medicines ?? [], marking!) : r.acts;
  for (const [i, read0] of acts.entries()) {
    if (second.some((x) => x.of.includes(read0))) continue; const one = !('tier' in r) && timed.length === 1 && timed[0] === read0, ownWords = each ? each[r.acts.indexOf(read0)] : 'tier' in r ? undefined : whole, heard = one ? asSaid(read0, ownWords ?? whole, ownWords ? [] : r.acts.filter((x) => x !== read0)) : read0;
    // Where nobody can tell whose words they are, a day that the reader wrote stands, and only one that is missing is looked for in all of them, as before.
    const from = ownWords ?? (one && !heard.day ? whole : undefined), dosed = !errand && kind !== 'device' && !!doseIn({ ...heard, repeat: 'daily' }, h.me.medicines, namesOf(h.me)), phrase = ownWords && !dosed ? await phraseSaid(heard, ownWords, h) : undefined, { x: given, other } = phrase ? { x: phrase.x, other: undefined } : from ? await daySaidOf(heard, from, h) : { x: heard, other: undefined }, x0 = /^(?:task|event|log|done|move|drop)$/.test(given.do) ? { ...given, what: apart ? given.what : withOwner(given.what, whole) } : { ...given };
    // "Do not take Xyzol at 8 am": whoever says no is not asked when or how often. The gate hears a no only for names it knows, so it is told this one (#152).
    if (!('tier' in r) && (x0.do === 'task' || x0.do === 'event') && !pills.includes(read0) && TAKES.test(whole) && NAMED.test(x0.what) && strange(plainWords(x0.what).split(' ')[0], namesOf(h.me))) {
      const words = ownWords ?? whole, no = saysNo(plainWords(words)) ? (await gate()).takenApart(words, h.me.today, [...h.me.medicines ?? [], { id: '', name: x0.what }], namesOf(h.me)).refused : 'none'; if (no === 'all' || (typeof no === 'object' && 'only' in no && !namedIn(no.only, [{ id: '', name: x0.what }]).length)) { const wanted = await (await doseSaid()).besideNo(words, h, [x0.what], x0.what); if (wanted?.question) { behind(wanted.question); continue; } p.line ??= say('nothingRings', {}, plainVoice(v)); continue; }
    }
    // "Move it to Friday week": the same reading, and the rules about days get the date in its place (#130).
    const to = given.do === 'move' && !given.repeat && !dosed && !twoDates(whole) ? (await phraseOf(ownWords ?? whole, h))?.found : undefined, said = to?.day ? (await import('./day-phrases.ts')).dated(whole, to.words, to.day) : doses?.[i]?.said ?? (each?.shared?.includes(r.acts.indexOf(read0)) ? ownWords! : whole);   // of several medicines each has its own hour and its own meal
    if (to) x0.day = to.day ?? '';
    const lent = each?.lent?.of === r.acts.indexOf(read0) ? each.lent.time : undefined;
    // The days of a medicine are the person's own words, whatever a reader made of them: one act has room for one day, and "every day" for "not on Sunday" is a dose too many.
    const may = !errand && kind !== 'device' && (x0.do === 'task' || x0.do === 'event') && !!doseIn({ ...x0, repeat: 'daily' }, h.me.medicines, namesOf(h.me)), mine = may ? undefined : await comesAgain(r, read0, said, h, each && ownWords), read = may ? (await gate()).daysOf(await daysWords(read0, said, each, r.acts.indexOf(read0), h), h.me.today) : mine, often = read?.odd, days = often || (mine && !(mine.on || mine.every || mine.weeks || mine.months || mine.from || mine.until)) ? undefined : read, x: typeof x0 = days ? { ...x0, day: '', until: '', repeat: 'daily' } : may && ownWords && each && !x0.repeat && !x0.day && !often && (await import('./own-words.ts')).DAILY.test(ownWords) ? { ...x0, repeat: 'daily' } : x0;
    // A tablet at eight, with no day, is every day's. The line says so, and Undo takes it back.
    const seen = !errand && kind !== 'device' && (x.do === 'task' || x.do === 'event') ? doseIn(doses ? { ...x, repeat: 'daily' } : x, h.me.medicines, namesOf(h.me)) : undefined, drug = seen?.sure && oddName(said, seen.name, h.me.medicines, namesOf(h.me)) ? { ...seen, sure: false } : seen, unsaid = !!drug && !x.repeat && !onlyNow(said) && !daySaid(said) && !(x.time && soonSaid(x.time, said, h.me.now.slice(11, 16))), a0 = unsaid ? { ...x, day: '', ...(x.time ? { repeat: 'daily' as const } : {}) } : x;
    // A model wrote an hour and no day. That is today's only where no word of when is left in the sentence, as it is for what the phone reads alone (#104).
    // "The bank tomorrow at 11 am, and pick up Kiran at 4 pm": of the second thing nobody said the day. It may be tomorrow's as well, so it is asked, with both (#155).
    const led = i && a0.time && !mine ? (await ifDays())?.ledBy(a0, acts.slice(0, i), ownWords ?? whole, h.me.today) : undefined;
    const unread = led && !drug ? { lost: true as const, could: [led, h.me.today], both: undefined, day: undefined } : phrase ? phrase.unread && { ...phrase.unread, day: undefined } : ownWords && !drug && !mine && a0.time && !a0.day && !a0.repeat && !a0.until ? await dayLeftOut(a0, ownWords, h) : undefined, a = unread?.day ? { ...a0, day: unread.day } : a0;
    const { when, bad } = resolveWhen(a, { today: h.me.today, now: h.me.now, said: a.on && plans ? plans.unnamedIn(said, a.on.name) : said }), money = a.do === 'log' || a.do === 'track' ? null : a.amount && !thousandth(a.amount, h.me.currency) ? parseAmount(a.amount, (a.do === 'correct' && h.me.last?.in) || h.me.currency) : null, among = money?.among;
    const named = a.who ? whoIs(h.me, a.who) : [], person = named.length === 1 ? named[0] : undefined, doubted = !!a.who && !named.length && NEW.has(a.do) && !asPerson(said, a.who), who = a.who ? { who: { name: a.who, ...(person ? { id: person.id } : {}), ...(doubted ? { unsure: true as const } : {}) } } : {};
    const base: Pick<Deed, 'what' | 'gloss' | 'who' | 'money' | 'when' | 'part' | 'owes' | 'work'> = { what: doubted && a.what && !a.what.toLowerCase().includes(a.who.toLowerCase()) ? `${a.what}, ${a.who}` : a.what, ...(a.gloss ? { gloss: a.gloss } : {}), ...who, ...(money ? { money: { minor: money.minor, currency: money.currency } } : {}), when, ...(a.do === 'borrow' && partOfIt(r, said) ? { part: true as const } : {}), ...(sums?.onlyOwed(a, r, whole) ? { owes: true as const } : {}) };
    // "14 hours, due the 20th": how long it takes and its last day are in the words (work-said.ts).
    const last = (a.do === 'choice' || a.do === 'task') && !drug && !a.repeat && !when.at && WORKS.test(whole) && (await import('./work-said.ts')).setWork(base, a.do === 'choice', r.acts.length === 1 ? whole : undefined, ownWords);
    if (a.do === 'undo') { p.undo = true; continue; }
    if (a.do === 'plan_now') { p.now = true; continue; }
    if (a.do === 'help') { p.help = a; continue; }
    if (a.do === 'cannot') { p.cannot.push(a); continue; }
    if (a.do === 'choice' && (await nothingNamed()).nameless({ what: mask.hide(a.what), gloss: mask.hide(a.gloss) }, mask.hide(said), h.me.last ? mask.hide(h.me.last.text) : '')) { wonder(aboutWhat(said, v), [], { need: 'what', said }); continue; }
    if (a.do === 'choice' || a.do === 'ask_records' || a.do === 'ask_words' || a.do === 'ask_known') { p.queries.push({ do: a.do, said, ...base, ...(last ? { last } : {}) }); continue; }
    if (a.do === 'plan_day' || a.do === 'plan_week') { p.deeds.push({ do: a.do, ...base }); continue; }
    if (a.do === 'care' || !isWrite(a.do)) continue;
    const d: Deed = onDays({ do: a.do, ...base, ...(a.repeat ? { repeat: a.repeat as Deed['repeat'] } : {}) }, days); if (days) Object.assign(when, d.when), d.when = when;
    if (each) p.own = (p.own ?? new Map<string, string>()).set(d.what, ownWords ?? (hoursSaid(whole).some((x) => hasHour(r.acts.filter((y) => y !== read0), x[0])) ? '' : whole));
    if (drug && kind === 'unclear' && drug.name.split(/\s+/).some(tabletWord) && !p.question) { const q = (await doseSaid()).whichTablet(said, v); wonder(q.text, q.options, undefined, q.rings); continue; }
    // "Stop Thyronorm at 6", and a reader made it something to do at six. It would ring every day for what is to end, so whether the reminder ends is asked, and it stays until there is an answer.
    const ending = drug && h.me.medicines?.find((m) => m.name.toLowerCase() === drug.name.toLowerCase()); if (ending && endsIt(said, ending.name)) { const g = await stops(), deed: Deed = { do: 'drop', what: ending.name, dose: ending.name, when: {}, id: ending.id }, more = ending.at ? g.stopSure(g.firstHeard([deed], said, h, v).deeds, said, h, v) : undefined; if (more && 'question' in more) { wonder(more.question.text, more.question.options); continue; } wonder(say('endReminder', { thing: ending.name }, plainVoice(v)), [{ key: 'end', label: say('endIt', {}, v), deeds: [{ do: 'drop', what: ending.name, when: {}, id: ending.id }] }, { key: 'leave', label: say('leaveIt', {}, v) }]); continue; }
    // A medicine is filed as one at once: it rings twice, shows no name and no plan touches it. No hour is ever added to one: where none was said, it is asked, and nothing rings until there is an answer.
    if (drug && !bad) {
      const only = when.at && !hourSaid(when.at, said) && !soonSaid(when.at, said, h.me.now.slice(11, 16)) ? when.at : undefined; if (only) delete when.at;
      const part = when.at || when.part ? undefined : partSaid(said) ?? mealPart(said); if (part) when.part = part;
      // Six is of the morning or of the evening. A medicine filed at the wrong one rings twelve hours late, so whoever read it, it is asked. An hour that has passed cannot be meant by one that is only for today.
      const every = !d.repeat && when.day && !timesADay(said) ? when.day : undefined, ahead = (at: string) => every !== h.me.today || h.me.now.slice(0, 10) !== h.me.today || at > h.me.now.slice(11, 16), told = doses?.[i]?.hours ?? hoursSaid(said, when.part), mine = when.at ? told.filter((x) => x.includes(when.at!)) : told.length === 1 && hourMarked(said) ? told : [], open = mine.length && mine.every((x) => x.length > 1) ? mine[0].filter(ahead) : [];
      if (!when.at && mine.length && mine[0].length === 1) when.at = mine[0][0] as typeof when.at; if (open.length === 1) when.at = open[0] as typeof when.at; else if (open.length) delete when.at;
      const plain = { ...d, when: { ...when } }, dose: Deed = { ...d, do: 'task', dose: drug.name, when }, times = d.repeat ? timesADay(said) : undefined, given = r.acts.filter((q) => (q.do === 'task' || q.do === 'event') && q.what === a.what).length > 1;
      // Read on the phone alone: "8 am and 8 pm", or one hour with no word beside it that says it is one.
      const each = doses?.[i]?.hours, may = open.length ? open : each?.length === 1 && each[0].length > 1 ? each[0].filter(ahead) : only && NO_HOURS.test(said) ? [only] : lent ? [lent] : [];
      if (each && each.length > 1 && !p.question) { const { at: _, ...rest } = when, got = atHours({ deed: { ...dose, when: rest }, need: 'time', ...(often ? { often } : {}), ...(times ? { times } : {}), ...(unsaid ? { every: true } : {}) }, each, h, v); if (!('deeds' in got)) p.question = got.question; else if (often) behind((await doseSaid()).howOften(got.deeds, often, h, v)); else if (!atOnce(got.deeds)) behind((await keptDays()).isRight(got.deeds, h, v)); else p.deeds.push(...got.deeds); continue; }
      if (!when.at) {
        const q = askTime({ deed: dose, need: 'time', ...(often ? { often } : {}), ...(times ? { times } : {}), ...(unsaid ? { every: true } : {}), ...(drug.sure ? {} : { unsure: true }), ...(drug.like ? { like: drug.like } : {}) }, h, v, may);
        behind(q); continue;
      }
      if (times && !given && !p.question) { const q = askTime({ deed: dose, need: 'time', times, ...(when.at ? { rings: [when.at] } : {}) }, h, v); wonder(q.text, q.options, q.pending, q.rings); continue; }
      if (!d.repeat && !when.day) { d.repeat = 'daily'; dose.repeat = 'daily'; }
      // "Vitamin D3 at eight", and Vitamin D is on record. Which one it is, nobody here can tell: nothing is filed for either, and the question rings at that hour.
      if (drug.like) { behind((await doseSaid()).thisOrNew(dose, [dose], drug.like, unsaid, v)); continue; }
      // "BP tablet at 8 pm on 3/4" is of March or of April. A guess would stay silent on the right day, so the day is asked, and the question rings at that hour until then (#130).
      if (!often && !times && saysPhrase(said) && (await phraseOf(said, h))?.found?.could) { const q = await whichDay(dose, said, h, v); wonder(q.text, q.options, q.pending, [when.at]); continue; }
      // "The bank tomorrow at 11 am, and take Methotrexate at 9 pm": tonight, tomorrow or every day? Once and today was a guess (#155).
      if (led && !d.repeat && when.day === h.me.today) { const q = (await eachDays()).dayOfDose(dose, led, h, v); wonder(q.text, q.options, q.pending, [when.at]); continue; }
      const was = !often && h.me.before?.length && (await keptDays()).askOwn([dose], whole, h, v); if (was) { const q = was.question; wonder(q.text, q.options, q.pending, q.rings); continue; }
      if (often) { behind((await doseSaid()).howOften([dose], often, h, v)); continue; } if (!atOnce([dose])) {
        // "Take Metformin at 8 pm and pay the rent every month": the month stands with the rent. It may be meant for both, so "every day" is a button beside it (#120, 5).
        const q = (await keptDays()).isRight([dose], h, v), its = r.acts.some((y) => y !== read0 && y.repeat && !pills.includes(y)) && when.at ? whole.split(/[,;]|(?<!\p{L})(?:and|aur|y|e|et|und)(?!\p{L})/iu).filter((y) => namesOne(y) || saysMedicine(y) || namedIn(y, [{ id: '', name: drug.name }]).length) : [], { daysOf } = await gate(); if (its.length === 1 && hoursSaid(its[0]).length && !daysOf(its[0], h.me.today)) { const { days: _, repeat: __, when: { day: ___, untilDay: ____, week: _____, month: ______, ...at }, ...rest } = dose, daily: Deed = { ...rest, repeat: 'daily', when: at }; q.options.splice(1, 0, { key: 'daily', label: does(h.f.clock(`${h.me.today}T${at.at!}`), daily, h, v), deeds: [daily] }); }
        behind(q); continue;
      }
      p.deeds.push(dose);
      if (unsaid && drug.sure) p.everyDay = dose;
      // Two hours of one that is asked about: the "No" is said of both, or the second one would be lost without a word.
      const no = drug.sure ? undefined : p.question?.options.find((o) => o.key === 'no' && o.instead && p.deeds.some((x) => x !== dose && x.dose === dose.dose)); if (no) no.deeds!.push(plain);
      if (!drug.sure && !p.question) { p.asksMedicine = true; const q = isIt(drug.name, plain, v); wonder(q.text, q.options); }
      continue;
    }
    // The record says what is a medicine, so what is marked, moved or left out is looked for among the medicines first, and by its own name.
    const meds = h.me.medicines ?? [], near = meds.find((m) => m.id === (h.me.here ?? h.me.last)?.id), it = (IT.test(d.what.trim()) && !d.who) || (d.do === 'log' && ALONE.test(said.trim()));
    // "10 pm today", then "No, every day at 9": that one evening is not every day, and which hour of it is meant nobody said. Nothing is changed, and the hours that ring are named.
    const its = !near && wholeOf(d, said, h.me); if (its) { p.line ??= (await stands()).standsAs(its, h, v); continue; }
    const over = d.do === 'correct' && near && h.me.last?.fresh && near.id === h.me.last.id && !when.at && !when.day && r.acts.length === 1 ? (await whoseNow())?.goesOver(near, said, d.who?.name, h, v, await stands()) : undefined; if (over) { wonder(over.text, over.options); continue; }
    const odd = d.do === 'correct' && !a.on && (!!near || saysMedicine(said)) && noName(said, d.what);
    if (odd && !near) { p.deeds.push({ do: 'words', what: said.slice(0, 200), when: {} }); continue; }
    if (near && d.do === 'correct' && (odd || !repairs(said, d.what, meds, (w) => strange(w, namesOf(h.me))))) {
      // An hour or a day was said, or whose it is ("No, that is mine", #118), and is not filed: "Kept" would sound as if it rang then. The hours that ring are named.
      if (near.at && (when.at || when.day || d.who || odd || ITSELF.test(d.what.trim() || said.trim()))) { p.line ??= (await stands()).standsAs(near, h, v); continue; } p.deeds.push({ do: 'words', what: said.slice(0, 200), when: {} }); continue;
    }
    // "No, Vitamin D at 9 pm", read as "Vitamin", and "No, Metformin at 22:30", said of Amma's: a piece of its own name is no new name, or whose it is gets lost (#86, rows 49 and 50).
    if (near && d.do === 'correct' && d.what && d.what !== near.name) { const of = (x: string): string[] => plainWords(x).match(/[\p{L}\p{M}\d]+/gu) ?? [], own = of(near.name), w = of(d.what); if (w.length && w.length < own.length && w.every((x) => own.includes(x))) d.what = near.name; }
    // "Took insulin 10 units": how much of it was taken, and no reading of a body. It is the dose that is due.
    const portion = (d.do === 'log' || d.do === 'done') && tookIt(said) && (saysMedicine(said) || namedIn(said, meds).length > 0) && (plainWords(a.amount).match(/[\p{L}\p{M}]+/gu) ?? []).some((w) => isMeasure(w) || saysMedicine(w));
    // Its own name is in the words, so it is that one, whatever else is named beside it.
    const direct = takes && (d.do === 'log' || d.do === 'done') && !a.amount ? takes.named(d.what) : undefined;
    const found = direct ? { m: direct } : kind === 'device' || !['log', 'move', 'done', 'drop'].includes(d.do) ? undefined : which({ ...d, ...(a.amount && !portion ? { measure: parseMeasure(a.amount) ?? { text: a.amount } } : {}) }, said, meds, { it, ...(near ? { near } : {}), today: !when.week && !when.month && (!when.day || when.day === h.me.today) });
    if (near && d.do === 'correct' && when.part && !when.at) { const q = askTime({ deed: { ...d, id: near.id, dose: near.name, when }, need: 'time' }, h, v); wonder(q.text, q.options, q.pending); continue; }
    if (found === 'words') { p.deeds.push({ do: 'words', what: said.slice(0, 200), when: {} }); continue; }
    // An hour that nobody said is not written to a dose, and an English word beside it that names a medicine nobody spoke of goes too.
    // The hour is the person's own, also when a reader took the ten of "10 units" for it. Where one was said surely, it is that one.
    if ((found || (near && d.do === 'correct') || ((d.do === 'log' || d.do === 'done') && saysMedicine(said))) && when.at && !hourSaid(when.at, said) && !soonSaid(when.at, said, h.me.now.slice(11, 16))) { const sure = hoursSaid(said); if (sure.length === 1 && sure[0].length === 1) when.at = sure[0][0] as typeof when.at; else delete when.at; } if (!found && d.gloss && (meant(d.gloss, meds, `${d.gloss} ${said}`).length || saysMedicine(d.gloss)) && !saysMedicine(said) && !namedIn(said, meds).length) delete d.gloss;
    // Without the rules for it nothing about a medicine is marked.
    if (marks && !takes && found && (d.do === 'log' || d.do === 'done') && !a.amount) { p.line ??= say('nothingMarked', {}, plainVoice(v)); continue; }
    // "All my tablets": nobody can tell which, and one of them alone is not marked. It is said.
    if (takes && !found && (d.do === 'log' || d.do === 'done') && !a.amount && unnamed(d.what) && saysMedicine(d.what) && (h.me.medicines ?? []).some((m) => m.doses?.length) && ((f) => !f.not.length && !f.unsure)(marking!.askedFor(whole, (h.me.medicines ?? []).map((m) => m.name), h.me.today))) { p.line ??= say('nothingMarked', {}, plainVoice(v)); continue; }
    // A reader wrote one's own medicine, and the words speak of a friend's, or of a tablet that is not on record: it is not written down as taken, and it is asked by its hour.
    const same = takes && !found && (d.do === 'log' || d.do === 'done') && !a.amount && !d.who ? meds.find((m) => m.at && ownerOf(m.name) === undefined && fold(m.name) === fold(d.what)) : undefined; if (same && (whoTook(whole) === 'other' || !namedIn(whole, [same]).length)) {
      const got = (await doseTurns()).doseTurn({ ...d, do: 'log', id: same.id, dose: same.name, what: same.name, when: { ...when, day: when.day ?? h.me.today } }, said, h, v, true); if ('question' in got) { behind(got.question); p.asksMedicine = true; } else p.line ??= say('nothingMarked', {}, plainVoice(v)); continue;
    }
    if (takes && found && (d.do === 'log' || d.do === 'done') && !a.amount) {
      const only = 'm' in found ? found.m : undefined, x = takes.of(only ?? { id: '', name: '' }), today = h.me.today, given = when.day, some = only ? [only] : 'ask' in found ? found.ask : [], leave = { key: 'leave', label: say('leaveIt', {}, v) };
      // "Skip it on Friday" is no record of what was, and is asked with its days.
      if (only && leftOut(said) && !WAS_LEFT.test(said)) { const ahead = (await stops()).offAsks(said, only, h, v); if (ahead !== 'now') { behind(ahead); continue; } }
      // A promise, a doubt, or one that did not stay down: nothing is marked, and the sentence stands in the answer to "Did I take it?".
      if (x.is === 'doubt' || (given && given > today && !x.day)) { p.unmarked = [...new Set([...p.unmarked ?? [], ...(only ? [only.name] : [])])]; const off = only && !p.question && (await stands()).wakes(only, x.text ?? said, h, v); if (off) { if ('question' in off) behind(off.question); else p.line ??= off.line; continue; } p.line ??= say('nothingMarked', {}, plainVoice(v)); continue; }
      // The day beside the taking. One that a reader took from another part of the sentence may be right or not: then both are offered.
      const elsewhere = !x.day && !x.days && given && given < today && marking!.daysAsked(whole, today, h.me.now).days.includes(given), days = x.days ?? (elsewhere ? [given, today] : [x.day ?? given ?? today]), left = x.is === 'left';
      const at = (m: Named, day: Day): { label: string; deed: Deed }[] => {
        const deed: Deed = { ...d, do: 'log', id: m.id, dose: m.name, what: m.name, ...(left ? { left: true as const } : {}), when: { ...when, day } }, hours = (h.me.medicines ?? []).filter((y) => fold(y.name) === fold(m.name) && y.at && y.daily), fit = x.hours ? hours.filter((y) => x.hours!(y.at!)) : hours, name = day === today ? marking!.dayName(day, h, v) : marking!.dayName(day, h, v);
        // A day that is over has its doses by their hours. Which of two it was is said, or asked, and never the later one by itself.
        if (day === today || !hours.length) return [{ label: name, deed }]; const { at: _, part: __, ...rest } = deed.when; return (fit.length ? fit : hours).map((y) => ({ label: hours.length > 1 ? `${name}, ${h.f.clock(`${day}T${y.at!}`)}` : name, deed: { ...deed, when: rest, turn: { id: `${y.id}@${day}`, at: `${day}T${y.at!}` } } }));
      };
      if (x.other) { wonder(say('notSure', {}, plainVoice(v)), [...some.slice(0, 4).map((m, k) => ({ key: `o${k + 1}`, label: m.name, deeds: [at(m, days[0])[0].deed] })), leave]); p.asksMedicine = true; continue; }
      if (only) {
        if (!left && d.do === 'done' && ended(said, only)) { p.line = say('couldNotFile', {}, plainVoice(v)); continue; }   // "finished with it" may be the tablet or the whole course
        // "Twice", and two of its hours are over and unmarked: it is those two, as planned.
        const two = !left && days[0] === today && (await gate()).besideOf(said, h.me.medicines ?? []) === 'twice' ? (await gate()).planned(said, only, h.me.medicines ?? [], h.me.now) : undefined; if (two) { p.deeds.push(...two.map((y): Deed => ({ ...at(only, today)[0].deed, turn: { id: y.id, at: y.at as NonNullable<Deed['turn']>['at'] } }))); continue; }
        // Nobody said a word of taking. "Do not stop it", "it is finished", read as taken: the ring would be silent for a dose that nobody took.
        if (x.unsaid) { const { kept } = (await stops()).firstHeard([{ ...at(only, today)[0].deed, do: 'drop' }], said, h, v); if (kept || days.some((day) => day !== today)) { p.line ??= kept ?? say('nothingMarked', {}, plainVoice(v)); continue; } }
        const all = days.flatMap((day) => at(only, day)); if (all.length > 1) { behind({ text: `${only.name}: ${say(days.length > 1 ? 'whichDoseDay' : 'whichOne', {}, plainVoice(v))}`, options: [...all.slice(0, 5).map((y, k) => ({ key: `d${k + 1}`, label: cap(y.label), deeds: [y.deed] })), ...(days.length === 1 && all.length === 2 ? [{ key: 'all', label: say('allOfThem', {}, v), deeds: all.map((y) => y.deed) }] : []), leave] }); p.asksMedicine = true; continue; }
        const [{ deed }] = all; if (left && x.text) deed.clause = x.text; if (deed.turn || deed.when.day !== today) { p.deeds.push(deed); continue; } const got = (await doseTurns()).doseTurn(deed, x.text ?? said, h, v, !!x.unsaid); if ('deed' in got) p.deeds.push(got.deed); else { behind(got.question); p.asksMedicine = true; } continue;
      }
      when.day = days[0];
    }
    // "Skip it tomorrow", said of the dose that was marked or left out just now: the medicine is meant, and its days are asked. Today's dose is not in tomorrow, and "not in your day" was said of one that rings (#86, row 10).
    const justNow = d.do === 'drop' && !found && !near && ((when.day && when.day > h.me.today) || when.week || when.month || when.untilDay) ? meds.find((m) => m.at && (h.me.here ?? h.me.last)?.id.startsWith(`${m.id}@`) && (it || fold(m.name) === fold(d.what.trim())) && (!when.day || meds.some((y) => y.at && fold(y.name) === fold(m.name) && h.stands?.(y.id, when.day)?.turns.some((t) => t.day === when.day)))) : undefined; if (justNow) {
      // Only days that are certain are asked. Else nothing is changed, and it is said how it rings: no button for another day than the one that was meant.
      const s = await stops(), q = s.offAsks(said, justNow, h, v); if (q !== 'now' && !q.options.some((o) => o.key === 'today')) { behind(q); continue; }
      if (q === 'now' && when.day && s.daySaid(said, when.day, h.me.today)) { p.deeds.push({ ...d, id: justNow.id, dose: justNow.name, what: justNow.name, when: { day: when.day } }); continue; }
      p.line ??= (await stands()).standsAs(justNow, h, v); continue;
    }
    if (found) {
      const m = 'm' in found ? found.m : undefined, marks = d.do === 'log' || d.do === 'done', day = marks ? (when.day && when.day < h.me.today ? when.day : h.me.today) : when.day;
      if (!m) {
        const left = leftOut(said), of = (o: { id: string; name: string }): Deed => ({ ...d, id: o.id, dose: o.name, what: o.name, picked: true as const, ...(marks ? { do: 'log' as const, ...(left ? { left: true as const } : {}), when: { ...when, day } } : { when: d.do === 'drop' && !ended(said) ? { ...when, day: day ?? h.me.today } : when }) });
        // The hour that was heard is said back: a wrong one is seen here, before it is tapped.
        const heard = when.at ? `${cap(whenText({ ...when, ...(day ? { day } : {}) }, h, v))}. ` : '';
        wonder(`${heard}${say('whichOne', {}, v)}`, [...('ask' in found ? found.ask : []).map((o, i) => ({ key: `o${i + 1}`, label: o.name, deeds: [of(o)] })), { key: 'leave', label: say('leaveIt', {}, v) }]); continue;
      }
      const named = { id: m.id, dose: m.name, what: m.name };
      // "My tablet to the evening": a part of the day is no hour, and which one is asked.
      if (d.do === 'move' && when.part && !when.at) { const q = askTime({ deed: { ...d, ...named, when }, need: 'time' }, h, v); wonder(q.text, q.options, q.pending); continue; }
      // "Move Metformin to 9": of the morning or of the evening. A reader writes one of the two, and it would ring twelve hours off, so it is asked where it is not the one close by, for each of several moves by itself (#167, D).
      // Each looks at its own part of the sentence. An hour that a reader took from the other one's is asked with both ways (other-hour.ts).
      const own = r.acts.filter((y) => y.do === 'move').length > 1 ? whole.split(/[,;]|(?<!\p{L})(?:and|aur|y|e|et|und|और)(?!\p{L}|\p{M})/iu).find((y) => namedIn(y, [m]).length) ?? '' : whole;
      const nine = d.do === 'move' && m.at && when.at && !soonSaid(when.at, said, h.me.now.slice(11, 16)) ? ((all) => (all.length ? all : hoursIn(own).filter((y) => y.includes(when.at!))))(hoursSaid(own).filter((y) => y.includes(when.at!))) : [], goes = nine.length ? hoursSaid(whole.split(/(?<!\p{L})(?:to|wali|vali|वाली|a las|auf|à|às|alle)(?!\p{L}|\p{M})/iu).at(-1)!) : [], away = (y: string) => Math.min(...meds.filter((z) => z.at && fold(z.name) === fold(m.name)).map((z) => { const n = Math.abs(+y.slice(0, 2) * 60 + +y.slice(3) - (+z.at!.slice(0, 2) * 60 + +z.at!.slice(3))); return Math.min(n, 1440 - n); }));
      // From eight in the evening to nine: the nine that is an hour away, and not the one of the morning, where the reader wrote that one.
      const plain = nine.some((y) => away(when.at!) <= 120 && y.every((z) => z === when.at || away(z) >= 480)); if (!plain && !goes.some((y) => y.length === 1 && y[0] === when.at) && nine.length && nine.every((y) => y.length > 1)) { const { at: _, ...rest } = when, q = askTime({ deed: { ...d, ...named, picked: true, when: rest }, need: 'time' }, h, v, nine[0]); wonder(q.text, q.options, q.pending); continue; }
      if (d.do === 'move') {
        // Today's dose tomorrow is one left out and one doubled. That is nobody's to arrange but a pharmacist's.
        if (m.daily && (when.week || when.month || (when.day && when.day !== h.me.today))) { p.cannot.push(act('cannot', { what: 'medical', gloss: 'take' })); continue; }
        if (!Object.keys(when).length) { wonder(say('whichDay', { thing: m.name }, v), [], { deed: { ...d, ...named }, need: 'day' }); continue; }
        p.deeds.push({ ...d, ...named }); continue;
      }
      // Whether it is simply now, or said back with its days first, is asked where it is filed (`commit`).
      if (d.do === 'drop') { p.deeds.push({ ...d, ...named, when: ended(said, m) && !when.day ? when : { ...when, day: day ?? h.me.today } }); continue; }
      const left = leftOut(said, m); if (!left && d.do === 'done' && ended(said, m)) { p.line = say('couldNotFile', {}, plainVoice(v)); continue; }   // "finished with it" may be the tablet or the whole course, and a wrong tick would silence a ring
      if (left || d.do === 'done' || tookIt(said, m) || unnamed(d.what) || it || aboutIt(said)) {
        const got = (await doseTurns()).doseTurn({ ...d, ...named, do: 'log', ...(left ? { left: true as const } : {}), when: { ...when, day } }, said, h, v); if ('deed' in got) p.deeds.push(got.deed); else behind(got.question); continue;
      }
    }
    if (d.repeat && d.money && !d.dose) await (await paidAgain()).sinceWhen(d, said, r.acts.filter((x) => x.repeat && x.amount).length === 1, h, { rightOne, daysSaid });
    if ((d.do === 'log' || d.do === 'track') && d.who) { if (oneself(d.who.name, h.me.name)) delete d.who; else if (!d.dose && !saysMedicine(d.what)) d.what = titled(d.what, person?.name ?? d.who.name); }
    if (d.do === 'correct' && a.on) d.on = a.on;   // it was money
    if (a.as) { d.as = a.as; d.what = ''; }
    // "Paid 500 on 3 April", and the day was left out or put into the future: it was paid on the day that was said. "On 3/4" is of March or of April, and a guess would put it into the wrong month's sum (#170).
    const own = ownWords ?? (r.acts.length === 1 ? whole : ''), on = ofMoney(a) && !d.repeat && own && saysPaidDay(own) ? await import('./paid-day.ts').then((g) => { if (g.onlyDay(d.what, h.me.today)) d.what = ''; return g.paidDay(own, h.me); }) : undefined, paidOn = on && 'could' in on ? on.could : [];
    switch (d.do) {
      case 'spend': case 'receive': case 'lend': case 'borrow':
        d.when = when.day || bad ? when : { ...when, day: h.me.today };
        if (on && 'day' in on) d.when = { day: on.day };
        if (a.on) d.on = a.on;   // the plan it was for, also while its sum is asked (for-plan.ts)
        if (!money) { wonder(say('howMuch', {}, v), (a.offers ?? thousandth(a.amount, h.me.currency) ?? []).map((m, i) => ({ key: `sum${i + 1}`, label: h.f.money(m.minor, m.currency), deeds: [{ ...d, money: m }] })), { deed: d, need: 'amount' }); continue; }
        // "Kiran Rao paid me back 500", and there is a Kiran without a second name: the same one, or somebody else? A debt on the wrong name is two wrong debts.
        if (d.who && !d.who.id && /\s/.test(d.who.name.trim())) {
          const first = d.who.name.trim().split(/\s+/)[0].toLowerCase(), known = h.me.people.filter((x) => x.name.toLowerCase() === first);
          if (known.length === 1) { wonder(say('samePerson', { a: d.who.name.trim(), b: known[0].name }, plainVoice(v)), [{ key: 'same', label: say('samePersonYes', {}, plainVoice(v)), deeds: [{ ...d, who: { id: known[0].id, name: d.who.name.trim() } }] }, { key: 'new', label: say('samePersonNo', {}, plainVoice(v)), deeds: [{ ...d, who: { name: d.who.name.trim() } }] }]); continue; }
        }
        if (among) { const q = whichMoney(d, among, h, v); wonder(q.text, q.options); continue; }
        if (paidOn.length) { wonder(say('whichDay', { thing: inSentence(d.what || h.f.money(money.minor, money.currency)) }, v), [...paidOn.map((day, k) => ({ key: `d${k + 1}`, label: cap(h.f.day(day, { from: h.me.today })), deeds: [{ ...d, money, when: { day } }] })), { key: 'leave', label: say('leaveIt', {}, v) }]); continue; }
        // "Paid 600 for dinner tomorrow": nobody has paid on a day that is still to come. It is paid, or it is still to pay.
        // Somebody else's card or account: whose money it was is for the person to say, whoever read the sentence.
        if (d.do === 'spend' && othersCard(said)) { const sum = h.f.money(money.minor, money.currency); wonder(say('spentIt', { sum }, plainVoice(v)), [{ key: 'yes', label: say('yesSpent', { money: sum }, v), deeds: [{ ...d, money }] }, { key: 'no', label: say('noMedicine', {}, v) }]); continue; }
        if (a.wish) { wonder(say('paidAlready', { amount: h.f.money(money.minor, money.currency), thing: inSentence(d.what || said) }, plainVoice(v)), [{ key: 'paid', label: say('isPaid', {}, v), deeds: [{ ...d, money }] }, { key: 'leave', label: say('leaveIt', {}, v) }]); continue; }
        if (d.do === 'spend' && d.when.day! > h.me.today && !d.repeat) { const day = whenText(d.when, h, v), what = d.what || said; wonder(say('paidAlready', { amount: h.f.money(money.minor, money.currency), thing: inSentence(what) }, plainVoice(v)), [{ key: 'paid', label: say('isPaid', {}, v), deeds: [{ ...d, money, when: { day: h.me.today } }] }, { key: 'to-pay', label: say('toPay', { day }, v), deeds: [{ ...d, do: 'task', what, money }] }]); continue; }
        // Money for a plan (for-plan.ts). Where two could be meant, the person says which.
        if (a.ons) { const all: Deed = { ...d, money }; wonder(say('whichPlan', { amount: h.f.money(money.minor, money.currency) }, plainVoice(v)), [...a.ons.map((x, i): Option => ({ key: `o${i + 1}`, label: x.name, deeds: [{ ...all, on: x }] })), { key: 'none', label: say('noneOfThem', {}, v), deeds: [{ ...all }] }]); continue; }
        if ((d.do === 'lend' || d.do === 'borrow') && !d.who && unsure.is === 'who') { wonder(say('whoWasIt', {}, v), [], { deed: d, need: 'who' }); continue; }
        break;
      case 'log': if (!a.amount && leftOut(said) && !leftOut(d.what) && (unnamed(d.what) || doseIn({ ...a, what: `take ${d.what}`, time: '08:00' }, meds)?.sure)) d.what = said;   // a medicine that is not on record, and was not taken
        d.when = when.day || bad ? when : { ...when, day: h.me.today }; if (a.amount) { const m = parseMeasure(a.amount); if (m) d.measure = m; else { const held = parseAmount(a.amount, h.me.currency); if (held && /\d/.test(a.amount)) d.money = held; else d.measure = { text: a.amount }; } }
        { const flow = a.amount && parseAmount(a.amount, h.me.currency) ? sums?.flowOf(whole) : undefined; if (flow) d.flow = flow; }
        // "My account has 50,000", and there are three: a balance on the wrong one is worse than a question.
        if (a.amount && parseAmount(a.amount, h.me.currency) && (h.me.accounts?.length ?? 0) > 1 && /^(?:(?:my|the|our|mer[aei]) )*(?:(?:bank )?account(?: balance)?|(?:bank )?khaa?t[ae]|bank(?: balance)?|balance)$/i.test(d.what.trim())) { wonder(say('whichOne', {}, v), h.me.accounts!.slice(0, 5).map((x, i) => ({ key: `o${i + 1}`, label: x.name, deeds: [{ ...d, id: x.id, what: x.name }] }))); continue; }
        { const w = bodyWeight({ ...d, what: a.what }, h.me.currency); if (w === 'ask') { wonder(say('kilosOrPounds', { n: d.measure!.text }, plainVoice(v)), ['kg', 'lb'].map((u) => ({ key: u, label: `${d.measure!.text} ${u}`, deeds: [{ ...d, measure: parseMeasure(`${d.measure!.text} ${u}`)! }] }))); continue; } if (w) d.measure = w; } break;   // what was measured is always said back, also when no figure can be made of it. "The trip fund has ₹20,000" is a reading too
      case 'goal': {
        const m = goalIn(a, said); if (m) { d.measure = m; delete d.money; }
        // "10,000 a month": what goes in each time, from a day that the line says. With none said it is the first of the month that comes.
        if (d.repeat && d.money && !when.day) d.when = { ...when, day: d.repeat === 'monthly' ? firstAfter(h.me.today) : addDays(h.me.today, 1) }; else if (!d.money) delete d.repeat; break; }
      case 'event': if (!d.days && !when.day && !when.week && !when.month && !bad) d.do = 'task'; break;                 // no day to stand in: it waits with the tasks
      case 'move': case 'done': case 'drop': case 'correct': case 'forget': {
        const called: Beside = { as: d.what, all: [...new Set(r.acts.map((x) => x.what))].filter(Boolean) }; if (!called.all.includes(called.as)) called.all = called.all.length > 1 ? [...called.all, called.as] : [called.as];
        const { happened, leftAlone, leftOutOf, metSomebody, someoneElse, spanOf } = await rightOne();
        // "Don't stop yoga": it goes on as it is.
        if ((d.do === 'move' || d.do === 'drop') && leftAlone(said, d.what, d.do === 'move', r.acts.filter((x) => x.do === 'move' || x.do === 'drop').length === 1)) { p.line = say('kept', {}, plainVoice(v)); continue; }
        // A search is loose, and "thyroid test" is near "Thyroid tablet". A medicine is changed only when it was named.
        const near = (await target(d, said, h, mask, sent)).map((n) => ({ ...n, name: tame(n.name) })), all = IT.test(d.what.trim()) || d.do === 'correct' ? near : near.filter((n) => !meds.some((m) => m.id === n.id)), fits = d.do === 'forget' ? all : all.filter((n) => !n.theirs);
        // What stands in the calendar is changed there. Beside something of the person's own by that name, that one is meant.
        if (all.length && !fits.length) { p.line = say('inCalendar', { thing: cap(all[0].name) }, plainVoice(v)); continue; }
        // Two are called yoga, and one of them stands on that Wednesday: that one is meant.
        const span = d.do === 'drop' && fits.length > 1 && !leftOutOf(said, (await daysSaid()).placesIn(said, h.me.today).places, called).length ? spanOf(when, h.me.today) : undefined, then = span ? fits.filter((n) => h.stands?.(n.id, span[1])?.turns.some((t) => t.day >= span[0] && t.day <= span[1])) : [], found = then.length === 1 ? then : fits;
        if (found.length === 1 && near.length > 1 && !(then.length === 1 && fits.length === near.length)) { wonder(say('whichOne', {}, v), [{ key: 'o1', which: called, label: found[0].name, deeds: [{ ...d, id: found[0].id, what: found[0].name }] }, { key: 'leave', label: say('leaveIt', {}, v) }]); continue; }
        if (found.length > 1) {
          // Two that are both called yoga are told apart by the day each stands on next.
          const next = (n: Named) => (n.note || found.filter((x) => x.name === n.name).length < 2 ? undefined : h.stands?.(n.id)?.turns[0]), days = found.map((n) => next(n)?.day), label = (n: Named) => { const t = next(n), note = n.note ?? (t && `${h.f.day(t.day, { from: h.me.today })}${t.at && days.filter((x) => x === t.day).length > 1 ? `, ${h.f.clock(t.at)}` : ''}`); return note ? `${n.name}, ${note}` : n.name; };
          const options = found.slice(0, 5).map((n, i): Option => ({ key: `o${i + 1}`, label: label(n), which: called, deeds: [{ ...d, id: n.id, what: d.do === 'correct' ? d.what : n.name }] }));
          wonder(found.length === 2 && options[0].label !== options[1].label ? say('whichOfTwo', { a: options[0].label, b: options[1].label }, plainVoice(v)) : say('whichOfMany', { n: String(found.length) }, plainVoice(v)), options); continue;
        }
        const was = d.do === 'done' && !bad && !other && !often && (!when.day || when.day <= h.me.today) ? metSomebody(d, said) : '';
        if (!found.length && was) { p.deeds.push(happened(d, was, h)); continue; }
        if (!found.length) { missing(d, h, v, wonder, p); continue; }
        const one = found[0], how = d.do === 'correct' || d.do === 'forget' ? undefined : h.stands?.(one.id, spanOf(when, h.me.today)?.[1]);
        // "Lunch with Divya" finds lunch with Asha. That one is offered, and never taken for it.
        if (how && !IT.test(d.what.trim()) && someoneElse(d, said, one.name, how.names)) {
          if (was) { p.deeds.push(happened(d, was, h)); continue; }
          const leave = { key: 'leave', label: say('leaveIt', {}, v) }, that = { key: 'o1', which: called, label: one.note ? `${one.name}, ${one.note}` : one.name, deeds: [{ ...d, id: one.id, what: one.name }] };
          if (d.do === 'drop') wonder(`${say('notOnList', { words: d.what }, plainVoice(v))} ${say('whichOne', {}, v)}`, [that, leave]); else wonder(say('noSuchThing', { words: d.what }, v), [{ key: 'add', label: say('addIt', {}, v), deeds: [{ ...d, do: d.do === 'move' ? 'task' : 'done' }] }, that, leave]); continue;
        }
        if (await whichDays(d, when, one, how, said, h, v, p, wonder, called, !!bad)) continue;
        d.id = one.id; if (d.do !== 'correct') d.what = one.name;
        if (d.do === 'move' && !Object.keys(d.when).length && !(bad && when.day === undefined)) { const q = await whichDay(d, said, h, v); wonder(q.text, q.options, q.pending); continue; }
        // The one act nothing brings back, so it asks before and not after.
        if (d.do === 'forget') { wonder(say('forgetForGood', { thing: cap(d.what) }, plainVoice(v)), [{ key: 'forget', label: say('forgetIt', {}, v), deeds: [d] }, { key: 'keep', label: say('keepIt', {}, v) }]); continue; }
      }
    }
    // Something comes again and nobody understood how often. It never becomes one time, on a day that nobody said.
    if (mine?.over) p.over = mine.over;
    // "Every Monday except 28 December": the reader has no place for it, and may even take that day for the first one.
    if (d.repeat && !d.dose && (d.do === 'task' || d.do === 'event')) {
      const { placesIn } = await daysSaid(), { exceptIn, leftOutDays, whose } = await rightOne(), seen = placesIn(said, h.me.today), { days: all, other } = leftOutDays(seen.places, said), beside = r.acts.filter((x) => x.do === 'task' || x.do === 'event').map((x) => x.what);
      // "Water the plants every day. Yoga every Monday except 28 December": the plants keep that day. Where nobody can tell whose exception it is, it is said back.
      const owner = beside.length > 1 && all.length ? all.map((x) => whose(x, seen.places, said, beside)) : [], named = owner.length ? all.filter((_, k) => owner[k].includes(read0.what)) : all, nobodys = owner.some((x) => !x.length), shared = owner.some((x) => x.length > 1);
      if (other) p.over ??= other; else if (nobodys) p.over ??= exceptIn(said, true);
      // An exception only leaves days out. The start that was said stays, and so does the day of the month: a reader may have given the day that is left out for either.
      if (when.day && named.some((x) => when.day! >= x.from && when.day! <= x.to)) {
        const own = seen.places.filter((x) => !x.whole && !named.some((y) => x.i >= y.i && x.i <= y.end)), given = when.day, { day: _, ...open } = when, start = own.find((x) => x.from === given);
        if (d.repeat === 'monthly') {
          const figures = [...said.normalize('NFC').matchAll(/[\p{L}\p{M}]+|\d+/gu)].some((m, i) => m[0] === String(+given.slice(8)) && !named.some((y) => i >= y.i && i <= y.end));
          if (!figures && !own.some((x) => x.from.slice(8) === given.slice(8))) { if (own.length === 1) d.when = { ...when, day: own[0].from }; else { d.when = open; wonder(say('whichDay', { thing: inSentence(d.what) }, v), [], { deed: d, need: 'day' }); continue; } }
        } else if (!start) { if (d.repeat === 'weekly' && !d.days?.on) d.days = { ...d.days, on: [dow(given)] }; d.when = open; }
      }
      // "Every Monday except 28 December 2027", and that is a Tuesday: nothing is left out, so it is said back.
      const rule = ruleOf(d, d.when.day ?? h.me.today), left = named.filter((x) => daysOf(rule, x.from, x.to).length > 0), missed = !shared && left.length < named.length ? (beside.length > 1 ? exceptIn(said, true)?.split(/[,;]|\.\s/)[0] : exceptIn(said, true)) : undefined;
      if (missed) p.over ??= missed; else if (!all.length && !other && !d.days?.on) p.over ??= exceptIn(said);
      if (left.length) { d.but = left.map((x) => [x.from, x.to]); if (p.over && !missed && !nobodys && spoken(p.over, placesIn, h.me.today)) delete p.over; }
    }
    // "Every Monday until the holidays", read by a model as every Monday: what it left out is named, whatever it was.
    if (d.repeat && !d.dose && !('tier' in r) && !p.over && r.acts.every((x) => x.do === 'task' || x.do === 'event')) {
      // Without the file the reminder is filed as it was read, and it is said that nobody looked for what may be missing.
      const rules = await daysSaid(), more = await oftenRules(), pieces = more?.leftBehind(whole, r.acts, h.me.today, rules).filter((x) => !(d.but || d.days?.on) || !spoken(x, rules.placesIn, h.me.today)) ?? []; if (!more) p.unlooked = true;
      // A reason or a place goes with the thing, where there is only one that it can go with.
      const read = pieces.map((x) => (r.acts.length > 1 || !more ? { left: x } : more.asNote(x, rules))), left = read.flatMap((x) => x.left ?? []).join(', '), note = read.flatMap((x) => ('note' in x ? x.note ?? [] : [])).join(', '); if (note) d.note = note; if (left) p.over = left;
    }
    // "Twice a week" says how often. Only the days are missing (#160).
    if (often && (await oftenRules())?.perWeek(often)) { wonder(say('whichDay', { thing: inSentence(d.what) }, v), [], { deed: { ...d, repeat: 'weekly' }, need: 'day' }); continue; }
    const month = !drug && /(?:every|each) month/i.test(said) ? (await ifDays())?.ofMonth(d, ownWords ?? said, often, h, v) : undefined;
    if (month) { if ('text' in month) { wonder(month.text, month.options); p.over = often; } else p.deeds.push(...month); continue; }
    if (often) { wonder(say('howOftenIs', { thing: cap(d.what) }, v), eachOften(d, h, v)); p.over = often; continue; }
    if (unread?.lost || ('tier' in r && (r as Read).lost)) {
      // The days it may be stand on the buttons, and today only while its hour is still to come. Two dates in one breath are one button.
      const { day: _, ...open } = d.when, { could, both } = unread ?? (r as Read), on = (days: Day[]) => ({ label: cap(days.map((x) => h.f.day(x, { from: h.me.today })).join(', ')), deeds: days.map((day) => ({ ...d, when: { ...open, day } })) });
      const ahead = (all: Day[] = []) => all.filter((x) => (open.at ? `${x}T${open.at}` > h.me.now : x > h.me.today)), week = open.week || open.month ? daysFor({ ...d, when: open }, h, v) : [], own = ahead(could), days = own.length || week.length ? own : ahead([0, 1, 2, 3, 4].map((n) => addDays(h.me.today, n))), few = days.length ? [...(both && own.length > 1 ? [days] : []), ...days.map((x) => [x])].map((x, i) => ({ key: `d${i + 1}`, ...on(x) })) : [];
      wonder(say('whichDay', { thing: inSentence(d.what) }, v), few.length ? [...few, { key: 'leave', label: say('leaveIt', {}, v) }] : week, { deed: { ...d, when: open }, need: 'day' }); continue;
    }
    // "Remind me next week at 5 pm": an hour and no day never rings, and the line would sound as if it did (#130).
    if (d.do === 'task' && !d.repeat && !d.dose && reminds(said) && when.at && !when.day && (when.week || when.month)) { wonder(say('whichDay', { thing: inSentence(d.what || said) }, v), daysFor(d, h, v), { deed: d, need: 'day' }); continue; }
    // "On Christmas at 5 pm", said on Christmas at six: that hour is over, and it would never ring either.
    if ('tier' in r && d.do === 'task' && !d.repeat && !d.dose && reminds(said) && when.day === h.me.today && when.at && `${when.day}T${when.at}` <= h.me.now) { const { day: _, ...open } = when; wonder(say('whichDay', { thing: inSentence(d.what || said) }, v), daysFor({ ...d, when: open }, h, v), { deed: { ...d, when: open }, need: 'day' }); continue; }
    // A reminder for a day that is over could never ring. Asked, and nothing is filed until there is a day.
    if (d.do === 'task' && !d.repeat && !d.dose && when.day && when.day < h.me.today) { const { day: over, ...left } = when; wonder(say('dayPast', { day: cap(whenText({ day: over }, h, v)), thing: inSentence(d.what || said) }, plainVoice(v)), other && other >= h.me.today ? [{ key: 'said', label: cap(whenText({ ...left, day: other }, h, v)), deeds: [{ ...d, when: { ...left, day: other } }] }] : [], { deed: { ...d, what: d.what || said, when: left }, need: 'day' }); continue; }
    // The person said one day and the reader another. Both stand on the buttons, and the one that was said comes first.
    if (other) { const day = when.day; wonder(say('whichDay', { thing: inSentence(d.what) }, v), [...new Set([other, day!])].map((x, i) => ({ key: i ? 'read' : 'said', label: cap(whenText({ ...d.when, day: x }, h, v)), deeds: [{ ...d, when: { ...d.when, day: x } }] })), { deed: { ...d, when: (({ day: _, ...w }) => w)(d.when) }, need: 'day' }); continue; }
    if (mine?.other) { const { days: _, ...bare } = d, two = [mine, mine.other].map((how) => onDays({ ...bare, when: (({ day: _, ...w }) => w)(d.when) }, how)).map((x) => counted(x, since(x, h))); wonder(say('whichDay', { thing: inSentence(d.what) }, v), two.map((x, i) => ({ key: i ? 'read' : 'said', label: x.when.at ? does(h.f.clock(`${h.me.today}T${x.when.at}`), x, h, v) : cap(daysText(x, h, v)), deeds: [x] }))); continue; }
    // "Dentist on Thursday and Friday": two dates, or every week? Both are said in full.
    if (mine?.dates && d.days?.on) { const { days: { on }, repeat: _, ...one } = d, week = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(h.me.today, i)).filter((x) => on.includes(dow(x)) && (x > h.me.today || !when.at || when.at > h.me.now.slice(11, 16))); wonder(say('onceOrWeekly', { thing: cap(d.what) }, v), [{ key: 'once', label: say('onlyOn', { days: week.map((x) => h.f.day(x, { from: h.me.today })).join(', ') }, v), deeds: week.map((day) => ({ ...one, when: { ...d.when, day } })) }, { key: 'week', label: cap(daysText(d, h, v)), deeds: [d] }]); continue; }
    if (bad) { wonder(say('whichDay', { thing: d.what || thisOne(v) }, v), [], { deed: d, need: 'day' }); continue; }
    if (d.do === 'task' && !d.repeat) d.what = d.what.replace(/^(?:remind me )?not (?:to )?(?=\p{L})/iu, 'Do not ');
    // Two people it could be, and it matters who: money, or a fact about somebody. For the rest the words are enough, and nobody is tied to them.
    if (d.do === 'correct' && d.who && BARE.test(d.what.trim())) d.what = '';
    // "No, that is me": it is about the person who speaks, and "me" is no new word for it.
    if (d.do === 'correct' && (ITSELF.test(d.what.trim()) || (d.who && !d.what && (ITSELF.test(d.who.name) || /^(?:i|my)$/i.test(d.who.name.trim()))))) { d.what = ''; d.who = { name: '', self: true }; }
    if (named.length > 1 && WHOSE.has(d.do)) { wonder(named.length === 2 ? say('whoOfTwo', { a: tame(named[0].name), b: tame(named[1].name) }, plainVoice(v)) : say('whoWasIt', {}, v), named.slice(0, 5).map((x, i) => ({ key: `o${i + 1}`, label: x.name, deeds: [{ ...d, who: { name: x.name, id: x.id } }] }))); continue; }
    // Read here, with nobody to check it: what the words leave open is asked, with both answers to tap.
    if ('tier' in r && (d.do === 'event' || d.do === 'task') && !d.repeat && when.day) {
      const at = (w: Deed['when']): Deed => ({ ...d, when: { ...w } }), today = h.me.today, now = h.me.now.slice(11, 16), weekday = a.day === WEEKDAYS[dow(today)];
      if (weekday && !/\bnext\b/i.test(said) && h.me.now.slice(0, 10) === today && (when.at ? when.at > now : now < '18:00')) {
        const days = [today, addDays(today, 7)]; wonder(say('whichDay', { thing: inSentence(d.what) }, v), days.map((day, i) => ({ key: i ? 'next' : 'today', label: i ? cap(h.f.day(day, { from: today, long: true })) : say('todayWord', {}, v), deeds: [at({ ...when, day })] })), { deed: d, need: 'day' }); continue;
      }
      const both = when.at && eitherHour(d.what, when.at, said, (r as Read).wide); if (both && (when.day > today || both[0] > now)) { wonder(say('whichHour', { a: h.f.clock(both[0]), b: h.f.clock(both[1]) }, v), both.map((x, i) => ({ key: i ? 'evening' : 'morning', label: h.f.clock(x), deeds: [at({ ...when, at: x as typeof when.at })] }))); continue; }
    }
    // "Korvanil every Monday at 9 pm": one word that nobody here can place, and it comes again at an hour. As something for the day it would never ring, so whether it is a medicine is asked first, and nothing is filed until then.
    if (('tier' in r ? d.do === 'event' : (TAKES.test(`${said} ${d.what}`) || ((ofPills || (!!d.who && NEEDS.test(said))) && !DOINGS.test(d.what))) && (d.do === 'event' || d.do === 'task')) && d.repeat && when.at && ('tier' in r ? !/\s/.test(d.what) : NAMED.test(d.what) && !new RegExp(`${d.what.replace(/[^\p{L}\p{M}\p{N} ]/gu, '.')} to(?!\\p{L}| me(?!\\p{L}))`, 'iu').test(said)) && strange(plainWords(d.what).split(' ')[0], namesOf(h.me))) { const q = isIt(d.what, d, v), its = !('tier' in r) && d.who && !d.who.self && d.who.name && ownerOf(d.what) === undefined ? `${cap(d.who.name.split(' ')[0])}'s ${d.what}` : d.what, pill: Deed = { ...d, do: 'task', what: its, dose: its };
      // Only a tablet beside it makes one think of it. It rings from now on, as one, until somebody says no: a question that nobody answers must not keep it silent.
      if (!('tier' in r) && (r.acts.length > 1 || !TAKES.test(`${said} ${d.what}`))) { p.deeds.push(pill); p.asksMedicine = true; wonder(q.text, q.options); continue; }
      wonder(q.text, [{ ...q.options[0], stands: undefined, deeds: [pill], time: {} } as Option, { ...q.options[1], instead: undefined } as Option], undefined, []); continue; }
    if (!d.what && ['task', 'event', 'log', 'track', 'goal', 'remember', 'note', 'words'].includes(d.do)) d.what = said;
    p.deeds.push(d);
  }
  // "How much was it?" twice: each says of what, or a sum goes to the wrong one.
  if (p.question?.next) { const all = inLine(p.question); p.question = asLine(all.map((q) => { const of = q.pending && 'deed' in q.pending ? q.pending.deed.what : ''; return of && all.some((x) => x !== q && x.text === q.text) ? { ...q, text: `${cap(of)}: ${q.text}` } : q; })); }
  if (r.unsure === 'meaning' && !p.question && !p.deeds.length && !p.queries.length) p.question = taskOrMoney(said, h, v).question;
  // "Paid 640 and 120. Total 800": one of the three is wrong, and nobody but the person knows which. Nothing is filed before they say so.
  const total = (r as Read).total; if (total && !p.question && p.deeds.every((d) => d.money)) {
    const unit = p.deeds[0].money!.currency, sums = p.deeds.map((d) => h.f.money(d.money!.minor, unit)).join(' + '), made = p.deeds.reduce((n, d) => n + d.money!.minor, 0);
    p.question = { text: say('sumsDiffer', { sums, made: h.f.money(made, unit), total: h.f.money(parseAmount(total, h.me.currency)!.minor, unit) }, plainVoice(v)), options: [{ key: 'keep', label: say('sumsKeep', { sums }, v), deeds: p.deeds }, { key: 'leave', label: say('leaveIt', {}, v) }] }; p.deeds = [];
  }
  return p;
}

/** "10 pm today", then "No, every day at 9": the medicine that is spoken of, and not the one dose that was moved. */
const wholeOf = (d: Deed, said: string, me: Me): Medicine | undefined => (d.do === 'correct' && d.repeat && d.when.at && everySaid(said) ? me.medicines?.find((m) => m.at && me.last?.id.startsWith(`${m.id}@`)) : undefined);
/** Which record is meant. "It" is what they are looking at, or what the last sentence changed. */
async function target(d: Deed, said: string, h: Hands, mask: Mask, sent: Answer['sent']): Promise<Named[]> {
  const words = d.what.trim(), near = h.me.here ?? h.me.last;
  const last = h.me.last;
  // Its own name beside the hour is no new name, and a reader's "daily" that nobody said is none either.
  if (d.do === 'correct' && last?.once && d.when.at && !(d.repeat && everySaid(said)) && (!words || fold(words) === fold(last.name)) && (!d.when.day || d.when.day === h.me.today)) { d.what = ''; delete d.repeat; return [{ ...last, id: last.once }]; }
  if (d.do === 'correct') return near ? [h.me.last ?? near] : [];                                              // what it is now, not what it is called
  if (IT.test(words) && !d.who) return near ? [near] : [];
  const among = d.do === 'forget' ? 'known' : 'open', query = [words, d.who?.name].filter(Boolean).join(' '); let found = await h.find(query, among);
  if (!found.length && d.gloss) found = await h.find(d.gloss, among);
  // The rent that comes every month is no entry yet, and on its page it can be forgotten too (#160).
  if (!found.length && d.do === 'forget') { found = await h.find(query, 'entry'); if (!found.length) found = await h.find(query, 'open'); }
  if (found.length || d.do === 'forget' || !h.me.open.length) return found;
  const own = new Set(h.me.medicines?.map((m) => m.id)), titles = h.me.open.filter((o) => !own.has(o.id)).slice(0, 20); if (!titles.length) return []; const r = await sender(h, sent)('match_thing', { words: mask.hide(d.gloss ? `${query} (${d.gloss})` : query).slice(0, 200), things: lines(titles.map((t, i) => `T${i + 1} ${mask.hide(t.name).slice(0, 100)}`), 1600) }, titles.map((t, row) => ({ field: 'things', row, of: [t.id] })));
  const id = r.ok ? (r.out as { id?: unknown })?.id : ''; const t = typeof id === 'string' && /^T\d+$/.test(id) ? titles[+id.slice(1) - 1] : undefined; return t ? [t] : [];
}
/** "Move yoga", and nobody said to which day. */
export async function whichDay(d: Deed, said: string, h: Hands, v: Voice): Promise<{ text: string; options: Option[]; pending: Pending }> {
  const may = (await phraseOf(said, h))?.found, days = may && !may.both ? may.could?.filter((x) => x !== h.stands?.(d.id ?? '')?.turns[0]?.day) : undefined; if (days?.length) { const { week: _, month: __, ...rest } = d.when; return { text: say('whichDay', { thing: d.what }, v), options: [...days.map((day, i) => ({ key: `d${i + 1}`, label: cap(h.f.day(day, { from: h.me.today })), deeds: [{ ...d, when: { ...rest, day } }] })), { key: 'leave', label: say('leaveIt', {}, v) }], pending: { deed: { ...d, when: rest }, need: 'day' } }; }
  const x = (await daysSaid()).placesIn(said, h.me.today).places.find((y) => y.whole), to: Deed['when'] = !x ? {} : x.to === addDays(x.from, 6) ? { week: x.from } : { month: x.from.slice(0, 7) }; return { text: say('whichDay', { thing: d.what }, v), options: daysFor({ ...d, when: { ...d.when, ...to } }, h, v), pending: { deed: d, need: 'day' } };
}
function missing(d: Deed, h: Hands, v: Voice, wonder: (t: string, o: Option[]) => void, p: Plan): void {
  const words = (IT.test(d.what.trim()) ? '' : d.what) || d.who?.name || '';
  if (!words || d.do === 'correct') { const own = new Set(h.me.medicines?.map((m) => m.id)), open = h.me.open.filter((o) => !own.has(o.id)).slice(0, 5); if (d.do !== 'correct' && open.length) wonder(say('whichOne', {}, v), open.map((n, i) => ({ key: `o${i + 1}`, which: { as: n.name, all: [n.name] }, label: n.note ? `${n.name}, ${n.note}` : n.name, deeds: [{ ...d, id: n.id, what: n.name }] }))); else p.line = say('couldNotFile', {}, plainVoice(v)); return; }
  if (d.do === 'move' || d.do === 'done') wonder(say('noSuchThing', { words }, v), [{ key: 'add', label: say('addIt', {}, v), deeds: [{ ...d, do: d.do === 'move' ? 'task' : 'done' }] }, { key: 'leave', label: say('leaveIt', {}, v) }]);
  else { p.line = say('notOnList', { words }, plainVoice(v)); p.absent = [...p.absent ?? [], p.line]; }
}
function taskOrMoney(said: string, h: Hands, v: Voice): { state: 'asking'; question: NonNullable<Answer['question']> } {
  const what = said.slice(0, 200), spend: Deed = { do: 'spend', what, when: { day: h.me.today } };
  return { state: 'asking', question: { text: say('taskOrMoney', {}, plainVoice(v)), options: [
    { key: 'task', label: say('aTask', {}, v), deeds: [{ do: 'task', what, when: {} }] }, { key: 'money', label: say('someMoney', {}, v), pending: { deed: spend, need: 'amount' } }, { key: 'words', label: say('onlyWords', {}, v) }] } };
}
/** "Weight 64.1", and no unit said: kilos, and the answer says so. Where people also weigh in pounds, or the figure is one that kilos seldom reach, it is asked. */
function bodyWeight(d: Deed, currency: string): Deed['measure'] | 'ask' {
  const m = d.measure; if (!m?.n || !/^[\d,.]+$/.test(m.text) || !/^(?:my |mera |meri )?(?:weight|weigh(?:ed)?|wazan)$/i.test(d.what.trim())) return undefined;
  const n = +m.text.replace(/,/g, ''); return n < 25 ? undefined : currency === 'USD' || currency === 'GBP' || n > 150 ? 'ask' : parseMeasure(`${m.text} kg`) ?? undefined;
}
/** "138 bucks", said where no money is called that. Guessed, it would stand in the records as rupees or dollars that nobody spent. */
const whichMoney = (d: Deed, among: Money[], h: Hands, v: Voice): { text: string; options: Option[] } => ({ text: say('whichMoney', {}, plainVoice(v)), options: [...new Map([...among, { minor: among[0].minor, currency: h.me.currency }].map((m) => [m.currency, m])).values()].slice(0, 5).map((m) => ({ key: m.currency.toLowerCase(), label: h.f.money(m.minor, m.currency), deeds: [{ ...d, money: m }] })) });
const firstAfter = (d: string): string => (d.slice(5, 7) === '12' ? `${+d.slice(0, 4) + 1}-01-01` : `${d.slice(0, 5)}${String(+d.slice(5, 7) + 1).padStart(2, '0')}-01`);
const aboutWhat = (said: string, v: Voice) => [say(askBack(said), {}, plainVoice(v)), onlyEnglish(v)].filter(Boolean).join(' ');
export function ask(p: Exclude<Pending, Wished>, v: Voice, base: Answer): Answer {
  if (p.need === 'many') return allOfToday(p.said, base, v);
  const text = p.need === 'what' ? p.when ? say('remindWhat', {}, v) : aboutWhat(p.said, v) : p.need === 'amount' ? say('howMuch', {}, v) : p.need === 'who' ? say('whoWasIt', {}, v) : p.need === 'time' ? say(p.times ? 'whichTimes' : 'whatTime', { thing: cap(p.deed.dose || p.deed.what) }, v) : say('whichDay', { thing: inSentence(p.deed.what) || thisOne(v) }, v);
  return { ...base, state: 'asking', question: { text, options: p.need === 'time' ? none(p, v) : [], pending: p, ...(p.need === 'time' && p.deed.do === 'task' ? { rings: p.rings ?? [] } : {}) } };
}
/** The deed with its hour. With no day and no rhythm said, a medicine is every day's. */
/** No day was said, so it is every day's. The line says so, and one tap makes it only today's. No question more: it is filed, and it rings. */
const onlyToday = async (a: Answer, dose: Deed, h: Hands, v: Voice): Promise<Answer> => (await import('./todays.ts').catch(() => undefined))?.onlyToday(a, dose, h, v) ?? a;
/** `days`: for so many days, counted from the first dose. After its hour today that one is tomorrow's. */
export const atHour = (d: Deed, at: string, h: Hands, days?: number): Deed => { const now = h.me.now.slice(0, 10), over = at <= h.me.now.slice(11, 16), { part: _, ...when } = { ...d.when, ...(days ? { untilDay: addDays(now, days - 1 + (over ? 1 : 0)) } : {}) }, open = !d.repeat && !when.day, once = open && !d.dose && (d.do === 'task' || d.do === 'event'); return { ...d, ...(open && d.dose && d.do === 'task' ? { repeat: 'daily' as const } : {}), when: { ...when, ...(once ? { day: over ? addDays(now, 1) : now } : {}), at: at as NonNullable<Deed['when']['at']> } }; };
/** Said so late that every usual hour of today is over: the next one that is left, and never one that has gone. */
export const stillToday = (now: string): string[] => ['21:00', '22:00', '23:00', '23:45'].filter((at) => at > now).slice(0, 1);
/** The hours people mean by a part of the day. They are buttons and no proposal: none is chosen, and there is always another. */
const USUAL = { morning: ['07:00', '08:00', '09:00'], afternoon: ['13:00', '14:00', '15:00'], evening: ['18:00', '19:00', '20:00'], night: ['20:00', '21:00', '22:00'] } as const, EACH = { morning: 'eachMorning', afternoon: 'eachAfternoon', evening: 'eachEvening', night: 'eachNight' } as const;
/** `said`: an hour that was said and can be read two ways, so these two are offered and no other. Whoever needs this question calls it, and draws nothing of its own.
 *  "At what time?", with one tap for an answer where a part of the day was said. An hour of today that has passed is not offered. */
/** What else the sentence filed. Its other day of every month gets the same hour, or it would never ring (#155). */
export const alsoAt = (p: Extract<Pending, { need: 'time' }>, at: string): Deed[] => (p.beside ?? []).map((b) => (b.repeat === 'monthly' && b.what === p.deed.what && !b.when.at ? { ...b, when: { ...b.when, at: at as NonNullable<Deed['when']['at']> } } : b));
export function askTime(p: Extract<Pending, { need: 'time' }>, h: Hands, v: Voice, said: string[] = []): { text: string; options: Option[]; pending: Pending; rings?: string[] } {
  const quiet = plainVoice(v), part = p.times ? undefined : p.deed.when.part, today = p.deed.when.day === h.me.today && h.me.now.slice(0, 10) === h.me.today, hours = said.length ? said : part ? ((left: string[]) => (left.length ? left : stillToday(h.me.now.slice(11, 16))))(USUAL[part].filter((at) => !today || at > h.me.now.slice(11, 16))) : [];
  // It rings at the hours that were said. With only a part of the day it rings at the first of its usual ones, and what rings is the question.
  const task = p.deed.do === 'task', rings = said.length ? said : part ? hours.slice(0, 1) : p.rings ?? [], on = { ...p, ...(task ? { rings } : {}) }, open = p.every || p.unsure || p.like || p.often || !plainDose(p.deed) ? { time: { ...(p.often ? { often: p.often } : {}), ...(p.every ? { every: true as const } : {}), ...(p.unsure ? { unsure: true as const } : {}), ...(p.like ? { like: p.like } : {}) } } : {};
  return { text: part && !said.length && p.deed.repeat === 'daily' && !hasDays(p.deed) ? say(EACH[part], {}, quiet) : say(p.times ? 'whichTimes' : 'whatTime', { thing: cap(p.deed.dose || p.deed.what) }, quiet), pending: on, ...(task ? { rings } : {}),
    options: [...(hours.length ? [...hours.map((at) => ({ key: `h${at.slice(0, 2)}`, label: !p.often && (hasDays(p.deed) || (p.deed.dose && !plainDose(p.deed))) ? does(h.f.clock(`${h.me.today}T${at}`), atHour(p.deed, at, h, p.days), h, v) : h.f.clock(`${h.me.today}T${at}`), deeds: [...alsoAt(p, at), atHour(p.deed, at, h, p.days)], ...(p.filed ? { instead: true as const } : {}), ...open })), { key: 'other', label: say('anotherTime', {}, v), pending: on }] : []), ...none(p, v)] };
}
/** The hours that follow from the first one. */
const stepped = (first: string, step: number): string[] => Array.from({ length: 24 / step }, (_, i) => `${String((+first.slice(0, 2) + i * step) % 24).padStart(2, '0')}${first.slice(2)}`);
export function eachStep(p: Extract<Pending, { need: 'time' }>, firsts: string[], h: Hands, v: Voice): { text: string; options: Option[]; pending: Pending; rings: string[] } {
  const said = firsts.length < 3, options = firsts.map((at) => { const all = stepped(at, p.step!), deeds = all.map((x) => atHour(p.deed, x, h, p.days)); return { key: `h${at.slice(0, 2)}`, label: does(all.map((x) => h.f.clock(`${h.me.today}T${x}`)).join(', '), deeds[0], h, v), deeds, ...(p.like ? { time: { like: p.like } } : {}) }; }), pending = { ...p, rings: said ? firsts : [] } as Pending;
  return { text: say('whenFirst', { thing: cap(p.deed.dose || p.deed.what) }, plainVoice(v)), options: [...options, { key: 'other', label: say('anotherTime', {}, v), pending }, ...none(p, v)], pending, rings: said ? firsts : [] };
}
/** The way out beside the hours: the words stay, and nothing is filed. */
export const none = (p: Extract<Pending, { need: 'time' }>, v: Voice): Option[] => (p.deed.do === 'task' || p.filed ? [{ key: 'none', label: say('noReminder', {}, v), stands: true }] : []);
/** The answer to "At what time?". Eight is of the morning or of the evening, and which one is asked too. */
async function atWhatTime(text: string, p: Extract<Pending, { need: 'time' }>, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  if (p.month) return (await eachDays()).onMonthDay(text, p, h, v, keep);
  // "Every Sunday, is that right?" "No, every day."
  if (p.right && p.deed.dose && text.split(/\s+/).length < 9) { const x = (await keptDays()).everyDayAnswer(text, p, h, v); if (x) return 'q' in x ? { ...await filed(x.deeds, x.q, h, plainVoice(v), keep), answers: true } : { ...nothing(keep), state: 'asking', question: x.question, answers: true }; }
  if (!isRequest(text) || text.split(/\s+/).length > 12 || saysMedicine(text) || !timeOnly(text)) return undefined; const all = hoursIn(text, p.deed.when.part), quiet = plainVoice(v); if (!all.length) return undefined;
  // "Tomorrow at 5": the day that is said with the hour counts too, and is not lost.
  if (!p.deed.repeat && !p.times && daySaid(text)) { const day = resolveDay((await gate()).dayOfIt(act('task', {}), text, h.me.today).x.day, h.me.today)?.day ?? (/(?<![\p{L}\p{M}])(?:kal|repu|कल|రేపు|amanhã|demain|domani)(?![\p{L}\p{M}])/iu.test(text) ? addDays(h.me.now.slice(0, 10), 1) : /(?<![\p{L}\p{M}])(?:aaj|ivala|eeroju|आज|ఈరోజు|ఇవాళ|today|tonight|hoy|hoje|heute|oggi)(?![\p{L}\p{M}])/iu.test(text) ? h.me.now.slice(0, 10) : /(?<![\p{L}\p{M}])(?:parso|parson|परसों|ellundi|ఎల్లుండి)(?![\p{L}\p{M}])/iu.test(text) ? addDays(h.me.now.slice(0, 10), 2) : undefined); if (!day) return undefined; p = { ...p, deed: { ...p.deed, when: { ...p.deed.when, day } } }; }
  const got = atHours(p, all, h, v); return 'deeds' in got ? filed(got.deeds, p, h, quiet, keep, p.filed ? h.me.askedChange : undefined).then((a) => ({ ...a, answers: true as const })) : { ...nothing(keep), state: 'asking', question: got.question, answers: true };
}
/** Are these words an exception and nothing more, so that nothing of them is left to say? */
const spoken = (over: string, placesIn: typeof import('./days-said.ts').placesIn, today: Day): boolean => { const { places, loose } = placesIn(over, today), days = new Set<number>(); for (const x of places) for (let k = x.i; k <= x.end; k++) days.add(k); return !loose.length && [...over.normalize('NFC').matchAll(/[\p{L}\p{M}]+|\d+/gu)].every((m, k) => days.has(k) || /^(?:but|except|excluding|not|nor|and|or|on|the|in|this|only|no|ko|nahi+n?|chhodkar|ke|alawa|siwa|from|to|till|until|through|vom|bis|zum|del|al|a|au|du|ao|dal|se|tak|excepto|exceto|sauf|außer|ausser|tranne|salvo|menos|aber|nicht|am|el|le|il|em|en|y|e|et|und|de|di)$/iu.test(m[0])); };
/** Days to tap for something that moves into a week or a month, or to no day that was said: its own weekday first. */
export function daysFor(d: Deed, h: Hands, v: Voice): Option[] {
  const today = h.me.today, { week, month, ...rest } = d.when, stands = d.id ? h.stands?.(d.id)?.turns[0]?.day : undefined, own = dow(stands ?? today), ahead = (a: Day, n: number) => Array.from({ length: n }, (_, i) => addDays(a, i)).filter((x) => x > today && x !== stands);
  const days = week ? ahead(week, 7).sort((a, b) => Number(dow(b) === own) - Number(dow(a) === own) || Number([0, 6].includes(dow(a))) - Number([0, 6].includes(dow(b))) || (a < b ? -1 : 1)) : month ? ahead(`${month}-01`, 31).filter((x) => x.startsWith(month) && dow(x) === own) : ahead(today, 6);
  return days.length ? [...days.slice(0, 5).map((day, i) => ({ key: `d${i + 1}`, label: cap(h.f.day(day, { from: today })), deeds: [{ ...d, when: { ...rest, day } }] })), { key: 'leave', label: say('leaveIt', {}, v) }] : [];
}
/** Somebody asked to be reminded, and nothing would ring: no hour was said, or none could be read. "Kept" is then half an answer. It stands on the list, the line says that it does not ring yet, and an hour is one tap.
 *  `heard`: an hour was said, though nobody asked in so many words. The same question stands on the day until it is answered, and rings once itself. */
export async function silent(a: Answer, deeds: Deed[], whole: string, h: Hands, v: Voice, heard = false, aside = '', own?: Map<string, string>): Promise<Answer> {
  const i = deeds.findIndex((d) => (d.do === 'task' || d.do === 'event') && !d.dose && !d.when.at && !d.when.untilDay && !d.when.week && !d.when.month), d = deeds[i]; if (!d || (h.me.reminded !== undefined && d.when.day && h.me.reminded % 1440 === 0) || a.state !== 'done' || !(heard || reminds(whole) || h.me.reminded !== undefined) || (d.when.day && d.when.day < h.me.today)) return a;
  // How often stands in the words, and nobody took it: today or tomorrow would be a wrong day (#149).
  if (!d.repeat && !d.when.day) { const often = (await gate()).daysOf(own?.get(d.what) || whole, h.me.today); if (often && !often.dates) { const q = (await ifDays())?.hourOfThem(d, often, own?.get(d.what) || whole, h, v); if (q) return { ...a, state: 'asking', line: undefined, question: q }; } }
  // Of several things said in one breath, only its own words say when it is.
  const said = own?.get(d.what) ?? whole, { part: _, ...rest } = d.when, told = CLOCK.test(said) && hoursIn(said).length ? hoursIn(`${CLOCK.exec(said)![0]} ${partSaid(said) ?? mealPart(said) ?? ''}`) : [], mine = told.length === 1 ? told[0] : [], part = d.when.part ?? partSaid(said), beside = deeds.filter((_, k) => k !== i), today = h.me.now.slice(0, 10), now = h.me.now.slice(11, 16);
  const p: Extract<Pending, { need: 'time' }> = { deed: { ...d, when: { ...rest, ...(!rest.day && !d.repeat && TOMORROW.test(said) ? { day: addDays(h.me.today, 1) } : {}) } }, need: 'time', filed: true, ...(beside.length ? { beside } : {}) }, could = mine.length ? mine : part ? USUAL[part] : ANY;
  // With no day said, the next time that hour comes is meant, and the soonest stands first.
  const loose = !p.deed.when.day && !d.repeat; const near = loose && h.me.reminded === undefined && !part && !mine.length ? await nearRules() : undefined; if (near) return { ...a, state: 'asking', line: undefined, question: ((q) => (aside ? { ...q, text: `${aside} ${q.text}` } : q))(near.nearFirst(p, h, v)) };
  const ahead = loose ? [...could.filter((at) => at > now), ...could.filter((at) => at <= now)] : ((left: readonly string[]) => (left.length ? left : stillToday(now)))(could.filter((at) => p.deed.when.day !== today || at > now)), q = askTime(p, h, v, [...ahead]);
  const options = q.options.map((o) => (!d.when.day && !d.repeat && o.deeds ? { ...o, label: cap(whenText(o.deeds.find((x) => x.what === d.what)!.when, h, v)) } : o)); return { ...a, state: 'asking', line: undefined, question: { ...(mine.length ? q : part && ahead.length ? withoutHour(q, [ahead[0]]) : withoutHour(q)), options, text: [aside, d.but && butNot(d, h, v), h.me.reminded !== undefined ? say('whatTime', { thing: cap(d.what) }, plainVoice(v)) : say('ringsNot', {}, plainVoice(v))].filter(Boolean).join(' ') } };
}
/** Hours that nobody said are buttons only. What rings until there is an answer is the question, once. */
export const withoutHour = (q: ReturnType<typeof askTime>, rings: string[] = []): ReturnType<typeof askTime> => { const pending = { ...q.pending, rings } as Pending; return { ...q, pending, rings, options: q.options.map((o) => (o.pending ? { ...o, pending } : o)) }; };
/** Scripts in which no hour is read here. What only a model gives is asked once, with that hour on the button. */
export const NO_HOURS = /[\p{Script=Georgian}\p{Script=Armenian}\p{Script=Khmer}\p{Script=Lao}\p{Script=Myanmar}\p{Script=Sinhala}\p{Script=Tibetan}\p{Script=Mongolian}\p{Script=Thaana}]/u;
/** A day that stood where no rule could read it. "Kal" is tomorrow for something still to be done. */
const TOMORROW = /(?<!\p{L})(?:tomorrow|kal|amanhã|demain|domani|morgen)(?!\p{L})/iu;
export const ANY = ['09:00', '13:00', '18:00'], TABLETS = ['08:00', '14:00', '20:00'];
/** What was filed at an hour, and what is still open about it: whether it is a medicine, or else the one day. */
export async function filed(deeds: Deed[], o: { every?: true; unsure?: true; like?: string[]; often?: string }, h: Hands, v: Voice, keep: string, before?: string, yes = false): Promise<Answer> {
  if (o.often && deeds[0]?.dose) return { ...nothing(keep), state: 'asking', question: (await doseSaid()).howOften(deeds, o.often, h, v, o.like) };
  if (o.like?.length && deeds[0]?.dose) return { ...nothing(keep), state: 'asking', question: (await doseSaid()).thisOrNew(deeds[0], deeds, o.like, !!o.every, v) };
  const was = !yes && deeds[0]?.dose && h.me.before?.length && (await keptDays()).askOwn(deeds, keep, h, v); if (was && !was.rest.length) return { ...nothing(keep), state: 'asking', question: was.question };
  if (!yes && deeds[0]?.dose && !atOnce(deeds)) return { ...nothing(keep), state: 'asking', question: (await keptDays()).isRight(deeds, h, v) };
  const a = await commit(deeds.map(chosen), h, v, keep, [], before), [d] = deeds; if (a.question || deeds.length !== 1 || d.do !== 'task') return a; if (!o.unsure) return o.every ? onlyToday(a, d, h, v) : a;
  const { dose: _, ...plain } = d; return { ...a, state: 'asking', question: isIt(d.dose ?? d.what, plain, v) };
}
/** Simply every day, with no first day and no last one. Anything else is said back in full and asked before it rings, whoever read it: a weekly medicine that rings every day can kill (the lead, issue 73). */
const plainDose = (d: Deed): boolean => !d.dose || ((!d.repeat || d.repeat === 'daily') && !d.days && !d.when.day && !d.when.untilDay);
/** One dose on one day, with its day and its hour said and nothing that repeats, is filed at once too, and the answer says that it is this once (the lead, 23 December). */
const atOnce = (deeds: Deed[]): boolean => plainDose(deeds[0]) || (deeds.length === 1 && !!deeds[0].when.day && !!deeds[0].when.at && !deeds[0].when.untilDay && !deeds[0].repeat && !deeds[0].days);
/** Today, or tomorrow when the hour has passed: the day from which it is counted. */
export const since = (d: Deed, h: Hands): string => { const now = h.me.now.slice(0, 10); return d.when.at && d.when.at <= h.me.now.slice(11, 16) ? addDays(now, 1) : now; };
/** Two hours of one medicine that does not come every day fall on the same days. Each by itself would begin at its own next hour: the morning on Wednesday and the evening on Tuesday, for good. */
export function oneStart(all: Deed[], h: Hands): Deed[] {
  const often = (d: Deed) => d.dose && d.do === 'task' && d.repeat && !d.when.day && (d.days || d.repeat !== 'daily') && d.when.at, mine = all.filter(often); if (mine.length < 2) return all;
  const last = new Map<string, string>(); for (const d of mine) { const k = fold(d.dose!), day = since(d, h); if (day > (last.get(k) ?? '')) last.set(k, day); }
  return all.map((d) => (often(d) && mine.filter((x) => fold(x.dose!) === fold(d.dose!)).length > 1 ? { ...d, when: { ...d.when, day: last.get(fold(d.dose!)) as NonNullable<Deed['when']['day']> } } : d));
}
export const timesOf = (deeds: Deed[], h: Hands): string => [...new Set(deeds.map((d) => h.f.clock(`${h.me.today}T${d.when.at}`)))].join(', ');
/** The words that say on which days a medicine rings (own-words.ts). */
export const daysWords = async (x: Act, whole: string, each: Own | undefined, i: number, h: Hands): Promise<string> => (each ? (await import('./own-words.ts')).dayWords(x, whole, each, i, h.me.today, (await gate()).daysOf) : whole);
/** For what is no medicine: how often, with what each answer files on the button. */
const eachOften = (d: Deed, h: Hands, v: Voice): Option[] => { const { days: _, repeat: __, ...rest } = d; return ([['week', { repeat: 'weekly', days: { weeks: 1 } }], ['weeks', { repeat: 'weekly', days: { weeks: 2 } }], ['month', { repeat: 'monthly', days: { months: 1 } }], ['daily', { repeat: 'daily' }]] as [string, Pick<Deed, 'repeat' | 'days'>][]).map(([key, how]) => { const deed = counted({ ...rest, ...how }, since(d, h)); return { key, label: deed.when.at ? does(h.f.clock(`${h.me.today}T${deed.when.at}`), deed, h, v) : cap(daysText(deed, h, v)), deeds: [deed] }; }); };
/** How often something comes is what the person said, and not what fits into one word of a reader: "every Monday and Thursday", "every three months". Only where one act alone comes again, or the days could go to the wrong one. */
async function comesAgain(r: Reading, x: Act, said: string, h: Hands, own?: string): Promise<{ odd?: string; over?: string; dates?: true; other?: Rhythm } & Rhythm | undefined> {
  if ('tier' in r) { const { days, over, lost, dates } = r as Read; return days || over || dates ? { ...days, ...(dates ? { on: dates, dates: true as const } : {}), ...(over ? lost ? { odd: over } : { over } : {}) } : undefined; }
  const of = (a: Act) => ['task', 'event', 'spend', 'receive'].includes(a.do), again = r.acts.filter((a) => of(a) && a.repeat);
  // Its own words, where they say the same kind of rhythm as the reader does. "No Sundays" is not every Sunday, and the "weekly" of a weekly report is no rhythm.
  if (own && of(x) && x.repeat) {
    // "Both until 25 January", "from 4 January": the reader has them, and its own words may not.
    const until = x.until ? resolveDay(x.until, h.me.today)?.day : undefined, from = /^\d{4}-\d\d-\d\d$/.test(x.day) ? x.day as Day : undefined, framed = <R extends Rhythm>(m: R): R => ({ ...(from ? { from } : {}), ...(until ? { until } : {}), ...m });
    const g = await gate(), { DAILY, LESS } = await import('./own-words.ts'), daily = DAILY.test(own) && !g.daysOf(own, h.me.today), fits = (m?: Rhythm & { odd?: string }) => (m && !m.odd && (x.repeat === 'weekly' ? m.on || m.weeks : x.repeat === 'monthly' ? m.months : m.every || (m.on?.length ?? 0) > 2) ? m : undefined), mine = fits(g.rhythmOf(x, own, h.me.today)); if (mine) return framed(mine);
    // "Every Monday and Thursday water the plants and feed the cat": it says none of its own, and the reader gave both the same.
    const both = !daily && !g.daysOf(own, h.me.today) && again.some((a) => a !== x && a.repeat === x.repeat && a.day === x.day) ? fits(g.rhythmOf(x, said, h.me.today)) : undefined; if (both) return framed(both);
    // Said to be every day in its own words: the Sunday beside it is the other thing's.
    if (daily && !LESS.test(said)) return undefined;
  }
  if (!of(x) || (!x.repeat && !saysWhen(said)) || (again.length ? again.length > 1 || again[0] !== x : r.acts.length > 1)) return undefined;
  return (await gate()).rhythmOf(x, x.amount ? (await oftenRules())?.perSum(said) ?? said : said, h.me.today);
}
/** "Is it a medicine?" It is filed as one until they say no. */
const isIt = (name: string, plain: Deed, v: Voice): { text: string; options: Option[] } => ({ text: say('isMedicine', { thing: cap(name.replace(/^(\S+) (?:tablets?|pills?|capsules?|medicines?)$/i, '$1')) }, plainVoice(v)), options: [{ key: 'yes', label: say('yesMedicine', {}, v), stands: true }, { key: 'no', label: say('noMedicine', {}, v), deeds: [plain.do === 'event' ? { ...plain, do: 'task' } : plain], instead: true }] });
/** The hours that were said for a medicine, one entry for each, with two in it when it can be of the morning or of the evening (`hoursIn`): what is to be written down, or the question with its buttons. */
export function atHours(p: Extract<Pending, { need: 'time' }>, hours: string[][], h: Hands, v: Voice): { deeds: Deed[] } | { question: { text: string; options: Option[]; pending: Pending; rings?: string[] } } {
  if (p.step && hours.length === 1) { const sets = new Map(hours[0].map((at) => [stepped(at, p.step!).sort().join(), at])); return sets.size === 1 ? { deeds: stepped([...sets.values()][0], p.step).map((at) => atHour(p.deed, at, h, p.days)) } : { question: eachStep(p, [...sets.values()], h, v) }; }
  if (!hours.length || hours.length < (p.times ?? 1) || hours.length > 4) return { question: askTime(p, h, v) }; const once = p.deed.when.day === h.me.today && !p.deed.repeat && h.me.now.slice(0, 10) === h.me.today;
  // One that is only for today cannot mean an hour that has passed.
  const all = hours.map((x) => { const left = once && x.length > 1 ? x.filter((at) => at > h.me.now.slice(11, 16)) : x; return left.length ? left : x; });
  if (all.every((x) => x.length === 1)) return { deeds: [...alsoAt(p, all[0][0]), ...all.map((x) => atHour(p.deed, x[0], h, p.days))] }; if (all.length === 1) return { question: askTime(p, h, v, all[0]) };
  // With two hours, the first goes with the morning and the second with the evening.
  const ats = [...new Set(all.map((x, i) => x.length === 1 ? x[0] : i ? x[1] : x[0]))]; const q = askTime({ ...p, rings: ats }, h, v); return { question: { ...q, options: [{ key: 't1', label: ats.map((at) => h.f.clock(`${h.me.today}T${at}`)).join(', '), deeds: [...(p.beside ?? []), ...ats.map((at) => atHour(p.deed, at, h, p.days))], ...(p.filed ? { instead: true as const } : {}), ...(p.like ? { time: { like: p.like } } : {}) }, { key: 'other', label: say('anotherTime', {}, v), pending: q.pending }, ...none(p, v)] } };
}
/** The last turn asked for one thing, and this is it: "450", "Saturday", "Kiran". Anything longer is a new sentence. */
/** "1.200" where a point is no mark for thousands: ₹1,200 or ₹1.20, and nobody can tell which. Both are offered. */
function thousandth(amount: string, currency: string): Money[] | undefined {
  const m = /^\D*(\d{1,3})\.(\d{3})(?![\d.,]| ?(?:k|lakh|lac|crore|thousand))/i.exec(amount); if (!m || decimals(currency) !== 2 || parseAmount(m[0], currency)?.minor === +`${m[1]}${m[2]}` * 100) return undefined;
  return [parseAmount(`${m[1]}${m[2]}`, currency), parseAmount(m[0], currency)].flatMap((x) => (x ? [{ minor: x.minor, currency: x.currency }] : []));
}
function fillIn(text: string, p: Exclude<Pending, { need: 'what' } | { need: 'time' } | { need: 'many' } | { need: 'wish' }>, h: Hands): Deed | undefined {
  const t = text.replace(/[.!]+$/, '').trim();
  if (p.need === 'amount') { const money = parseAmount(t, h.me.currency); return money && money.minor < 10 ** (12 + decimals(money.currency)) ? { ...p.deed, money } : undefined; }
  if (p.need === 'who') return /^[\p{L}\p{M}][\p{L}\p{M}.' -]{1,30}$/u.test(t) && t.split(' ').length <= 2 ? { ...p.deed, who: { name: t, ...((x) => (x ? { id: x.id } : {}))(h.me.people.find((x) => x.name.toLowerCase() === t.toLowerCase())) } } : undefined;
  const day = t.toLowerCase().replace(/^(on|this) /, '').replace(/^next /, 'next-').replace(/^aaj$/, 'today'), w = resolveDay(day, h.me.today), { week, month: _, ...rest } = p.deed.when; if (!w || !Object.keys(w).length || (w.day && w.day < h.me.today && ['task', 'event', 'move'].includes(p.deed.do))) return undefined;
  // "To next week", and then "Tuesday": the Tuesday of that week, and not tomorrow.
  const its = week && w.day && w.day < week && (WEEKDAYS as readonly string[]).some((x) => day.startsWith(x)) ? { day: addDays(week, (dow(w.day) + 6) % 7) } : w; return { ...p.deed, when: { ...rest, ...its } };
}

// ---- Doing it

export async function carryOut(r: Reading, said: string, h: Hands, mask: Mask, v: Voice, words: string, sent: Answer['sent'], heard = false): Promise<Answer> {
  const who = r.acts.find((x) => x.do === 'cannot' && x.what === 'who'), person = who && h.me.people.find((x) => x.name === who.who);
  if (person) { const acts = r.acts.filter((x) => x !== who), base: Answer = acts.length ? await carryOut({ ...r, acts }, said, h, mask, v, words, sent, heard) : { ...nothing(words), state: 'done', sent }; return base.state === 'done' ? asksWho(person, base, v, plainVoice(v)) : base; }
  const a = await done(r, said, h, mask, v, words, sent, heard), wish = wishIn(r, said, v); return wish && a.state === 'done' ? { ...a, wish } : a;
}
/** Did they ask for something that Vidura may well do one day? Only when all that was declined in the sentence is of that kind, and nothing in it is tender. When in doubt, nothing. */
function wishIn(r: Reading, said: string, v: Voice): Wish | undefined {
  const no = r.acts.filter((a) => a.do === 'cannot').map((a) => a.what.toLowerCase()); if (tender(said) || grief(said) || uneasy(said) || guard(said)) return undefined;
  return no.length ? (no.every((x) => (WISHES as readonly string[]).includes(x)) ? no[0] as Wish : undefined) : v.reads && named(v.reads) ? 'language' : undefined;
}
async function done(r: Reading, said: string, h: Hands, mask: Mask, v: Voice, words: string, sent: Answer['sent'], heard = false): Promise<Answer> {
  const keep = unwritten(words, r.loose);
  if (r.acts.some((a) => a.do === 'care' || tooMany(a, said, h.me.medicines, namesOf(h.me)))) return { ...care(keep, h, v), sent };
  if (r.unclear) return { ...nothing(keep), sent, state: 'asking', question: (await doseSaid()).whichTablet(said, v) };
  const p = await resolve(r, said, h, mask, v, sent), quiet = plainVoice(v), also = p.also?.map((x) => say(p.deeds.length ? 'notThere' : 'notThen', x, quiet)).join(' '), first = p.cannot[0], base = { ...nothing(keep), sent };
  if (p.undo && !p.deeds.length) return { ...base, ...await takenBack(h, v) };
  if (heard) for (const d of p.deeds) d.heard = true;
  const refusal = first && [refuse(first, said, p.deeds, h, first.what === 'medical' ? quiet : v), onList(first, p.deeds, h, v)].filter(Boolean).join(' ');
  if (p.deeds.length && p.lost) p.over ??= p.lost;
  // A number, an hour, a sum or a share of the sentence that stands in no entry (#182): put back where the words leave no doubt, and else named. Not where a question looks at the words anyway, or something was declined.
  let left = ''; if (!('tier' in r) && p.deeds.length && !p.queries.length && !p.question && !p.cannot.length && !p.over && !r.loose && FIGURE.test(keep)) { const m = await import('./left-out.ts').catch(() => undefined); if (m) { p.deeds = m.putBack(keep, p.deeds); left = m.leftOutOf(keep, p.deeds).join(', '); } else p.unlooked = true; }
  // A reader that made work of it, on days that come again: the same record, and nothing that stands at an hour (#148). Where it left the end out, the words have it.
  if (h.worksAt && p.deeds.length > 0 && p.deeds.length < 3 && !p.queries.length && !p.question && p.deeds.every((d) => d.repeat && d.do !== 'drop' && d.what === p.deeds[0].what && JSON.stringify(d.days) === JSON.stringify(p.deeds[0].days) && d.repeat === p.deeds[0].repeat) && SAYS_WORK.test(said)) {
    const [d, d2] = p.deeds, on = d.days?.on ?? (d.repeat === 'weekdays' ? [1, 2, 3, 4, 5] : d.repeat === 'daily' && !d.days ? [0, 1, 2, 3, 4, 5, 6] : undefined), named = on && /^(?:(?:i |go to |at |in |my |the )*)(?:work(?:ing)?|office|job|duty|shift|kaam)(?: hours?)?$/i.test(on.length > 3 ? d.what.trim().replace(/ (?:at|in|for) [\p{L} ]{2,40}$/iu, '') : d.what.trim());
    if (named) { const m = await import('./work-hours.ts'), mins = (c: string) => +c.slice(0, 2) * 60 + +c.slice(3, 5), of = (x: Deed) => (x.when.at && x.when.untilAt ? { at: x.when.at, minutes: (mins(x.when.untilAt) - mins(x.when.at) + 1440) % 1440 } : undefined), w = of(d) ?? (d2 ? undefined : m.hoursIn(said)), more = d2 && of(d2), fits8 = (x: { minutes: number } | undefined) => !!x && x.minutes >= 60 && x.minutes <= 960; if (fits8(w) && (!d2 || fits8(more))) { const all = { on, ...w!, ...(more ? { more } : {}) }, change = await h.worksAt(all); if (change) return { ...base, state: 'done', change, line: m.hoursLine(all, h.f.clock, v) }; } }
  }
  let fits = false;
  // Hours of work with a last day: their days are shown with it and without it, before anything is filed (#143).
  if (h.ahead && p.deeds.length && !p.queries.length && !p.question && !refusal && !also && !p.over && !r.loose && WORKS.test(said) && p.deeds.every((d) => d.do === 'task' && !d.id && !d.dose && !d.repeat && !d.days) && !tender(said) && !against(p.deeds, said, h).length) {
    // A plain task is filed at once, with its hours, and the look is a button on the answer: what was said must not hang on an answer that never comes (#148). Only what is taken on for somebody is looked at first.
    const { looksAhead, TAKES_ON } = await import('./work-said.ts'), xs = p.deeds.map((d) => looksAhead(d, false, said)), taken = TAKES_ON.test(said); if (xs.every((x) => !!x)) { if (taken && await h.ahead(xs)) return { ...base, state: 'done', opens: 'ahead' }; fits = !taken && xs.length === 1; }
  }
  let a: Answer = p.deeds.length ? await commit(p.deeds, h, tender(said) ? quiet : v, keep, sent) : { ...base, line: p.line ?? also }; if (fits && a.change && !a.question) a = { ...a, fits: true };
  if (p.unmarked?.length && p.deeds.length && a.line) a = { ...a, line: `${a.line} ${say('markedNot', { thing: p.unmarked.join(', ') }, quiet)}` };
  if (p.absent && p.deeds.length && a.line) a = { ...a, line: [a.line, ...p.absent].join(' ') };
  if (a.question) return p.question ? { ...a, question: asLine([...inLine(a.question), ...inLine(p.question)]) } : a;   // another hour of a medicine: instead, or as well?
  if (refusal) { const n = first.what === 'medical' ? h.never?.({ do: 'choice', what: said, when: {}, said }, 'unread') : undefined; a = { ...a, state: 'done', line: [n?.warn.length ? neverLine({ ...n, lifted: [] }, quiet) : '', refusal].filter(Boolean).join(' ') }; }
  // What was named and not touched is said beside what was done, or it would seem to be done as well.
  if (also && !refusal) { if (p.question) p.question = { ...p.question, text: `${also} ${p.question.text}` }; else if (a.line && p.deeds.length) a = { ...a, line: `${a.line} ${also}` }; }
  // A task that somebody outside has to carry out. No reader is trusted to say that it has not happened.
  const aside = refusal ? '' : p.over ? say('notUnderstood', { words: p.over }, quiet) : left ? say('detailLeft', { words: left }, quiet) : p.unlooked && p.deeds.length ? say('notAllChecked', {}, quiet) : '';
  if (aside) { const line = aside; if (p.question) p.question = { ...p.question, text: `${line} ${p.question.text}` }; else if (a.line) a = { ...a, line: `${a.line} ${line}` }; }
  if (!refusal && a.line) { const none = outward(said, p.deeds.filter((d) => d.do === 'task')); if (none.length) a = { ...a, line: [a.line, ...none.map((k) => say(k, {}, quiet))].join(' ') }; }
  // A number that nobody can name was left out. One question, and only when nothing more pressing is asked.
  if (r.loose && p.deeds.length && !p.question && !refusal) {
    const { texts, was } = r.loose, whole = p.deeds.map((d) => (Object.hasOwn(was, d.what) ? { ...d, what: was[d.what] } : d)), back = Object.keys(was).length ? whole : whole.map((d, i) => (i ? d : { ...d, what: `${d.what}, ${texts.join(', ')}` }));
    return { ...a, state: 'asking', question: { text: say('numberOut', {}, quiet), options: [{ key: 'leave', label: say('leaveOut', {}, v), stands: true }, { key: 'write', label: say('writeIt', {}, v), deeds: back, instead: true }] } };
  }
  if (p.everyDay && p.deeds.filter((d) => d.dose).length === 1 && !refusal && !p.queries.length) {
    // "Take the iron tablet at 7 pm and I paid 400 for lunch": that the tablet is every day's was in nobody's words (#116). It is said beside anything else too, with its hour: a medicine always is (confirm.ts).
    if (!p.question) return onlyToday(a, p.everyDay, h, v); return { ...a, state: 'asking', question: p.question };
  }
  if (p.question) return { ...a, state: 'asking', question: p.question, line: refusal ?? ((p.asksMedicine && p.deeds.length) || p.deeds.some(mayRing) ? a.line : p.deeds.length ? say('alsoKept', {}, quiet) : undefined) };
  // A goal is kept at once, and asks for the one thing that makes it a line: how much.
  const aim = heard ? undefined : p.deeds.find((d) => d.do === 'goal' && !d.money && !d.measure);
  if (aim && !p.queries.length) return { ...a, state: 'asking', question: { text: say('goalNoAmount', { thing: cap(aim.what) }, quiet), options: [], pending: { deed: aim, need: 'amount' } } };
  if (refusal && first.what.toLowerCase() === 'other' && !p.deeds.length) return { ...a, state: 'asking', question: offer(said, v) };
  if (p.queries.length) return answerIt(p.queries, said, h, mask, v, a, heard, first?.what === 'invest' ? refusal : undefined);
  if (p.now) return { ...a, state: 'done', line: a.change ? a.line : undefined, opens: 'whatNow' };
  if (p.help && !p.deeds.length && !refusal) return p.help.what === 'ai' || /\b(ai|bot|human|person|real|robot)\b/i.test(said) ? { ...a, state: 'done', line: say('iAmSoftware', {}, quiet) } : { ...a, state: 'done', line: say('couldSay', {}, quiet), opens: 'could' };
  if (!a.line && !a.question) a.line = say(p.deeds.length ? 'noted' : 'kept', {}, quiet);
  return heard ? a : silent(a, p.deeds, said, h, v, false, aside, p.own);
}

/** `sure`: the button said that it ends, or which day is left out. Else a medicine that would fall silent on words nobody understood is asked about first (stop-sure.ts). */
/** Something to do for somebody who must not have it, or a medicine of one's own that one must not have. It is filed all the same, and what stands on record is said once, word for word. Every road to a record leads through `commit`, so a yes to a question brings it too (proposal 064). */
export function against(deeds: Deed[], said: string, h: Hands): string[] {
  return [...new Set(deeds.filter((d) => d.do === 'task' || d.do === 'event').flatMap((d) => {
    const who = d.who && !d.who.self ? d.who : undefined, q: Query = { do: 'choice', what: d.what, ...(who ? { who } : {}), when: {}, said };
    return [...h.never?.(q, 'task')?.warn ?? [], ...(d.dose && !who ? h.never?.({ ...q, what: d.dose }, 'own')?.warn ?? [] : [])];
  }))];
}
/** Money that goes out or comes in again and again, and nobody has said yet how it stands to what is on record. */
export const paysAgain = (d: Deed): boolean => !!d.repeat && !!d.money && !d.beside && !d.dose && ['spend', 'receive', 'task', 'event'].includes(d.do);
/** Said at the end, whatever became of the line. It stands beside what was done, because a question that is answered goes, and takes its words with it; only "Only today" is an offer that holds the line itself. */
function warned(a: Answer, said: string, h: Hands): Answer {
  const { must, ...rest } = a, v = voiceFor(h.me.address, said), facts = must?.filter((w) => !a.line?.includes(w) && !a.question?.text.includes(w)) ?? []; if (!facts.length) return rest;
  const line = neverLine({ warn: facts, lifted: [], asked: false }, { ...plainVoice(v), reads: undefined, other: v.other } as Voice), q = rest.question;
  return q?.options.some((o) => o.key === 'once') && !rest.line ? { ...rest, question: { ...q, text: `${q.text} ${line}` } } : { ...rest, line: [rest.line, line].filter(Boolean).join(' ') };
}
/** How often a medicine rings now, whatever its hours. Empty: not at all. */
const howRings = (name: string, h: Hands): string => [...new Set((h.me.medicines ?? []).filter((m) => m.at && fold(m.name) === fold(name)).map((m) => JSON.stringify(m.often ?? 'daily')))].sort().join();
/** What was filed beside a question. Where something of it rings, it is named with its hour: "The rest is kept" would leave open whether the Crocin does (#141). */
const besides = (a: Answer | undefined, rest: Deed[], v: Voice): string | undefined => a && (rest.some(mayRing) && a.line ? a.line : say('alsoKept', {}, plainVoice(v)));
export async function commit(given: Deed[], h: Hands, v: Voice, keep: string, sent: Answer['sent'], instead?: string, sure = false): Promise<Answer> {
  // Not open for this person, whoever read the sentence: what is no medicine is filed, the rest stays a note. Without the rules for that, whatever may be one stays a note.
  if (h.me.noMedicines && given.some((d) => d.do !== 'note' && (d.id || nearOne(d.what, h.me, d)))) {
    const x = await notReady(), one = (d: Deed) => (x ? x.dosing(d, h.me) : d.do !== 'note' && (!!d.dose || nearOne(d.what, h.me))), rest = given.filter((d) => !one(d));
    if (rest.length < given.length) { const a = await commit([...rest, { do: 'note', what: keep, when: {} }], h, v, keep, sent, instead, sure); return x ? x.told(a, rest.length > 0, plainVoice(v)) : a; }
  }
  let all = oneStart(given, h); const drugs = !!h.me.medicines?.some((m) => m.at);
  if (drugs && !sure && all.some((d) => d.do === 'drop' || d.left)) { const x = (await stops()).firstHeard(all, keep, h, v); all = x.deeds; if (x.question && !all.length) return { ...nothing(keep), sent, state: 'asking', question: x.question }; if (x.kept) { const a = all.length ? await commit(all, h, v, keep, sent, instead) : { ...nothing(keep), sent }; return { ...a, state: a.question ? a.state : 'done', line: [a.line, x.kept].filter(Boolean).join(' ') }; } }
  // A weekly one that was stopped or is over, and now an hour alone: its own days are said back, and every day is a button beside them (#141).
  if (!sure && h.me.before?.length) { const x = (await keptDays()).askOwn(all, keep, h, v); if (x) {
    const q = x.question, a = x.rest.length ? await commit(x.rest, h, v, keep, sent, instead) : undefined;
    return { ...a ?? { ...nothing(keep), sent }, state: 'asking', question: a?.question ? { ...q, next: [a.question, ...a.question.next ?? []] } : q, line: besides(a, x.rest, v) }; } }
  // Which medicine is meant is settled in one place, before every act on one, whatever the act is and whoever read it (who-meant.ts).
  if (drugs && !sure && all.some((d) => (d.id || d.dose) && !d.picked)) { const x = (await meantOf()).whoMeant(all, keep, h, v); if ('question' in x) { const a = x.rest.length ? await commit(x.rest, h, v, keep, sent, instead) : undefined; return { ...a ?? { ...nothing(keep), sent }, state: 'asking', question: a?.question ? { ...x.question, next: [a.question, ...a.question.next ?? []] } : x.question, line: besides(a, x.rest, v) }; } }
  // A dose of tonight that is left out cannot be moved: whether it starts again is asked, and the yes does both.
  if (!sure && all.some((d) => (d.do === 'move' || d.do === 'correct') && d.dose && d.when.at && (d.when.day ? d.when.day === h.me.today : !h.me.medicines?.some((m) => m.at && (m.id === d.id || m.name === d.dose))))) { const x = (await stands()).silentMove(all, h, v); if (x) { const a = x.rest.length ? await commit(x.rest, h, v, keep, sent, instead) : undefined; return { ...a ?? { ...nothing(keep), sent }, state: x.question ? 'asking' : 'done', question: x.question ?? a?.question, line: x.kept ? [a?.line, x.kept].filter(Boolean).join(' ') : a ? say('alsoKept', {}, plainVoice(v)) : undefined }; } }
  // Which of its hours is meant comes with the medicines' file. A dose that was taken has been chosen already and waits for no file.
  const asks = drugs && !sure && all.some((d) => d.do === 'drop' || (d.do === 'move' && d.picked && d.turn && d.when.at && `${d.when.day}T${d.when.at}` <= h.me.now) || d.left || (d.dose && !d.turn && !d.another) || (d.do === 'correct' && !!d.when.at)), hour: { deeds: Deed[] } | { question: NonNullable<Answer['question']>; rest: Deed[]; later?: boolean } | { kept: string; rest: Deed[] } = asks ? await Promise.all([gate(), all.some((d) => d.do === 'drop' || d.left) ? stops() : undefined, h.me.medicines!.some((m) => m.often) && all.some((d) => d.do === 'correct' || (d.dose && (d.do === 'task' || d.do === 'event'))) ? keptDays() : undefined]).then(([g, s, k]) => { const off = s?.offFirst(all, keep, h, v); if (off) return off; const x = g.otherHour(all, keep, h, v, k); return !('deeds' in x) || !s ? x : s.stopSure(x.deeds, keep, h, v); }) : { deeds: all }; if ('kept' in hour) { const a = hour.rest.length ? await commit(hour.rest, h, v, keep, sent, instead) : { ...nothing(keep), sent }; return { ...a, state: a.question ? a.state : 'done', line: [a.line, hour.kept].filter(Boolean).join(' ') }; }
  if ('question' in hour) { for (const q of [hour.question, ...hour.question.next ?? []]) for (const o of q.options) { const d = o.deeds?.find((y) => y.dose && y.do === 'task'); if (d) o.was = howRings(d.dose!, h); } const a = hour.rest.length ? await commit(hour.rest, h, v, keep, sent, instead) : undefined; return { ...a ?? { ...nothing(keep), sent }, state: 'asking', question: a?.question ? hour.later ? { ...a.question, next: [...a.question.next ?? [], hour.question, ...hour.question.next ?? []] } : { ...hour.question, next: [...hour.question.next ?? [], a.question, ...a.question.next ?? []] } : hour.question, line: besides(a, hour.rest, v) }; } let { deeds } = hour;
  // A payment that comes again and is on record already: the same writes nothing, and another sum is asked (#96).
  if (deeds.some(paysAgain)) {
    const x = (await paidAgain()).saidAgain(deeds, h, v);
    if ('deeds' in x) deeds = x.deeds; else {
      const a = x.rest.length ? await commit(x.rest, h, v, keep, sent, instead) : undefined;
      if ('kept' in x) return { ...a ?? { ...nothing(keep), sent }, state: a?.question ? a.state : 'done', line: [a?.line, x.kept].filter(Boolean).join(' ') };
      return { ...a ?? { ...nothing(keep), sent }, state: 'asking', question: a?.question ? { ...x.question, next: [a.question, ...a.question.next ?? []] } : x.question, line: besides(a, x.rest, v) };
    }
  }
  const must = against(deeds, keep, h), done = await h.commit(deeds, instead);
  // What the records would not hold is never said to be so. "Next week" is no day for something that has an hour: that is asked.
  if (done.cannot) {
    // What it was about stays what the next correction is about (#141).
    const it = deeds.length === 1 && deeds[0].do === 'correct' && deeds[0].id ? { same: deeds[0].id } : {}, d = deeds[done.cannot[0]], rest = deeds.filter((_, k) => !done.cannot!.includes(k)), a = rest.length ? await commit(rest, h, v, keep, sent, instead) : { ...nothing(keep), sent };
    // A tablet: which hours it rings at, as before, and never "Which day?".
const pillOf = (x: Deed) => h.me.medicines?.find((m) => m.at && (m.id === x.id || (!!x.dose && fold(m.name) === fold(x.dose)))), pills = [...new Map(done.cannot.flatMap((k) => { const m = pillOf(deeds[k]); return m ? [[fold(m.name), m] as const] : []; })).values()]; if (pills.length || d.dose) { const line = pills.length && !instead ? await stands().then((m) => pills.map((x) => m.standsAs(x, h, v)).join(' ')).catch(() => undefined) : undefined; return { ...a, line: [a.line, line ?? say('notChanged', {}, plainVoice(v))].filter(Boolean).join(' '), ...it }; }
    // "Skip it today", then "No, tomorrow": it is off today still, and that is said, with the way back (#86, row 27).
    const out = !instead && d.do === 'correct' ? h.me.medicines?.find((m) => m.at && d.id?.startsWith(`${m.id}@`) && !m.doses?.some((x) => x.id === d.id)) : undefined, asks = out && await stands().then((m) => { const next = m.silentTill(out, h); return next && m.beginAgain(out, next, h, v); }).catch(() => undefined); if (asks) return { ...a, state: 'asking', question: asks };
    if (d.do === 'move' && !d.when.day) { const q = ask({ deed: d, need: 'day' }, v, { ...a, line: rest.length ? say('alsoKept', {}, plainVoice(v)) : undefined }); return { ...q, question: { ...q.question!, options: daysFor(d, h, v) } }; }
    return  { ...a, line: [a.line, say('notChanged', {}, plainVoice(v))].filter(Boolean).join(' '), ...it };
  }
  // Nothing was written. A medicine that rings goes on as it did, and that is said with its hours.
  const still = !done.change && !done.cannot && deeds.length === 1 && deeds[0].do === 'correct' ? h.me.medicines?.filter((m) => m.at && (m.id === deeds[0].id?.split('@')[0] || (!!deeds[0].dose && fold(m.name) === fold(deeds[0].dose)))) ?? [] : [];
  if (still.length) return { ...nothing(keep), state: 'done', sent, line: say('ringsOn', { thing: still[0].name, times: [...new Set(still.map((m) => h.f.clock(`${h.me.today}T${m.at}`)))].join(', ') }, plainVoice(v)) };
  if (!done.change && done.same && deeds.length === 1) return { ...nothing(keep), state: 'done', sent, line: say('standsSo', {}, plainVoice(v)), ...(deeds[0].id ? { same: deeds[0].id } : {}) };
  if (!done.change && deeds.length === 1 && deeds[0].do === 'correct') return { ...nothing(keep), state: 'kept', sent, line: say('couldNotFile', {}, plainVoice(v)) };
  if (done.rest?.length) return { ...nothing(keep), state: 'done', deeds, change: done.change, sent, line: say('correctedPart', { now: done.now ?? '', rest: done.rest.map((t) => `“${t}”`).join(', ') }, plainVoice(v)) };
  const base: Answer = { ...nothing(keep), state: 'done', deeds, change: done.change, sent, ...(must.length ? { must } : {}) }, plans = deeds.find((d) => d.do === 'plan_day' || d.do === 'plan_week');
  if (done.met) { const m = await plainAsks(); if (m) return { ...base, line: m.metLine(deeds[0], done.met, h, v) }; }
  if (!plans) return { ...base, line: [done.part && deeds.length === 1 ? [partLine(done.part, h, v), ...(done.untold === undefined ? [] : [notTold(done.untold, v)])].join(' ') : confirm(deeds, h, v, done.untold), done.told && say('bankHasIt', { amount: h.f.money(done.told.n, done.told.unit) }, plainVoice(v)), ringsSay(done.rings, h, v)].filter(Boolean).join(' ') };
  const n = done.placed ?? 0, left = done.left ?? 0;
  return { ...base, opens: 'planned', line: left ? say('placedNotAll', { n: count(n, v.other ?? v.lang), left: count(left, v.other ?? v.lang) }, v) : n ? say('placed', { n: count(n, v.other ?? v.lang) }, v) : say('nothingToPlace', {}, v) };
}

/** The language of the care page is that of the word that opened it, also where the sentence as a whole was read as another. */
const pageFor = (text: string, v: Voice) => pageIn(text, (v.lang === 'hi' ? 'hi' : v.other ?? 'en') as Parameters<typeof pageIn>[1], v.reads);
const voiceOf = (text: string, v: Voice): Voice => { const p = pageFor(text, v); return p === 'hi' ? { address: v.address, lang: 'hi' } : p === 'en' || isIndic(p) ? { address: v.address, lang: 'en' } : { address: v.address, lang: 'en', other: p }; };
/** The quiet line in Telugu or Tamil. The others are in lines.ts, which the page itself has. */
export const nearSays = (text: string, v: Voice): Pick<Answer, 'nearSays'> => { const p = pageFor(text, v); return isIndic(p) ? { nearSays: INDIC[p].near } : {}; };
const onPage = (k: IndicLine, line: string, text: string, v: Voice): string => { const p = pageFor(text, v); return isIndic(p) ? INDIC[p][k] : line; };
export function care(keep: string, h: Hands, said: Voice): Answer {
  const v = english.only ? theirVoice(h.me.address, keep) : said;      // in their own language, whatever else is answered in English
  const at = nearOf(h.me);
  return { ...nothing(keep), state: 'care', line: say('care', {}, plainVoice(voiceOf(keep, v))), ...pageOf(careScreen(at, h.me.chosen), at, pageFor(keep, v)) };
}

/** Taking or giving something, in the languages of the first readers. A refusal is about a dose unless it is plainly about a reading, so that nobody who asks "how much for a 30 kilo child" is told about readings. */
const EVERY_DAY = /(?<!\p{L})(?:every|each|daily|twice a day|\p{L}+ times a day|roz(?:aa?na)?|har (?:din|roz|raat|subah)|cada|todos|todas|chaque|tous|jeden|täglich|ogni|prathi|roju|dinamum)(?!\p{L})/iu;
/** What people do every day, and `strange` does not know. Beside a tablet nobody asks whether football is one. */
const DOINGS = /^(?:football|cricket|badminton|tennis|chess|karate|ballet|choir|netflix|physio\p{L}*|prayers?|journal|plants|aerobics|crossfit|exercises?|skincare|moisturi[sz]er|sunscreen|mosque|aarti|riyaz|sadhana|news|podcast|bedtime|sleep)$/iu;
/** "Kiran needs Xyzol at 9 pm every day". */
const NEEDS = /\bneeds?\b(?! to\b)/i;
/** May there be a figure, an hour or a share in it? The beginnings of the words are enough: left-out.ts looks properly. */
const FIGURE = /\d|\b(?:tw|th[ir]|fo|fi|si|se|ei|ni|no|te|el|half|mid|quar)/i;
const TAKES = /(?<!\p{L})(?:take|taking|give|giving|dose|doses|dosage|swallow|dosis|dosi|tomar\p{L}*|tomo|dar(?:le|e|gli|ne|me|lhe)?|doy|dou|prendere\p{L}*|prendo|donner|prendre|prends|nehmen|nehme|geben|gebe|einnehmen|le ?lu+n?|leni|lena|de ?du+n?|dena|deni|khila\p{L}*|kha ?lu+n?|minum|kunywa|uminom|inumin|wziąć|dać)(?!\p{L})/iu;
const READS = /\d{2,3} ?\/ ?\d{2,3}|(?<!\p{L})(?:reading|report|result|bp|pressure|sugar|glucose|cholesterol|hba1c|tensi[oó]n|press[aã]o|pressione|blutdruck|az[uú]car|a[cç][uú]car|glicemia|zucker|tension art\p{L}*|weight|bmi|scan|symptom\p{L}*|normal\p{L}*|high|low|alt[ao]|baix[ao]|bass[ao]|hoch|zyada|kam)(?!\p{L})/iu;
/** What was declined stands on the list, and the line says so. Where the line has the day in it, it has said it already. */
function onList(a: Act, deeds: Deed[], h: Hands, v: Voice): string {
  const task = deeds.find((d) => d.do === 'task'), when = task ? whenText(task.when, h, v) : '', money = /^(?:pay|book)$/.test(a.what); if (!task || (when && money) || (a.gloss !== LISTED && !(money && deeds.length === 1))) return '';
  return when ? say('inTasksOn', { when }, v) : say('inTasks', {}, v);
}
function refuse(a: Act, said: string, deeds: Deed[], h: Hands, v: Voice): string {
  const task = deeds.find((d) => d.do === 'task' || d.do === 'event'), when = task ? whenText(task.when, h, v) : '';
  switch (a.what.toLowerCase()) {
    case 'pay': return when ? say('payTask', { when }, v) : say('pay', {}, v);
    case 'book': return when ? say('bookTask', { when }, v) : say('book', {}, v);
    case 'message': return a.who ? say('message', { who: cap(a.who) }, v) : say('messageBare', {}, v);
    case 'medical': return say(a.gloss === 'take' || (a.gloss !== 'meaning' && (TAKES.test(said) || !READS.test(said))) ? 'medicine' : 'meaning', {}, v);
    case 'refund': return say('refund', {}, v);
    case 'invest': return say('invest', {}, v);
    case 'forecast': return say('forecast', {}, v);
    case 'share': return say('cannotShare', {}, v);
    case 'other': return say(a.gloss === LISTED && deeds.length ? 'notByMe' : 'notMine', {}, plainVoice(v));
    default: { const is = a.what.toLowerCase(); return say(is !== 'now' && Object.hasOwn(SAYS, is) ? SAYS[is as keyof typeof SAYS] : 'notMine', {}, plainVoice(v)); }
  }
}

// ---- Weighing and looking up

/** Every line there is, the warnings first. Where none was seen, it is said that these words are not all there are, and there is something to look through. "Not told" only where nothing could mean them. */
export function neverLine(n: MustNot, v: Voice): string {
  const { warn, lifted, asked, twins, look, others } = n, told = (others ?? []).filter((o) => o.who), names = told.filter((o) => o.look).map((o) => cap(o.who!)).join(', '), one = (o: { who?: string; me?: true; look: boolean }): string => (o.look ? (o.me ? say('noneSeenYou', {}, v) : o.who ? say('noneSeen', { who: cap(o.who) }, v) : say('noneSeenBare', {}, v)) : others ? o.who ? say('noAllergyToldOf', { who: cap(o.who) }, v) : say('noAllergyToldYou', {}, v) : say('noAllergyTold', {}, v)), all = (x: string[]) => x.map((t) => `“${t}”`).join(', ');
  return [!others && !warn.length && !lifted.length && !(n.unsure && !look) ? one({ ...look, look: !!look }) : '', warn.length ? say('mustNot', { facts: all(warn) }, v) : '', lifted.length ? say(warn.length ? 'mustNotAlso' : 'mustNot', { facts: all(lifted) }, v) : '',
    twins ? say('twoCalled', { n: count(twins.n, v.other ?? v.lang).toLowerCase(), name: twins.name }, v) : '', asked ? say('bellAsks', {}, v) : '', ...told.filter((o) => !o.look && !n.unsure).map(one), ...(others ?? []).filter((o) => !o.who && (o.look || !n.unsure)).map((o) => one({ ...o, me: true })), n.unsure ? say('allergyUnsure', {}, v) : '', names ? one({ who: names, look: true }) : '', onlyEnglish(v)].filter(Boolean).join(' ');
}

const SHOULD = /^(?:should i|shall i|can i|could i|is it (?:ok|okay|fine) if i|kya (?:main|mai) )\s*(.{3,80}?)\s*(today|tonight|tomorrow|on \w+day)?\s*\?$/i;
/** "Should I go to the film tonight?" with no connection. The phone can still work out both futures if it knows the thing. */
async function bare(said: string, h: Hands, mask: Mask, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer | null> {
  const m = said.match(SHOULD); if (!m) return null;
  const w = resolveDay((m[2] ?? '').toLowerCase().replace(/^on /, ''), h.me.today) ?? {}, q: Query = { do: 'choice', what: m[1], when: w, said }, known = await h.futures(q);
  return known ? answerIt([q], said, { ...h, futures: async () => known }, mask, v, { ...nothing(keep), sent }, true) : null;
}
