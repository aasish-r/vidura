// A medicine that rings already, and an hour that it does not ring at (L1's find after #69): "Move my BP tablet to 8 am" made two of one, and nothing said so.
// One that is moved is moved, and anything else is asked: instead, or as well? It stands before everything that is filed, whoever read the sentence and whichever button was tapped.
import { addDays, fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { likeness } from './alike.ts';
import { whenText } from './confirm.ts';
import type { Asks, Dose, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { leftOut, namedIn } from './medicine.ts';
import { partOf } from './daywords.ts';
import { hoursIn, partSaid } from './which.ts';

/** They said themselves that it is one more. "Second" and "another" are not among them: "every second week". */
const MORE = /(?<!\p{L})(?:also|too|as well|additionally|one more|bhi|aur ek|tambi[eé]n|tamb[eé]m|aussi|auch|anche|भी)(?!\p{L}|\p{M})/iu;
const mins = (at: string): number => +at.slice(0, 2) * 60 + +at.slice(3), apart = (a: string, b: string): number => { const d = Math.abs(mins(a) - mins(b)); return Math.min(d, 1440 - d); };
/** Of two hours, one is meant without a word when it is this near and the next one is this much further. */
const NEAR = 120, FURTHER = 240;

const THERE = {
  all: ['{thing} rings at {time} already. Shall the one of {other} stop?', '{thing} {time} par pehle se bajti hai. Kya {other} wali band karun?', '{thing} ya suena a las {time}. ¿Termino la de las {other}?', '{thing} já toca às {time}. Encerro a das {other}?', "{thing} sonne déjà à {time}. J'arrête celui de {other} ?", '{thing} klingelt schon um {time}. Soll die von {other} enden?', '{thing} suona già alle {time}. Chiudo quella delle {other}?'],
  off: ['{thing} at {time} is off until {day}. Shall it start again?', '{thing} {time} wali {day} tak band hai. Kya phir se shuru karun?', '{thing} de las {time} no suena hasta {day}. ¿Empieza otra vez?', '{thing} das {time} não toca até {day}. Começa de novo?', '{thing} de {time} ne sonne pas avant {day}. On recommence ?', '{thing} um {time} klingelt erst wieder {day}. Soll es wieder anfangen?', '{thing} delle {time} non suona fino a {day}. Ricomincia?'],
  today: ['{thing} rings at {time} already. Shall I leave out the one of {other} today?', '{thing} {time} par pehle se bajti hai. Kya aaj {other} wali chhod dun?', '{thing} ya suena a las {time}. ¿Omito hoy la de las {other}?', '{thing} já toca às {time}. Pulo hoje a das {other}?', "{thing} sonne déjà à {time}. Je saute celui de {other} aujourd'hui ?", '{thing} klingelt schon um {time}. Soll ich heute die von {other} auslassen?', '{thing} suona già alle {time}. Salto oggi quella delle {other}?'],
};
/** "Only at night", "sirf raat ko", "nur noch abends", "at 8 pm only": the word stands right beside the hour or the part of the day. "Only with food" and "only one" say nothing about hours. */
const ONLY = /^(?:only|just|sirf|bas|keval|solo|s[oó]lo|solamente|somente|s[oó]|apenas|seulement|nur|soltanto|सिर्फ|केवल|बस)$/iu, BETWEEN = /^(?:at|in|the|noch|a|à|la|las|le|de|da|do|por|am|um|alle|di|del|every|each|ab|now)$/iu;
export function onlyThen(said: string): boolean {
  const t = said.normalize('NFC').match(/[\p{L}\p{M}]+|\d+(?::\d+)?/gu) ?? [], then = (w: string | undefined): boolean => !!w && (/^\d/.test(w) || !!partOf(w));
  return t.some((w, i) => { if (!ONLY.test(w)) return false; let k = i + 1; while (k < i + 4 && BETWEEN.test(t[k] ?? '')) k++; return (then(t[k]) && !/^(?:tablets?|pills?|goli|mg|ml|days?|din)$/i.test(t[k + 1] ?? '')) || (i === t.length - 1 && (then(t[i - 1]) || (/^(?:am|pm|baje|uhr)$/i.test(t[i - 1] ?? '') && then(t[i - 2])))); });
}
/** "Only at night", and it rings at night already: each of its other hours is asked about, one after the other, whoever read the sentence. Else the answer names the night, and the one of the afternoon rings on unsaid (#167, K). */
function restStops(deeds: Deed[], said: string, h: Hands, v: Voice): { question: Asks; rest: Deed[] } | undefined {
  if (!onlyThen(said)) return undefined; const d = deeds.find((x) => x.dose && x.when.at && !x.when.day && !x.beside && !x.replaces && !x.days && (x.do === 'move' || x.do === 'correct' || (x.do === 'task' && x.repeat === 'daily'))); if (!d || deeds.some((x) => x !== d && x.dose && fold(x.dose) === fold(d.dose!))) return undefined;
  const rings = ringsOf(h, new Set([fold(d.dose!)])), far = (m: Ring) => apart(m.at, d.when.at!), byNear = [...rings].sort((a, b) => far(a) - far(b)),
    // "Only at 9 pm", and it rings at 14:00 and 20:00: the near one goes there first, and then the other is asked about.
    there = rings.find((m) => m.at === d.when.at) ?? (d.do === 'move' && byNear.length > 1 && far(byNear[0]) <= NEAR && far(byNear[1]) >= FURTHER ? byNear[0] : undefined), goes = !!there && there.at !== d.when.at, others = rings.filter((m) => m !== there && m.at !== d.when.at); if (!there?.daily || !others.length || h.stands?.(there.id)?.last) return undefined;
  const next = h.stands?.(there.id)?.turns.filter((t) => !t.over).map((t) => t.day).sort()[0]; if (next && next > addDays(h.me.today, 1)) return undefined;
  const tongue = v.other ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0, clock = (x: string) => h.f.clock(`${h.me.today}T${x}` as Dose['at']), leave = { key: 'leave', label: say('leaveIt', {}, v) };
  const [first, ...more] = others.map((m): Asks => ({ text: THERE.all[tongue].replace('{thing}', () => there.name).replace('{time}', clock(d.when.at!)).replace('{other}', clock(m.at)), options: [{ key: 'stop', sure: true, label: say('endIt', {}, v), deeds: [{ do: 'drop', what: d.dose!, dose: d.dose!, id: m.id, replaces: m.id, rests: [d.when.at as Ring['at']], when: { at: m.at } }] }, leave] }));
  return { rest: deeds.flatMap((x) => (x !== d ? [x] : goes ? [{ ...d, ...insteadOf(there, d, h) }] : [])), question: more.length ? { ...first, next: more } : first };
}
/** Moved to an hour at which the same medicine rings already: two tablets would ring as one, and one "Took it" would leave the other (#86). It is never done, and asked. No native speaker has read these lines. */
function twoAtOnce(deeds: Deed[], h: Hands, v: Voice): { question: Asks; rest: Deed[] } | undefined {
  const tongue = v.other ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0, moves = deeds.filter((d) => (d.do === 'move' || d.do === 'correct') && d.dose && d.when.at);
  for (const d of moves) {
    // Two hours of one medicine are moved in one sentence: each is asked by the other's place, and none is ended for the other.
    if (moves.some((x) => x !== d && fold(x.dose!) === fold(d.dose!))) continue; const mine = (h.me.medicines ?? []).filter((m) => fold(m.name) === fold(d.dose!)), at = d.when.at!, today = !!d.when.day; if (today && d.when.day !== h.me.today) continue;
    const all: { id: string; at: string }[] = today ? mine.flatMap((m) => m.doses ?? []).filter((x) => !x.took) : mine.filter((m) => m.at).map((m) => ({ id: m.id, at: m.at! })), off = all.filter((x) => x.at.slice(-5) !== at), from = all.find((x) => x.id === (today ? d.turn?.id : d.replaces)) ?? (!today && !d.replaces && off.length === 1 ? off[0] : undefined), there = all.find((x) => x !== from && x.at.slice(-5) === at); if (!from || !there || from.at.slice(-5) === at) continue;
    const clock = (x: string) => h.f.clock((x.length > 5 ? x : `${h.me.today}T${x}`) as Dose['at']), rests = all.filter((x) => x !== from && (!today || x.at > h.me.now)).map((x) => x.at.slice(-5) as NonNullable<Medicine['at']>), base = { do: 'drop' as const, what: d.dose!, dose: d.dose!, id: from.id.split('@')[0], rests };
    // The one that rings there is left out for some days: ending this one would leave silence. Whether that one starts again is asked instead.
    const next = today ? undefined : h.stands?.(there.id)?.turns.filter((t) => !t.over).map((t) => t.day).sort()[0], leave = { key: 'leave', label: say('leaveIt', {}, v) }; if (next && next > h.me.today && (next > addDays(h.me.today, 1) || `${h.me.today}T${there.at}` > h.me.now) && mine.find((m) => m.id === there.id)?.daily && !mine.find((m) => m.id === there.id)?.doses?.length)
      return { rest: deeds.filter((x) => x !== d), question: { text: THERE.off[tongue].replace('{thing}', () => d.dose!).replace('{time}', clock(there.at)).replace('{day}', whenText({ day: next }, h, { ...v, address: '' })), options: [{ key: 'again', label: say('yesMedicine', {}, v), deeds: [{ do: 'task', what: d.dose!, dose: d.dose!, id: there.id, resumes: true, repeat: 'daily', when: { at: there.at as NonNullable<Medicine['at']> } }] }, leave] } };
    return { rest: deeds.filter((x) => x !== d), question: { text: THERE[today ? 'today' : 'all'][tongue].replace('{thing}', () => d.dose!).replace('{time}', clock(there.at)).replace('{other}', clock(from.at)), options: [{ key: 'stop', sure: true, label: say(today ? 'yesMedicine' : 'endIt', {}, v), deeds: [today ? { ...base, turn: { id: from.id, at: from.at as Dose['at'] }, when: { day: h.me.today } } : { ...base, replaces: from.id, when: { at: from.at as NonNullable<Medicine['at']> } }] }, leave] } };
  } return undefined;
}

/** "Move Metformin to 6 am and Thyronorm to 9 pm", and a reader changed the two round: each hour stands beside another name than the reader gave it to. Nobody here decides who is right, and each tap says all that it does (#86, row 6). Where a part of the sentence has no hour of its own ("Metformin and Thyronorm to 9 pm"), or the reader's hour stands in it, there is nothing to ask. */
function changedRound(deeds: Deed[], said: string, h: Hands, v: Voice): { question: Asks; rest: Deed[] } | undefined {
  const all = deeds.filter((d) => (d.do === 'move' || d.do === 'correct') && d.dose && d.when.at && !d.picked); if (new Set(all.map((d) => fold(d.dose!))).size < 2) return undefined;
  const parts = said.split(/[,;]|(?<!\p{L})(?:and|aur|y|e|et|und)(?!\p{L})/iu), own = all.map((d) => { const of = parts.filter((x) => namedIn(x, [{ id: d.id ?? '', name: d.dose! }]).length); return of.length === 1 ? hoursIn(of[0]).flat() : []; });
  if (!all.some((d, i) => own[i].length && !own[i].includes(d.when.at!) && own.some((o, k) => k !== i && o.includes(d.when.at!)))) return undefined;
  const put = all.map((d, i): Deed => { const at = own[i].includes(d.when.at!) ? d.when.at : all.map((x) => x.when.at!).find((x) => own[i].includes(x)) ?? (own[i].length === 1 ? own[i][0] as typeof d.when.at : undefined); return { ...d, when: { ...d.when, ...(at ? { at } : {}) } }; });
  const ways = [put, all].map((x, i) => ({ key: `w${i + 1}`, label: x.map((d) => `${d.dose}, ${h.f.clock(`${h.me.today}T${d.when.at!}`)}`).join('; '), deeds: x.map((d): Deed => ({ ...d, picked: true })) }));
  return { rest: deeds.filter((d) => !all.includes(d)), question: { text: say('whichOne', {}, { ...v, address: '' }), options: [...ways.filter((x, i) => ways.findIndex((y) => y.label === x.label) === i), { key: 'leave', label: say('leaveIt', {}, v) }] } };
}

type Ring = Medicine & { at: NonNullable<Medicine['at']> };
const ringsOf = (h: Hands, names: Set<string>): Ring[] => [...new Map((h.me.medicines ?? []).filter((m): m is Ring => !!m.at && names.has(fold(m.name))).map((m) => [m.id, m])).values()].sort((a, b) => (a.at < b.at ? -1 : 1));
/** It is meant for good, and not for one evening. */
const EVER = /(?<!\p{L})(?:every|each|daily|always|from now on|from tomorrow|for good|permanently|roz|rozana|har|hamesha)(?!\p{L})/iu;
type Single = { id: string; day: NonNullable<Deed['when']['day']>; at: Dose['at'] };
/** What is ahead of a medicine at another hour than its usual one: set for one day, or moved there. */
const singles = (h: Hands, names: Set<string>): Single[] => [...new Map((h.me.medicines ?? []).filter((m) => names.has(fold(m.name))).map((m) => [m.id, m])).values()].flatMap((m) => (h.stands?.(m.id)?.turns ?? []).flatMap((t) => (t.at && t.at.slice(-5) !== m.at ? [{ id: t.id, day: t.day, at: t.at }] : []))).sort((a, b) => (a.at < b.at ? -1 : 1));
/** The ones that the words mean by an hour or by a part of the day. `not`: the hour it goes to, which is no word for where it is. Undefined: they say neither. */
function meantBy<T extends { at: string }>(all: T[], said: string, not?: string): T[] | undefined {
  // "Shaam wali Metformin raat 9 baje kar do": what stands before "wali" says which one (#86, row 18).
  const from = not ? /^.*?(?<!\p{L})(?:wali|vali|waali|वाली)(?!\p{L}|\p{M})/iu.exec(said)?.[0] ?? said.replace(/(?<!\p{L})(?:to|instead|ko)(?!\p{L}).*$/iu, '') : said, hours = hoursIn(from).filter((x) => !not || from !== said || !x.includes(not)); if (hours.length) return all.filter((x) => hours.some((y) => y.includes(x.at.slice(-5))));
  const part = partSaid(from); return part && (!not || from !== said) ? all.filter((x) => { const n = +x.at.slice(-5, -3); return part === 'morning' ? n >= 4 && n < 12 : part === 'afternoon' ? n >= 11 && n < 18 : n >= 16 || n < 4; }) : undefined;
}
/** Which dose or which hour is stopped, left out, moved or put right (#73). The hour or the part of the day that was said chooses it. Where that is not clear it is asked, and nothing is taken for it that is only near. */
function chosen(deeds: Deed[], said: string, h: Hands, v: Voice): { deeds: Deed[] } | { question: Asks; rest: Deed[] } {
  const d = deeds.find((x) => x.dose && !x.turn && !x.replaces && !x.pause && !x.all && ((x.do === 'log' && x.left) || x.do === 'drop' || (x.do === 'move' && x.when.at) || (x.do === 'correct' && x.when.at))); if (!d) return { deeds };
  const names = new Set([fold(d.dose!)]), quiet = { ...v, address: '' }, today = !!d.when.day, clock = (at: string) => h.f.clock((at.length > 5 ? at : `${h.me.today}T${at}`) as Dose['at']), put = (x: Deed): Deed[] => deeds.map((y) => (y === d ? x : y)), label = (at: string) => `${d.dose}, ${clock(at)}`;
  const ask = (list: { at: string }[], as: (x: never) => Deed, all?: Deed, none = false): { question: Asks; rest: Deed[] } => ({ rest: deeds.filter((x) => x !== d), question: { text: none ? say('otherThen', { thing: d.dose! }, quiet) : say('whichOne', {}, quiet), options: [...list.slice(0, 4).map((x, i) => ({ key: `d${i + 1}`, label: label(x.at), deeds: [{ ...as(x as never), picked: true as const }] })), ...(all ? [{ key: 'all', label: say('allOfThem', {}, v), deeds: [{ ...all, all: true as const }] }] : []), { key: 'leave', label: say('leaveIt', {}, v) }] } });
  if (today) {
    if (d.when.day !== h.me.today) return { deeds };
    const all = [...new Map((h.me.medicines ?? []).filter((m) => names.has(fold(m.name))).flatMap((m) => m.doses ?? []).map((x) => [x.id, x])).values()].sort((a, b) => (a.at < b.at ? -1 : 1)), open = all.filter((x) => !x.took); if (!open.length) return { deeds };
    const as = (x: Dose): Deed => { const rests = open.filter((y) => y !== x && y.at > h.me.now).map((y) => y.at.slice(-5) as NonNullable<Medicine['at']>); return { ...d, turn: { id: x.id, at: x.at }, ...(all.length > 1 && rests.length ? { rests } : {}) }; };
    // "Every day at 8 pm", then "No, today at 9 pm", and this one is tapped: today's alone goes there. As a correction it would be every day's, which is refused, and the button did nothing (#86, row 40).
    const tapped = (x: Dose): Deed => ({ ...as(x), ...(d.do === 'correct' && !d.repeat && (!d.what || fold(d.what) === fold(d.dose!)) && d.when.at ? { do: 'move' as const, what: d.dose! } : {}) });
    const by = meantBy(all, said, d.do === 'move' ? d.when.at : undefined), fits = by?.filter((x) => !x.took); if (by) return fits!.length === 1 && by.length === 1 ? { deeds: put(as(fits![0])) } : ask(fits!.length ? fits! : open, tapped, undefined, !by.length && open.length === 1);
    // "I skipped it" is about the last one that was due. "Skip it" can be the one that is due and the one that comes.
    const due = open.filter((x) => x.at <= h.me.now); if (open.length === 1) return { deeds: put(as(open[0])) }; if (d.do === 'log' && leftOut(said) && due.length) return { deeds: put(as(due.at(-1)!)) }; return ask(open, tapped);
  }
  const rings = ringsOf(h, names), by = meantBy(rings, said, d.do === 'drop' ? undefined : d.when.at);
  const ever = !!d.repeat || EVER.test(said);
  // "The evening one", and a single evening has one: that one is meant and the daily one stays (#86, row 13). It is asked where one that rings every day fits as well, where "every day" was said, and where the new hour is over: that evening would be silent.
  if (rings.length && by && d.do !== 'drop' && !(ever && by.length)) {
    const once = meantBy(singles(h, names), said, d.when.at) ?? [], on = ({ id, day, at }: Single): Deed => ({ ...d, when: { ...d.when, day }, turn: { id, at } }), day = (x: Single) => whenText({ day: x.day }, h, quiet), good = once.filter((x) => `${x.day}T${d.when.at}` > h.me.now);
    if (once.length === 1 && good.length && !by.length && !ever) return { deeds: put(on(once[0])) };
    if (once.length) return { rest: deeds.filter((x) => x !== d), question: { text: say('whichOne', {}, quiet), options: [...good.slice(0, 3).map((x, i) => ({ key: `s${i + 1}`, label: `${label(x.at)}, ${day(x)}`, deeds: [{ ...on(x), picked: true as const }] })), ...(by.length ? by : rings).slice(0, 4).map((m, i) => ({ key: `d${i + 1}`, label: `${d.dose}, ${m.says ?? clock(m.at)}`, deeds: [{ ...d, replaces: m.id, picked: true as const }] })), { key: 'leave', label: say('leaveIt', {}, v) }] } };
  }
  if (!rings.length || (d.do !== 'drop' && rings.length === 1)) return { deeds };
  const as = (m: Ring): Deed => ({ ...d, replaces: m.id, ...(d.do === 'drop' ? { when: { ...d.when, at: m.at }, ...(rings.length > 1 ? { rests: rings.filter((x) => x !== m).map((x) => x.at) } : {}) } : {}) });
  if (by?.length === 1) return { deeds: put(as(by[0])) }; if (d.do === 'drop') return by ? ask(by.length ? by : rings, as, rings.length > 1 ? d : undefined) : { deeds };
  if (by?.length) return ask(by, as); return { deeds };
}

/** This hour of it goes to the one of `d`. Moved to eight in the morning at ten: tonight's would be gone, and nobody told. It stays for today (deeds.ts does it), and the line says so. One o'clock at night is this night's, so nothing stays for it: that would be two in four hours. But a weekly one has none tomorrow, and tonight's would be a week's dose that nobody misses: it stays. */
function insteadOf(m: Ring, d: Deed, h: Hands): Partial<Deed> {
  const o = m.doses?.find((x) => x.id.startsWith(m.id) && !x.took && x.at > h.me.now); return { replaces: m.id, ...(d.when.at! <= h.me.now.slice(11, 16) && o && (d.when.at! >= '04:00' || !h.stands?.(m.id)?.turns.some((t) => t.day === addDays(h.me.today, 1))) ? { stays: o.at.slice(-5) as Ring['at'] } : {}) };
}
/** The deeds as they may be filed, or the question that comes first. `rest`: what else the sentence holds, and is filed meanwhile. */
export function otherHour(given: Deed[], said: string, h: Hands, v: Voice, days?: typeof import('./keeps-days.ts')): { deeds: Deed[] } | { question: Asks; rest: Deed[] } | { kept: string; rest: Deed[] } {
  // "Methotrexate 10 mg", and "Methotrexate" is on record: one medicine, so its hour and its days are asked about, and no second one is made that rings every day beside the weekly one (#95, a).
  const on = [...new Map((h.me.medicines ?? []).filter((m) => m.at).map((m) => [fold(m.name), m.name])).values()]; given = given.map((d) => { if (!d.dose || (d.do !== 'task' && d.do !== 'event') || d.beside || on.some((n) => fold(n) === fold(d.dose!))) return d; const its = on.filter((n) => likeness(d.dose!, n, true) === 'same'); return its.length === 1 ? { ...d, dose: its[0] } : d; });
  // A button that was tapped late: the hour it names is over, and that dose would be silent. Nothing is moved, and the next hours of that evening are offered.
  const late = given.find((d) => d.picked && d.turn && (d.do === 'move' || d.do === 'correct') && d.when.day && d.when.at && `${d.when.day}T${d.when.at}` <= h.me.now && h.me.medicines?.some((m) => m.doses?.some((x) => x.id === d.turn!.id && !x.took))); if (late) {
    const n = h.me.now.startsWith(late.when.day!) ? Math.ceil((mins(h.me.now.slice(11, 16)) + 1) / 30) * 30 : 1440, next = [n, n + 30, n + 60].filter((x) => x < 1440).map((x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` as NonNullable<Medicine['at']>);
    return { rest: given.filter((d) => d !== late), question: { text: say('whatTime', { thing: late.dose ?? late.what }, { ...v, address: '' }), options: [...next.map((at, i) => ({ key: `n${i + 1}`, label: h.f.clock(`${late.when.day!}T${at}`), deeds: [{ ...late, when: { ...late.when, at } }] })), { key: 'leave', label: say('leaveIt', {}, v) }] } };
  }
  const round = changedRound(given, said, h, v) ?? restStops(given, said, h, v); if (round) return round;
  // "No, at nine" right after it: the record says that it is a medicine.
  const which = chosen(given.map((d) => { const m = d.do === 'correct' && !d.dose && d.when.at ? h.me.medicines?.find((x) => x.id === d.id) : undefined; return m ? { ...d, dose: m.name } : d; }), said, h, v); if ('question' in which) return which; const { deeds } = which, two = twoAtOnce(deeds, h, v); if (two) return two;
  const mine = deeds.filter((d) => d.dose && d.when.at && !d.beside && (!d.replaces || d.do === 'move' || d.do === 'correct') && (((d.do === 'move' || d.do === 'correct') && !d.when.day) || ((d.do === 'task' || d.do === 'event') && d.repeat))), names = new Set(mine.map((d) => fold(d.dose!)));
  // Not simply every day's: the hour changes, and its days stay (keeps-days.ts, fetched where one is on record). Without that file nothing is filed. Each medicine of the sentence for itself: beside another one it would be every day's, unasked.
  for (const name of names) {
    const has = ringsOf(h, new Set([name])), of = mine.filter((x) => fold(x.dose!) === name), set = of.filter((x) => x.do === 'task' || x.do === 'event'), daily = of.find((x) => x.do === 'correct' && x.repeat === 'daily' && !x.days && !x.when.untilDay); if ((!set.length && !daily) || !has.some((m) => m.often)) continue; if (!days) throw new Error('its days are not looked after');
    // "No, 10 pm": a reader wrote "daily" beside it, and nobody said so.
    if (daily && !daily.everyDay && !days.everyDaySaid(said)) { const { repeat: _, ...rest } = daily; return otherHour(deeds.map((x) => (x === daily ? rest : x)), said, h, v, days); }
    const kept = days.keepsDays(deeds, set, has, said, h, v, MORE.test(said), (m, x) => insteadOf(m, x, h)); if (kept) return kept;
  }
  if (names.size === 1) return hourOf(deeds, mine, names, h, v, MORE.test(said));
  // Several medicines: each is looked at by itself, and every question it takes is asked, one after the other (#119). Whose "as well" it is in such a sentence nobody knows, so it is asked too.
  const asks: Asks[] = []; let left = deeds;
  for (const own of names) { const of = mine.filter((d) => fold(d.dose!) === own); if (of.some((d) => d.do === 'move' || d.do === 'correct')) continue; const x = hourOf(left, of, new Set([own]), h, v, false); if ('question' in x) { asks.push(x.question); left = x.rest; } }
  return asks.length ? { rest: left, question: { ...asks[0], ...(asks.length > 1 ? { next: asks.slice(1) } : {}) } } : { deeds };
}
/** One medicine that is given an hour, beside the hours it has. `more`: it was said that this one comes on top. */
function hourOf(deeds: Deed[], mine: Deed[], names: Set<string>, h: Hands, v: Voice, more: boolean): { deeds: Deed[] } | { question: Asks; rest: Deed[] } {
  const rings = ringsOf(h, names), fresh = mine.filter((d) => !rings.some((m) => m.at === d.when.at)); if (!rings.length) return { deeds };
  if (!fresh.length) return { deeds };
  const [d] = fresh, moves = d.do === 'move' || d.do === 'correct', clock = (at: string) => h.f.clock(`${h.me.today}T${at}` as `${string}T${string}` as Parameters<Hands['f']['clock']>[0]), quiet = { ...v, address: '' },
    as = (m: (typeof rings)[number]): Deed[] => mine.map((x) => (x === d ? { ...x, ...insteadOf(m, d, h) } : { ...x, beside: true }));
  if (moves) {
    // Which of them goes there was said (`chosen`), or it is the one that is plainly near.
    const near = d.replaces ? rings.filter((m) => m.id === d.replaces) : [...rings].sort((a, b) => apart(a.at, d.when.at!) - apart(b.at, d.when.at!)); if (near.length === 1 || (apart(near[0].at, d.when.at!) <= NEAR && apart(near[1].at, d.when.at!) >= FURTHER)) return { deeds: deeds.map((x) => (x === d ? { ...x, ...insteadOf(near[0], d, h) } : x)) };
  } else if (more) return { deeds };
  const list = rings.map((m) => clock(m.at)).join(', '), at = fresh.map((x) => clock(x.when.at!)).join(', ');
  return { rest: deeds.filter((x) => !mine.includes(x)), question: { text: say(moves ? 'whichMoves' : 'ringsAlready', { thing: d.dose!, times: list, time: at }, quiet), options: [
    ...rings.slice(0, 4).map((m) => ({ key: `i${m.at.slice(0, 2)}${m.at.slice(3)}`, label: say('insteadOf', { time: clock(m.at) }, v), deeds: as(m) })), ...(moves ? [] : [{ key: 'well', label: say('asWell', {}, v), deeds: mine.map((x): Deed => ({ ...x, beside: true })) }]), { key: 'leave', label: say('leaveIt', {}, v) }] } };
}
