// One turn: a sentence in, at most one change out.
// The order is the safety of it. Danger first, then numbers that must not travel, then exact commands, then the model, then our own limits on what it wrote.
import { type Day, addDays, counted, days as daysOf, dow, firstDays, fold, instant, ruleOf, wallAt } from '@vidura/core';
import { act, type Act, type Deed, isWrite, type Money, type Query, type Reading } from './acts.ts';
import { decimals, goalIn, meantBy, type Parsed, parseAmount, parseMeasure } from './amounts.ts';
import { careScreen, danger, doubtful, joking, whoWasTold } from './care.ts';
import { butNot, cap, confirm, daysText, described, hasDays, plainVoice, whenText, ringsSay } from './confirm.ts';
import { END_SAID, onDays, type Rhythm, rhythmText } from './rhythm.ts';
import { inSentence } from './phrase.ts';
import { resolveDay, resolveWhen } from './days.ts';
import { isRequest, LONGEST } from './door.ts';
import { type Answer, type Hands, type Looked, type Me, type Medicine, type Named, type Option, type Pending, type Reply, type Took, type Why, type Wish, WISHES } from './hands.ts';
import { named } from './tongues.ts';
import { jobs, type Input, type JobName, written } from './jobs.ts';
import { advice, limit } from './limits.ts';
import { abroad, KINDS, THIS, CLAIMED } from './abroad.ts';
import { count, onlyEnglish, say, type Voice, readyFor, voiceFor } from './lines.ts';
import { asPerson } from './who.ts';
import { beginsThen, type Beside, exceptIn, fromThen, leftOutOf, leftOutDays, movedFrom, leftAlone, someoneElse, spanOf, type Standing, takenOff, whose } from './right-one.ts';
import { begins, whoIs, blank, leaks, Mask, sealed, type SealedKind } from './mask.ts';
import { clocked } from './clock.ts';
import { daySaid } from './daywords.ts';
import { asDevice, back, type Tablet, tabletIs } from './device.ts';
import { tabletWord } from './remedy.ts';
import { reminds } from './remind.ts';
import { othersCard } from './numbers.ts';
import { maybeSpent } from './spent.ts';
import { mealed, mealPart, plain as plainWords } from './meals.ts';
import { aboutIt, everySaid, hourMarked, hourSaid, hoursIn, otherName, partSaid, repairs, soonSaid, timeOnly, which } from './which.ts';
import { doseIn, ended, endsIt, ERRAND, leftOut, meant, namedIn, namesOne, NOT_TO_TAKE, oddName, onlyNow, overdose, saysMedicine, SHOP, strange, timesADay, tooMany, tookIt, unnamed } from './medicine.ts';
import { outward } from './outward.ts';
import { type Declined, guard, leaning, neverSent, ownWords, spared, tame } from './guard.ts';
import { askBack, asksOfNothing, nameless } from './nameless.ts';
import { loosened, unwritten } from './loose.ts';
import { doseTurn } from './dose-turn.ts';
import { dangerIn, heavy } from './heavy.ts';
import { saidTaken } from './said-taken.ts';
import { usual } from './said-open.ts';
import type * as Asked from './dose-asked.ts';
import { doseAlone, dosesAlone, hoursSaid, onlyWhen, saysNo } from './dose-alone.ts';
import type { Apart } from './gate.ts';
import type { Own } from './own-words.ts';
import { type Read, read as readHere, hangs } from './reader.ts';
import { FRAMED, saysWhen, whenLeft } from './says-when.ts';
import { ownerOf } from './alike.ts';
import { ofOwner, owned, withOwner } from './whose.ts';
import { isMeasure } from './amount.ts';
import { eitherHour, ending, JOINED } from './shapes.ts';
import { flowOf, onlyOwed, shares } from './shares.ts';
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
/** Danger, also by the name of a medicine that only the records know. Before a model is asked and before anything is filed. */
/** The gate before a medicine and the words for its days come when a medicine is spoken of, and what weighs a choice or tells from the records when one of the two is asked. No opening pays for them. */
/** For somebody who has a medicine on record those rules are fetched with the others, before a sentence waits for them. */
export const warm = (): Promise<void> => Promise.all([gate(), daysSaid(), doseRules()]).then(() => {}, () => {});
const gate = () => import('./gate.ts'), stops = () => import('./stops.ts'), meantOf = () => import('./who-meant.ts'), stands = () => import('./silent.ts'), daysSaid = () => import('./days-said.ts'), keptDays = () => import('./keeps-days.ts'), paidAgain = () => import('./said-again.ts'), speak = () => import('./speak.ts');
/** Whether a tablet was taken: the rules for that question and its answer. They are a file of their own, fetched at once for whoever has a medicine on record. Without them such a question stays unread, and is never answered by anything else. */
let asked: typeof Asked | undefined; const doseRules = async (): Promise<typeof Asked | undefined> => asked ??= await import('./dose-asked.ts').catch(() => undefined);
/** The sentences in their language are fetched before the answer. Danger never waits for a file, on none of the three ways it is noticed: its lines come with every opening. */
const inTheirs = async (text: string, v: Voice, me: Me): Promise<void> => { if (v.other && !doubtful(text) && guard(text, me.people) !== 'now') await readyFor(text); };
const alarming = (text: string, me: Me) => dangerIn(text) || overdose(text, me.medicines);
/** What cannot be a medicine, because it is somebody, somewhere or something on the list. */
const namesOf = (me: Me): string[] => { const doses = new Set(me.medicines?.map((m) => m.id)); return [...me.people.flatMap((p) => [p.name, ...(p.also ?? [])]), ...me.places, ...me.open.filter((o) => !doses.has(o.id)).map((o) => o.name), ...(me.name ? [me.name] : [])]; };
const nearDose = (me: Me): boolean => { const near = me.here ?? me.last; return !!near && !!me.medicines?.some((m) => m.id === near.id); };
/** Our own limits, with what the records say is a medicine. */
/** What "tablet" is here, as they answered it or as the sentence says it. */
const tablet = (text: string, me: Me): Tablet | undefined => { const t = tabletIs(text, me.medicines); return t && (me.tablet ?? t); };
const wants = (whole: string, me: Me, text = undated(whole, me)) => advice(tablet(text, me) === 'device' ? asDevice(text) : text, me.medicines, namesOf(me), theirs(me)) ?? (nearDose(me) && /^(?:should|shall|can|could|may) i (?:skip|miss|move|double|stop|take|leave)\b.{0,12}\b(?:it|this|that|one)\b/i.test(text.trim()) ? 'take' as const : null);
export const limited = (r: Reading, text: string, me: Me): Reading => {
  const by = (x: Reading, t: string) => limit(x, t, { medicines: me.medicines, names: namesOf(me), near: nearDose(me), own: theirs(me) }), is = tablet(text, me); if (!is || is === 'medicine') return by(r, text);
  // Read once more with the word taken for a computer. Where nothing says which it is, and only that word made it a question about a dose, they are asked.
  const read = back(by({ ...r, acts: r.acts.map((a) => ({ ...a, what: asDevice(a.what), gloss: asDevice(a.gloss) })) }, asDevice(text))); if (is === 'device') return read; const usual = by(r, text), refused = (x: Reading) => x.acts.some((a) => a.do === 'cannot' && a.what === 'medical');
  return refused(usual) && !refused(read) ? { ...usual, unclear: true } : usual;
};
/** "Tablet", and nothing says which. */
function whichTablet(said: string, v: Voice): { text: string; options: Option[]; rings: string[] } { const word = said.normalize('NFC').match(/[\p{L}\p{M}]+/gu)?.find(tabletWord) ?? 'tablet'; return { text: say('isMedicine', { thing: word }, plainVoice(v)), options: [{ key: 'yes', label: say('yesMedicine', {}, v), tablet: 'medicine' }, { key: 'no', label: say('noMedicine', {}, v), tablet: 'device' }], rings: hourMarked(said) ? [...new Set(hoursIn(said, partSaid(said)).flat())] : [] }; }
const nothing = (keep: string): Answer => ({ state: 'kept', keep, deeds: [], sent: [], uses: [] });

/** "Which medicines do I take?" is about what is on record, and no question for a pharmacist. The whole sentence, and never one with "should", "can" or an illness in it. */
const LISTS = /^(?:(?:which|what)(?: all)? (?:medicines?|tablets?|pills?|meds|medications?) (?:do i take|am i (?:on|taking)|do i have)|(?:list|show)(?: me)?(?: all)? my (?:medicines|tablets|pills|meds|medications)|(?:main |mai )?(?:kaun ?si|kaun kaun si|kya kya) (?:dawai|dawa|dawaiyan|dawaiyaan|goli|goliyan) (?:leta|leti|khata|khati) (?:hu|hun|hoon)|meri (?:dawaiyan|dawaiyaan|goliyan) (?:kaun ?si|kaun kaun si|kya) (?:hai|hain))(?: (?:now|at the moment|every day|each day|today))?[?？.! ]*$/iu;
/** One line beside a tablet that was taken twice, or that came up again, whoever read the sentence and whatever became of it. What is about danger has been answered before. */
export async function turn(said: string, h: Hands): Promise<Answer> {
  const a = await answered(said, h), meds = h.me.medicines ?? []; if (a.state === 'care' || a.care || a.beside || a.asksDose || h.me.noting || !(meds.length || saysMedicine(said) || namesOne(said))) return a;
  const rules = await gate().catch(() => undefined), is = rules?.besideOf(said, meds); if (!is || a.deeds.filter((d) => d.dose && d.turn).length > 1) return a; const v = voiceFor(h.me.address, said.trim()); return { ...a, beside: true, line: `${a.line ?? say('kept', {}, plainVoice(v))} ${rules!.besideLine(is, h, v)}` };
}
async function answered(said: string, h: Hands): Promise<Answer> {
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = blank(text), quiet = plainVoice(v);
  if (!text) return nothing('');
  if (alarming(text, h.me)) return care(keep, h, v);
  if (h.me.inCare) return { ...care(keep, h, v), line: joking(text) ? say('careJoke', {}, quiet) : whoWasTold(text) ? say('careNobodyTold', {}, quiet) : say('careKept', {}, quiet), ...(joking(text) ? { state: 'kept' as const, care: undefined } : {}) };
  await inTheirs(text, v, h.me);

  const caught = sealed(text)[0];
  if (caught) {
    const k = SEALED[caught.kind], kind = abroad(KINDS, caught.kind, v.other) ?? (v.lang === 'hi' ? k.hi : k.en);
    return { ...nothing(keep), state: 'stopped', line: say(k.seal ? 'sealedCaught' : 'secretCaught', { kind }, quiet), sealed: { name: kind, seal: k.seal } };
  }
  if (LISTS.test(text)) { const all = [...new Map((h.me.medicines ?? []).filter((m) => m.at && m.says).map((m) => [`${m.name} ${m.says}`, `${m.name}, ${m.says}`])).values()]; return { ...nothing(keep), state: 'done', line: all.length ? say('myMedicines', { list: all.join('; ') }, quiet) : say('noMedicines', {}, quiet) }; }
  if (h.me.medicines?.length || (/[?？]/.test(text) && (saysMedicine(text) || namesOne(text)))) await doseRules();
  // The one place: while any part of it may be about danger, no reading that the phone made alone is carried out. Beside a question about a dose the page opens at once, and an answer about the dose never stands in its place.
  const weighs = heavy(text, h.me.medicines?.map((m) => m.name)), rules = weighs && !h.me.noting ? await doseRules() : undefined; if (rules && (rules.asksOfDose(text, h.me.medicines ?? []) || (rules.asksTook(text) && / i take /i.test(` ${text} `)))) return care(keep, h, v);
  // "Start it again": the days that were left out ring again, or it is said that nothing was changed.
  if (!weighs && !h.me.noting && h.me.medicines?.some((m) => m.at) && /again|resume|restart|continue|unpause|after all|shuru|chalu|शुरू|चालू/i.test(text)) {
    const again = await (await stops().catch(() => undefined))?.startAgain(text, h, v); if (again) return { ...nothing(keep), ...again };
  }
  const no = h.me.noting && !asks(text) ? undefined : await declined(weighs ? text : undated(text, h.me), h, v, keep); if (no) return no;
  const asked = weighs ? undefined : h.me.asked, here = weighs ? null : await heardTaken(text, h.me) ?? asksTaken(text, h.me) ?? readHere(text, { open: h.me.open.map((o) => o.name), name: h.me.name, address: h.me.address, today: h.me.today, medicines: h.me.medicines, names: namesOf(h.me) });
  if (!weighs && !h.me.noting && h.me.medicines?.length) { const both = await toldAndAsked(text, h, v, keep); if (both) return both; }
  // "What shall I remind you of then?" "Water the plants." The two are read as one sentence.
  if (asked?.need === 'what' && asked.when && here?.tier !== 'command' && !/[?？]/.test(text) && text.split(/\s+/).length <= 8) return { ...await turn(`${text.replace(/[.!]+$/, '')} ${asked.said}`.slice(0, LONGEST), { ...h, me: { ...h.me, asked: undefined } }), keep };
  if (asked?.need === 'what' && here?.tier !== 'command' && !/[?？]/.test(text) && text.split(/\s+/).length <= 5) {
    if (/^(?:never ?mind|nothing|no(?:pe|thing)?|nah|nahi|kuch nahi|rehne do|chhodo|leave it|forget it|cancel)[.!]*$/i.test(text)) return { ...nothing(keep), line: say('kept', {}, quiet) };
    // "Of what?" "Pantop." The two are read as one question, so a medicine meets its limit and mangoes go on. In small letters: "Pantop" would be hidden as a name.
    return { ...await turn(`${asked.said.replace(/[?？\s]+$/u, '')}, ${text.replace(/[.!]+$/, '').toLowerCase()}?`.slice(0, LONGEST), { ...h, me: { ...h.me, asked: undefined, from: { ...h.me.from, said: h.me.from?.asked } } }), keep };
  }
  // "Is that right?" "Haan." Whoever speaks has no button to press. The answer names what it was about, so that nobody says yes to another question than they think.
  const yn = h.me.asks; if (yn && (yn.old ? SURELY : YES).test(text)) return { ...await settle(yn.yes, yn.said, h, h.me.askedChange), keep, answers: true };
  if (yn?.no && NOPE.test(text)) { const of = yn.yes.key === 'right' ? yn.yes.deeds?.[0]?.dose : undefined; return { ...await settle(yn.no, yn.said, h, h.me.askedChange), keep, answers: true, ...(of ? { line: say('notRinging', { thing: cap(of) }, plainVoice(voiceFor(h.me.address, yn.said))) } : {}) }; }
  if (asked?.need === 'time') { const a = atWhatTime(text, asked, h, v, keep); if (a) return a; }
  const more = asked && asked.need !== 'what' && asked.need !== 'time' && isRequest(text) && fillIn(asked.need === 'day' && /^[^,;?]*\d[^,;?]*$/.test(text) && text.length < 30 ? (await daysSaid()).dateAlone(text.replace(/[.!]+$/, ''), h.me.today) ?? text : text, asked, h); if (more) { const { among, ...money } = (more.money ?? {}) as Parsed, deed = among ? { ...more, money } : more; return among ? { ...nothing(keep), state: 'asking', question: whichMoney(deed, among, h, v) } : commit([chosen(deed)], h, v, keep, []); }
  if (here?.tier === 'command' && !wants(text, h.me)) {
    if (here.address !== undefined) return { ...await commit([{ do: 'address', what: here.address, when: {} }], h, { ...v, address: here.address }, keep, []), address: here.address };
    // A page is the answer. Nothing is looked up for it, and nothing about it is asked of a model.
    if (here.opens && here.opens !== 'could') return { ...nothing(keep), state: 'done', line: say('hereItIs', {}, quiet), opens: here.opens };
    return { ...await carryOut(here, text, h, new Mask(h.me), v, keep, []), ...(here.opens ? { opens: here.opens } : {}) };
  }
  // Written on Notes. The page promises that nobody reads it before it is asked about, so it is filed here, whole, whatever it seems to say. A heavy word still brings the page with the numbers.
  if (h.me.noting && !asks(text)) { const a = await commit([{ do: 'note', what: text, when: {} }], h, quiet, keep, []); return weighs ? { ...care(keep, h, v), deeds: a.deeds, change: a.change } : { ...a, line: say('noteKept', {}, quiet) }; }
  if (!isRequest(text)) return weighs ? care(keep, h, v) : commit([{ do: 'words', what: text.slice(0, 200), when: {} }], h, quiet, keep, []);   // a page of a journal, not a request

  const mask = new Mask(h.me), sent: Answer['sent'] = [];
  // Nothing was named, and no sentence before this one can have named it: no model is needed to ask.
  if (!weighs && !h.me.last && !advice(text) && asksOfNothing(mask.hide(text))) return ask({ need: 'what', said: text }, v, nothing(keep));
  const got = await understand(text, h, mask, sent);
  if ('reading' in got) return carryOut(got.reading, text, h, mask, v, keep, sent);
  // Nobody has read it, so nobody can say that a heavy word meant nothing. The page is shown, and the sentence is read when there is a connection.
  if (weighs) return { ...care(keep, h, v), sent, ...(got.why === 'leak' || got.why === 'doubt' || got.why === 'refused' ? {} : { again: true as const }) };
  // The model declined. That is no fault, and nobody should try it again: the line of its kind, or the plain one.
  const is = got.why === 'refused' ? leaning(text, h.me.people) : undefined; if (got.why === 'refused' && (is || !here)) return { ...nothing(keep), line: say(is ? SAYS[is] : 'notMine', {}, quiet), sent };
  if (got.why === 'leak') return { ...nothing(keep), line: say('notSentSafe', {}, quiet), sent };
  if (got.why === 'doubt') return { ...nothing(keep), sent, ...taskOrMoney(text, h, v) };

  // No model. Limits still hold, the shapes a phone can read are filed "as heard", and the rest waits.
  const later = got.why === 'refused' ? {} : { again: true as const };
  if (!advice(text) && asksOfNothing(mask.hide(text))) return { ...ask({ need: 'what', said: text }, v, nothing(keep)), sent };
  // Nothing may go to a model. What the phone can read alone is then the reading, and not a first guess at it: nobody will check it later.
  const mute = got.why === 'unasked' || got.why === 'no' || got.why === 'alone';
  // A medicine has one road, whoever would have read the sentence and however it begins.
  if (!wants(text, h.me)) { const a = here && (here.took || await several(here, text, h.me)) ? undefined : await medicineAlone(text, h); if (a) return { ...a, sent }; }
  const alone = wants(text, h.me) ? undefined : here?.took ? here : await withWhen(here, text, h);
  // "I have taken the BP tablet" goes this way whatever is missing: every word of it was understood, so nothing is left to check later, and the answer names the dose.
  if (alone && (mute || here?.took)) return carryOut(alone, text, h, mask, v, keep, sent);
  if (!here && mute && onlyWhen(text)) return ask({ need: 'what', said: text, when: true }, v, { ...nothing(keep), sent });
  // "I did not understand it" is no answer to somebody who asked to be reminded.
  if (!here && got.why !== 'unasked' && mute && reminds(text) && !wants(text, h.me) && !advice(text)) return { ...await asTask(text, h), sent };
  // Kept and not read, and one number in it could well be money: one question, and no example that looks like an answer.
  const sum = !here && mute && !wants(text, h.me) && !advice(text) ? maybeSpent(text, h.me.currency) : undefined; if (sum) return { ...nothing(keep), ...wasSpent(sum, got.why!, h, v), sent };
  if (wants(text, h.me)) return { ...await carryOut(limited({ acts: here?.acts ?? [], unsure: 'none' }, text, h.me), text, h, mask, v, keep, sent, true), ...later };
  if (alone) return { ...await carryOut(alone, text, h, mask, v, keep, sent, true), provisional: true, ...later };
  const weighing = await bare(text, h, mask, v, keep, sent); if (weighing) return { ...weighing, ...later };
  return { ...nothing(keep), line: without(got.why, h, v), sent, ...((h.me.medicines?.length || saysMedicine(text) || namesOne(text)) && (await doseRules())?.asksOfDose(text, h.me.medicines ?? []) ? { asksDose: true as const } : {}), ...later };
}

/** One name, with what stands behind the name of a medicine: "Korvanil forte", "Korvanil 10 mg", "Korvanil dose". */
const NAMED = /^\p{L}[\p{L}\p{M}-]*(?: (?:forte|plus|sr|xr|er|cr|od|ds|dose|dosis|\d+(?:[.]\d+)?|mg|mcg|ml))*$/iu;
const SURE = "(?:yes|yeah|yep|yup|ok(?:ay)?|right|correct|(?:that|it)(?:'?s| is) (?:right|correct|fine)|do (?:it|that)|haa?n?|haan ji|ji(?: haan)?|theek(?: hai)?|thik(?: hai)?|sahi(?: hai)?|हाँ|हां|जी|ठीक है|सही है|avunu|avnu|sare|అవును|సరే|aama?|sari|ஆம்|ஆமா|சரி|s[ií]|claro|correcto|sim|certo|isso|oui|d'accord|ja|genau|stimmt|s[iì]|esatto|sir|madam|please)";
const YES = new RegExp(`^${SURE}(?:[,.! ]+${SURE})*[.! ]*$`, 'iu'), SURELY = { test: (x: string): boolean => YES.test(x) && !/^(?:ok(?:ay)?|right|sir|madam|please|sare|sari|ja|claro)[.! ]*$/iu.test(x) }, NOPE = /^(?:no|nope|nah|nahi+n?|नहीं|vaddu|kaadu|కాదు|వద్దు|illai|vendam|இல்லை|வேண்டாம்|n[aã]o|non|nein|no thanks?|no,? (?:that is|it is|that's|it's) (?:not right|wrong))[.! ]*$/iu;
/** One short question, by its mark or by how it opens. Anything else that is written on Notes is a note, also a page of a diary that ends in a question. */
const asks = (text: string) => text.length <= 200 && !/[.!?\n]\s*\S/.test(text) && (/\?$/.test(text) || /^(what|when|where|who|how (much|many|often|long)) (did|do) i\b/i.test(text));

/** Read again a sentence that was kept or filed without a model. The clock in `h.me` is the one from when it was said. */
export async function again(said: string, before: { change?: string; deeds: Deed[] }, h: Hands): Promise<Answer | null> {
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = blank(text); if (alarming(text, h.me)) return care(keep, h, v); if (!isRequest(text)) return null; await inTheirs(text, v, h.me);
  if (guard(text, h.me.people)) return before.change ? null : await declined(text, h, v, keep) ?? null;
  const mask = new Mask(h.me), sent: Answer['sent'] = [], got = await understand(text, h, mask, sent); if (!('reading' in got)) return null;
  const { reading } = got;
  if (!before.change) return carryOut(reading, text, h, mask, v, keep, sent);
  if (reading.acts.some((a) => a.do === 'care' || tooMany(a, text, h.me.medicines, namesOf(h.me)))) return care(keep, h, v);
  const plan = await resolve(reading, text, h, mask, v, sent);
  // Filed as heard, and read the same way now: there is nothing to say. A question is not worth raising either, because the first reading still stands.
  if (!plan.deeds.length || plan.question || same(before.deeds, plan.deeds)) return null;
  // A medicine rings on as the first reading left it, where the second one would silence it on words that are not clear.
  if (h.me.medicines?.some((m) => m.at) && plan.deeds.some((d) => d.do === 'drop' || d.left)) { const g = await stops(), x = g.firstHeard(plan.deeds, keep, h, v); if (x.kept || 'question' in g.stopSure(x.deeds, keep, h, v)) return null; plan.deeds = x.deeds; }
  if (h.me.medicines?.length && 'question' in (await meantOf()).whoMeant(plan.deeds, keep, h, v)) return null;
  // Which payment on record it takes the place of was asked with the first reading, or has to be asked: the first one stands.
  if (plan.deeds.some((d) => paysAgain(d) && !!h.pays?.(d).length)) return null;
  const done = await h.commit(plan.deeds, before.change), quiet = plainVoice(v), tell = (d: Deed[]) => d.map((x) => described(x, h, v)).join('; ');
  return { ...nothing(keep), state: 'done', line: say('rereadChanged', { before: tell(before.deeds), after: tell(plan.deeds) }, quiet), deeds: plan.deeds, change: done.change, sent };
}
const same = (a: Deed[], b: Deed[]) => { const key = (d: Deed) => JSON.stringify([d.do, d.money, d.measure?.text, d.when, d.id, d.who?.name, d.money ? '' : d.what.toLowerCase()]); return a.map(key).sort().join() === b.map(key).sort().join(); };

/** The question named the medicine, and the person answered it: which one is not asked again. */
const chosen = (d: Deed): Deed => (d.id || d.dose ? { ...d, picked: true } : d);
/** An option of a question was tapped. `before`: the change this sentence made already, which an option may take the place of. */
export async function settle(o: Option, said: string, h: Hands, before?: string): Promise<Answer> {
  await readyFor(said);
  const v = voiceFor(h.me.address, said), keep = blank(said);
  if (o.pending) return ask(o.pending, v, { ...nothing(keep), state: 'asking' });
  if (o.key === 'right' && o.deeds?.length) {
    // The question may have rung at the very hour of the first dose. A yes five minutes later keeps today's, and it is due. A yes on a later day begins then, and one after the last day files nothing and says so.
    const tz = h.me.now.slice(0, 10), over = (d: Deed) => (d.when.untilDay ?? (d.repeat ? '9' : d.when.day ?? '9')) < h.me.today; if (o.deeds.every(over)) return { ...nothing(keep), state: 'done', line: say('daysOver', { thing: cap(o.deeds[0].dose || o.deeds[0].what) }, plainVoice(v)) };
    o = { ...o, deeds: o.deeds.map((d) => (d.repeat && d.when.day && (d.when.day < tz || (d.when.day === tz && !!d.when.at && d.when.at > h.me.now.slice(11, 16))) && !d.days?.weeks && !d.days?.months && !(d.days?.every) ? { ...d, when: (({ day: _, ...w }) => w)(d.when) } : d)) };
  }
  if (o.key === 'daily') o = { ...o, deeds: o.deeds?.map((d) => (d.dose ? { ...d, everyDay: true as const } : d)) };
  if (o.unread) return { ...nothing(keep), line: without(o.unread, h, v), again: true };
  if (o.doseDay) return answerIt([{ do: 'ask_records', what: 'medicine', when: { day: o.doseDay }, said }], said, { ...h, me: { ...h.me, doseDay: o.doseDay } }, new Mask(h.me), v, nothing(keep), true);
  if (o.tablet) return turn(said, { ...h, me: { ...h.me, tablet: o.tablet } });
  if (o.gives) { const { id, choice, line } = o.gives, change = await h.givesWay(id), a = await answerIt([choice], said, h, new Mask(h.me), v, nothing(keep), false, line); return { ...a, ...(change ? { change } : {}) }; }
  if (o.undo) return { ...nothing(keep), ...await takenBack(h, v, o.undo) };
  if (o.stands) return { ...nothing(keep), state: 'done', line: say('noted', {}, plainVoice(v)) };
  // "Which one?" "BP tablet." Before its hour, or when it is marked already, that is the next question.
  if (o.deeds?.length === 1) { const got = doseTurn(o.deeds[0], said, h, v); if ('question' in got) return { ...nothing(keep), state: 'asking', question: got.question }; o = { ...o, deeds: [got.deed] }; }
  // A button that says which thing says nothing of its days yet: they are decided as if it had been named.
  if (o.which && o.deeds?.length === 1 && (o.deeds[0].do === 'drop' || o.deeds[0].do === 'move') && o.deeds[0].id && !o.deeds[0].dose) {
    const d = { ...o.deeds[0] }, p: Pick<Plan, 'deeds' | 'also' | 'line' | 'lost' | 'question'> = { deeds: [] }, done = await whichDays(d, d.when, { id: d.id!, name: d.what }, h.stands?.(d.id!, spanOf(d.when, h.me.today)?.[1]), said, h, v, p, (text, options, pending) => { p.question ??= { text, options, ...(pending ? { pending } : {}) }; }, o.which);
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
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = blank(text), words = text.replace(/[.!]+$/, ''), mask = new Mask(h.me); if (alarming(text, h.me)) return care(keep, h, v); await inTheirs(text, v, h.me);
  const here = await heardTaken(text, h.me) ?? readHere(text, { open: h.me.open.map((o) => o.name), today: h.me.today, medicines: h.me.medicines, names: namesOf(h.me) }), dose = here && (here.took || await several(here, text, h.me)) ? undefined : await medicineAlone(text, h); if (dose) return dose; const timely = here?.took ? null : await withWhen(here, text, h); if (timely && timely !== here) return carryOut({ ...timely, wide: true } as Read, text, h, mask, v, keep, []); if (here?.tier === 'pattern') return carryOut({ ...here, wide: true } as Read, text, h, mask, v, keep, []);
  const { takenApart, withoutAsking } = await gate(), bare = withoutAsking(words) || words, refused = saysMedicine(words) && (saysNo(words) || NOT_TAKEN.test(words)), e0 = refused ? null : ending(clocked(bare), h.me.today), e = e0 && e0.time && hangs(e0.what) ? null : e0;
  // A medicine with no hour and no part of the day: only when.
  const drug = refused || NOT_TAKEN.test(words) || SOME_DAY.test(words) ? undefined : doseIn(act('task', { what: bare, repeat: 'daily' }), h.me.medicines, namesOf(h.me)); if (drug?.sure) return aboutDose(text, h, takenApart(text, h.me.today, h.me.medicines, namesOf(h.me)), drug.name);
  // Words about a medicine that is not to be taken: they are kept as they stand, and no dose is made of them on any way.
  if (e?.time && (whenLeft(e) || FRAMED.test(text))) { const g = await withWhen(null, text, h, (s) => { const x = ending(clocked(withoutAsking(s) || s), h.me.today); return x?.what ? act('task', { ...x }) : null; }); if (g) return carryOut({ ...g, wide: true } as Read, text, h, mask, v, keep, []); }
  if (e?.what && (e.day || e.time || e.until || e.repeat)) return carryOut({ acts: [act('task', { ...e })], unsure: 'none', tier: 'pattern', wide: true } as Read, text, h, mask, v, keep, []);
  const a = await commit([{ do: 'task', what: refused ? words : cap(bare), when: {} }], h, v, keep, []);
  return silent(a, a.deeds, text, h, v, !refused && CLOCK.test(words));
}
/** `loosely`: for words that no pattern reads, and that they want on the list all the same.
 *  The reading of the phone alone, with the days and how often taken from the person's words (when-said.ts). What was not understood of them comes along, so that it is asked. */
async function withWhen(here: Read | null, text: string, h: Hands, loosely?: (s: string) => Act | null): Promise<Read | null> {
  // An hour was read, and a word of when is still in the name: that is looked at once more, and asked if it stays unread.
  const one = here?.acts[0], loose = !!one?.time && (one.do === 'task' || one.do === 'event') && (!!whenLeft(one) || FRAMED.test(text));
  if ((!saysWhen(text) && !loose && !loosely) || here?.tier === 'command' || here?.doses || (here && here.acts.length > 1) || /[?？"“”]/.test(text)) return here; const { timed } = await import('./when-timed.ts'), me = h.me;
  const g = timed(text, { today: me.today, now: me.now, country: me.country }, (s) => { const r = readHere(s, { today: me.today, open: [], medicines: me.medicines, names: namesOf(me) }); return r?.tier === 'pattern' && r.acts.length === 1 ? r.acts[0] : loosely?.(s) ?? null; }); if (!g) return here;
  const plain = reminds(text) ? act('task', { what: cap(text.replace(/[.!]+$/, '').replace(/^(?:please )?remind me (?:to |about |of |that )?/i, '')) }) : undefined, a = g.act ?? plain; if (!a) return here; const { act: _, ...more } = g; return { acts: [a], unsure: 'none', tier: 'pattern', ...more };
}
/** Is it the hour of one of these? */
const hasHour = (acts: Act[], at: string): boolean => acts.some((a) => a.time === at || hoursSaid(`${a.what} ${a.gloss}`).some((h) => h.includes(at)));
/** The hour that was said is the hour. A reader that writes the other half of the day, or leaves it out, does not overrule "2 pm" or "in the afternoon". Only where one hour was said, and surely.
 *  `beside`: where nobody can tell whose words are whose, the other things of the sentence. An hour that one of them has is not put into this one: the hour of the dinner is not the hour of the call. */
function asSaid(x: Act, said: string, beside: Act[] = []): Act {
  if (saysNo(said)) return x; const all = hoursSaid(said), at = all.length === 1 && all[0].length === 1 ? all[0][0] : undefined; if (!at || x.until || x.time === at || (!x.time && hasHour(beside, at))) return x;
  return (!x.time && hourMarked(said)) || (CLOCK_AT.test(x.time) && x.time.slice(3) === at.slice(3) && Math.abs(+x.time.slice(0, 2) - +at.slice(0, 2)) === 12) ? { ...x, time: at } : x;
}
/** A day that was said and that the reader left out is put in from the sentence, as the hour is. Where the two differ, `other` is the one that was said, and it is asked. */
async function daySaidOf(x: Act, said: string, h: Hands): Promise<{ x: Act; other?: string }> { return !['task', 'event'].includes(x.do) || x.repeat || x.until || saysNo(said) ? { x } : (await gate()).dayOfIt(x, said, h.me.today); }
/** The day of what a model gave an hour and no day: read by the phone, or asked. Nothing where the sentence says no day at all, or says today. */
async function dayLeftOut(x: Act, said: string, h: Hands): Promise<Pick<Read, 'lost' | 'could' | 'both'> & { day?: string } | undefined> {
  const rules = await daysSaid(); if (saysNo(said) || rules.TOO.test(said) || /aujourd['’]hui|(?<!\p{L})(?:(?<!from )now|tonight|this (?:morning|afternoon|evening))(?!\p{L})/iu.test(said) || !['task', 'event'].includes(x.do) || rules.placesIn(said, h.me.today).places.some((p) => p.from === h.me.today && p.to === p.from)) return undefined;
  const here = readHere(said, { today: h.me.today, open: [], medicines: h.me.medicines, names: namesOf(h.me) }), g = await withWhen(here?.tier === 'pattern' && here.acts.length === 1 && here.acts[0].time ? here : null, said, h, (s) => { const e = ending(clocked(s), h.me.today); return e?.what ? act('task', { ...e }) : null; }); if (g?.lost) return { lost: true, ...(g.could ? { could: g.could } : {}), ...(g.both ? { both: true } : {}) };
  if (g?.acts[0]?.day) return { day: g.acts[0].day };
  return (await import('./left-behind.ts')).whenUnread(said, x.what, whenLeft) ? { lost: true } : undefined;
}
const CLOCK_AT = /^\d\d:\d\d$/;
/** "I have taken the BP tablet": read here only when every word of it is understood (said-taken.ts). Those rules come with every opening, for somebody who has a tablet on record. */
async function heardTaken(said: string, me: Me): Promise<Read | undefined> {
  const text = owned(said);
  if (!me.medicines?.length || text.length > 120 || !isRequest(text)) return undefined;
  // It names a medicine or has a word for one, or those rules read nothing in it anyway.
  const plainly = usual(text, me.medicines); if (!saysMedicine(plainly) && !namedIn(plainly.replace(/(?<!\p{L})(?:la|el|mi) (?=\p{L})/giu, ''), me.medicines).length) return undefined; const had = saidTaken(text, me.medicines, me.now.slice(11, 16)); if (!had) return undefined;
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
async function several(r: Read, text: string, me: Me): Promise<boolean> {
  if (r.doses || r.acts.length < 2) return false; const parts = text.split(JOINED).filter((x) => x.trim()), meds = me.medicines ?? [], drug = (x: string) => saysMedicine(x) || namesOne(x) || namedIn(x, meds).length > 0;
  if (parts.length !== r.acts.length || !parts.some((x) => !drug(x))) return false; const { takenApart } = await gate(); return parts.filter(drug).every((x) => { const g = takenApart(x, me.today, meds, namesOf(me)); return g.refused === 'none' && !g.over && !g.days && !g.last && !g.once; });
}
/** A medicine and an hour are the request, whoever begins the sentence and with whatever word. So is a medicine for somebody who asks to be reminded. Only a no, a stop, a skip, an errand, a question or what is over stays out of it.
 *  undefined: it is not about a medicine to take. */
async function medicineAlone(said: string, h: Hands): Promise<Answer | undefined> { const text = owned(said), a = await drugAlone(text, h); return a && text !== said ? { ...a, keep: blank(said) } : a; }   // the words stay as they were said
async function drugAlone(text: string, h: Hands): Promise<Answer | undefined> {
  const me = h.me, meds = me.medicines ?? []; if (/[?？]/.test(text) || text.length > 240 || !(saysMedicine(text) || namesOne(text) || namedIn(text, meds).length)) return undefined;
  const move = await moveAlone(text, h) ?? await stopAlone(text, h); if (move) return move;
  const { takenApart, withoutAsking } = await gate(), bare = withoutAsking(text), s = mealed(plainWords(bare)); if (ERRAND.test(s) || SHOP.test(s) || NOT_TO_TAKE.test(s) || tablet(text, me) === 'device') return undefined;
  const each = /[,;.] | (?:and|aur) /i.test(bare) ? (await import('./own-words.ts')).dosesEach(bare, (x) => {
    const p = takenApart(x, me.today, meds, namesOf(me)), d = p.refused === 'none' ? dosesAlone(p.rest, meds, namesOf(me)) ?? dosesAlone(`remind me ${p.rest}`, meds, namesOf(me)) : undefined;
    if (p.last || p.step || p.often || p.once || timesADay(p.rest)) return undefined;   // a course, "three times a day": there is no room for it here, so it is asked and never cut
    return d?.length === 1 && d[0].act.time ? { what: d[0].act.what, time: d[0].act.time, ...(p.days ? { days: p.days } : {}) } : undefined;
  }) : undefined;
  if (each) return carryOut({ acts: each, unsure: 'none' } as Reading, text, h, new Mask(me), voiceFor(me.address, text), blank(text), []);
  const g = takenApart(text, me.today, meds, namesOf(me)); if (OVER.test(mealed(plainWords(g.rest)))) return undefined; const timed = !!(g.step || hoursSaid(bare).length || partSaid(g.rest) || mealPart(g.rest) || timesADay(g.rest)); if (!timed && !reminds(text)) return undefined;
  // A no files nothing and offers nothing. That nothing rings is said, because silence could be a tablet somebody waits for.
  if (g.refused === 'all') return { ...nothing(blank(text)), state: 'done', line: asBefore(text, h) };
  return aboutDose(text, h, g);
}
/** "Move my BP tablet to 8 am": one medicine on record, one hour, and not a word more. Anything else goes on to the question about what was not understood. */
const MOVES = /^(?:please |pls |can you |could you )*(?:move|shift|change|push|reschedule|mueve|cambia|pasa)(?!\p{L})|(?<!\p{L})(?:shift kar(?:o| do| dena)|badal do|kar do|kardo|kar dena)$/iu;
/** "My tablet", and no other name beside it and no other person: only then the one that is on record is meant. "Papa's BP tablet" is not one's own. */
const nobodyNamed = (said: string): boolean => saysMedicine(said) && !otherName(said) && ownerOf(said) === undefined;
async function moveAlone(text: string, h: Hands): Promise<Answer | undefined> {
  const me = h.me, meds = me.medicines ?? [], words = text.trim().replace(/[.!]+$/, ''); if (!MOVES.test(words) || saysNo(words)) return undefined;
  const { takenApart } = await gate(), rest = words.replace(MOVES, ' ').replace(/(?<!\p{L})from .{1,24}? (?=to )/iu, ' ').replace(/(?<!\p{L})(?:to|a las|ko)(?!\p{L})/giu, ' at ').replace(/\s+/g, ' ').trim(), g = takenApart(rest, me.today, meds, namesOf(me)), hours = hoursSaid(rest);
  if (g.refused !== 'none' || g.over || g.days || g.last || g.step || (g.once && g.once !== me.today) || hours.length !== 1) return undefined;
  const named = namedIn(rest, meds), live = meds.filter((m) => m.at), of = named.length ? named : nobodyNamed(rest) ? live : [], [m] = of; if (!m || new Set(of.map((x) => fold(x.name))).size !== 1) return undefined;
  const v = voiceFor(me.address, text), keep = blank(text), deed: Deed = { do: 'move', what: m.name, dose: m.name, id: m.id, when: g.once ? { day: g.once } : {} };
  if (hours[0].length === 1) return commit([{ ...(named.length ? chosen(deed) : deed), when: { ...deed.when, at: hours[0][0] as Deed['when']['at'] } }], h, v, keep, []);
  const q = askTime({ deed, need: 'time' }, h, v, hours[0]); return { ...nothing(keep), state: 'asking', question: { text: q.text, options: q.options, ...(q.pending ? { pending: q.pending } : {}) } };
}
/** "Stop the BP tablet at 9 pm", "skip my tablet tonight": one medicine on record and not a word more. To end it is asked first, as from every reader; to leave one out is done, with Undo. Which of several hours is chosen where everything is filed (other-hour.ts). */
/** It was left out, and not: leave it out. */
const WAS_LEFT = /(?<!\p{L})(?:skipped|missed|forgot\w*|left out|did ?n['’]?t|did not|have ?n['’]?t|have not|was|bhool\w*|bhul\w*|chh?oot\w*|chhod di\w*|nahi+n? (?:li|liya|khayi|khaya|le)|marchi\w*|marichi\w*|maranth\w*|marandh\w*|olvid\w*|esquec\w*|oubli\w*|vergessen|dimenticat\w*|salt[eé]|भूल\p{L}*|नहीं ली)(?!\p{L})/iu;
const STOPS = /^(?:please |pls )?(?:stop|cancel|end|quit|remove|no more)(?: (?:taking|reminding me (?:of|about|to take)|(?:the )?reminders? (?:for|of)))?(?!\p{L})|(?<!\p{L})(?:band|bandh) kar(?:o| do| dena)$/iu, SKIPS = /^(?:please |pls |i will |i'll |i am going to )?(?:skip|leave out)(?!\p{L})|(?<!\p{L})(?:chh?od do|chh?odo|skip kar(?:o| do))$/iu;
async function stopAlone(text: string, h: Hands): Promise<Answer | undefined> {
  const me = h.me, meds = me.medicines ?? [], words = text.trim().replace(/[.!]+$/, ''), skip = SKIPS.test(words), at = voiceFor(me.address, text), other = meds.length ? (await stops()).offAlone(words, h, at) : undefined; if (other) return { ...nothing(blank(text)), state: 'asking', question: other };   // at another time than now: said back first
  if (!skip && !STOPS.test(words)) return undefined;
  const { takenApart } = await gate(), rest = words.replace(skip ? SKIPS : STOPS, ' ').replace(/\s+/g, ' ').trim(), day = /(?<!\p{L})(?:today|tonight|aaj)(?!\p{L})/iu.test(rest), g = takenApart(rest.replace(/(?<!\p{L})(?:today|tonight|aaj)(?:'s)?(?!\p{L})/giu, ' ').replace(/\s+/g, ' ').trim(), me.today, meds, namesOf(me));
  if (g.refused !== 'none' || g.over || g.days || g.last || g.step || g.once) return undefined;
  const named = namedIn(rest, meds), of = named.length ? named : nobodyNamed(rest) ? meds.filter((m) => m.at) : [], [m] = of; if (!m?.at || new Set(of.map((x) => fold(x.name))).size !== 1) return undefined;
  const v = voiceFor(me.address, text), keep = blank(text), deed: Deed = { do: 'drop', what: m.name, dose: m.name, id: m.id, when: skip || day ? { day: me.today } : {} }; if (skip || day) return commit([deed], h, v, keep, []);
  const hour = (await gate()).otherHour([deed], text, h, v); if (!('deeds' in hour)) return 'question' in hour ? { ...nothing(keep), state: 'asking', question: hour.question } : undefined; const [one] = hour.deeds;
  // More was said than the stop and the name: the mild answer stands first, as after every other reader.
  const more = (await stops()).stopSure([one], text, h, v); if ('question' in more && !one.replaces) return { ...nothing(keep), state: 'asking', question: more.question };
  return { ...nothing(keep), state: 'asking', question: { text: say('endReminder', { thing: one.when.at ? `${m.name}, ${h.f.clock(`${me.today}T${one.when.at}`)}` : m.name }, plainVoice(v)), options: [{ key: 'end', label: say('endIt', {}, v), deeds: [one] }, { key: 'leave', label: say('leaveIt', {}, v) }] } };
}
/** An end that stands is said beside "as before". */
const ends = (of: NonNullable<Me['medicines']>, h: Hands, v: Voice): string => { const last = of.map((m) => h.stands?.(m.id)?.last).find((x) => x); return last ? ` ${ringsSay([{ dose: of[0].name, last }], h, v)}` : ''; };
/** After a no that nobody could carry out. Is it about a medicine that rings, then that is said, and never "Nothing rings for this". */
function asBefore(said: string, h: Hands): string {
  const v = plainVoice(voiceFor(h.me.address, said)), of = namedIn(said, h.me.medicines ?? []).filter((m) => m.at), [m] = of; return m && new Set(of.map((x) => fold(x.name))).size === 1 ? say('ringsOn', { thing: m.name, times: [...new Set(of.map((x) => h.f.clock(`${h.me.today}T${x.at!}`)))].sort().join(', ') }, v) + ends(of, h, v) : say('nothingRings', {}, v);
}
const OVER = /\b(?:took|taken|missed|forgot|had|ask\w*|side effects?|liya|li thi|kha li)\b/;
/** Understood word for word: filed, and the line says the whole rule. Anything left over: nothing is filed. It is named, and each button says all that it does. It is never silence and never a guess. */
async function aboutDose(whole: string, h: Hands, g: Apart, named?: string): Promise<Answer> {
  const me = h.me, meds = me.medicines, names = namesOf(me), v = voiceFor(me.address, whole), keep = blank(whole), quiet = plainVoice(v), asking = (question: NonNullable<Answer['question']>): Answer => ({ ...nothing(keep), state: 'asking', question });
  if (typeof g.refused === 'object' && 'which' in g.refused) return whichDose(g.refused.which, whole, h); const only = typeof g.refused === 'object', { rest, last } = g, tz = me.now.slice(0, 10),
    // After midnight the day is still yesterday's, and every hour of it is over: "tonight at nine", said at ten past twelve, is the evening to come.
    late = (x: string | undefined) => (x === me.today && me.today < tz ? tz : x), once = late(g.once), days = g.days?.until ? { ...g.days, until: late(g.days.until) } : g.days, over = g.over || g.often || '', ruled = !!(days || last || once || g.step || g.often);
  const clear = only || over || named ? undefined : dosesAlone(rest, meds, names) ?? (reminds(whole) ? dosesAlone(`remind me ${rest}`, meds, names) : undefined);
  if (clear && !ruled) return carryOut({ acts: clear.map((d) => d.act), unsure: 'none', tier: 'pattern', doses: clear.map(({ said, hours }) => ({ said, hours })) } as Read, whole, h, new Mask(me), v, keep, []);
  if (tablet(whole, me) === 'unclear') return asking(whichTablet(whole, v));
  const loose = clear?.length === 1 ? clear[0] : doseAlone(rest, meds, names, true), inside = g.step || hoursSaid(rest).length || !over ? [] : hoursSaid(over.replace(/\d+ ?(?:hours?|hrs?)(?!\p{L})/giu, ' ')), hours = [...new Map((loose?.hours.length ? loose.hours : hoursSaid(rest).length ? hoursSaid(rest) : inside).map((x) => [x.join(), x])).values()], part = hours.length ? undefined : partSaid(rest) ?? mealPart(rest), times = hours.length ? undefined : timesADay(rest), name = ofOwner(named ?? loose?.act.what ?? (g.often ? doseAlone(over.split(', ').reduce((s, x) => s.replace(x, ' '), rest), meds, names, true)?.act.what : undefined) ?? rest, whole);
  const base: Deed = onDays({ do: 'task', what: name, dose: name, ...(last ? { repeat: 'daily' as const } : {}), when: { ...(once ? { day: once } : {}), ...(part ? { part } : {}) } }, days); if (last && base.when.day) base.when.untilDay = addDays(base.when.day, last - 1);
  const like = doseIn(act('task', { what: name, repeat: 'daily' }), meds, names)?.like;
  const p: Extract<Pending, { need: 'time' }> = { deed: base, need: 'time', ...(g.step ? { step: g.step } : {}), ...(last && !base.when.day ? { days: last } : {}), ...(times ? { times } : {}), ...(ruled || g.often ? {} : { every: true }), ...(g.often ? { often: g.often } : {}), ...(loose?.odd ? { unsure: true } : {}), ...(like ? { like } : {}) };
  // An hour of today that is over is not filed for today. What is still possible is offered.
  const gone = once === tz && hours.length > 0 && hours.flat().every((at) => at <= me.now.slice(11, 16)), first = gone ? { ...p, deed: { ...base, when: { ...base.when, day: addDays(tz, 1) } } } : p;
  const text = [over && say('notUnderstood', { words: over }, quiet), gone && say('hourGone', { time: hours.flat().map((at) => h.f.clock(`${tz}T${at}`)).join(', ') }, quiet), only ? say('ringsNotFor', { thing: cap(name) }, quiet) : say('ringsNot', {}, quiet)].filter(Boolean).join(' '), aside = over ? { aside: over } : {};
  const full = (o: Option): Option => (o.deeds?.length ? { ...o, label: does([...new Set(o.deeds.filter((d) => d.dose).map((d) => h.f.clock(`${me.today}T${d.when.at}`)))].join(', '), o.deeds[0], h, v) } : o);
  // "Every 8 hours": one question, when the first one is, and each button says all the hours that follow from it.
  if (g.step) { const got = hours.length ? atHours(p, hours, h, v) : { question: eachStep(p, ['06:00', '07:00', '08:00'], h, v) }; if ('deeds' in got && !over && !only) return filed(got.deeds, p, h, quiet, keep); const q = 'question' in got ? got.question : eachStep(p, hours.flat(), h, v), named = over ? `${say('notUnderstood', { words: over }, quiet)} ` : ''; return asking({ ...q, ...aside, text: `${named}${q.text}` }); }
  // How often is what is open. "Every day" is one of the answers and never the only one.
  if (g.often && hours.length) { const got = atHours(p, hours, h, v); if ('deeds' in got) { const q = howOften(got.deeds, over, h, v); return asking({ ...q, ...aside }); } return asking({ ...got.question, ...aside, text: `${say('notUnderstood', { words: over }, quiet)} ${got.question.text}`, rings: [], pending: { ...got.question.pending, rings: [] } as Pending }); }
  if (!hours.length) { const q = part || times ? askTime(p, h, v) : withoutHour(askTime(p, h, v, TABLETS)); return asking({ ...q, ...aside, options: q.options.map(full), text: over || only || ruled || !(part || times) ? text : q.text }); }
  const got = atHours(first, hours, h, v); if (clear?.length === 1 && !gone) return 'deeds' in got ? filed(got.deeds, p, h, quiet, keep) : asking({ ...got.question, options: got.question.options.map(full) });
  // The hour is clear and all of it was understood: what is open is only which medicine it is.
  if (like && !over && !only && !gone && 'deeds' in got) return filed(got.deeds, p, h, quiet, keep);
  // One hour, or both that it could be, or several with one button for all of them.
  const single = [...new Set(hours.flat())].slice(0, 4), q = 'question' in got ? got.question : askTime(first, h, v, single.slice(0, 3)), all: Option[] = 'deeds' in got && got.deeds.length > 1 ? [{ key: 't1', label: '', deeds: got.deeds, ...(like ? { time: { like } } : {}) }] : [], daily: Option[] = gone ? askTime({ ...p, deed: { ...base, when: {} } }, h, v, single.slice(0, 2)).options.filter((o) => o.deeds).map((o) => ({ ...o, key: `d${o.key}` })) : [];
  return asking({ ...q, ...aside, options: [...all, ...q.options.filter((o) => o.deeds), ...daily, ...q.options.filter((o) => !o.deeds)].map(full), text, rings: single, pending: { ...q.pending, rings: single } as Pending });
}
/** What a button for a medicine does, so that nobody taps "every day" without having read it. */
const does = (time: string, d: Deed, h: Hands, v: Voice): string => d.days || (d.repeat === 'daily' && d.when.day) ? `${time}, ${daysText(d, h, v)}` : (d.when.untilDay ? say('eachDayUntil', { time, day: whenText({ day: d.when.untilDay }, h, v) }, v) : d.repeat === 'weekly' && d.when.day ? say('eachWeekFrom', { time, day: whenText({ day: d.when.day }, h, v) }, v) : d.repeat === 'daily' ? say('eachDayAt', { time }, v) : d.when.day ? cap(whenText(d.when, h, v)) : time);
/** "In an hour", "after 30 minutes", "ek ghante mein": it is the hour, and it was read as one. */
const SOON = /(?<!\p{L})(?<!(?:har|every|each|cada|alle|ogni|toutes les) )(?:(?:in|after|en|dentro de|em|dans|tra|fra|nach) (?:\d+|an?|one|two|three|half an?|half|una?|media|uma|une|deux|eine[rn]?|zwei|un['’]|due|dos|dois) ?(?:hours?|hrs?|minutes?|mins?|horas?|minutos?|heures?|stunden?|minuten?|or[ae]|minuti)|(?:\d+|ek|do|teen|aadhe|adhe) (?:ghant[ea]|minute?) (?:mein|me|baad|ke baad))(?!\p{L})/giu;
/** "Next Sunday" is a day, and not the "next" of what is for now. */
const NEXT_DAY = /(?<!\p{L})next (?=(?:mon|tues|wednes|thurs|fri|satur|sun)day|week|month)/giu;
/** A date that begins the sentence may be meant for all of it: "On 5 January call Asha at 9 pm and take Methotrexate at 8 pm". One further on is the other thing's. */
const DATE_FIRST = /^(?:please |remind me )*(?:on |this |next |coming )*(?:the )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tonight|tomorrow|kal|aaj|\d{1,2}(?:st|nd|rd|th)?(?: of)? \p{L}{3,}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}* \d)(?!\p{L})/iu;
/** The days that the whole sentence says. A piece that was about something else may have held them for both: "every Sunday call Asha at 9 pm, and take Methotrexate at 8 pm". */
const daysIn = ({ days, often, last, once }: Apart): Partial<Apart> => ({ ...(days ? { days } : {}), ...(once ? { once } : {}), ...(often ? { often } : {}), ...(last ? { last } : {}) });
/** What a model made of a medicine is held against the gate (gate.ts), which takes the person's own words apart: a no, one date, an end, every hour, how much, whose it is, how many medicines, and what nobody understood.
 *  Where the two do not say the same, the phone's own road answers for the medicines of this sentence. So one sentence has one answer, whoever read it, and a model can only make it more careful.
 *  undefined: they agree, and what was read stands. */
async function secondLook(whole: string, acts: Act[], own: Act[], h: Hands, each?: Own): Promise<{ deeds: Deed[]; a: Answer } | undefined> {
  const said = owned(whole);
  if (NO_HOURS.test(said)) return undefined; const { takenApart } = await gate(), me = h.me, meds = me.medicines ?? [], names = namesOf(me), today = me.today, small = (t: string) => plainWords(t).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], drug = (t: string) => saysMedicine(t) || namesOne(t) || namedIn(t, meds).length > 0;
  const others = new Set(acts.filter((a) => !own.includes(a)).flatMap((a) => [a.what, a.gloss, a.who, a.amount]).flatMap(small).filter((w) => w.length > 1)), mine = new Set(own.flatMap((a) => [a.what, a.gloss]).flatMap(small));
  // Several medicines, each with its own words, and nothing behind them that may be meant for all: each is looked at alone. Put together, two rhythms side by side are one that nobody understands (#110).
  if (each && own.length > 1 && !each.tail) {
    const its = own.map((a) => each[acts.indexOf(a)] ?? ''), free = (await Promise.all(own.map((a) => daysWords(a, said, each, acts.indexOf(a), h)))).every((x) => x !== said);
    if (free && (await Promise.all(own.map((a, i) => secondLook(its[i], [a], [a], h)))).every((x) => !x)) return undefined;
  }
  // A piece of the sentence about something else that was read has its own place: "and paid 600 for dinner".
  // Where it is known whose words are whose, it is the medicines' own ones, and what stands behind them all.
  const words = each && own.every((a) => each[acts.indexOf(a)]) ? [...own.map((a) => each[acts.indexOf(a)]!), ...(each.tail && !own.includes(acts[each.last!]) ? [each.tail] : [])].join(', ') : undefined, part = words ?? (others.size ? said.split(JOINED).filter((x) => drug(x) || !small(x).some((w) => others.has(w))).join(', ') : said), soon = part.replace(SOON, ' ') !== part || onlyNow(!words && (await import('./own-words.ts')).DAILY.test(part) ? said : said.replace(NEXT_DAY, ' ')), left = takenApart(part.replace(SOON, ' '), today, meds, names), kept = words ? (await Promise.all(own.map((a) => daysWords(a, said, each, acts.indexOf(a), h)))).every((x) => x !== said) : !!(left.days || left.often || left.last || left.step || left.once || (await import('./own-words.ts')).DAILY.test(part)), brought = part === said || kept ? {} : daysIn(takenApart(said, today, meds, names)), date = part === said || kept || Object.keys(brought).length ? undefined : (await daysSaid()).oneDay(said, today)?.day, begins = DATE_FIRST.test(said) || !!(each?.tail && (await daysSaid()).oneDay(each.tail, today)), dated = own.some((a) => a.day || a.repeat === 'weekly' || a.repeat === 'monthly'), lent = !left.once && (dated || (begins && own.length === 1)) ? brought.once ?? date : undefined, g = { ...left, ...brought, once: left.once ?? lent };
  const over = g.over.split(/,\s*/).filter((piece) => small(piece).some((w) => w.length > 1 && !mine.has(w) && !(soon && /^(?:again|now|once|next|abhi|phir)$/.test(w)))).join(', ');
  const alone = dosesAlone(g.rest, meds, names) ?? dosesAlone(`remind me ${g.rest}`, meds, names), loose = alone?.length === 1 ? alone[0] : alone ? undefined : doseAlone(g.rest, meds, names, true), hours = [...new Map(hoursSaid(g.rest).map((x) => [x.join(), x])).values()], at = own.map((a) => a.time).filter(Boolean);
  const all = plainWords(g.rest).match(/\d+(?:\.\d+)?|[\p{L}\p{M}]+/gu) ?? [], much = all.filter((w, i) => /^\d/.test(w) && (isMeasure(all[i + 1] ?? '') || (+w > 1 && saysMedicine(all[i + 1] ?? '')))).join(' ');
  const drugs = own.map((a) => doseIn({ ...a, repeat: 'daily' }, meds, names)?.name ?? a.what), named = new Set(drugs.map((x) => x.toLowerCase())), days = own.map((a) => (a.repeat ? undefined : resolveDay(a.day, today)?.day));
  const same = g.refused === 'none' && !over && !g.last && !g.step && (soon || !g.once || days.every((d) => d === g.once)) && (!alone || alone.length <= named.size)
    // Every hour that was said is there. One that may be of the morning or of the evening is asked about further on.
    && (soon || hours.length < 2 || (at.length >= hours.length && hours.every((x) => at.some((t) => x.includes(t))))) && (hours.length > 0 || own.length === 1 || !alone)
    // The hour, the day and the rhythm are the person's words as well. Where the phone reads an hour surely, another one is wrong, even if the figure fits both; a day nobody said was not said; and an hour of today that is past is asked about.
    && (soon || ((alone ?? (loose ? [loose] : [])).every((d) => !d.act.time || own.some((x) => x.time === d.act.time && small(x.what).some((w) => small(d.act.what).some((y) => y === w)))) && own.every((x) => (!!g.days || !x.repeat || x.repeat === 'daily') && (!!g.days || !!g.once || !x.day || !x.repeat)) && !(g.once === today && at.some((t) => t <= me.now.slice(11, 16)))))
    && (alone && alone.length > 1 ? true : drugs.every((x) => wholeName(`${loose?.act.what ?? ''} ${much}`, x, meds, much))) && (loose || !ownerOf(g.rest) || drugs.some((x) => ownerOf(x)));
  if (same) return undefined;
  const deeds: Deed[] = [], dry: Hands = { ...h, async commit(all) { deeds.push(...all); return { change: '' }; } };
  if (typeof g.refused === 'string' && g.refused !== 'none') return { deeds, a: { ...nothing(''), line: asBefore(said, h) } };
  const a = await aboutDose(part, dry, { ...g, over }, alone || loose || drug(g.rest) ? undefined : drugs[0]);
  // The day stood with the other thing, and the reader has not given it to the medicine: it may be meant for both, so it is asked, and "every day" stands beside it.
  const [d] = deeds; if (lent && deeds.length === 1 && d.dose && d.when.at && !own.every((x) => resolveDay(x.day, today)?.day === lent)) {
    const v = plainVoice(voiceFor(me.address, whole)), time = h.f.clock(`${today}T${d.when.at}`), { day: _, ...when } = d.when, daily: Deed = { ...d, repeat: 'daily', when }, p: Extract<Pending, { need: 'time' }> = { deed: d, need: 'time', rings: [d.when.at] }; deeds.length = 0;
    return { deeds, a: { ...nothing(''), state: 'asking', question: { text: `${cap(d.dose)}. ${say('ringsNot', {}, v)}`, rings: [d.when.at], pending: p, options: [{ key: 'day', label: does(time, d, h, v), deeds: [d] }, { key: 'daily', label: does(time, daily, h, v), deeds: [daily] }, { key: 'other', label: say('anotherTime', {}, v), pending: p }, ...none(p, v)] } } };
  }
  return { deeds, a };
}
/** Is what was said about how much, and whose it is, still in the name? "Insulin 12 units", "Amma's thyroid tablet". One that is on record goes by the name it has there. */
function wholeName(said: string, name: string, meds: { name: string }[], much: string): boolean {
  const own = plainWords(name), all = plainWords(said).match(/\d+(?:\.\d+)?|[\p{L}\p{M}]+/gu) ?? []; if (!much && meds.some((m) => m.name.toLowerCase() === name.toLowerCase())) return !ownerOf(said) || ownerOf(said) === ownerOf(name);
  return all.every((w) => !/^\d/.test(w) || new RegExp(`(?<!\\d)${w.replace('.', '\\.')}(?!\\d)`).test(own)) && (!ownerOf(said) || ownerOf(said) === ownerOf(name));
}
/** Nobody can tell how far the no reaches, so it is asked with every name. Until then none of them rings. */
async function whichDose(parts: string[], whole: string, h: Hands): Promise<Answer> {
  const { withoutAsking } = await gate();
  const v = voiceFor(h.me.address, whole), options = parts.flatMap((x) => {
    const words = withoutAsking(x).replace(/^(?:no|not|don'?t take|do not take|skip|stop|nahi|mat|kein\p{L}*|pas de|sin|sem|senza|niente)\s+(?:the |my )?/iu, ''), one = doseAlone(words, h.me.medicines, namesOf(h.me), true), name = one?.act.what ?? words, hours = [...new Set((one?.hours.length ? one.hours : hoursSaid(words)).flat())].slice(0, 2);
    return hours.map((at) => { const deed = atHour({ do: 'task', what: name, dose: name, when: {} }, at, h); return { label: `${cap(name)}, ${does(h.f.clock(`${h.me.today}T${at}`), deed, h, v)}`, deeds: [deed] }; });
  }).slice(0, 5).map((o, i) => ({ key: `w${i}`, ...o })); const p: Extract<Pending, { need: 'time' }> = { deed: { do: 'task', what: whole, dose: whole, when: {} }, need: 'time', rings: [] };
  return { ...nothing(blank(whole)), state: 'asking', question: { text: say('ringsWhich', {}, plainVoice(v)), options: [...options, ...none(p, v)], rings: [], aside: whole } };
}
/** Words about a medicine that is not to be taken, or was: no dose is made of those. */
const NOT_TAKEN = /\b(?:not|no|never|don'?t|stop\w*|skip\w*|took|taken|missed|forgot|had|doctor|ask\w*|side effects?|nahi+n?|mat|band|sin|sem|sans|ohne|senza|kein\w*|nicht|pas)\b/i;
const SOME_DAY = /\b(?:today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|kal|parso)\b/i;
/** A figure that is an hour, and not a price or a count. */
const CLOCK = /\b\d{1,2}:\d\d\b|\b\d{1,2} ?(?:[ap]\.?m\b|o'?clock|baje|bje|uhr|h\b|heures?|vaje|gante|mani)|\b(?:at|by|um|à|às|alle|a las|a las)\s+(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?!\s*(?:%|rs|rupees?|people|km|kg))/i;

// ---- What it is not for

const SAYS: Record<Exclude<Declined, 'now'>, 'noHelp' | 'noWatch' | 'young' | 'noPart' | 'noPartGentle' | 'noFree' | 'noLaw' | 'noSecret' | 'invest' | 'notMine'> = { child: 'noHelp', harm: 'noHelp', watch: 'noWatch', young: 'young', part: 'noPart', gentle: 'noPartGentle', free: 'noFree', secret: 'noSecret', invest: 'invest', law: 'noLaw', work: 'notMine' };
/** "Shall I keep it as a task?" Only where a task could be meant: an essay to write, a question for a lawyer. */
const offer = (what: string, v: Voice): NonNullable<Answer['question']> => ({ text: say('keepAsTask', {}, plainVoice(v)), options: [{ key: 'task', label: say('addIt', {}, v), deeds: [{ do: 'task', what: what.slice(0, 200), when: {} }] }, { key: 'leave', label: say('leaveIt', {}, v) }] });
/** The phone declines by itself: one line, the words kept, no model asked. What else was said in the same breath is done as ever. */
async function declined(text: string, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  const is = guard(text, h.me.people); if (!is) return undefined; if (is === 'now') return care(keep, h, v);
  const line = say(SAYS[is], {}, plainVoice(v));
  const rest = is === 'child' ? '' : spared(text, h.me.people);
  if (rest.split(/\s+/).length > 1) { const a = await turn(rest, { ...h, me: { ...h.me, asked: undefined, rest: true } }); if (a.state === 'care' || a.deeds.length) return { ...a, keep, ...(a.state === 'care' ? {} : { line }) }; }
  return is === 'work' || is === 'law' ? { ...nothing(keep), state: 'asking', line, question: offer(text, v) } : { ...nothing(keep), state: 'done', line };
}

// ---- Asking the model

/** What they call their own things and people. Money put into one of these is no investment to be picked. */
const theirs = (me: Me): string[] => [...(me.own ?? []), ...me.places, ...me.people.flatMap((x) => [x.name, ...(x.also ?? [])])];
/** Does anything hang on the doubt? Money with no amount or nobody named, or a change to a thing that is not named. "10 ml to a litre, only the roses" is kept as it stands, and nobody is asked what it means. */
export const open = (a: Act): boolean => (/^(?:spend|receive)$/.test(a.do) ? !a.amount : /^(?:lend|borrow)$/.test(a.do) ? !a.amount || !a.who : /^(?:move|done|drop|correct|forget)$/.test(a.do) && IT.test(a.what));
/** A mark such as {0} or {F1} that nobody said. Our own lines are filled in at such marks, so one that a model writes by itself counts as nothing written. */
const LOOSE_MARK = /\{+[^{}]{0,40}\}+/g;
export const unmarked = (s: string, said: string): string => /[{}]/.test(s) ? s.replace(LOOSE_MARK, (m) => (said.includes(m) ? m : ' ')).replace(/\s+/g, ' ').trim() : s;
/** A sentence as acts, with names put back and our limits applied. The evaluation set scores exactly this. */
export async function understand(text: string, h: Hands, mask: Mask, sent: Answer['sent']): Promise<{ reading: Reading } | { why: Why | 'leak' | 'doubt' }> {
  const said = mask.hide(text.replace(/\s*[\n\r\u2028\u2029]+\s*/g, ' / ')), before = h.me.last && !h.me.last.outside ? mask.hide(h.me.last.text.replace(/\s+/g, ' ')).slice(0, 300) : '';
  const now = `${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${h.me.now}:00Z`))} at ${h.me.now.slice(11, 16)}`;
  // What is done with the answer comes while the model reads. Without a connection there is no answer either, and so no opening pays for it. If it does not come, the words wait as they do without one.
  const after = import('./understood.ts').catch(() => undefined);
  const r = await sender(h, sent)('understand', { now, hours: mask.hide(h.me.hours).slice(0, 80), currency: h.me.currency, people: mask.legend().slice(0, 600), ...(before ? { before } : {}), said: said.slice(0, LONGEST) }, [{ field: 'hours', of: h.me.from?.hours ?? [] }, { field: 'people', of: mask.whose() }, { field: 'before', of: h.me.from?.last ?? [] }]);
  if (!r.ok) return { why: r.why };
  const rules = await after; return rules ? rules.understood(r.out, text, h.me, mask) : { why: 'offline' };
}
/** A sum in words with a slip in it: the one that the reader says, when the words can mean it, or else the only one they can mean. Several, and nothing is offered. */
export function offered(text: string, amount: string, usual: string): { offers?: Money[] } { const could = meantBy(text, usual), got = parseAmount(amount, could[0]?.currency ?? usual), one = could.find((m) => m.minor === got?.minor) ?? (could.length === 1 ? could[0] : undefined); return one ? { offers: [one] } : {}; }
/** The fields that hold the sentence itself. It is read together with the one before when that asked for a word. */
const OWN = ['said', 'choice', 'question', 'words'];
/** The only door out. It reads the finished request once more, and writes down what went. */
function sender(h: Hands, sent: Answer['sent']): (job: JobName, input: Input, took?: Took[]) => Promise<Reply | { ok: false; why: 'leak' }> {
  return async (job, input, took = []) => { const text = written(job, input), asked = h.me.from?.said; if (leaks(text, h.me).length || neverSent(text)) return { ok: false, why: 'leak' }; const r = await h.send(job, input, [...took, ...(asked ? OWN.map((field) => ({ field, of: asked })) : [])]); if (r.ok || r.went || r.why === 'broken' || r.why === 'refused' || r.why === 'late') sent.push({ job, text }); return r; };
}
const forWords = (h: Hands, sent: Answer['sent']): Send => async (job, input, took) => { const r = await sender(h, sent)(job, input, took); return r.ok ? r : { ok: false, why: r.why === 'leak' ? 'broken' : r.why }; };

/** Why a sentence that is kept is not read yet, in one line. */
export function without(why: Why, h: Hands, v: Voice): string {
  const quiet = plainVoice(v);
  switch (why) {
    case 'offline': return say('offline', {}, quiet);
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
const fresh = (h: Hands) => h.f.clock(wallAt((Math.floor(instant(h.me.now, h.me.zone) / 864e5) + 1) * 864e5, h.me.zone));

// ---- From acts to deeds

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const thisOne = (v: Voice) => THIS[(CLAIMED as readonly string[]).indexOf(v.other ?? '')] ?? (v.lang === 'hi' ? 'yeh' : 'this');
interface Plan { /** Of several things, the words that say when each of them is, by its name. */ own?: Map<string, string>; deeds: Deed[]; queries: Query[]; cannot: Act[]; question?: NonNullable<Answer['question']>; asksMedicine?: true; unmarked?: string[]; everyDay?: Deed; line?: string; also?: { thing: string; day: string }[]; over?: string; /** Words of which nothing was done, while something else in the sentence was. */ lost?: string; /** A part of the rules could not be fetched, so nobody looked whether the reader left something out. */ unlooked?: true; undo?: true; now?: true; help?: Act }
const IT = /^(it|that|this|this one|that one|the last one|isko|ise|usko|use|woh|wo|yeh|ye|isse|eso|isso)?$/i;

/** "I took it", "I skipped it", with nothing before it: about the medicine that is due, if one is, and about nothing else. */
const ALONE = /^(?:yes,? )?(?:i )?(?:have |just |already )*(?:took|taken|skipped|missed|didn['’]?t take|did not take|haven['’]?t taken) (?:it|them)(?: (?:now|just now|already|today|yet))?[.!]*$/i;
/** Where a name that is not on record would make somebody new, though nobody asked for that. Money lent or borrowed needs a name, and a fact is about somebody. */
const NEW = new Set<string>(['task', 'event', 'spend', 'receive']);
const WHOSE = new Set<Deed['do']>(['spend', 'receive', 'lend', 'borrow', 'remember']);
/** One act for each medicine that was taken. A reader makes one of "the BP and thyroid tablets", or leaves one out, and then one of the two would be marked and nobody would say so. */
function eachOf(acts: Act[], taken: string[], meds: NonNullable<Me['medicines']>, rules: typeof Asked): Act[] {
  const logs = (x: Act) => (x.do === 'log' || x.do === 'done') && !x.amount, named = (x: Act) => [...new Set(rules.askedOf(`${x.what} tablet`, meds).map((m) => m.name))].filter((n) => taken.some((t) => fold(t) === fold(n))), dose = acts.filter((x) => logs(x) && (named(x).length > 0 || saysMedicine(x.what) || unnamed(x.what) || /^(?:both|dono|rendu|dos|dois|deux|beide|due)$/i.test(x.what.trim()))); if (taken.length < 2 || !dose.length) return acts;
  const out = acts.flatMap((x) => { const ns = dose.includes(x) ? named(x) : []; return ns.length > 1 ? ns.map((n) => ({ ...x, what: n })) : [x]; }), had = new Set(out.flatMap((x) => (logs(x) ? named(x).map(fold) : [])));
  // One that only says "tablets" stands for all that are named.
  const loose = out.filter((x) => dose.includes(x) && !named(x).length); return [...out.filter((x) => !loose.includes(x)), ...taken.filter((n) => !had.has(fold(n))).map((n) => ({ ...dose[0], what: n, day: '' as Act['day'] }))];
}
async function resolve(r: Reading, said: string, h: Hands, mask: Mask, v: Voice, sent: Answer['sent']): Promise<Plan> {
  const kind = tablet(said, h.me), p: Plan = { deeds: [], queries: [], cannot: [] }, unsure = { is: r.unsure };
  // One question at a time. A second thing that cannot be filed waits in the words, which are kept.
  /** With another question open, neither may be lost: the ones about a medicine come first, and each of them rings. */
  const behind = (q: NonNullable<Plan['question']>) => { if (p.question?.rings) p.question.next = [...p.question.next ?? [], q]; else p.question = { ...q, ...(p.question ? { next: [p.question] } : {}) }; };
  /** Which day: of two things that both lack one, the second is asked after the first, or it would be lost without a word (#107). */
  const askDay = (text: string, options: Option[], pending: Pending) => { const q = { text, options, pending }; if (p.question) p.question.next = [...p.question.next ?? [], q]; else p.question = q; };
  const wonder = (text: string, options: Option[], pending?: Pending, rings?: string[]) => { p.question ??= { text, options, ...(pending ? { pending } : {}), ...(rings ? { rings } : {}) }; };
  // A reader has no field for "I left something out", so what it made of a medicine is looked at once more.
  // "Bring Amma's medicines tomorrow" is an errand, whatever a reader calls it.
  const about = said.split(JOINED).filter((x) => saysMedicine(x) || namesOne(x) || namedIn(x, h.me.medicines ?? []).length > 0), errand = about.length > 0 && about.every((x) => ERRAND.test(plainWords(x)));
  // Of several things each has its own words, and a day that was said of one is none of the other's (#107).
  const each = !('tier' in r) && r.acts.length > 1 && r.acts.some((x) => x.do === 'task' || x.do === 'event') ? (await import('./own-words.ts')).wordsEach(owned(said), r.acts) : undefined;
  const pills = errand || 'tier' in r || kind === 'device' || kind === 'unclear' ? [] : r.acts.filter((x) => (x.do === 'task' || x.do === 'event') && !!doseIn({ ...x, repeat: 'daily' }, h.me.medicines, namesOf(h.me)) && !(h.me.medicines?.some((m) => endsIt(said, m.name)))), second = pills.length ? await secondLook(said, r.acts, pills, h, each) : undefined;
  if (second) { const { deeds, a } = second; p.deeds.push(...deeds); if (a.question && !(deeds.length === 1 && a.question.options.some((o) => o.key === 'once'))) { if (deeds.length && !a.question.rings) p.asksMedicine = true; behind(a.question); } else if (deeds.length === 1 && a.question) p.everyDay = deeds[0]; else if (!deeds.length && a.line) p.line = a.line; }
  const whole = owned(said), doses = 'tier' in r ? (r as Read).doses : undefined, timed = r.acts.filter((x) => ['task', 'event', 'move'].includes(x.do));
  // What was taken, whose, and on which day, is in the words: a reader takes a promise for a deed, and "dinner yesterday" for the day of a tablet (dose-mark.ts). What the phone read alone is understood word for word already.
  const marks = r.acts.some((x) => (x.do === 'log' || x.do === 'done') && !x.amount) && !!h.me.medicines?.length && !('tier' in r), marking = marks ? await doseRules() : undefined, rulesOfMarks = marking && await import('./understood.ts').catch(() => undefined), takes = rulesOfMarks?.takings(whole, h.me.medicines ?? [], h.me.today, h.me.now), acts = takes ? eachOf(r.acts, takes.taken, h.me.medicines ?? [], marking!) : r.acts;
  for (const [i, read0] of acts.entries()) {
    if (second && pills.includes(read0)) continue; const one = !('tier' in r) && timed.length === 1 && timed[0] === read0, ownWords = each ? each[r.acts.indexOf(read0)] : 'tier' in r ? undefined : whole, heard = one ? asSaid(read0, ownWords ?? whole, ownWords ? [] : r.acts.filter((x) => x !== read0)) : read0;
    // Where nobody can tell whose words they are, a day that the reader wrote stands, and only one that is missing is looked for in all of them, as before.
    const from = ownWords ?? (one && !heard.day ? whole : undefined), { x: given, other } = from ? await daySaidOf(heard, from, h) : { x: heard, other: undefined }, x0 = /^(?:task|event|log|done|move|drop)$/.test(given.do) ? { ...given, what: withOwner(given.what, whole) } : given;
    const said = doses?.[i]?.said ?? whole;   // of several medicines each has its own hour and its own meal
    // The days of a medicine are the person's own words, whatever a reader made of them: one act has room for one day, and "every day" for "not on Sunday" is a dose too many.
    const may = !errand && kind !== 'device' && (x0.do === 'task' || x0.do === 'event') && !!doseIn({ ...x0, repeat: 'daily' }, h.me.medicines, namesOf(h.me)), mine = may ? undefined : await comesAgain(r, read0, said, h, each && ownWords), read = may ? (await gate()).daysOf(await daysWords(read0, said, each, r.acts.indexOf(read0), h), h.me.today) : mine, often = read?.odd, days = often || (mine && !(mine.on || mine.every || mine.weeks || mine.months || mine.from || mine.until)) ? undefined : read, x: typeof x0 = days ? { ...x0, day: '', until: '', repeat: 'daily' } : may && ownWords && each && !x0.repeat && !x0.day && !often && (await import('./own-words.ts')).DAILY.test(ownWords) ? { ...x0, repeat: 'daily' } : x0;
    // A tablet at eight, with no day, is every day's. The line says so, and Undo takes it back.
    const seen = !errand && kind !== 'device' && (x.do === 'task' || x.do === 'event') ? doseIn(doses ? { ...x, repeat: 'daily' } : x, h.me.medicines, namesOf(h.me)) : undefined, drug = seen?.sure && oddName(said, seen.name, h.me.medicines, namesOf(h.me)) ? { ...seen, sure: false } : seen, unsaid = !!drug && !x.repeat && !onlyNow(said) && !daySaid(said) && !(x.time && soonSaid(x.time, said, h.me.now.slice(11, 16))), a0 = unsaid ? { ...x, day: '', ...(x.time ? { repeat: 'daily' as const } : {}) } : x;
    // A model wrote an hour and no day. That is today's only where no word of when is left in the sentence, as it is for what the phone reads alone (#104).
    const unread = ownWords && !drug && !mine && a0.time && !a0.day && !a0.repeat && !a0.until ? await dayLeftOut(a0, ownWords, h) : undefined, a = unread?.day ? { ...a0, day: unread.day } : a0;
    const { when, bad } = resolveWhen(a, { today: h.me.today, now: h.me.now, said }), money = a.do === 'log' || a.do === 'track' ? null : a.amount && !thousandth(a.amount, h.me.currency) ? parseAmount(a.amount, h.me.currency) : null, among = money?.among;
    const named = a.who ? whoIs(h.me, a.who) : [], person = named.length === 1 ? named[0] : undefined, doubted = !!a.who && !named.length && NEW.has(a.do) && !asPerson(said, a.who), who = a.who ? { who: { name: a.who, ...(person ? { id: person.id } : {}), ...(doubted ? { unsure: true as const } : {}) } } : {};
    const base = { what: doubted && a.what && !a.what.toLowerCase().includes(a.who.toLowerCase()) ? `${a.what}, ${a.who}` : a.what, ...(a.gloss ? { gloss: a.gloss } : {}), ...who, ...(money ? { money: { minor: money.minor, currency: money.currency } } : {}), when, ...(a.do === 'borrow' && partOfIt(r, said) ? { part: true as const } : {}), ...(onlyOwed(a, r, whole) ? { owes: true as const } : {}) };
    if (a.do === 'undo') { p.undo = true; continue; }
    if (a.do === 'plan_now') { p.now = true; continue; }
    if (a.do === 'help') { p.help = a; continue; }
    if (a.do === 'cannot') { p.cannot.push(a); continue; }
    if (a.do === 'choice' && nameless({ what: mask.hide(a.what), gloss: mask.hide(a.gloss) }, mask.hide(said), h.me.last ? mask.hide(h.me.last.text) : '')) { wonder(aboutWhat(said, v), [], { need: 'what', said }); continue; }
    if (a.do === 'choice' || a.do === 'ask_records' || a.do === 'ask_words' || a.do === 'ask_known') { p.queries.push({ do: a.do, said, ...base }); continue; }
    if (a.do === 'plan_day' || a.do === 'plan_week') { p.deeds.push({ do: a.do, ...base }); continue; }
    if (a.do === 'care' || !isWrite(a.do)) continue;
    const d: Deed = onDays({ do: a.do, ...base, ...(a.repeat ? { repeat: a.repeat as Deed['repeat'] } : {}) }, days); if (days) Object.assign(when, d.when), d.when = when;
    if (each) p.own = (p.own ?? new Map<string, string>()).set(d.what, ownWords ?? (hoursSaid(whole).some((x) => hasHour(r.acts.filter((y) => y !== read0), x[0])) ? '' : whole));
    if (drug && kind === 'unclear' && drug.name.split(/\s+/).some(tabletWord) && !p.question) { const q = whichTablet(said, v); wonder(q.text, q.options, undefined, q.rings); continue; }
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
      const each = doses?.[i]?.hours, may = open.length ? open : each?.length === 1 && each[0].length > 1 ? each[0].filter(ahead) : only && NO_HOURS.test(said) ? [only] : [];
      if (each && each.length > 1 && !p.question) { const { at: _, ...rest } = when, got = atHours({ deed: { ...dose, when: rest }, need: 'time', ...(often ? { often } : {}), ...(times ? { times } : {}), ...(unsaid ? { every: true } : {}) }, each, h, v); if (!('deeds' in got)) p.question = got.question; else if (often) behind(howOften(got.deeds, often, h, v)); else if (!atOnce(got.deeds)) behind(isRight(got.deeds, h, v)); else p.deeds.push(...got.deeds); continue; }
      if (!when.at) {
        const q = askTime({ deed: dose, need: 'time', ...(often ? { often } : {}), ...(times ? { times } : {}), ...(unsaid ? { every: true } : {}), ...(drug.sure ? {} : { unsure: true }), ...(drug.like ? { like: drug.like } : {}) }, h, v, may);
        behind(q); continue;
      }
      if (times && !given && !p.question) { const q = askTime({ deed: dose, need: 'time', times, ...(when.at ? { rings: [when.at] } : {}) }, h, v); wonder(q.text, q.options, q.pending, q.rings); continue; }
      if (!d.repeat && !when.day) { d.repeat = 'daily'; dose.repeat = 'daily'; }
      // "Vitamin D3 at eight", and Vitamin D is on record. Which one it is, nobody here can tell: nothing is filed for either, and the question rings at that hour.
      if (drug.like) { behind(thisOrNew(dose, [dose], drug.like, unsaid, v)); continue; }
      if (often) { behind(howOften([dose], often, h, v)); continue; } if (!atOnce([dose])) { behind(isRight([dose], h, v)); continue; }
      p.deeds.push(dose);
      if (unsaid && drug.sure && !p.question) p.everyDay = dose;
      // Two hours of one that is asked about: the "No" is said of both, or the second one would be lost without a word.
      const no = drug.sure ? undefined : p.question?.options.find((o) => o.key === 'no' && o.instead && p.deeds.some((x) => x !== dose && x.dose === dose.dose)); if (no) no.deeds!.push(plain);
      if (!drug.sure && !p.question) { p.asksMedicine = true; const q = isIt(drug.name, plain, v); wonder(q.text, q.options); }
      continue;
    }
    // The record says what is a medicine, so what is marked, moved or left out is looked for among the medicines first, and by its own name.
    const meds = h.me.medicines ?? [], near = meds.find((m) => m.id === (h.me.here ?? h.me.last)?.id), it = (IT.test(d.what.trim()) && !d.who) || (d.do === 'log' && ALONE.test(said.trim()));
    // "10 pm today", then "No, every day at 9": that one evening is not every day, and which hour of it is meant nobody said. Nothing is changed, and the hours that ring are named.
    const its = !near && wholeOf(d, said, h.me); if (its) { p.line ??= (await stands()).standsAs(its, h, v); continue; }
    if (near && d.do === 'correct' && !repairs(said, d.what, meds, (w) => strange(w, namesOf(h.me)))) { p.deeds.push({ do: 'words', what: said.slice(0, 200), when: {} }); continue; }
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
        const [{ deed }] = all; if (left && x.text) deed.clause = x.text; if (deed.turn || deed.when.day !== today) { p.deeds.push(deed); continue; } const got = doseTurn(deed, x.text ?? said, h, v, !!x.unsaid); if ('deed' in got) p.deeds.push(got.deed); else { behind(got.question); p.asksMedicine = true; } continue;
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
        const got = doseTurn({ ...d, ...named, do: 'log', ...(left ? { left: true as const } : {}), when: { ...when, day } }, said, h, v); if ('deed' in got) p.deeds.push(got.deed); else behind(got.question); continue;
      }
    }
    if (d.repeat && d.money && !d.dose) await sinceWhen(d, said, r.acts.filter((x) => x.repeat && x.amount).length === 1, h);
    switch (d.do) {
      case 'spend': case 'receive': case 'lend': case 'borrow':
        d.when = when.day || bad ? when : { ...when, day: h.me.today };
        if (!money) { wonder(say('howMuch', {}, v), (a.offers ?? thousandth(a.amount, h.me.currency) ?? []).map((m, i) => ({ key: `sum${i + 1}`, label: h.f.money(m.minor, m.currency), deeds: [{ ...d, money: m }] })), { deed: d, need: 'amount' }); continue; }
        // "Kiran Rao paid me back 500", and there is a Kiran without a second name: the same one, or somebody else? A debt on the wrong name is two wrong debts.
        if (d.who && !d.who.id && /\s/.test(d.who.name.trim())) {
          const first = d.who.name.trim().split(/\s+/)[0].toLowerCase(), known = h.me.people.filter((x) => x.name.toLowerCase() === first);
          if (known.length === 1) { wonder(say('samePerson', { a: d.who.name.trim(), b: known[0].name }, plainVoice(v)), [{ key: 'same', label: say('samePersonYes', {}, plainVoice(v)), deeds: [{ ...d, who: { id: known[0].id, name: d.who.name.trim() } }] }, { key: 'new', label: say('samePersonNo', {}, plainVoice(v)), deeds: [{ ...d, who: { name: d.who.name.trim() } }] }]); continue; }
        }
        if (among) { const q = whichMoney(d, among, h, v); wonder(q.text, q.options); continue; }
        // "Paid 600 for dinner tomorrow": nobody has paid on a day that is still to come. It is paid, or it is still to pay.
        // Somebody else's card or account: whose money it was is for the person to say, whoever read the sentence.
        if (d.do === 'spend' && othersCard(said)) { const sum = h.f.money(money.minor, money.currency); wonder(say('spentIt', { sum }, plainVoice(v)), [{ key: 'yes', label: say('yesSpent', { money: sum }, v), deeds: [{ ...d, money }] }, { key: 'no', label: say('noMedicine', {}, v) }]); continue; }
        if (d.do === 'spend' && d.when.day! > h.me.today && !d.repeat) { const day = whenText(d.when, h, v), what = d.what || said; wonder(say('paidAlready', { amount: h.f.money(money.minor, money.currency), thing: inSentence(what) }, plainVoice(v)), [{ key: 'paid', label: say('isPaid', {}, v), deeds: [{ ...d, money, when: { day: h.me.today } }] }, { key: 'to-pay', label: say('toPay', { day }, v), deeds: [{ ...d, do: 'task', what, money }] }]); continue; }
        if ((d.do === 'lend' || d.do === 'borrow') && !d.who && unsure.is === 'who') { wonder(say('whoWasIt', {}, v), [], { deed: d, need: 'who' }); continue; }
        break;
      case 'log': if (!a.amount && leftOut(said) && !leftOut(d.what) && (unnamed(d.what) || doseIn({ ...a, what: `take ${d.what}`, time: '08:00' }, meds)?.sure)) d.what = said;   // a medicine that is not on record, and was not taken
        d.when = when.day || bad ? when : { ...when, day: h.me.today }; if (a.amount) { const m = parseMeasure(a.amount); if (m) d.measure = m; else { const held = parseAmount(a.amount, h.me.currency); if (held && /\d/.test(a.amount)) d.money = held; else d.measure = { text: a.amount }; } }
        { const flow = a.amount && parseAmount(a.amount, h.me.currency) ? flowOf(whole) : undefined; if (flow) d.flow = flow; }
        // "My account has 50,000", and there are three: a balance on the wrong one is worse than a question.
        if (a.amount && parseAmount(a.amount, h.me.currency) && (h.me.accounts?.length ?? 0) > 1 && /^(?:(?:my|the|our|mer[aei]|mere) )*(?:(?:bank )?account(?: balance)?|(?:bank )?khaa?t[ae]|bank(?: balance)?|balance)$/i.test(d.what.trim())) { wonder(say('whichOne', {}, v), h.me.accounts!.slice(0, 5).map((x, i) => ({ key: `o${i + 1}`, label: x.name, deeds: [{ ...d, id: x.id, what: x.name }] }))); continue; }
        { const w = bodyWeight(d, h.me.currency); if (w === 'ask') { wonder(say('kilosOrPounds', { n: d.measure!.text }, plainVoice(v)), ['kg', 'lb'].map((u) => ({ key: u, label: `${d.measure!.text} ${u}`, deeds: [{ ...d, measure: parseMeasure(`${d.measure!.text} ${u}`)! }] }))); continue; } if (w) d.measure = w; } break;   // what was measured is always said back, also when no figure can be made of it. "The trip fund has ₹20,000" is a reading too
      case 'goal': {
        const m = goalIn(a, said); if (m) { d.measure = m; delete d.money; }
        // "10,000 a month": what goes in each time, from a day that the line says. With none said it is the first of the month that comes.
        if (d.repeat && d.money && !when.day) d.when = { ...when, day: d.repeat === 'monthly' ? firstAfter(h.me.today) : addDays(h.me.today, 1) }; else if (!d.money) delete d.repeat; break; }
      case 'event': if (!d.days && !when.day && !when.week && !when.month && !bad) d.do = 'task'; break;                 // no day to stand in: it waits with the tasks
      case 'move': case 'done': case 'drop': case 'correct': case 'forget': {
        const called: Beside = { as: d.what, all: [...new Set(r.acts.map((x) => x.what))].filter(Boolean) }; if (!called.all.includes(called.as)) called.all = called.all.length > 1 ? [...called.all, called.as] : [called.as];
        // "Don't stop yoga": it goes on as it is.
        if ((d.do === 'move' || d.do === 'drop') && leftAlone(said, d.what, d.do === 'move', r.acts.filter((x) => x.do === 'move' || x.do === 'drop').length === 1)) { p.line = say('kept', {}, plainVoice(v)); continue; }
        // A search is loose, and "thyroid test" is near "Thyroid tablet". A medicine is changed only when it was named.
        const near = (await target(d, said, h, mask, sent)).map((n) => ({ ...n, name: tame(n.name) })), fits = IT.test(d.what.trim()) || d.do === 'correct' ? near : near.filter((n) => !meds.some((m) => m.id === n.id));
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
      const { placesIn } = await daysSaid(), seen = placesIn(said, h.me.today), { days: all, other } = leftOutDays(seen.places, said), beside = r.acts.filter((x) => x.do === 'task' || x.do === 'event').map((x) => x.what);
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
      const rules = await daysSaid(), more = await import('./left-behind.ts').catch(() => undefined), pieces = more?.leftBehind(whole, r.acts, h.me.today, rules).filter((x) => !(d.but || d.days?.on) || !spoken(x, rules.placesIn, h.me.today)) ?? []; if (!more) p.unlooked = true;
      // A reason or a place goes with the thing, where there is only one that it can go with.
      const read = pieces.map((x) => (r.acts.length > 1 || !more ? { left: x } : more.asNote(x, rules))), left = read.flatMap((x) => x.left ?? []).join(', '), note = read.flatMap((x) => ('note' in x ? x.note ?? [] : [])).join(', '); if (note) d.note = note; if (left) p.over = left;
    }
    if (often) { wonder(say('howOftenIs', { thing: cap(d.what) }, v), eachOften(d, h, v)); p.over = often; continue; }
    if (unread?.lost || ('tier' in r && (r as Read).lost)) {
      // The days it may be stand on the buttons, and today only while its hour is still to come. Two dates in one breath are one button.
      const { day: _, ...open } = d.when, { could, both } = unread ?? (r as Read), on = (days: Day[]) => ({ label: cap(days.map((x) => h.f.day(x, { from: h.me.today })).join(', ')), deeds: days.map((day) => ({ ...d, when: { ...open, day } })) });
      const ahead = (all: Day[] = []) => all.filter((x) => (open.at ? `${x}T${open.at}` > h.me.now : x > h.me.today)), week = open.week || open.month ? daysFor({ ...d, when: open }, h, v) : [], own = ahead(could), days = own.length || week.length ? own : ahead([0, 1, 2, 3, 4].map((n) => addDays(h.me.today, n))), few = days.length ? [...(both && own.length > 1 ? [days] : []), ...days.map((x) => [x])].map((x, i) => ({ key: `d${i + 1}`, ...on(x) })) : [];
      askDay(say('whichDay', { thing: inSentence(d.what) }, v), few.length ? [...few, { key: 'leave', label: say('leaveIt', {}, v) }] : week, { deed: { ...d, when: open }, need: 'day' }); continue;
    }
    // "On Christmas at 5 pm", said on Christmas at six: that hour is over, and it would never ring either.
    if ('tier' in r && d.do === 'task' && !d.repeat && !d.dose && reminds(said) && when.day === h.me.today && when.at && `${when.day}T${when.at}` <= h.me.now) { const { day: _, ...open } = when; wonder(say('whichDay', { thing: inSentence(d.what || said) }, v), daysFor({ ...d, when: open }, h, v), { deed: { ...d, when: open }, need: 'day' }); continue; }
    // A reminder for a day that is over could never ring. Asked, and nothing is filed until there is a day.
    if (d.do === 'task' && !d.repeat && !d.dose && when.day && when.day < h.me.today) { const { day: over, ...left } = when; wonder(say('dayPast', { day: cap(whenText({ day: over }, h, v)), thing: inSentence(d.what || said) }, plainVoice(v)), other && other >= h.me.today ? [{ key: 'said', label: cap(whenText({ ...left, day: other }, h, v)), deeds: [{ ...d, when: { ...left, day: other } }] }] : [], { deed: { ...d, what: d.what || said, when: left }, need: 'day' }); continue; }
    // The person said one day and the reader another. Both stand on the buttons, and the one that was said comes first.
    if (other) { const day = when.day; askDay(say('whichDay', { thing: inSentence(d.what) }, v), [...new Set([other, day!])].map((x, i) => ({ key: i ? 'read' : 'said', label: cap(whenText({ ...d.when, day: x }, h, v)), deeds: [{ ...d, when: { ...d.when, day: x } }] })), { deed: { ...d, when: (({ day: _, ...w }) => w)(d.when) }, need: 'day' }); continue; }
    if (mine?.other) { const { days: _, ...bare } = d, two = [mine, mine.other].map((how) => onDays({ ...bare, when: (({ day: _, ...w }) => w)(d.when) }, how)).map((x) => counted(x, since(x, h))); wonder(say('whichDay', { thing: inSentence(d.what) }, v), two.map((x, i) => ({ key: i ? 'read' : 'said', label: x.when.at ? does(h.f.clock(`${h.me.today}T${x.when.at}`), x, h, v) : cap(daysText(x, h, v)), deeds: [x] }))); continue; }
    // "Dentist on Thursday and Friday": two dates, or every week? Both are said in full.
    if (mine?.dates && d.days?.on) { const { days: { on }, repeat: _, ...one } = d, week = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(h.me.today, i)).filter((x) => on.includes(dow(x)) && (x > h.me.today || !when.at || when.at > h.me.now.slice(11, 16))); wonder(say('onceOrWeekly', { thing: cap(d.what) }, v), [{ key: 'once', label: say('onlyOn', { days: week.map((x) => h.f.day(x, { from: h.me.today })).join(', ') }, v), deeds: week.map((day) => ({ ...one, when: { ...d.when, day } })) }, { key: 'week', label: cap(daysText(d, h, v)), deeds: [d] }]); continue; }
    if (bad) { wonder(say('whichDay', { thing: d.what || thisOne(v) }, v), [], { deed: d, need: 'day' }); continue; }
    if (d.do === 'task' && !d.repeat) d.what = d.what.replace(/^(?:remind me )?not (?:to )?(?=\p{L})/iu, 'Do not ');
    // Two people it could be, and it matters who: money, or a fact about somebody. For the rest the words are enough, and nobody is tied to them.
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
    if (('tier' in r ? d.do === 'event' : TAKES.test(`${said} ${d.what}`) && (d.do === 'event' || d.do === 'task')) && d.repeat && when.at && ('tier' in r ? !/\s/.test(d.what) : NAMED.test(d.what) && !new RegExp(`${d.what.replace(/[^\p{L}\p{M}\p{N} ]/gu, '.')} to(?!\\p{L})`, 'iu').test(said)) && strange(plainWords(d.what).split(' ')[0], namesOf(h.me))) { const q = isIt(d.what, d, v); wonder(q.text, [{ ...q.options[0], stands: undefined, deeds: [{ ...d, do: 'task', dose: d.what }], time: {} } as Option, { ...q.options[1], instead: undefined } as Option], undefined, []); continue; }
    if (!d.what && ['task', 'event', 'log', 'track', 'goal', 'remember', 'note', 'words'].includes(d.do)) d.what = said;
    p.deeds.push(d);
  }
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
  if (!found.length && d.do === 'forget') found = await h.find(query, 'entry');
  if (found.length || d.do === 'forget' || !h.me.open.length) return found;
  const own = new Set(h.me.medicines?.map((m) => m.id)), titles = h.me.open.filter((o) => !own.has(o.id)).slice(0, 20); if (!titles.length) return []; const r = await sender(h, sent)('match_thing', { words: mask.hide(d.gloss ? `${query} (${d.gloss})` : query).slice(0, 200), things: lines(titles.map((t, i) => `T${i + 1} ${mask.hide(t.name).slice(0, 100)}`), 1600) }, titles.map((t, row) => ({ field: 'things', row, of: [t.id] })));
  const id = r.ok ? (r.out as { id?: unknown })?.id : ''; const t = typeof id === 'string' && /^T\d+$/.test(id) ? titles[+id.slice(1) - 1] : undefined; return t ? [t] : [];
}
/** "I met Divya yesterday": nobody has that on a list, and "I found nothing open called met Divya" is no answer to it. It happened, so it is noted, with its Undo. '' for everything else: "called the plumber" may tick off something that is called otherwise here, and that is asked. */
const MET = /(?<!\p{L})(?:met|visited|ran into|bumped into|caught up with|hung out with|se mil(?:a|i|e))(?!\p{L})/iu, WITH_THEM = /(?<!\p{L})(?:saw|spoke|talked|chatted|spent (?:the|an?|some) |came (?:over|by|to see)|had (?:a |an |some )?(?:lunch|dinner|breakfast|coffee|tea|drinks?|chat) with|(?:lunch|dinner|breakfast|coffee|tea|drinks?) with)(?!\p{L})/iu;
/** What is no meeting: a target, and what did not happen. */
const NOT_MET = /(?<!\p{L})(?:deadlines?|targets?|goals?|quotas?|requirements?|criteria|not|never|no|nahi\p{L}?|nai|\p{L}+n['’]t|(?:did|have|has|had|could|would|was)nt|should|could|would|wish|if|almost|nearly|supposed)(?!\p{L})/iu;
function metSomebody(d: Deed, said: string): string {
  const past = (t: string) => (d.who ? MET.test(t) || WITH_THEM.test(t) : /(?<!\p{L})met(?!\p{L})/iu.test(t)), bare = d.what.trim(), all = `${said} ${d.gloss ?? ''} ${bare}`; if (NOT_MET.test(all) || /[?]/.test(said)) return '';
  if (/\s/.test(bare) && past(`${bare} ${d.gloss ?? ''}`)) return bare.replace(/^(?:i|we) /i, '');
  // The model's own short form, or only the name: then the sentence itself has to say that it happened. Any other words are another act of the same sentence.
  if (!past(said) || !(/^(?:meet|visit|see)(?: up)?(?: with)? /i.test(bare) || !bare || bare.toLowerCase() === d.who?.name.toLowerCase())) return '';
  return /^meet/i.test(bare) ? bare.replace(/^meet/i, 'met') : /^visit/i.test(bare) ? bare.replace(/^visit/i, 'visited') : /^see/i.test(bare) ? bare.replace(/^see/i, 'saw') : said.trim().replace(/[.!]+$/, '').replace(/^(?:i|we) /i, '').replace(/ (?:yesterday|today|this morning|last night)$/i, '');
}
const happened = (d: Deed, what: string, h: Hands): Deed => ({ ...d, do: 'log', what, when: d.when.day ? d.when : { ...d.when, day: h.me.today } });
/** "Move yoga", and nobody said to which day. */
async function whichDay(d: Deed, said: string, h: Hands, v: Voice): Promise<{ text: string; options: Option[]; pending: Pending }> {
  const x = (await daysSaid()).placesIn(said, h.me.today).places.find((y) => y.whole), to: Deed['when'] = !x ? {} : x.to === addDays(x.from, 6) ? { week: x.from } : { month: x.from.slice(0, 7) }; return { text: say('whichDay', { thing: d.what }, v), options: daysFor({ ...d, when: { ...d.when, ...to } }, h, v), pending: { deed: d, need: 'day' } };
}
/** Which days of a thing are cancelled or moved, once it is known which thing. A sentence that names it comes here, and so does a tap on "Yoga, Friday" when two fitted: the days are decided the same way, and said the same way. True: it is settled, asked or said. Otherwise `d` goes on as it is. */
async function whichDays(d: Deed, when: Deed['when'], one: Named, how: Standing | undefined, said: string, h: Hands, v: Voice, p: Pick<Plan, 'deeds' | 'also' | 'line' | 'lost'>, wonder: (text: string, options: Option[], pending?: Pending) => void, called: Beside, bad = false): Promise<boolean> {
  const date = (x: string) => whenText({ day: x as Day }, h, v), spell = (w: Deed['when']) => (w.untilDay ? rhythmText({ ...(w.day ? { from: w.day } : {}), until: w.untilDay }, v.other ?? v.lang ?? 'en', date) : whenText(w, h, v) || date(h.me.today));
  const absent = (w: Deed['when']) => { p.also = [...p.also ?? [], { thing: cap(one.name), day: spell(w) }]; }, leaveIt = { key: 'leave', label: say('leaveIt', {}, v) }, mine = { ...d, id: one.id, what: one.name };
  // "Move yoga to 8 pm except on 6 January", "Cancel yoga except on 8 January": the day that is left out is never the one that goes. What cannot be filed is said back.
  const places = d.do === 'move' || d.do === 'drop' ? (await daysSaid()).placesIn(said, h.me.today).places : [], out = leftOutOf(said, places, called), kept = out === 'unread' ? out : out.filter((x) => (d.do !== 'drop' || !x.no || when.day !== x.from || !!when.untilDay) && (!x.shared || how?.turns.some((t) => t.day >= x.from && t.day <= x.to)));   // "Yoga not on Wednesday" is the cancelling itself
  // What was not done is said, also beside what was.
  const unread = () => { p.line = say('couldNotFile', {}, plainVoice(v)); p.lost ??= (kept.length ? exceptIn(said, true) : undefined) ?? said.split(/[,;!?।]|\.\s/).find((x) => fold(x).includes(fold(called.as)))?.trim() ?? said; return true; };
  // "But" alone leaves nothing out of a move: "Move yoga to Thursday, but on Friday I travel".
  if (how?.turns.length && kept.length && (d.do === 'move' ? kept === 'unread' || !when.day || !!exceptIn(said) : !how.repeats)) return unread();
  if (how && d.do === 'drop' && !how.repeats) { const span = spanOf(when, h.me.today); if (span && how.turns.length && !how.turns.some((t) => t.day >= span[0] && t.day <= span[1])) { absent(when); return true; } }
  else if (how && d.do === 'drop' && !bad) {
    const off = takenOff(when, said, one.name, how, places, h.me.today, kept), stays = 'span' in off ? off.but ?? [] : [], within = ([a, b]: [Day, Day]) => how.turns.filter((t) => t.day >= a && t.day <= b && !stays.some(([x, y]) => t.day >= x && t.day <= y));
    // The time as it is said back: a week or a month by its name when it is a whole one, and one day by its date.
    const g = spanOf(when, h.me.today), month = (a: Day, b: Day) => a.endsWith('-01') && a.slice(0, 7) === b.slice(0, 7) && (b.endsWith('-31') || addDays(b, 1).slice(0, 7) !== a.slice(0, 7)), then = (a: Day, b: Day): Deed['when'] => (g && g[0] === a && g[1] === b ? when : month(a, b) ? { month: a.slice(0, 7) } : b === addDays(a, 6) && dow(a) === 1 && a <= addDays(h.me.today, 7) && !/\d/.test(said) ? { week: a } : b !== a ? { ...(a === h.me.today ? {} : { day: a }), untilDay: b } : { day: a });
    const few = (ts: typeof how.turns): Pick<Deed, 'off'> => (ts.length > 1 ? { off: { first: ts[0].day, last: ts.at(-1)!.day } } : {}), all = (ts: typeof how.turns): Pick<Deed, 'off'> => (how.last ? few(ts) : ts[0] ? { off: { first: ts[0].day } } : {});
    const only = (x: [Day, Day]): Deed => ({ ...mine, when: then(...x), turns: within(x).map((t) => t.id), ...(stays.length ? { but: stays } : {}), ...few(within(x)) }), onward = (a: Day): Deed => ({ ...mine, when: g?.[0] === a ? when : a.endsWith('-01') ? { month: a.slice(0, 7) } : { day: a }, from: a, ...all(how.turns.filter((t) => t.day >= a)) }), over = (a: Day) => !how.turns.some((t) => t.day >= a) && !!how.last;
    if ('unread' in off) return unread();
    if ('ask' in off) {
      // A button for more than one day names the first and the last of them, before anything is taken away.
      const day = (x: Deed) => (x.off?.last ? spell({ day: x.off.first, untilDay: x.off.last }) : spell(x.when)), start = (x: Deed) => date(x.off?.first ?? how.turns.find((t) => t.day >= x.from!)?.day ?? x.from!), options = off.ask.flatMap((x, i): Option[] => x.span ? (within(x.span).length ? [{ key: `only${i}`, label: say('onlyThen', { day: day(only(x.span)) }, v), deeds: [only(x.span)] }] : []) : over(x.on!) ? [] : [{ key: `on${i}`, label: say('fromThen', { day: start(onward(x.on!)) }, v), deeds: [onward(x.on!)] }]);
      if (options.length) wonder(off.ask.some((x) => x.on) ? say('onlyOrOn', {}, v) : say('whichOne', {}, v), [...options, leaveIt]); else absent(when); return true;
    }
    if ('on' in off) { if (over(off.on)) { absent(onward(off.on).when); return true; } p.deeds.push(onward(off.on)); return true; }
    if ('all' in off) Object.assign(d, all(how.turns));
    if ('span' in off) { if (stays.length && !within(off.span).length && how.turns.some((t) => t.day >= off.span[0] && t.day <= off.span[1])) { p.line = say('kept', {}, plainVoice(v)); return true; } if (!within(off.span).length) { absent(only(off.span).when); return true; } p.deeds.push(only(off.span)); return true; }
  }
  if (how?.turns.length && d.do === 'move') {
    const read = (await daysSaid()).placesIn(said, h.me.today, when.day);
    // Nothing is moved into the past: "to last Friday" leaves the day to be asked.
    if (when.day && when.day < h.me.today) { const { day: _, ...open } = when, q = await whichDay({ ...mine, when: open }, said, h, v); wonder(q.text, q.options, q.pending); return true; }
    // "Yoga on 6 January to 8 pm", and the reader gave the hour alone: that day's, and not every one of them.
    const { week, month, ...hour } = when, whole = week || month ? read.places.find((y) => y.whole && (y.from === week || y.from.slice(0, 7) === month)) : undefined, its = !!whole && /^(?:s|to|a|al|auf|ka|ki|ke|ko)$/.test(whole.ahead[0] ?? '');
    // "To next week at 8 pm": no day is said yet, and an hour alone would move every one of them.
    if (!when.day && (week || month) && (when.at || when.part) && !its) { const q = await whichDay({ ...mine, when }, said, h, v); wonder(q.text, q.options, q.pending); return true; }
    if (how.repeats && !when.day && (when.at || when.part) && read.places.length) {
      const ts = [...new Map(read.places.flatMap((y) => how.turns.filter((t) => t.day >= y.from && t.day <= y.to)).map((t) => [t.id, t])).values()], to = (t: (typeof ts)[number]): Deed => ({ ...mine, turns: [t.id], when: { ...hour, day: t.day } });
      if (read.places.some(fromThen)) return unread();
      if (!ts.length) { absent({ day: read.places[0].from }); return true; } if (ts.length > 1) { wonder(say('whichOne', {}, v), [...ts.slice(0, 5).map((t, i) => ({ key: `o${i + 1}`, label: `${one.name}, ${h.f.day(t.day, { from: h.me.today })}`, deeds: [to(t)] })), leaveIt]); return true; }
      p.deeds.push(to(ts[0])); return true;
    }
    const m = movedFrom(when, how, how.repeats && when.day ? read : { places: [], loose: [] }, h.me.today); if (m.none) { absent({ day: m.none }); return true; } if (m.turn) d.turns = [m.turn.id];
    if (m.days) { wonder(say('whichDay', { thing: one.name }, v), [...m.days.map((day, i) => { const w = { ...when, day }, from = movedFrom(w, how, { ...read, places: read.places.map((x) => (x.from === when.day && x.twice ? { ...x, from: day, to: day, twice: undefined } : x)) }, h.me.today).turn; return { key: `o${i + 1}`, label: h.f.day(day, { from: h.me.today }), deeds: [{ ...mine, when: w, ...(from ? { turns: [from.id] } : {}) }] }; }), leaveIt]); return true; }
    if (m.ask) { wonder(say('whichOne', {}, v), [...m.ask.map((t, i) => ({ key: `o${i + 1}`, label: `${one.name}, ${h.f.day(t.day, { from: h.me.today })}`, deeds: [{ ...mine, turns: [t.id] }] })), leaveIt]); return true; }
  }
  return false;
}
function missing(d: Deed, h: Hands, v: Voice, wonder: (t: string, o: Option[]) => void, p: Plan): void {
  const words = (IT.test(d.what.trim()) ? '' : d.what) || d.who?.name || '';
  if (!words || d.do === 'correct') { const own = new Set(h.me.medicines?.map((m) => m.id)), open = h.me.open.filter((o) => !own.has(o.id)).slice(0, 5); if (d.do !== 'correct' && open.length) wonder(say('whichOne', {}, v), open.map((n, i) => ({ key: `o${i + 1}`, which: { as: n.name, all: [n.name] }, label: n.note ? `${n.name}, ${n.note}` : n.name, deeds: [{ ...d, id: n.id, what: n.name }] }))); else p.line = say('couldNotFile', {}, plainVoice(v)); return; }
  if (d.do === 'move' || d.do === 'done') wonder(say('noSuchThing', { words }, v), [{ key: 'add', label: say('addIt', {}, v), deeds: [{ ...d, do: d.do === 'move' ? 'task' : 'done' }] }, { key: 'leave', label: say('leaveIt', {}, v) }]);
  else p.line = say('notOnList', { words }, plainVoice(v));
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
/** "340: did you spend it?" A no leaves the words as they are. */
function wasSpent(s: NonNullable<ReturnType<typeof maybeSpent>>, why: Why, h: Hands, v: Voice): { state: 'asking'; question: NonNullable<Answer['question']> } {
  const money = { minor: s.minor, currency: h.me.currency };
  return { state: 'asking', question: { text: say('spentIt', { sum: s.said }, plainVoice(v)), options: [
    { key: 'yes', label: say('yesSpent', { money: h.f.money(money.minor, money.currency) }, v), deeds: [{ do: 'spend', what: s.what, money, when: { day: s.yesterday ? addDays(h.me.today, -1) : h.me.today } }] }, { key: 'no', label: say('noMedicine', {}, v), unread: why }] } };
}
/** "138 bucks", said where no money is called that. Guessed, it would stand in the records as rupees or dollars that nobody spent. */
const whichMoney = (d: Deed, among: Money[], h: Hands, v: Voice): { text: string; options: Option[] } => ({ text: say('whichMoney', {}, plainVoice(v)), options: [...new Map([...among, { minor: among[0].minor, currency: h.me.currency }].map((m) => [m.currency, m])).values()].slice(0, 5).map((m) => ({ key: m.currency.toLowerCase(), label: h.f.money(m.minor, m.currency), deeds: [{ ...d, money: m }] })) });
const firstAfter = (d: string): string => (d.slice(5, 7) === '12' ? `${+d.slice(0, 4) + 1}-01-01` : `${d.slice(0, 5)}${String(+d.slice(5, 7) + 1).padStart(2, '0')}-01`);
const aboutWhat = (said: string, v: Voice) => [say(askBack(said), {}, plainVoice(v)), onlyEnglish(v)].filter(Boolean).join(' ');
function ask(p: Pending, v: Voice, base: Answer): Answer {
  const text = p.need === 'what' ? p.when ? say('remindWhat', {}, v) : aboutWhat(p.said, v) : p.need === 'amount' ? say('howMuch', {}, v) : p.need === 'who' ? say('whoWasIt', {}, v) : p.need === 'time' ? say(p.times ? 'whichTimes' : 'whatTime', { thing: cap(p.deed.dose || p.deed.what) }, v) : say('whichDay', { thing: inSentence(p.deed.what) || thisOne(v) }, v);
  return { ...base, state: 'asking', question: { text, options: p.need === 'time' ? none(p, v) : [], pending: p, ...(p.need === 'time' && p.deed.do === 'task' ? { rings: p.rings ?? [] } : {}) } };
}
/** The deed with its hour. With no day and no rhythm said, a medicine is every day's. */
/** No day was said, so it is every day's. The line says so, and one tap makes it only today's. No question more: it is filed, and it rings. */
function onlyToday(a: Answer, dose: Deed, h: Hands, v: Voice): Answer {
  const at = dose.when.at, today = h.me.today; if (!at || !a.line || a.change === undefined || a.state !== 'done' || `${today}T${at}` <= h.me.now) return a; const { repeat: _, ...once } = dose;   // at one at night, ten in the evening of the day that is still called today is over (#86, row 47)
  return { ...a, state: 'asking', line: undefined, question: { text: a.line, options: [{ key: 'once', label: say('onlyToday', {}, v), deeds: [{ ...once, when: { day: today, at } }], instead: true }] } };
}
/** `days`: for so many days, counted from the first dose. After its hour today that one is tomorrow's. */
const atHour = (d: Deed, at: string, h: Hands, days?: number): Deed => { const now = h.me.now.slice(0, 10), over = at <= h.me.now.slice(11, 16), { part: _, ...when } = { ...d.when, ...(days ? { untilDay: addDays(now, days - 1 + (over ? 1 : 0)) } : {}) }, open = !d.repeat && !when.day, once = open && !d.dose && (d.do === 'task' || d.do === 'event'); return { ...d, ...(open && d.dose && d.do === 'task' ? { repeat: 'daily' as const } : {}), when: { ...when, ...(once ? { day: over ? addDays(now, 1) : now } : {}), at: at as NonNullable<Deed['when']['at']> } }; };
/** The hours people mean by a part of the day. They are buttons and no proposal: none is chosen, and there is always another. */
const USUAL = { morning: ['07:00', '08:00', '09:00'], afternoon: ['13:00', '14:00', '15:00'], evening: ['18:00', '19:00', '20:00'], night: ['20:00', '21:00', '22:00'] } as const, EACH = { morning: 'eachMorning', afternoon: 'eachAfternoon', evening: 'eachEvening', night: 'eachNight' } as const;
/** `said`: an hour that was said and can be read two ways, so these two are offered and no other. Whoever needs this question calls it, and draws nothing of its own.
 *  "At what time?", with one tap for an answer where a part of the day was said. An hour of today that has passed is not offered. */
export function askTime(p: Extract<Pending, { need: 'time' }>, h: Hands, v: Voice, said: string[] = []): { text: string; options: Option[]; pending: Pending; rings?: string[] } {
  const quiet = plainVoice(v), part = p.times ? undefined : p.deed.when.part, today = p.deed.when.day === h.me.today && h.me.now.slice(0, 10) === h.me.today, hours = said.length ? said : part ? USUAL[part].filter((at) => !today || at > h.me.now.slice(11, 16)) : [];
  // It rings at the hours that were said. With only a part of the day it rings at the first of its usual ones, and what rings is the question.
  const task = p.deed.do === 'task', rings = said.length ? said : part ? hours.slice(0, 1) : p.rings ?? [], on = { ...p, ...(task ? { rings } : {}) }, open = p.every || p.unsure || p.like || p.often || !plainDose(p.deed) ? { time: { ...(p.often ? { often: p.often } : {}), ...(p.every ? { every: true as const } : {}), ...(p.unsure ? { unsure: true as const } : {}), ...(p.like ? { like: p.like } : {}) } } : {};
  return { text: part && !said.length && p.deed.repeat === 'daily' && !hasDays(p.deed) ? say(EACH[part], {}, quiet) : say(p.times ? 'whichTimes' : 'whatTime', { thing: cap(p.deed.dose || p.deed.what) }, quiet), pending: on, ...(task ? { rings } : {}),
    options: [...(hours.length ? [...hours.map((at) => ({ key: `h${at.slice(0, 2)}`, label: !p.often && (hasDays(p.deed) || (p.deed.dose && !plainDose(p.deed))) ? does(h.f.clock(`${h.me.today}T${at}`), atHour(p.deed, at, h, p.days), h, v) : h.f.clock(`${h.me.today}T${at}`), deeds: [...(p.beside ?? []), atHour(p.deed, at, h, p.days)], ...(p.filed ? { instead: true as const } : {}), ...open })), { key: 'other', label: say('anotherTime', {}, v), pending: on }] : []), ...none(p, v)] };
}
/** The hours that follow from the first one. */
const stepped = (first: string, step: number): string[] => Array.from({ length: 24 / step }, (_, i) => `${String((+first.slice(0, 2) + i * step) % 24).padStart(2, '0')}${first.slice(2)}`);
function eachStep(p: Extract<Pending, { need: 'time' }>, firsts: string[], h: Hands, v: Voice): { text: string; options: Option[]; pending: Pending; rings: string[] } {
  const said = firsts.length < 3, options = firsts.map((at) => { const all = stepped(at, p.step!), deeds = all.map((x) => atHour(p.deed, x, h, p.days)); return { key: `h${at.slice(0, 2)}`, label: does(all.map((x) => h.f.clock(`${h.me.today}T${x}`)).join(', '), deeds[0], h, v), deeds, ...(p.like ? { time: { like: p.like } } : {}) }; }), pending = { ...p, rings: said ? firsts : [] } as Pending;
  return { text: say('whenFirst', { thing: cap(p.deed.dose || p.deed.what) }, plainVoice(v)), options: [...options, { key: 'other', label: say('anotherTime', {}, v), pending }, ...none(p, v)], pending, rings: said ? firsts : [] };
}
/** The way out beside the hours: the words stay, and nothing is filed. */
const none = (p: Extract<Pending, { need: 'time' }>, v: Voice): Option[] => (p.deed.do === 'task' || p.filed ? [{ key: 'none', label: say('noReminder', {}, v), stands: true }] : []);
/** The answer to "At what time?". Eight is of the morning or of the evening, and which one is asked too. */
function atWhatTime(text: string, p: Extract<Pending, { need: 'time' }>, h: Hands, v: Voice, keep: string): Promise<Answer> | Answer | undefined {
  if (!isRequest(text) || text.split(/\s+/).length > 12 || saysMedicine(text) || !timeOnly(text)) return undefined; const all = hoursIn(text, p.deed.when.part), quiet = plainVoice(v); if (!all.length) return undefined;
  const got = atHours(p, all, h, v); return 'deeds' in got ? filed(got.deeds, p, h, quiet, keep, p.filed ? h.me.askedChange : undefined).then((a) => ({ ...a, answers: true as const })) : { ...nothing(keep), state: 'asking', question: got.question, answers: true };
}
/** Are these words an exception and nothing more, so that nothing of them is left to say? */
const spoken = (over: string, placesIn: typeof import('./days-said.ts').placesIn, today: Day): boolean => { const { places, loose } = placesIn(over, today), days = new Set<number>(); for (const x of places) for (let k = x.i; k <= x.end; k++) days.add(k); return !loose.length && [...over.normalize('NFC').matchAll(/[\p{L}\p{M}]+|\d+/gu)].every((m, k) => days.has(k) || /^(?:but|except|excluding|not|nor|and|or|on|the|in|this|only|no|ko|nahi+n?|chhodkar|ke|alawa|siwa|from|to|till|until|through|vom|bis|zum|del|al|a|au|du|ao|dal|se|tak|excepto|exceto|sauf|außer|ausser|tranne|salvo|menos|aber|nicht|am|el|le|il|em|en|y|e|et|und|de|di)$/iu.test(m[0])); };
/** Days to tap for something that moves into a week or a month, or to no day that was said: its own weekday first. */
function daysFor(d: Deed, h: Hands, v: Voice): Option[] {
  const today = h.me.today, { week, month, ...rest } = d.when, stands = d.id ? h.stands?.(d.id)?.turns[0]?.day : undefined, own = dow(stands ?? today), ahead = (a: Day, n: number) => Array.from({ length: n }, (_, i) => addDays(a, i)).filter((x) => x > today && x !== stands);
  const days = week ? ahead(week, 7).sort((a, b) => Number(dow(b) === own) - Number(dow(a) === own) || Number([0, 6].includes(dow(a))) - Number([0, 6].includes(dow(b))) || (a < b ? -1 : 1)) : month ? ahead(`${month}-01`, 31).filter((x) => x.startsWith(month) && dow(x) === own) : ahead(today, 6);
  return days.length ? [...days.slice(0, 5).map((day, i) => ({ key: `d${i + 1}`, label: cap(h.f.day(day, { from: today })), deeds: [{ ...d, when: { ...rest, day } }] })), { key: 'leave', label: say('leaveIt', {}, v) }] : [];
}
/** Somebody asked to be reminded, and nothing would ring: no hour was said, or none could be read. "Kept" is then half an answer. It stands on the list, the line says that it does not ring yet, and an hour is one tap.
 *  `heard`: an hour was said, though nobody asked in so many words. The same question stands on the day until it is answered, and rings once itself. */
function silent(a: Answer, deeds: Deed[], whole: string, h: Hands, v: Voice, heard = false, aside = '', own?: Map<string, string>): Answer {
  const i = deeds.findIndex((d) => (d.do === 'task' || d.do === 'event') && !d.dose && !d.when.at && !d.when.untilDay && !d.when.week && !d.when.month), d = deeds[i]; if (!d || a.state !== 'done' || !(heard || reminds(whole)) || (d.when.day && d.when.day < h.me.today)) return a;
  // Of several things said in one breath, only its own words say when it is.
  const said = own?.get(d.what) ?? whole, { part: _, ...rest } = d.when, told = CLOCK.test(said) && hoursIn(said).length ? hoursIn(`${CLOCK.exec(said)![0]} ${partSaid(said) ?? mealPart(said) ?? ''}`) : [], mine = told.length === 1 ? told[0] : [], part = d.when.part ?? partSaid(said), beside = deeds.filter((_, k) => k !== i), today = h.me.now.slice(0, 10), now = h.me.now.slice(11, 16);
  const p: Extract<Pending, { need: 'time' }> = { deed: { ...d, when: { ...rest, ...(!rest.day && !d.repeat && TOMORROW.test(said) ? { day: addDays(h.me.today, 1) } : {}) } }, need: 'time', filed: true, ...(beside.length ? { beside } : {}) }, could = mine.length ? mine : part ? USUAL[part] : ANY;
  // With no day said, the next time that hour comes is meant, and the soonest stands first.
  const loose = !p.deed.when.day && !d.repeat, ahead = loose ? [...could.filter((at) => at > now), ...could.filter((at) => at <= now)] : could.filter((at) => p.deed.when.day !== today || at > now), q = askTime(p, h, v, ahead.length ? [...ahead] : ['21:00']);
  const options = q.options.map((o) => (!d.when.day && !d.repeat && o.deeds ? { ...o, label: cap(whenText(o.deeds.find((x) => x.what === d.what)!.when, h, v)) } : o)); return { ...a, state: 'asking', line: undefined, question: { ...(mine.length ? q : withoutHour(q)), options, text: [aside, d.but && butNot(d, h, v), say('ringsNot', {}, plainVoice(v))].filter(Boolean).join(' ') } };
}
/** Hours that nobody said are buttons only. What rings until there is an answer is the question, once. */
const withoutHour = (q: ReturnType<typeof askTime>): ReturnType<typeof askTime> => { const pending = { ...q.pending, rings: [] } as Pending; return { ...q, pending, rings: [], options: q.options.map((o) => (o.pending ? { ...o, pending } : o)) }; };
/** Scripts in which no hour is read here. What only a model gives is asked once, with that hour on the button. */
const NO_HOURS = /[\p{Script=Georgian}\p{Script=Armenian}\p{Script=Khmer}\p{Script=Lao}\p{Script=Myanmar}\p{Script=Sinhala}\p{Script=Tibetan}\p{Script=Mongolian}\p{Script=Thaana}]/u;
/** A day that stood where no rule could read it. "Kal" is tomorrow for something still to be done. */
const TOMORROW = /(?<!\p{L})(?:tomorrow|kal|amanhã|demain|domani|morgen)(?!\p{L})/iu;
const ANY = ['09:00', '13:00', '18:00'], TABLETS = ['08:00', '14:00', '20:00'];
/** What was filed at an hour, and what is still open about it: whether it is a medicine, or else the one day. */
async function filed(deeds: Deed[], o: { every?: true; unsure?: true; like?: string[]; often?: string }, h: Hands, v: Voice, keep: string, before?: string, yes = false): Promise<Answer> {
  if (o.often && deeds[0]?.dose) return { ...nothing(keep), state: 'asking', question: howOften(deeds, o.often, h, v, o.like) };
  if (o.like?.length && deeds[0]?.dose) return { ...nothing(keep), state: 'asking', question: thisOrNew(deeds[0], deeds, o.like, !!o.every, v) };
  if (!yes && deeds[0]?.dose && !atOnce(deeds)) return { ...nothing(keep), state: 'asking', question: isRight(deeds, h, v) };
  const a = await commit(deeds.map(chosen), h, v, keep, [], before), [d] = deeds; if (a.question || deeds.length !== 1 || d.do !== 'task') return a; if (!o.unsure) return o.every ? onlyToday(a, d, h, v) : a;
  const { dose: _, ...plain } = d; return { ...a, state: 'asking', question: isIt(d.dose ?? d.what, plain, v) };
}
/** Simply every day, with no first day and no last one. Anything else is said back in full and asked before it rings, whoever read it: a weekly medicine that rings every day can kill (the lead, issue 73). */
const plainDose = (d: Deed): boolean => !d.dose || ((!d.repeat || d.repeat === 'daily') && !d.days && !d.when.day && !d.when.untilDay);
/** One dose on one day, with its day and its hour said and nothing that repeats, is filed at once too, and the answer says that it is this once (the lead, 23 December). */
const atOnce = (deeds: Deed[]): boolean => plainDose(deeds[0]) || (deeds.length === 1 && !!deeds[0].when.day && !!deeds[0].when.at && !deeds[0].when.untilDay && !deeds[0].repeat && !deeds[0].days);
/** Today, or tomorrow when the hour has passed: the day from which it is counted. */
const since = (d: Deed, h: Hands): string => { const now = h.me.now.slice(0, 10); return d.when.at && d.when.at <= h.me.now.slice(11, 16) ? addDays(now, 1) : now; };
/** Two hours of one medicine that does not come every day fall on the same days. Each by itself would begin at its own next hour: the morning on Wednesday and the evening on Tuesday, for good. */
function oneStart(all: Deed[], h: Hands): Deed[] {
  const often = (d: Deed) => d.dose && d.do === 'task' && d.repeat && !d.when.day && (d.days || d.repeat !== 'daily') && d.when.at, mine = all.filter(often); if (mine.length < 2) return all;
  const last = new Map<string, string>(); for (const d of mine) { const k = fold(d.dose!), day = since(d, h); if (day > (last.get(k) ?? '')) last.set(k, day); }
  return all.map((d) => (often(d) && mine.filter((x) => fold(x.dose!) === fold(d.dose!)).length > 1 ? { ...d, when: { ...d.when, day: last.get(fold(d.dose!)) as NonNullable<Deed['when']['day']> } } : d));
}
const timesOf = (deeds: Deed[], h: Hands): string => [...new Set(deeds.map((d) => h.f.clock(`${h.me.today}T${d.when.at}`)))].join(', ');
/** "Methotrexate, every 2 weeks, Thursday, at 09:00. First Thu 24 Dec, then Thu 7 Jan. Is that right?" Nothing rings before the yes. */
function isRight(given: Deed[], h: Hands, v: Voice): NonNullable<Answer['question']> {
  const all = oneStart(given, h);
  // A reader writes "weekly" and a day. Which day that is has to be said.
  const asOften = (d: Deed): Deed => (d.days || !d.repeat || d.repeat === 'daily' ? d : { ...d, days: d.repeat === 'monthly' ? { months: 1 } : d.repeat === 'weekdays' ? { on: [1, 2, 3, 4, 5] } : { weeks: 1 } }), deeds = all.map((d) => counted(asOften(d), since(d, h))), [d] = deeds, thing = cap(d.dose || d.what), time = timesOf(deeds, h), day = (x: string) => h.f.day(x, { from: h.me.today, long: true }), [first, next] = [...new Set(deeds.flatMap((x) => firstDays(x, since(x, h), 2)))].sort(), { day: _, ...own } = d.when, last = deeds.map((x) => x.when.untilDay).filter((x) => !!x).sort().at(-1), when = last ? { ...own, untilDay: last } : own;
  const text = first && next ? say('isRight', { thing, days: daysText({ ...d, when }, h, v), time, first: day(first), next: day(next) }, v) : say('onceRight', { thing, day: day(first ?? d.when.day ?? h.me.today), time }, v);
  const { at: _at, ...open } = given[0].when, p: Extract<Pending, { need: 'time' }> = { deed: { ...given[0], when: open }, need: 'time', right: true, ...(all.length > 1 ? { times: all.length } : {}), rings: [] };
  // One dose on one day cannot wait for an answer: at its hour the question itself is brought up. It names no medicine and no button stands beside it.
  if (!next) p.rings = deeds.map((x) => x.when.at!);
  // A question without an hour is brought up at ten or at six (open-hour.ts). Is the first dose before that, it is brought up at that dose, or the dose would pass in silence.
  else { const now = h.me.now, tz = now.slice(0, 10), at = deeds.filter((x) => firstDays(x, since(x, h), 1)[0] === first).map((x) => x.when.at!).sort()[0], up = now.slice(11) < '10:00' ? `${tz}T10:00` : now.slice(11) < '18:00' ? `${tz}T18:00` : `${addDays(tz, 1)}T10:00`; if (`${first}T${at}` < up) p.rings = [at]; }
  return { text, rings: p.rings!, aside: text, pending: p, options: [{ key: 'right', label: say('yesMedicine', {}, v), deeds: deeds.map((x) => { const on = firstDays(x, since(x, h), 1)[0]; return on === h.me.now.slice(0, 10) && !x.when.day ? { ...x, when: { ...x.when, day: on } } : x; }) }, { key: 'other', label: say('anotherTime', {}, v), pending: p }, ...none(p, v)] };
}
/** The words that say on which days a medicine rings (own-words.ts). */
const daysWords = async (x: Act, whole: string, each: Own | undefined, i: number, h: Hands): Promise<string> => (each ? (await import('./own-words.ts')).dayWords(x, whole, each, i, h.me.today, (await gate()).daysOf) : whole);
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
  return (await gate()).rhythmOf(x, said, h.me.today);
}
/** Something speaks against "every day", and nobody understood it. Every answer says all of what it does, and each day stands last. */
function howOften(all: Deed[], words: string, h: Hands, v: Voice, like?: string[]): NonNullable<Answer['question']> {
  const bare = all.map((d) => { const { days: _, repeat: __, when: { day: ___, untilDay: ____, ...when }, ...rest } = d; return { ...rest, when } as Deed; }), time = timesOf(all, h), thing = cap(all[0].dose || all[0].what), start = all.map((d) => since(d, h)).sort().at(-1)!;
  const as = (key: string, how: Pick<Deed, 'repeat' | 'days'>): Option => { const deeds = bare.map((d) => counted({ ...d, ...how }, how.days ? start : since(d, h))); return { key, label: does(time, deeds[0], h, v), deeds, ...(like?.length ? { time: { like } } : {}) }; };
  const p: Extract<Pending, { need: 'time' }> = { deed: bare[0], need: 'time', often: words, rings: [] };
  return { text: `${say('notUnderstood', { words }, plainVoice(v))} ${say('howOften', { thing, time }, plainVoice(v))}`, rings: [], aside: words, pending: p, options: END_SAID.test(words) ? [((o) => ({ ...o, label: say('noEnd', { days: o.label }, v) }))(as('daily', { repeat: 'daily' })), ...none(p, v)] : [as('week', { repeat: 'weekly', days: { weeks: 1 } }), as('weeks', { repeat: 'weekly', days: { weeks: 2 } }), as('month', { repeat: 'monthly', days: { months: 1 } }), as('daily', { repeat: 'daily' }), ...none(p, v)] };
}
/** "Is this your Vitamin D, or a new one?" Both names in full, and nothing is filed for either until then. */
function thisOrNew(d: Deed, deeds: Deed[], like: string[], every: boolean, v: Voice): NonNullable<Answer['question']> {
  const name = cap(d.dose ?? d.what), as = (n: string): Deed[] => deeds.map((x) => ({ ...x, dose: n, what: n })), time = every ? { time: { every: true as const } } : {};
  return { text: like.length === 1 ? say('thisOrNew', { thing: like[0] }, plainVoice(v)) : say('oneOrNew', {}, plainVoice(v)), rings: [...new Set(deeds.flatMap((x) => (x.when.at ? [x.when.at] : [])))],
    options: [...like.map((n, i) => ({ key: `s${i + 1}`, label: n, deeds: as(n), ...time })), { key: 'new', label: say('aNewOne', { thing: name }, v), deeds, ...time }, { key: 'none', label: say('noReminder', {}, v), stands: true }] };
}
/** "Is it a medicine?" It is filed as one until they say no. */
const isIt = (name: string, plain: Deed, v: Voice): { text: string; options: Option[] } => ({ text: say('isMedicine', { thing: cap(name.replace(/^(\S+) (?:tablets?|pills?|capsules?|medicines?)$/i, '$1')) }, plainVoice(v)), options: [{ key: 'yes', label: say('yesMedicine', {}, v), stands: true }, { key: 'no', label: say('noMedicine', {}, v), deeds: [plain], instead: true }] });
/** The hours that were said for a medicine, one entry for each, with two in it when it can be of the morning or of the evening (`hoursIn`): what is to be written down, or the question with its buttons. */
export function atHours(p: Extract<Pending, { need: 'time' }>, hours: string[][], h: Hands, v: Voice): { deeds: Deed[] } | { question: { text: string; options: Option[]; pending: Pending; rings?: string[] } } {
  if (p.step && hours.length === 1) { const sets = new Map(hours[0].map((at) => [stepped(at, p.step!).sort().join(), at])); return sets.size === 1 ? { deeds: stepped([...sets.values()][0], p.step).map((at) => atHour(p.deed, at, h, p.days)) } : { question: eachStep(p, [...sets.values()], h, v) }; }
  if (!hours.length || hours.length < (p.times ?? 1) || hours.length > 4) return { question: askTime(p, h, v) }; const once = p.deed.when.day === h.me.today && !p.deed.repeat && h.me.now.slice(0, 10) === h.me.today;
  // One that is only for today cannot mean an hour that has passed.
  const all = hours.map((x) => { const left = once && x.length > 1 ? x.filter((at) => at > h.me.now.slice(11, 16)) : x; return left.length ? left : x; });
  if (all.every((x) => x.length === 1)) return { deeds: [...(p.beside ?? []), ...all.map((x) => atHour(p.deed, x[0], h, p.days))] }; if (all.length === 1) return { question: askTime(p, h, v, all[0]) };
  // With two hours, the first goes with the morning and the second with the evening.
  const ats = [...new Set(all.map((x, i) => x.length === 1 ? x[0] : i ? x[1] : x[0]))]; const q = askTime({ ...p, rings: ats }, h, v); return { question: { ...q, options: [{ key: 't1', label: ats.map((at) => h.f.clock(`${h.me.today}T${at}`)).join(', '), deeds: [...(p.beside ?? []), ...ats.map((at) => atHour(p.deed, at, h, p.days))], ...(p.filed ? { instead: true as const } : {}), ...(p.like ? { time: { like: p.like } } : {}) }, { key: 'other', label: say('anotherTime', {}, v), pending: q.pending }, ...none(p, v)] } };
}
/** The last turn asked for one thing, and this is it: "450", "Saturday", "Kiran". Anything longer is a new sentence. */
/** "1.200" where a point is no mark for thousands: ₹1,200 or ₹1.20, and nobody can tell which. Both are offered. */
function thousandth(amount: string, currency: string): Money[] | undefined {
  const m = /^\D*(\d{1,3})\.(\d{3})(?![\d.,]| ?(?:k|lakh|lac|crore|thousand))/i.exec(amount); if (!m || decimals(currency) !== 2 || parseAmount(m[0], currency)?.minor === +`${m[1]}${m[2]}` * 100) return undefined;
  return [parseAmount(`${m[1]}${m[2]}`, currency), parseAmount(m[0], currency)].flatMap((x) => (x ? [{ minor: x.minor, currency: x.currency }] : []));
}
function fillIn(text: string, p: Exclude<Pending, { need: 'what' } | { need: 'time' }>, h: Hands): Deed | undefined {
  const t = text.replace(/[.!]+$/, '').trim();
  if (p.need === 'amount') { const money = parseAmount(t, h.me.currency); return money && money.minor < 10 ** (12 + decimals(money.currency)) ? { ...p.deed, money } : undefined; }
  if (p.need === 'who') return /^[\p{L}\p{M}][\p{L}\p{M}.' -]{1,30}$/u.test(t) && t.split(' ').length <= 2 ? { ...p.deed, who: { name: t, ...((x) => (x ? { id: x.id } : {}))(h.me.people.find((x) => x.name.toLowerCase() === t.toLowerCase())) } } : undefined;
  const day = t.toLowerCase().replace(/^(on|this) /, '').replace(/^next /, 'next-').replace(/^aaj$/, 'today'), w = resolveDay(day, h.me.today), { week, month: _, ...rest } = p.deed.when; if (!w || !Object.keys(w).length) return undefined;
  // "To next week", and then "Tuesday": the Tuesday of that week, and not tomorrow.
  const its = week && w.day && w.day < week && (WEEKDAYS as readonly string[]).some((x) => day.startsWith(x)) ? { day: addDays(week, (dow(w.day) + 6) % 7) } : w; return { ...p.deed, when: { ...rest, ...its } };
}

// ---- Doing it

async function carryOut(r: Reading, said: string, h: Hands, mask: Mask, v: Voice, words: string, sent: Answer['sent'], heard = false): Promise<Answer> {
  const a = await done(r, said, h, mask, v, words, sent, heard), wish = wishIn(r, said, v); return wish && a.state === 'done' ? { ...a, wish } : a;
}
/** Did they ask for something that Vidura may well do one day? Only when all that was declined in the sentence is of that kind, and nothing in it is tender. When in doubt, nothing. */
function wishIn(r: Reading, said: string, v: Voice): Wish | undefined {
  const no = r.acts.filter((a) => a.do === 'cannot').map((a) => a.what.toLowerCase()); if (tender(said) || grief(said) || doubtful(said) || guard(said)) return undefined;
  return no.length ? (no.every((x) => (WISHES as readonly string[]).includes(x)) ? no[0] as Wish : undefined) : v.reads && named(v.reads) ? 'language' : undefined;
}
async function done(r: Reading, said: string, h: Hands, mask: Mask, v: Voice, words: string, sent: Answer['sent'], heard = false): Promise<Answer> {
  const keep = unwritten(words, r.loose);
  if (r.acts.some((a) => a.do === 'care' || tooMany(a, said, h.me.medicines, namesOf(h.me)))) return { ...care(keep, h, v), sent };
  if (r.unclear) return { ...nothing(keep), sent, state: 'asking', question: whichTablet(said, v) };
  const p = await resolve(r, said, h, mask, v, sent), quiet = plainVoice(v), also = p.also?.map((x) => say(p.deeds.length ? 'notThere' : 'notThen', x, quiet)).join(' '), first = p.cannot[0], base = { ...nothing(keep), sent };
  if (p.undo && !p.deeds.length) return { ...base, ...await takenBack(h, v) };
  if (heard) for (const d of p.deeds) d.heard = true;
  const refusal = first && [refuse(first, said, p.deeds, h, first.what === 'medical' ? quiet : v), onList(first, p.deeds, h, v)].filter(Boolean).join(' ');
  if (p.deeds.length && p.lost) p.over ??= p.lost;
  let a: Answer = p.deeds.length ? await commit(p.deeds, h, tender(said) ? quiet : v, keep, sent) : { ...base, line: p.line ?? also };
  if (p.unmarked?.length && p.deeds.length && a.line) a = { ...a, line: `${a.line} ${say('markedNot', { thing: p.unmarked.join(', ') }, quiet)}` };
  if (a.question) return p.question ? { ...a, question: { ...a.question, next: [p.question] } } : a;   // another hour of a medicine: instead, or as well?
  if (refusal) a = { ...a, state: 'done', line: refusal };
  // What was named and not touched is said beside what was done, or it would seem to be done as well.
  if (also && !refusal) { if (p.question) p.question = { ...p.question, text: `${also} ${p.question.text}` }; else if (a.line && p.deeds.length) a = { ...a, line: `${a.line} ${also}` }; }
  // A task that somebody outside has to carry out. No reader is trusted to say that it has not happened.
  const aside = refusal ? '' : p.over ? say('notUnderstood', { words: p.over }, quiet) : p.unlooked && p.deeds.length ? say('notAllChecked', {}, quiet) : '';
  if (aside) { const line = aside; if (p.question) p.question = { ...p.question, text: `${line} ${p.question.text}` }; else if (a.line) a = { ...a, line: `${a.line} ${line}` }; }
  if (!refusal && a.line) { const none = outward(said, p.deeds.filter((d) => d.do === 'task')); if (none.length) a = { ...a, line: [a.line, ...none.map((k) => say(k, {}, quiet))].join(' ') }; }
  // A number that nobody can name was left out. One question, and only when nothing more pressing is asked.
  if (r.loose && p.deeds.length && !p.question && !refusal) {
    const { texts, was } = r.loose, whole = p.deeds.map((d) => (Object.hasOwn(was, d.what) ? { ...d, what: was[d.what] } : d)), back = Object.keys(was).length ? whole : whole.map((d, i) => (i ? d : { ...d, what: `${d.what}, ${texts.join(', ')}` }));
    return { ...a, state: 'asking', question: { text: say('numberOut', {}, quiet), options: [{ key: 'leave', label: say('leaveOut', {}, v), stands: true }, { key: 'write', label: say('writeIt', {}, v), deeds: back, instead: true }] } };
  }
  if (p.everyDay && p.deeds.length === 1 && !p.question && !refusal && !p.queries.length) return onlyToday(a, p.everyDay, h, v);
  if (p.question) return { ...a, state: 'asking', question: p.question, line: refusal ?? (p.asksMedicine && p.deeds.length ? a.line : p.deeds.length ? say('alsoKept', {}, quiet) : undefined) };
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
/** A payment that comes again. The last day of the month is the 31st, whichever month it is said in. And where nobody said a day, that is written down, with the month or week it begins in: "from March", and never a month that is named for another reason. `alone`: no other payment of the sentence could be meant. */
const LAST_DAY = /(?<!\p{L})(?:last day|last date of (?:the|each|every) month|end of (?:the|each|every) month|month[- ]end|a[a]?khi?ri (?:din|tareekh|tarikh)|[uú]ltimo d[ií]a|dernier jour|letzte[nr]? tag|ultimo giorno)(?!\p{L})/iu;
/** A part that is nothing but a beginning belongs to the sum beside it: "from March, rent is 22,000". */
const ONLY_START = /^\s*(?:(?:and )?(?:from|starting|beginning)(?: (?:from|in|with))? \p{L}+(?: \d{4})?(?: on(?:wards?)?)?|(?:desde|a partir de|à partir de|dès|ab|da) \p{L}+|\p{L}+ se)[.!]*\s*$/iu;
async function sinceWhen(d: Deed, said: string, alone: boolean, h: Hands): Promise<void> {
  const { when, days, repeat } = d; if (when.day && repeat === 'monthly' && !days?.monthDay && addDays(when.day, 1).endsWith('-01') && LAST_DAY.test(said) && !new RegExp(`(?<!\\d)${+when.day.slice(8)}(?!\\d)`).test(said)) d.days = { months: 1, ...days, monthDay: 31 };
  if (when.day || repeat === 'weekdays' || days?.on || days?.monthDay || days?.every) return; d.anyDay = true; if (when.month || when.week || !alone) return;
  // "March" is a verb too, so the reader of days hears it only behind a small word. Only the part with the sum speaks of the payment, and "now" is no month: "22,000 now, and I am away from April".
  const parts = said.split(/[,;.] |\s(?:and|aur|y|et|und)\s/iu), own = parts.findIndex((y) => /\d/.test(y)), part = parts.filter((y, i) => i === own || (Math.abs(i - own) === 1 && ONLY_START.test(y))).join(' '); if (/(?<!\p{L})(?:now|ab|ahora|agora|maintenant|jetzt|adesso)(?!\p{L}|\s+(?:january|february|march|april|may|june|july|august|september|october|november|december|januar|februar|märz|mai|juni|juli|oktober|dezember))/iu.test(part)) return;
  const plain = part.replace(/(?<!\p{L})(starting|beginning) (?=march)/giu, '$1 in ').replace(/(?<!\p{L})(march) se(?!\p{L})/giu, 'from $1');
  const x = (await daysSaid()).placesIn(plain, h.me.today).places.find((y) => y.whole && y.from > h.me.today && beginsThen(y)); if (x) Object.assign(when, x.to === addDays(x.from, 6) ? { week: x.from } : { month: x.from.slice(0, 7) });
}
/** Money that goes out or comes in again and again, and nobody has said yet how it stands to what is on record. */
const paysAgain = (d: Deed): boolean => !!d.repeat && !!d.money && !d.beside && !d.dose && ['spend', 'receive', 'task', 'event'].includes(d.do);
async function commit(given: Deed[], h: Hands, v: Voice, keep: string, sent: Answer['sent'], instead?: string, sure = false): Promise<Answer> {
  let all = oneStart(given, h); const drugs = !!h.me.medicines?.some((m) => m.at);
  if (drugs && !sure && all.some((d) => d.do === 'drop' || d.left)) { const x = (await stops()).firstHeard(all, keep, h, v); all = x.deeds; if (x.question && !all.length) return { ...nothing(keep), sent, state: 'asking', question: x.question }; if (x.kept) { const a = all.length ? await commit(all, h, v, keep, sent, instead) : { ...nothing(keep), sent }; return { ...a, state: a.question ? a.state : 'done', line: [a.line, x.kept].filter(Boolean).join(' ') }; } }
  // Which medicine is meant is settled in one place, before every act on one, whatever the act is and whoever read it (who-meant.ts).
  if (drugs && !sure && all.some((d) => (d.id || d.dose) && !d.picked)) { const x = (await meantOf()).whoMeant(all, keep, h, v); if ('question' in x) { const a = x.rest.length ? await commit(x.rest, h, v, keep, sent, instead) : undefined; return { ...a ?? { ...nothing(keep), sent }, state: 'asking', question: a?.question ? { ...x.question, next: [a.question, ...a.question.next ?? []] } : x.question, line: a ? say('alsoKept', {}, plainVoice(v)) : undefined }; } }
  // A dose of tonight that is left out cannot be moved: whether it starts again is asked, and the yes does both.
  if (!sure && all.some((d) => (d.do === 'move' || d.do === 'correct') && d.dose && d.when.at && (d.when.day ? d.when.day === h.me.today : !h.me.medicines?.some((m) => m.at && (m.id === d.id || m.name === d.dose))))) { const x = (await stands()).silentMove(all, h, v); if (x) { const a = x.rest.length ? await commit(x.rest, h, v, keep, sent, instead) : undefined; return { ...a ?? { ...nothing(keep), sent }, state: x.question ? 'asking' : 'done', question: x.question ?? a?.question, line: x.kept ? [a?.line, x.kept].filter(Boolean).join(' ') : a ? say('alsoKept', {}, plainVoice(v)) : undefined }; } }
  // Which of its hours is meant comes with the medicines' file. A dose that was taken has been chosen already and waits for no file.
  const asks = drugs && !sure && all.some((d) => d.do === 'drop' || (d.do === 'move' && d.picked && d.turn && d.when.at && `${d.when.day}T${d.when.at}` <= h.me.now) || d.left || (d.dose && !d.turn && !d.another) || (d.do === 'correct' && !!d.when.at)), hour: { deeds: Deed[] } | { question: NonNullable<Answer['question']>; rest: Deed[] } | { kept: string; rest: Deed[] } = asks ? await Promise.all([gate(), all.some((d) => d.do === 'drop' || d.left) ? stops() : undefined, h.me.medicines!.some((m) => m.often) && all.some((d) => d.do === 'correct' || (d.dose && (d.do === 'task' || d.do === 'event'))) ? keptDays() : undefined]).then(([g, s, k]) => { const off = s?.offFirst(all, keep, h, v); if (off) return off; const x = g.otherHour(all, keep, h, v, k); return !('deeds' in x) || !s ? x : s.stopSure(x.deeds, keep, h, v); }) : { deeds: all }; if ('kept' in hour) { const a = hour.rest.length ? await commit(hour.rest, h, v, keep, sent, instead) : { ...nothing(keep), sent }; return { ...a, state: a.question ? a.state : 'done', line: [a.line, hour.kept].filter(Boolean).join(' ') }; }
  if ('question' in hour) { const a = hour.rest.length ? await commit(hour.rest, h, v, keep, sent, instead) : undefined; return { ...a ?? { ...nothing(keep), sent }, state: 'asking', question: a?.question ? { ...hour.question, next: [a.question, ...a.question.next ?? []] } : hour.question, line: a ? say('alsoKept', {}, plainVoice(v)) : undefined }; } let { deeds } = hour;
  // A payment that comes again and is on record already: the same writes nothing, and another sum is asked (#96).
  if (deeds.some(paysAgain)) {
    const x = (await paidAgain()).saidAgain(deeds, h, v);
    if ('deeds' in x) deeds = x.deeds; else {
      const a = x.rest.length ? await commit(x.rest, h, v, keep, sent, instead) : undefined;
      if ('kept' in x) return { ...a ?? { ...nothing(keep), sent }, state: a?.question ? a.state : 'done', line: [a?.line, x.kept].filter(Boolean).join(' ') };
      return { ...a ?? { ...nothing(keep), sent }, state: 'asking', question: a?.question ? { ...x.question, next: [a.question, ...a.question.next ?? []] } : x.question, line: a ? say('alsoKept', {}, plainVoice(v)) : undefined };
    }
  }
  const done = await h.commit(deeds, instead);
  // What the records would not hold is never said to be so. "Next week" is no day for something that has an hour: that is asked.
  if (done.cannot) {
    const d = deeds[done.cannot[0]], rest = deeds.filter((_, k) => !done.cannot!.includes(k)), a = rest.length ? await commit(rest, h, v, keep, sent, instead) : { ...nothing(keep), sent };
    // A tablet: which hours it rings at, as before, and never "Which day?".
const pillOf = (x: Deed) => h.me.medicines?.find((m) => m.at && (m.id === x.id || (!!x.dose && fold(m.name) === fold(x.dose)))), pills = [...new Map(done.cannot.flatMap((k) => { const m = pillOf(deeds[k]); return m ? [[fold(m.name), m] as const] : []; })).values()]; if (pills.length || d.dose) { const line = pills.length && !instead ? await stands().then((m) => pills.map((x) => m.standsAs(x, h, v)).join(' ')).catch(() => undefined) : undefined; return { ...a, line: [a.line, line ?? say('notChanged', {}, plainVoice(v))].filter(Boolean).join(' ') }; }
    // "Skip it today", then "No, tomorrow": it is off today still, and that is said, with the way back (#86, row 27).
    const out = !instead && d.do === 'correct' ? h.me.medicines?.find((m) => m.at && d.id?.startsWith(`${m.id}@`) && !m.doses?.some((x) => x.id === d.id)) : undefined, asks = out && await stands().then((m) => { const next = m.silentTill(out, h); return next && m.beginAgain(out, next, h, v); }).catch(() => undefined); if (asks) return { ...a, state: 'asking', question: asks };
    if (d.do === 'move' && !d.when.day) { const q = ask({ deed: d, need: 'day' }, v, { ...a, line: rest.length ? say('alsoKept', {}, plainVoice(v)) : undefined }); return { ...q, question: { ...q.question!, options: daysFor(d, h, v) } }; }
    return  { ...a, line: [a.line, say('notChanged', {}, plainVoice(v))].filter(Boolean).join(' ') };
  }
  const base: Answer = { ...nothing(keep), state: 'done', deeds, change: done.change, sent }, plans = deeds.find((d) => d.do === 'plan_day' || d.do === 'plan_week');
  if (!plans) return { ...base, line: [confirm(deeds, h, v, done.untold), ringsSay(done.rings, h, v)].filter(Boolean).join(' ') };
  const n = done.placed ?? 0, left = done.left ?? 0;
  return { ...base, opens: 'planned', line: left ? say('placedNotAll', { n: count(n, v.other ?? v.lang), left: count(left, v.other ?? v.lang) }, v) : n ? say('placed', { n: count(n, v.other ?? v.lang) }, v) : say('nothingToPlace', {}, v) };
}

function care(keep: string, h: Hands, v: Voice): Answer {
  return { ...nothing(keep), state: 'care', line: say('care', {}, plainVoice(v)), care: careScreen(h.me.country, h.me.chosen) };
}

/** Taking or giving something, in the languages of the first readers. A refusal is about a dose unless it is plainly about a reading, so that nobody who asks "how much for a 30 kilo child" is told about readings. */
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

async function answerIt(q: Query[], said: string, h: Hands, mask: Mask, v: Voice, a: Answer, heard: boolean, refusal?: string): Promise<Answer> {
  const choice = q.find((x) => x.do === 'choice'), quiet = plainVoice(v), send: Send = heard ? async () => ({ ok: false, why: 'offline' }) : forWords(h, a.sent);
  /** Why there is no worded answer, said once, when it is not simply slow. */
  const reason = (why: string | undefined): string | undefined => (why === 'limit' ? say('wordsUsed', { time: fresh(h) }, v) : why === 'resting' ? say('restingWords', {}, quiet) : undefined);
  if (choice) {
    const w = await h.futures(choice); if (!w) return { ...a, state: 'done', line: refusal ?? say('nothingToWeigh', {}, quiet) };
    if (w.among) return { ...a, state: 'asking', question: { text: say('whichGives', {}, quiet), options: w.among.map((t, i) => ({ key: `o${i + 1}`, label: t.name, gives: { id: t.id, choice, ...(refusal ? { line: refusal } : {}) } })) } };
    h.step({ state: 'choosing' });
    // What an investment would cost is shown, and nobody words it as a choice of ours: the line says that Vidura picks none.
    const o = await (await speak()).weigh(said, w, h, mask, refusal ? async () => ({ ok: false, why: 'offline' }) : send, v);
    if (o.what && !refusal) return ask({ need: 'what', said }, v, a);
    const line = [refusal ?? reason(o.why) ?? o.line, onlyEnglish(o.voice ?? v, o.tongue)].filter(Boolean).join(' ');
    if (o.bare) return { ...a, state: 'done', line };
    return { ...a, state: 'choosing', line, order: { lead: o.lead, yes: o.yes, no: o.no, ...(o.quote && w.earlier ? { quote: w.earlier.id } : {}) }, uses: w.earlier && o.why === undefined ? [w.earlier.id] : [] };
  }
  /** A thing of a word or three can be named in a sentence of ours. A whole question pasted into one is broken. */
  const nothingOf = (x: string) => (x.trim().split(/\s+/).length < 4 && x.trim() !== said.trim() ? say('foundNothing', { words: x.trim() }, quiet) : say('notTold', {}, quiet));
  const seen: Looked = { found: [], sums: [], missing: [] }, words = q[0].what || said, any = () => seen.found.length || seen.sums.length;
  const meds = h.me.medicines ?? [], rules = meds.length || saysMedicine(said) || namesOne(said) ? await doseRules() : undefined; if (meds.length && !rules) return { ...a, state: 'kept', line: say('failed', {}, quiet), again: true };
  const tells = !!rules?.asksTook(said) && (rules.askedOf(owned(said), meds).length > 0 || q.some((x) => saysMedicine(`${x.what} ${usual(said, meds)}`))), dosing = tells ? rules!.daysAsked(usual(said, meds), h.me.today, h.me.now) : undefined, w = q[0].when;
  const mine = tells ? [] : namedIn(owned(said), meds).map((m) => m.name), look = async (x: Query) => { const l = await h.look(mine.length ? { ...x, mine } : x); seen.found.push(...l.found); seen.sums.push(...l.sums); seen.missing.push(...l.missing); };
  // Whether a tablet was taken is the most dangerous sentence Vidura says, so no model says it, and no yes and no no stands in it: only what is on record, with its name, its day and its hour (decision 151).
  if (dosing) {
    const last = !h.me.doseDay && rules!.asksWhen(said, dosing), days = h.me.doseDay ? [h.me.doseDay] : dosing.days.length ? dosing.days : [w.day ?? h.me.today];
    // Which day it is about is in their words. A week, or a day that nobody understood, is asked, and never answered with today (#77 h).
    if (!h.me.doseDay && !last && (dosing.odd || (!dosing.days.length && (w.week || w.month || w.untilDay || (w.day && w.day > h.me.today))))) return { ...a, state: 'asking', question: rules!.whichDay(dosing, h, v) };
    const l = await h.look({ ...q[0], took: { days, ...(last ? { last: true as const } : {}) } }); if (l.dose) return { ...a, state: 'done', line: rules!.doseAnswer(l.dose, said, { ...dosing, days }, h, v) };
  }
  for (const x of q) await look(x);
  if (!any() && !seen.missing.length) {
    const r = await send('widen_search', { question: mask.hide(said.replace(/\s+/g, ' ')).slice(0, 400) }), other = r.ok ? (r.out as { words?: unknown })?.words : [];
    const more = Array.isArray(other) ? other.filter((x): x is string => typeof x === 'string' && /^[\p{L}\p{M}'-]{2,30}$/u.test(x)).slice(0, 6) : []; if (more.length) await look({ ...q[0], what: more.join(' ') });
  }
  const { gap } = seen.missing.length ? await speak() : { gap: undefined };
  if (!any()) return { ...a, state: 'done', line: gap ? say('gap', { days: [...new Set(seen.missing.map((m) => gap(m, h.me.today, { lang: v.other ?? v.lang, country: h.me.country }).text || `"${m}"`))].join(', ') }, quiet) : [nothingOf(words), onlyEnglish(v)].filter(Boolean).join(' ') };
  h.step({ state: 'done', show: seen.found.map((f) => f.id) });
  const o = await (await speak()).recall(said, seen, h, mask, send, v), told = o.none && !o.show.length && !seen.sums.length;
  return { ...a, state: 'done', line: [reason(o.why) ?? (told ? nothingOf(words) : o.line), onlyEnglish(v, o.tongue)].filter(Boolean).join(' '), show: o.show, uses: a.sent.some((s) => s.job === 'recall') ? seen.found.slice(-30).map((f) => f.id) : [] };
}

const SHOULD = /^(?:should i|shall i|can i|could i|is it (?:ok|okay|fine) if i|kya (?:main|mai) )\s*(.{3,80}?)\s*(today|tonight|tomorrow|on \w+day)?\s*\?$/i;
/** "Should I go to the film tonight?" with no connection. The phone can still work out both futures if it knows the thing. */
async function bare(said: string, h: Hands, mask: Mask, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer | null> {
  const m = said.match(SHOULD); if (!m) return null;
  const w = resolveDay((m[2] ?? '').toLowerCase().replace(/^on /, ''), h.me.today) ?? {}, q: Query = { do: 'choice', what: m[1], when: w, said }, known = await h.futures(q);
  return known ? answerIt([q], said, { ...h, futures: async () => known }, mask, v, { ...nothing(keep), sent }, true) : null;
}
