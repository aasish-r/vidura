// A medicine and an hour, read on the phone alone and held against the gate (gate.ts): one that is said, moved, stopped or skipped, and what a model made of one.
// A file of its own, fetched together with the gate and never without it: every road in here waited for the gate already. When it does not come nothing is filed and nothing is changed.
// It was a part of turn.ts, and uses what stands there.
import { addDays, counted, type Day, fold } from '@vidura/core';
import { act, type Act, type Deed, type Reading } from './acts.ts';
import { cap, plainVoice, ringsSay, whenText } from './confirm.ts';
import { END_SAID, onDays } from './rhythm.ts';
import { resolveDay } from './days.ts';
import type { Answer, Hands, Me, Option, Pending } from './hands.ts';
import { say, type Voice, voiceFor } from './lines.ts';
import { blank, Mask } from './mask.ts';
import { plain, reminds, REFUSED, saysLength, wantsNone } from './remind.ts';
import { monthOf } from './day-names.ts';
import { daySaid } from './daywords.ts';
import { mealed, mealPart, plain as plainWords } from './meals.ts';
import { hourMarked, hoursIn, otherName, partSaid } from './which.ts';
import { tabletWord } from './remedy.ts';
import { doseIn, ERRAND, namedIn, namesOne, NOT_TO_TAKE, onlyNow, saysMedicine, SHOP, timesADay } from './medicine.ts';
import { DAILY, doseAlone, dosesAlone, hoursSaid, saysNo } from './dose-alone.ts';
import type { Apart } from './gate.ts';
import type { Own } from './own-words.ts';
import type { Read } from './reader.ts';
import { ownerOf } from './alike.ts';
import { apostrophes, firstNames, ofOwner, owned } from './whose.ts';
import { isMeasure } from './amount.ts';
import { JOINED } from './shapes.ts';
import { nothing } from './shared.ts';
import { askTime, atHour, atHours, carryOut, chosen, commit, daysSaid, daysWords, does, eachDays, eachStep, filed, gate, keptDays, namesOf, nearRules, NO_HOURS, none, since, stillToday, stops, tablet, TABLETS, timesOf, withoutHour } from './turn.ts';

export async function drugAlone(text: string, h: Hands): Promise<Answer | undefined> {
  const me = h.me, meds = me.medicines ?? [];
  const move = await moveAlone(text, h) ?? await stopAlone(text, h); if (move) return move;
  // "Don't remind me to take my tablet", with one on record: asked as "Stop reminding me" is. With its name in it, or a day, the answer says how it rings.
  // An hour is looked for behind these words: "don" is two in Marathi.
  const of = wantsNone(text) ? plain(text).replace(REFUSED, '') : ''; if (of && !namedIn(text, meds).length && !hoursSaid(of).length && !daySaid(of)) { const a = await stopAlone(`Stop reminding me${of}`, h); if (a) return { ...a, keep: blank(text) }; }
  const { takenApart, withoutAsking } = await gate(), said = text; if (saysLength(text)) text = await (await nearRules())?.soonDose(text, me) ?? text; const bare = withoutAsking(text), s = mealed(plainWords(bare)); if (ERRAND.test(s) || SHOP.test(s) || NOT_TO_TAKE.test(s) || tablet(text, me) === 'device') return undefined;
  let own = false; const words = /[,;.] | (?:and|aur) /i.test(bare) ? await import('./own-words.ts') : undefined, { daysOnly } = words ? await import('./one-take.ts') : { daysOnly: () => false }, each = words?.dosesEach(bare, (x, k) => {
    const p = takenApart(x, me.today, meds, namesOf(me)), d = p.refused === 'none' ? dosesAlone(p.rest, meds, namesOf(me)) ?? dosesAlone(`remind me ${p.rest}`, meds, namesOf(me)) : undefined;
    // "Every 8 hours", one date, and what nobody understood have no room here, so they are asked and never cut. Each has to say an hour of its own, or "three times a day": one without would get the hour of the one beside it.
    if (p.step || p.often || p.once || d?.length !== 1) return undefined; const times = timesADay(p.rest), [{ act: { what, time }, hours }] = d, several = hours.length > 1 && hours.every((x) => x.length === 1); const late = k === 1 && !times && !hours.length && daysOnly(x, what); if (!late && (times ? hours.length : !time && !several)) return undefined; const more = !!(p.last || times || several || late); if (more && p.over) return undefined;
    // "Telma H" is another medicine than Telma, and an H behind a name is no hour.
    own ||= more; const h2 = new RegExp(`(?<!\\p{L})${what.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} H(?![\\p{L}\\p{N}])`, 'u').test(x) ? `${what} H` : what; return { what: h2, time, ...(p.days ? { days: p.days } : {}), ...(more ? { own: true as const } : {}) };
  });
  if (each && (!own || await (await import('./one-take.ts')).free(owned(text, firstNames(me)), each, each, h, words!.wordsEach(owned(text, firstNames(me)), each)))) return carryOut({ acts: each, unsure: 'none' } as Reading, text, h, new Mask(me), voiceFor(me.address, text), blank(text), []);
  // "Heute Abend" is taken out as a day, and it is a part of one as well.
  const g = takenApart(text, me.today, meds, namesOf(me)); if (OVER.test(mealed(plainWords(g.rest)))) return undefined; const timed = !!(g.step || hoursSaid(bare).length || partSaid(g.rest) || (g.once && partSaid(bare)) || mealPart(g.rest) || timesADay(g.rest)); if (!timed && !reminds(text)) return undefined;
  // A no files nothing and offers nothing. That nothing rings is said, because silence could be a tablet somebody waits for.
  if (g.refused === 'all') return await besideNo(text, h) ?? { ...nothing(blank(said)), state: 'done', line: asBefore(text, h) };
  const a = await aboutDose(text, h, g); return text === said ? a : { ...a, keep: blank(said) };   // the words stay as they were said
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
/** "Skip her night tablet", and its name was not said: whoever is named, theirs. Where only "her" or "his" stands, everybody's but mine (#167, L). */
function theirs(said: string, meds: NonNullable<Me['medicines']>): NonNullable<Me['medicines']> {
  const others = meds.filter((m) => ownerOf(m.name) !== undefined), who = ownerOf(said); if (!saysMedicine(said)) return [];
  return who === undefined ? (HERS.test(said) ? others : []) : others.filter((m) => ownerOf(m.name) === who);
}
const HERS = /(?<!\p{L})(?:her|his|their|uski|unki|iski|उसकी|उनकी)(?!\p{L}|\p{M})/iu;
/** After a no that nobody could carry out. Is it about a medicine that rings, then that is said, and never "Nothing rings for this". */
function asBefore(said: string, h: Hands): string {
  const v = plainVoice(voiceFor(h.me.address, said)), meds = (h.me.medicines ?? []).filter((m) => m.at), named = namedIn(said, meds), own = meds.filter((m) => ownerOf(m.name) === undefined), hers = named.length ? [] : theirs(apostrophes(said, firstNames(h.me)), meds), of = named.length ? named : hers.length ? hers : nobodyNamed(said) ? (own.length ? own : meds) : [], names = [...new Set(of.map((x) => fold(x.name)))];
  if (!names.length || (named.length && names.length > 1)) return say('nothingRings', {}, v);
  // "I changed nothing." stands once, however many ring.
  return names.map((n, i) => { const one = of.filter((x) => fold(x.name) === n), line = say('ringsOn', { thing: one[0].name, times: [...new Set(one.map((x) => h.f.clock(`${h.me.today}T${x.at!}`)))].sort().join(', ') }, v) + ends(one, h, v); return i ? line.replace(/^[^.]+\. (?=.)/u, '') : line; }).join(' ');
}
/** Beside the no stands a tablet that somebody waits for: it is asked about by its name, and what rings already is said with it (beside-a-no.ts, #164). `only`: the thing that is looked at, where each has its turn. */
export async function besideNo(said: string, h: Hands, heard: string[] = [], only?: string): Promise<Answer | undefined> {
  const is = (await import('./beside-a-no.ts')).wantedIn(said, h.me, heard); if (!is || (only && fold(only) !== fold(is.name))) return undefined;
  const { takenApart } = await gate(), g = takenApart(is.words, h.me.today, [...h.me.medicines ?? [], { id: '', name: is.name }], namesOf(h.me)); if (g.refused !== 'none') return undefined;
  // "Till yesterday then stop", "for 0 days": an end that is none, or that would be next year's, is offered to nobody without one.
  if (is.ends && (g.over || !(g.last || (g.days?.until && g.days.until >= h.me.today && g.days.until <= addDays(h.me.today, 180))))) return undefined;
  const a = await aboutDose(is.words, h, is.aside ? { ...g, over: is.aside } : g, is.name, is.name), rings = namedIn(said, (h.me.medicines ?? []).filter((m) => m.at)).length ? asBefore(said, h) : ''; return { ...a, keep: blank(said), ...(a.question && rings ? { question: { ...a.question, text: `${rings} ${a.question.text}` } } : {}) };
}
/** Words that only say when. What is left of the other half has to be a thing of its own, or the days are the tablet's: "at 8 pm and only on Sundays". */
const ONLY_WHEN = /^(?:only|just|not|never|on|in|of|the|an?|and|or|but|to|for|every|each|all|once|twice|times|other|alternate|second|third|first|last|next|day|days|date|week|weeks|weekly|weekend|weekends|weekdays?|month|months|monthly|fortnight|year|years|from|until|till|except|after|before|starting|again|har|roz|din|hafte|mahine|ko|se|tak|par|me|mein|sirf|cada|solo|los|las|el|la|jeden|jede|nur|am|an|\d+(?:st|nd|rd|th)?)$/iu;
/** The one medicine of the sentence with its one hour, where its own half says no days and the other half is another thing with days of its own. A comma may part a tablet from its own days, so there is none in it. */
function everyDayToo(whole: string, g: Apart, named: string | undefined, h: Hands): Deed | undefined {
  if (named || g.refused !== 'none' || g.once || g.last || g.step || !(g.days || g.often) || /[,;:.!?]\s/.test(whole)) return undefined; const meds = h.me.medicines ?? [], parts = whole.split(/(?<!\p{L})(?:and|aur|y|e|et|und)(?!\p{L})/iu).map((x) => x.trim()), its = parts.filter((x) => namesOne(x) || saysMedicine(x) || namedIn(x, meds).length); if (parts.length !== 2 || its.length !== 1) return undefined;
  const other = parts.find((x) => x !== its[0])!, begins = other.split(/\s+/)[0]; if (ONLY_WHEN.test(begins) || daySaid(begins) || daySaid(begins.replace(/s$/, '')) || /^(?:always|usually|mostly|strictly|exactly|preferably|with|without|if|when|while|then|also|please|immer|siempre|hamesha)$/i.test(begins) || (other.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((w) => !ONLY_WHEN.test(w) && !daySaid(w) && !daySaid(w.replace(/s$/, '')) && !monthOf(w)).length < 2 || hoursSaid(other).length) return undefined;
  const hours = hoursSaid(its[0]), one = daySaid(its[0]) ? undefined : dosesAlone(its[0], meds, namesOf(h.me)); if (one?.length !== 1 || (one[0].act.repeat && one[0].act.repeat !== 'daily') || one[0].act.day || one[0].act.until || hours.length !== 1 || hours[0].length !== 1) return undefined;
  const name = one[0].act.what; return { do: 'task', what: name, dose: name, repeat: 'daily', when: { at: hours[0][0] as NonNullable<Deed['when']['at']> } };
}
const OVER = /\b(?:took|taken|missed|forgot|had|ask\w*|side effects?|liya|li thi|kha li)\b/;
/** Understood word for word: filed, and the line says the whole rule. Anything left over: nothing is filed. It is named, and each button says all that it does. It is never silence and never a guess. */
export async function aboutDose(whole: string, h: Hands, g: Apart, named?: string, beside?: string): Promise<Answer> {
  const me = h.me, meds = me.medicines, names = namesOf(me), v = voiceFor(me.address, whole), keep = blank(whole), quiet = plainVoice(v);
  // "Take Metformin at 8 pm and pay the rent every month": the month stands with the rent. It may be meant for both, so every day is a button beside it (#120, 5).
  // One that was weekly until it was over: a button that says every day is no answer to an hour alone (#141).
  const asking = async (q: NonNullable<Answer['question']>): Promise<Answer> => { const was = h.me.before?.length && !(g.days || g.often || g.once || g.over) ? await keptDays().then((k) => q.options.map((o) => o.deeds && k.askOwn(o.deeds, whole, h, v)).find((x) => x && !x.rest.length)) : undefined; if (was) return { ...nothing(keep), state: 'asking', question: was.question };
     const d = everyDayToo(whole, g, named, h), same = d && q.options.some((o) => o.deeds?.length === 1 && o.deeds[0].repeat === 'daily' && !o.deeds[0].days && !o.deeds[0].when.day && !o.deeds[0].when.untilDay); return { ...nothing(keep), state: 'asking', question: d && !same ? { ...q, options: [...q.options.filter((o) => o.deeds), { key: 'daily', label: does(h.f.clock(`${h.me.today}T${d.when.at!}`), d, h, v), deeds: [d] }, ...q.options.filter((o) => !o.deeds)] } : q }; };
  if (typeof g.refused === 'object' && 'which' in g.refused) return whichDose(g.refused.which, whole, h); const only = typeof g.refused === 'object', { rest, last } = g, tz = me.now.slice(0, 10),
    // After midnight the day is still yesterday's, and every hour of it is over: "tonight at nine", said at ten past twelve, is the evening to come.
    late = (x: string | undefined) => (x === me.today && me.today < tz ? tz : x), once = late(g.once), days = g.days?.until ? { ...g.days, until: late(g.days.until) } : g.days, over = g.over || g.often || '', ruled = !!(days || last || once || g.step || g.often);
  const clear = only || over || named ? undefined : dosesAlone(rest, meds, names) ?? (reminds(whole) ? dosesAlone(`remind me ${rest}`, meds, names) : undefined);
  if (clear && !ruled) return carryOut({ acts: clear.map((d) => d.act), unsure: 'none', tier: 'pattern', doses: clear.map(({ said, hours }) => ({ said, hours })) } as Read, whole, h, new Mask(me), v, keep, []);
  if (tablet(whole, me) === 'unclear') return asking(whichTablet(whole, v));
  const two = only || !/\d.*\d/u.test(whole) || !daySaid(whole) ? undefined : await (await eachDays().catch(() => undefined))?.onTheirDays(whole, h, v, keep, sayDays); if (two) return two;
  const loose = clear?.length === 1 ? clear[0] : doseAlone(rest, meds, names, true), inside = g.step || hoursSaid(rest).length || !over ? [] : hoursSaid(over.replace(/\d+ ?(?:hours?|hrs?)(?!\p{L})/giu, ' ')), told = [...new Map((loose?.hours.length ? loose.hours : hoursSaid(rest).length ? hoursSaid(rest) : inside).map((x) => [x.join(), x])).values()],
    // Another day stands in what nobody understood, so nobody knows which of the hours are this day's: none is offered. And an hour of today that is over never is, unless all of them are.
    apart = (!!g.over && !g.often && !!(once || days?.from || !days) && ((x) => daySaid(x) || ofCalendar(x))(days?.from || once ? g.over.replace(SETS, ' ') : g.over.replace(SETS, ' ').replace(FROM_NOW, ' '))) || (!!once && (DAILY.test(mealed(plainWords(rest))) || THEN_TOMORROW.test(whole))), ahead = once === tz ? told.map((x) => x.filter((at) => at > me.now.slice(11, 16))).filter((x) => x.length) : told, hours = ahead.length ? ahead : told, part = hours.length ? undefined : partSaid(rest) ?? mealPart(rest) ?? (once ? partSaid(whole) : undefined), times = hours.length ? undefined : timesADay(rest), name = ofOwner(named ?? loose?.act.what ?? (g.often || (over && (days?.months || MONTHLY.test(over))) ? doseAlone(over.split(', ').reduce((s, x) => s.replace(x, ' '), rest), meds, names, true)?.act.what : undefined) ?? rest, days?.months || MONTHLY.test(over) ? over.split(', ').reduce((s, x) => s.replace(x, ' '), whole) : whole);
  const base: Deed = onDays({ do: 'task', what: name, dose: name, ...(last ? { repeat: 'daily' as const } : {}), when: { ...(once ? { day: once } : {}), ...(part ? { part } : {}) } }, days); if (last && base.when.day) base.when.untilDay = addDays(base.when.day, last - 1);
  const like = doseIn(act('task', { what: name, repeat: 'daily' }), meds, names)?.like;
  const p: Extract<Pending, { need: 'time' }> = { deed: base, need: 'time', ...(g.step ? { step: g.step } : {}), ...(last && !base.when.day ? { days: last } : {}), ...(times ? { times } : {}), ...(ruled || g.often ? {} : { every: true }), ...(g.often ? { often: g.often } : {}), ...(loose?.odd ? { unsure: true } : {}), ...(like ? { like } : {}) };
  // An hour of today that is over is not filed for today. What is still possible is offered.
  const gone = once === tz && hours.length > 0 && hours.flat().every((at) => at <= me.now.slice(11, 16)), passed = gone ? hours.flat() : ahead.length < told.length ? told.filter((x) => x.every((at) => at <= me.now.slice(11, 16))).flat() : [], first = gone ? { ...p, deed: { ...base, when: { ...base.when, day: addDays(tz, 1) } } } : p;
  // Beside another medicine it says which one is asked about.
  const clocks = (x: string[]) => x.map((at) => h.f.clock(`${tz}T${at}`)).join(', '), open = only || beside ? say('ringsNotFor', { thing: cap(name) }, quiet) : say('ringsNot', {}, quiet), text = [over && say('notUnderstood', { words: over }, quiet), passed.length && say('hourGone', { time: clocks(passed) }, quiet), open].filter(Boolean).join(' '), aside = over ? { aside: over } : {};
  // "Every month" beside words that nobody understood, and no day: tomorrow's date would be a guess. The same for a week. So the day of the month is asked for, and a week offers none.
  const dayless = !!days && !!g.over && (days.months ? !days.monthDay || ofCalendar(g.over) : !!days.weeks && !days.on);
  if ((dayless ? days!.months && !days!.monthDay : apart && !days && !once) && eachMonth(over, dayless) && hours.length && hours.every((x) => x.length === 1)) return asking(howOften(hours.map((x) => atHour(base, x[0], h)), over, h, v, undefined, true));
  // The hour that was heard is named, or nobody sees that "5" became "7". Nothing waits for an answer here: an hour or a day typed behind it would be put to the half that was understood, and the other half would be lost.
  if ((apart || dayless) && hours.length) return asking({ text: `${clocks(hours.flat())}: ${text}`, ...aside, options: none(p, v), rings: [...new Set(hours.flat())].slice(0, 4) });
  // Counted from a first day, a button says which day that is: "every month, from Fri 18".
  const full = (o0: Option): Option => { const o = o0.deeds?.some((d) => d.days && d.when.at && !d.when.day) ? { ...o0, deeds: o0.deeds.map((d) => counted(d, since(d, h) as Day)) } : o0; return (o.deeds?.length && o.deeds.every((d) => d.dose && d.when.day && d.when.at && !d.repeat && !d.days) ? { ...o, label: sayDays(o.deeds, h, v) } : o.deeds?.length ? { ...o, label: does([...new Set(o.deeds.filter((d) => d.dose).map((d) => h.f.clock(`${me.today}T${d.when.at}`)))].join(', '), o.deeds[0], h, v) } : o); };
  // "Every 8 hours": one question, when the first one is, and each button says all the hours that follow from it.
  if (g.step) { const got = hours.length ? atHours(p, hours, h, v) : { question: eachStep(p, ['06:00', '07:00', '08:00'], h, v) }; if ('deeds' in got && !over && !only) return filed(got.deeds, p, h, quiet, keep); const q = 'question' in got ? got.question : eachStep(p, hours.flat(), h, v), named = over ? `${say('notUnderstood', { words: over }, quiet)} ` : ''; return asking({ ...q, ...aside, text: `${named}${q.text}` }); }
  // How often is what is open. "Every day" is one of the answers and never the only one.
  if (g.often && hours.length) { const got = atHours(p, hours, h, v); if ('deeds' in got) { const q = howOften(got.deeds, over, h, v); return asking({ ...q, ...aside }); } return asking({ ...got.question, ...aside, text: `${say('notUnderstood', { words: over }, quiet)} ${got.question.text}`, rings: [], pending: { ...got.question.pending, rings: [] } as Pending }); }
  // "Tonight and tomorrow morning": two days and no hour. Hours typed behind it would both go to the first one, so it waits for the whole of it.
  if (!hours.length && once && daySaid(rest)) return asking({ text, ...aside, options: none(p, v), rings: [] });
  if (!hours.length) { const q = part || times ? askTime(p, h, v) : withoutHour(askTime(p, h, v, once === tz ? ((left: string[]) => (left.length ? left : stillToday(me.now.slice(11, 16))))(TABLETS.filter((at) => at > me.now.slice(11, 16))) : TABLETS)); return asking({ ...q, ...aside, options: q.options.map(full), text: over || only || ruled || !(part || times) ? text : q.text }); }
  const got = atHours(first, hours, h, v); if (clear?.length === 1 && !passed.length) return 'deeds' in got ? filed(got.deeds, p, h, quiet, keep) : asking({ ...got.question, options: got.question.options.map(full) });
  // The hour is clear and all of it was understood: what is open is only which medicine it is.
  if (like && !over && !only && !passed.length && 'deeds' in got) return filed(got.deeds, p, h, quiet, keep);
  // One hour, or both that it could be, or several with one button for all of them.
  const single = [...new Set(hours.flat())].slice(0, 4), q = 'question' in got ? got.question : askTime(first, h, v, single.slice(0, 3)), all: Option[] = 'deeds' in got && got.deeds.length > 1 ? [{ key: 't1', label: '', deeds: got.deeds, ...(like ? { time: { like } } : {}) }] : [], daily: Option[] = gone ? askTime({ ...p, deed: { ...base, when: {} } }, h, v, single.slice(0, 2)).options.filter((o) => o.deeds).map((o) => ({ ...o, key: `d${o.key}` })) : [];
  return asking({ ...q, ...aside, options: [...all, ...q.options.filter((o) => o.deeds), ...daily, ...q.options.filter((o) => !o.deeds)].map(full), text, rings: single, pending: { ...q.pending, rings: single } as Pending });
}
/** "At 8 pm and tomorrow at 8 am and 8 pm": the first hour is not tomorrow's. */
const THEN_TOMORROW = /\d.*(?:,|(?<!\p{L})(?:and|aur)) (?:tomorrow|kal) .*\d/iu;
/** For how long, until when, but not when: that is no day of the month, and an answer to that question would lose it (#149, what the independent reader found). */
const SPAN = /(?<!\p{L})(?:for|till|until|this|first (?:week|month|few|year)|except|but|before|after|from|starting|last \d+|ke liye|tak|se|pehle|baad|por|hasta|desde|até|pendant|jusqu\p{L}*|für|bis|per|fino)(?!\p{L})/iu;
/** Is it a day of every month that nobody understood, and nothing more? */
const eachMonth = (words: string, said = false): boolean => (said || MONTHLY.test(words)) && !SPAN.test(words) && !monthNamed(words);
const YEARLY = /(?<!\p{L})(?:years?|yearly|saal|sal|año|ano|année|an|jahr\p{L}*|anno)(?!\p{L})|साल|సంవత్స/iu;
const MONTHLY = /(?<!\p{L})(?:months?|monthly|mah[ie]+n[ea]\w*|maah|nelaku|nelalo|nela|mes|mês|mois|monats?|mese)(?!\p{L})|महीन|माह|నెల/iu;
/** Something speaks against "every day", and nobody understood it. Every answer says all of what it does, and each day stands last. */
export function howOften(all: Deed[], words: string, h: Hands, v: Voice, like?: string[], month = false): NonNullable<Answer['question']> {
  const bare = all.map((d) => { const { days: _, repeat: __, when: { day: ___, untilDay: ____, ...when }, ...rest } = d; return { ...rest, when } as Deed; }), time = timesOf(all, h), thing = cap(all[0].dose || all[0].what), start = all.map((d) => since(d, h)).sort().at(-1)!;
  const as = (key: string, how: Pick<Deed, 'repeat' | 'days'>): Option => { const deeds = bare.map((d) => counted({ ...d, ...how }, how.days ? start : since(d, h))); return { key, label: does(time, deeds[0], h, v), deeds, ...(like?.length ? { time: { like } } : {}) }; };
  // A day of the month that nobody could place: every day that a button could say would be a guess, and for some tablets a wrong day is dangerous. So the day is asked for, and none is offered (#149).
  if (!END_SAID.test(words) && eachMonth(words, month)) { const p: Extract<Pending, { need: 'time' }> = { deed: { ...bare[0], ...(all[0].days?.months ? { days: { months: all[0].days.months } } : {}) }, need: 'time', month: true, ...(bare.length > 1 ? { beside: bare.slice(1) } : {}), rings: [] }; return { text: `${say('notUnderstood', { words }, plainVoice(v))} ${say('whichMonthDay', { thing, time }, plainVoice(v))}`, rings: [], aside: words, pending: p, options: none(p, v) }; }
  const p: Extract<Pending, { need: 'time' }> = { deed: bare[0], need: 'time', often: words, rings: [] }; if (!END_SAID.test(words) && (YEARLY.test(words) || MONTHLY.test(words) || month || SPAN.test(words))) return { text: `${say('notUnderstood', { words }, plainVoice(v))} ${say('ringsNot', {}, plainVoice(v))}`, rings: [], aside: words, pending: p, options: none(p, v) };
  return { text: `${say('notUnderstood', { words }, plainVoice(v))} ${say('howOften', { thing, time }, plainVoice(v))}`, rings: [], aside: words, pending: p, options: END_SAID.test(words) ? [((o) => ({ ...o, label: say('noEnd', { days: o.label }, v) }))(as('daily', { repeat: 'daily' })), ...none(p, v)] : [as('week', { repeat: 'weekly', days: { weeks: 1 } }), as('weeks', { repeat: 'weekly', days: { weeks: 2 } }), as('month', { repeat: 'monthly', days: { months: 1 } }), as('daily', { repeat: 'daily' }), ...none(p, v)] };
}
/** "Set a reminder", "can you set": the verb, and not September, which is "set" in Portuguese and Italian. */
const SETS = /(?<!\p{L})(?:^|(?:please|pls|can you|could you|will you|to|and)\s+)set(?=$|,|\s+(?:up|an?|the|my|me|reminders?|alarms?|daily)(?!\p{L}))/giu;
/** "From today", "now": a course begins with the next dose anyway, so these words leave no day in doubt, unless another one is named beside them: "today at 5 and from tomorrow at 9". */
const FROM_NOW = /(?<!\p{L})(?:(?:from|starting|beginning|start) (?:from )?)?(?:today|now)(?!\p{L}| (?:till|until|to)(?!\p{L}))/giu;
const ofCalendar = (x: string): boolean => CALENDAR.test(x) || monthNamed(x), monthNamed = (x: string): boolean => x.split(/[^\p{L}]+/u).some((w) => w.length > 2 && monthOf(w) !== undefined);
/** Words of the calendar. Where nobody understood them, every day that a button could say would be a guess: "at month end", "two days before", "except February", "starting January" (#149). */
const CALENDAR = /(?<!\p{L})(?:\d{1,2}(?:st|nd|rd|th)|(?:day|date|week|month|year)s?|first|last|end|before|after|except|starting|from|until|din|mahin\p{L}*|hafte|saal|d[ií]a|mes|mês|jour|mois|tag|monats?|giorno|mese)(?!\p{L})|दिन|महीन|रोज|రోజు|నెల/iu;
/** "Today at 17:00, tomorrow at 09:00", with the names where there are two. */
export const sayDays = (deeds: Deed[], h: Hands, v: Voice): string => { const many = new Set(deeds.map((d) => d.dose)).size > 1; return cap(deeds.map((d) => `${many ? `${d.dose} ` : ''}${whenText(d.when, h, v)}`).join(', ')); };
/** "In an hour", "after 30 minutes", "ek ghante mein": it is the hour, and it was read as one. */
const SOON = /(?<!\p{L})(?<!(?:har|every|each|cada|alle|ogni|toutes les) )(?:(?:in|after|en|dentro de|em|dans|tra|fra|nach) (?:\d+|an?|one|two|three|half an?|half|una?|media|uma|une|deux|eine[rn]?|zwei|un['’]|due|dos|dois) ?(?:hours?|hrs?|minutes?|mins?|horas?|minutos?|heures?|stunden?|minuten?|or[ae]|minuti)|(?:\d+|ek|do|teen|aadhe|adhe) (?:ghant[ea]|minute?) (?:mein|me|baad|ke baad))(?!\p{L})/giu;
/** "Next Sunday" is a day, and not the "next" of what is for now. */
const NEXT_DAY = /(?<!\p{L})next (?=(?:mon|tues|wednes|thurs|fri|satur|sun)day|week|month)/giu;
/** The days that the whole sentence says. A piece that was about something else may have held them for both: "every Sunday call Asha at 9 pm, and take Methotrexate at 8 pm". */
const daysIn = ({ days, often, last, once }: Apart): Partial<Apart> => ({ ...(days ? { days } : {}), ...(once ? { once } : {}), ...(often ? { often } : {}), ...(last ? { last } : {}) });
/** What a model made of a medicine is held against the gate (gate.ts), which takes the person's own words apart: a no, one date, an end, every hour, how much, whose it is, how many medicines, and what nobody understood.
 *  Where the two do not say the same, the phone's own road answers for the medicines of this sentence. So one sentence has one answer, whoever read it, and a model can only make it more careful.
 *  undefined: they agree, and what was read stands. */
export async function secondLook(whole: string, acts: Act[], own: Act[], h: Hands, each?: Own, beside?: string): Promise<{ deeds: Deed[]; a: Answer } | undefined> {
  const said = owned(whole, firstNames(h.me));
  if (NO_HOURS.test(said)) return undefined; const { takenApart } = await gate(), me = h.me, meds = me.medicines ?? [], names = namesOf(me), today = me.today, small = (t: string) => plainWords(t).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [], drug = (t: string) => saysMedicine(t) || namesOne(t) || namedIn(t, meds).length > 0;
  const others = new Set(acts.filter((a) => !own.includes(a)).flatMap((a) => [a.what, a.gloss, a.who, a.amount]).flatMap(small).filter((w) => w.length > 1)), mine = new Set(own.flatMap((a) => [a.what, a.gloss]).flatMap(small));
  // Several medicines, each with its own words, and nothing behind them that may be meant for all: each is looked at alone. Put together, two rhythms side by side are one that nobody understands (#110).
  if (each && own.length > 1 && !each.tail) {
    const its = own.map((a) => each[acts.indexOf(a)] ?? ''), free = (await Promise.all(own.map((a) => daysWords(a, said, each, acts.indexOf(a), h)))).every((x) => x !== said);
    if (free && (await Promise.all(own.map((a, i) => secondLook(its[i], [a], [a], h)))).every((x) => !x)) return undefined;
  }
  // `heard`: a no is heard only beside a name that is known, so a name that only the reader took for a medicine is told to the gate (#152).
  // A piece of the sentence about something else that was read has its own place: "and paid 600 for dinner".
  // Where it is known whose words are whose, it is the medicines' own ones, and what stands behind them all.
  const words = each && own.every((a) => each[acts.indexOf(a)]) ? [...own.map((a) => each[acts.indexOf(a)]!), ...(each.tail && !own.includes(acts[each.last!]) ? [each.tail] : [])].join(', ') : undefined, part = words ?? (others.size ? said.split(JOINED).filter((x) => drug(x) || !small(x).some((w) => others.has(w))).join(', ') : said), soon = part.replace(SOON, ' ') !== part || onlyNow(!words && (await import('./own-words.ts')).DAILY.test(part) ? said : said.replace(NEXT_DAY, ' ')), apartWith = (more: typeof meds) => takenApart(part.replace(SOON, ' '), today, [...meds, ...more], names), known = apartWith([]), heard = known.refused === 'none' && saysNo(plainWords(part)) ? apartWith(own.map((a) => ({ id: '', name: a.what.replace(/^take /i, '') }))) : known, left = heard.refused === 'none' ? known : heard, kept = words ? (await Promise.all(own.map((a) => daysWords(a, said, each, acts.indexOf(a), h)))).every((x) => x !== said) : !!(left.days || left.often || left.last || left.step || left.once || (await import('./own-words.ts')).DAILY.test(part)), brought = part === said || kept ? {} : daysIn(takenApart(said, today, meds, names)), date = part === said || kept || Object.keys(brought).length ? undefined : (await daysSaid()).oneDay(said, today)?.day, begins = (await import('./one-take.ts')).DATE_FIRST.test(said) || !!(each?.tail && (await daysSaid()).oneDay(each.tail, today)), dated = own.some((a) => a.day || a.repeat === 'weekly' || a.repeat === 'monthly'), lent = !left.once && (dated || (begins && own.length === 1)) ? brought.once ?? date : undefined, g = { ...left, ...brought, once: left.once ?? lent };
  const over = g.over.split(/,\s*/).filter((piece) => small(piece).some((w) => w.length > 1 && !mine.has(w) && !(soon && /^(?:again|now|once|next|abhi|phir)$/.test(w)))).join(', ');
  const alone = dosesAlone(g.rest, meds, names) ?? dosesAlone(`remind me ${g.rest}`, meds, names), loose = alone?.length === 1 ? alone[0] : alone ? undefined : doseAlone(g.rest, meds, names, true), hours = [...new Map(hoursSaid(g.rest).map((x) => [x.join(), x])).values()], at = own.map((a) => a.time).filter(Boolean);
  const all = plainWords(g.rest).match(/\d+(?:\.\d+)?|[\p{L}\p{M}]+/gu) ?? [], much = all.filter((w, i) => /^\d/.test(w) && (isMeasure(all[i + 1] ?? '') || (+w > 1 && saysMedicine(all[i + 1] ?? '')))).join(' ');
  const drugs = own.map((a) => doseIn({ ...a, repeat: 'daily' }, meds, names)?.name ?? a.what), named = new Set(drugs.map((x) => x.toLowerCase())), days = own.map((a) => (a.repeat ? undefined : resolveDay(a.day, today)?.day));
  // "Take Metformin and Ecosprin every day": two names and no hour. Taken apart by the phone it is one medicine with both names, so each is asked for its hour by itself (#121).
  if (own.length > 1 && named.size === own.length && !hours.length && !at.length && g.refused === 'none' && !over && !g.days && !g.last && !g.step && !g.once && !timesADay(g.rest) && !/\d|(?<!\p{L})(?:half|one|two|three)(?!\p{L})/iu.test(part) && !ownerOf(g.rest)) return undefined;
  const same = g.refused === 'none' && !over && !g.last && !g.step && (soon || !g.once || days.every((d) => d === g.once)) && (!alone || alone.length <= named.size)
    // Every hour that was said is there. One that may be of the morning or of the evening is asked about further on.
    && (soon || hours.length < 2 || (at.length >= hours.length && hours.every((x) => at.some((t) => x.includes(t))))) && (hours.length > 0 || own.length === 1 || !alone)
    // The hour, the day and the rhythm are the person's words as well. Where the phone reads an hour surely, another one is wrong, even if the figure fits both; a day nobody said was not said; and an hour of today that is past is asked about.
    && (soon || ((alone ?? (loose ? [loose] : [])).every((d) => !d.act.time || own.some((x) => x.time === d.act.time && small(x.what).some((w) => small(d.act.what).some((y) => y === w)))) && own.every((x) => (!!g.days || !x.repeat || x.repeat === 'daily') && (!!g.days || !!g.once || !x.day || !x.repeat)) && !(g.once === today && at.some((t) => t <= me.now.slice(11, 16)))))
    && (alone && alone.length > 1 ? true : drugs.every((x) => wholeName(`${loose?.act.what ?? ''} ${much}`, x, meds, much))) && (loose || !ownerOf(g.rest) || drugs.some((x) => ownerOf(x)));
  if (same) return undefined;
  const deeds: Deed[] = [], dry: Hands = { ...h, async commit(all) { deeds.push(...all); return { change: '' }; } };
  if (typeof g.refused === 'string' && g.refused !== 'none') return { deeds, a: await besideNo(said, h, own.map((a) => a.what.replace(/^take (?:my )?/i, ''))) ?? { ...nothing(''), line: asBefore(said, h) } };
  // "Telma H" is read as "Telma" on the phone alone. Beside the other one that would be one question for two tablets, so the longer name that was said stands.
  const short = loose?.act.what.toLowerCase(), longer = short && beside?.toLowerCase().startsWith(`${short} `) ? beside : undefined;
  const a = await aboutDose(part, dry, { ...g, over }, longer ?? (alone || loose || drug(g.rest) ? undefined : drugs[0]), beside);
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
const ANY_NO = /(?<!\p{L})(?:no|not|never|don['’]?t|without|skip|stop\p{L}*|instead|only|nahi|nahin|mat|band|sirf|kein\p{L}*|nicht|nur|statt|pas|sans|seulement|sin|solo|deja\p{L}*|sem|só|senza|non|niente)(?!\p{L})/iu;
/** Nobody can tell how far the no reaches, so it is asked with every name. Until then none of them rings. */
async function whichDose(parts: string[], whole: string, h: Hands): Promise<Answer> {
  const { withoutAsking } = await gate();
  const v = voiceFor(h.me.address, whole), each = parts.flatMap((x) => x.split(/(?<=\p{L}{3})[.;]\s+/u)), options = each.flatMap((x) => {
    const words = withoutAsking(x).replace(/^(?:no|not|don'?t take|do not take|skip|stop|nahi|mat|kein\p{L}*|pas de|sin|sem|senza|niente)\s+(?:the |my )?/iu, ''), one = doseAlone(words, h.me.medicines, namesOf(h.me), true), name = one?.act.what ?? (words.replace(/,? (?:(?:at|um|a las|às|à|alle) )?\d.*$/iu, '') || words), hours = [...new Set((one?.hours.length ? one.hours : hoursSaid(words)).flat())].slice(0, 2);
    return hours.map((at) => { const deed = atHour({ do: 'task', what: name, dose: name, when: {} }, at, h); return { label: `${cap(name)}, ${does(h.f.clock(`${h.me.today}T${at}`), deed, h, v)}`, deeds: [deed] }; });
  }).slice(0, 5).map((o, i) => ({ key: `w${i}`, ...o }));
  // "Stop Metformin, take Telma at 9 am and Ecosprin at 9 pm": two that nobody said no to. With one button for each, the other one would be lost (#164).
  const n = options.length; if (n > 1 && new Set(options.map((o) => o.deeds[0].dose)).size === n && each.filter((x) => hoursSaid(x).length).length === n && !each.some((x) => hoursSaid(x).length && ANY_NO.test(x))) options.unshift({ key: 'both', label: `${say(n > 2 ? 'allOfThem' : 'bothOf', {}, v)}: ${options.map((o) => o.label).join('; ')}`, deeds: options.flatMap((o) => o.deeds) }); const p: Extract<Pending, { need: 'time' }> = { deed: { do: 'task', what: whole, dose: whole, when: {} }, need: 'time', rings: [] };
  return { ...nothing(blank(whole)), state: 'asking', question: { text: say('ringsWhich', {}, plainVoice(v)), options: [...options, ...none(p, v)], rings: [], aside: whole } };
}
/** "Is this your Vitamin D, or a new one?" Both names in full, and nothing is filed for either until then. */
export function thisOrNew(d: Deed, deeds: Deed[], like: string[], every: boolean, v: Voice): NonNullable<Answer['question']> {
  const name = cap(d.dose ?? d.what), as = (n: string): Deed[] => deeds.map((x) => ({ ...x, dose: n, what: n })), time = every ? { time: { every: true as const } } : {};
  return { text: like.length === 1 ? say('thisOrNew', { thing: like[0] }, plainVoice(v)) : say('oneOrNew', {}, plainVoice(v)), rings: [...new Set(deeds.flatMap((x) => (x.when.at ? [x.when.at] : [])))],
    options: [...like.map((n, i) => ({ key: `s${i + 1}`, label: n, deeds: as(n), ...time })), { key: 'new', label: say('aNewOne', { thing: name }, v), deeds, ...time }, { key: 'none', label: say('noReminder', {}, v), stands: true }] };
}
/** "Tablet", and nothing says which. */
export function whichTablet(said: string, v: Voice): { text: string; options: Option[]; rings: string[] } { const word = said.normalize('NFC').match(/[\p{L}\p{M}]+/gu)?.find(tabletWord) ?? 'tablet'; return { text: say('isMedicine', { thing: word }, plainVoice(v)), options: [{ key: 'yes', label: say('yesMedicine', {}, v), tablet: 'medicine' }, { key: 'no', label: say('noMedicine', {}, v), tablet: 'device' }], rings: hourMarked(said) ? [...new Set(hoursIn(said, partSaid(said)).flat())] : [] }; }
