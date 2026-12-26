// A medicine that is stopped or left out at another time than now: "Stop Metformin from February", "No Metformin next week", "for three days" (the LEAD's rule of 23 December, as for the days of a medicine that is set).
// It is said back with the first and the last day, and with the day it rings again, and nothing changes before the yes. The days are the person's own words, whatever a reader wrote; what nobody understood is asked and never taken for now.
// It comes with the gate for medicines. No native speaker has read these words.
import { addDays, type Clock, type Day, fold } from '@vidura/core';
import type { Deed } from './acts.ts';
import { HOURS } from './clock.ts';
import { dayIn, offLine, ringsSay } from './confirm.ts';
import { bare, partOf } from './daywords.ts';
import { monthOf } from './day-names.ts';
import { type Place, placesIn } from './days-said.ts';
import type { Answer, Asks, Hands, Medicine, Option } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { ringsOn } from './silent.ts';
import { SMALL as CALM, daySaid, hear, line as sureLine, TODAY } from './stop-sure.ts';
import { namedIn, saysMedicine } from './medicine.ts';
import { takenOff } from './right-one.ts';
import { hoursIn, partSaid } from './which.ts';

/** Ends it, leaves it out, or neither. */
const ENDS = /(?<!\p{L})(?:stop\w*|quit|end|ends|no more|never|not any ?more|discontinue\w*|pause|hold|suspend|band|bandh|roko|rok|aapu|aapeyi|aapey|niruth\w*|nirutt\w*|ఆపు|ఆపెయ్యి|நிறுத்து|बंद|रोको|deja|dejar|para|parar|suspende|arr[eê]te\w*|stoppe\w*|absetzen|setze?|pausier\w*|smett\w*|sospend\w*|interromp\w*)(?!\p{L}|\p{M})/iu;
const LEAVES = /(?<!\p{L})(?:no|not|skip|leave out|without|dont|don't|do not|nahi+n?|mat|chh?od\w*|vaddu|vendam|वद्दु|नहीं|मत|వద్దు|வேண்டாம்|sin|sem|sans|pas|ohne|kein\w*|nicht|senza|niente|nessun\w*|non|salta\w*|pula\w*|saute\w*)(?!\p{L}|\p{M})/iu;
/** Changes nothing about what is stopped, or when. */
const SMALL = new Set([...CALM, ...`im we an to of for on in at just and then will shall want going am is are be take remind me about vidura do dont don t s ring rings ringing dose doses
 ki ka ke kar karo karna karni dena de mujhe se tak liye lena leni leta leti hai hoon hun raha rahi din dino bhi toh
 ni nu ku nunchi varaku kosam cheyyi cheyi ennoda irundhu varai varaikkum edukka edukkala pannu panna
 yo mis los toca del por para durante que viene proximo proxima desde partir hasta tomar tomo eu da no vem ate um uma mes les du des au pendant jusqu prochaine prochain prends plus n meiner der dem ab bis fur nachste nachsten nachster nehme nehmen io gli di dal per fino prossima prossimo prendo prendere this next coming last from until till through onwards starting between whole`.split(/\s+/).map(bare)]), LEAD = /^(?:from|until|till|til|to|through|thru|after|before|starting|beginning|onwards?|se|tak|ab|bis|nach|vor|desde|hasta|partir|ate|jusqu\w*|apres|avant|dopo|fino|dal|da|dalla|depois|despues|nunchi|varaku|varai|irundhu)$/;
const UNIT: [RegExp, number][] = [[/^(?:days?|din|dino|dinon|roju\w*|naal\w*|nal|natkal\w*|dias?|jours?|tage?n?|giorn[oi])$/, 1], [/^(?:weeks?|haft[ae]|hafton|haphte|varam|vaaram|varal\w*|vaaral\w*|semanas?|semaines?|wochen?|settiman[ae])$/, 7], [/^(?:fortnight)$/, 14]];
const words = (s: string): string[] => (s.normalize('NFC').match(/[\p{L}\p{M}]+|\d+/gu) ?? []);
const count = (w: string): number | undefined => (/^\d{1,2}$/.test(w) ? +w : /^(?:a|an|one|ek|oka|oru|una?|une|eine[rnm]?|uma?|un)$/.test(w) ? 1 : HOURS().get(w));

/** "From 28 to 30 December", "28-30 December", "del 28 al 30 de diciembre": the month belongs to both days. */
const spelled = (s: string): string => s.replace(/(?<!\d)(\d{1,2})(?:st|nd|rd|th|\.)?\s*(-|–|to|till|until|through|se|al|a|ao|au|bis|bis zum)\s*(\d{1,2})(?:st|nd|rd|th|\.)?\s+(?:(de|of|di)\s+)?(\p{L}{3,})/giu, (all, a: string, how: string, b: string, of: string | undefined, month: string) => (monthOf(month) ? `${a} ${of ? `${of} ` : ''}${month} ${/^[-–]$/.test(how) ? 'to' : how} ${b} ${of ? `${of} ` : ''}${month}` : all));
/** Today is the last one. */
const AFTER_TODAY = /(?<!\p{L})(?:after (?:today|tonight)|aaj ke baad|आज के बाद|despu[eé]s de hoy|depois de hoje|apr[eè]s aujourd['’]hui|nach heute|dopo oggi)(?!\p{L})/iu;
/** "I stopped it on Monday" tells of what was. */
const PAST = /(?<!\p{L})(?:stopped|quitted|ended|cancelled|canceled|paused)(?!\p{L})/iu;
const TODAY_AND = new RegExp(`${TODAY.source} ?(?:,|and|&|aur|और|y|e|et|und|to|till|until) `, 'iu');
/** `now`: nothing says a time, or only today. `unclear`: something does, and nobody can tell which. Else what may be meant, the likeliest first. */
export type Off = 'now' | 'unclear' | { first: Day; last?: Day }[];
/** `left`: words that nobody understood. The phone alone carries out nothing where there are any. */
function daysOff(said: string, m: Medicine, today: Day): { off: Off; left: string[] } {
  // The strength goes first: the "40" of Telma 40 is no day. The name stays, because "from" ends a thing only beside it.
  const mine = new Set(words(m.name).map(bare)), text = words(said).filter((w, i, t) => !(mine.has(bare(w)) || (/^\d+$/.test(w) && /^(?:mg|mcg|ml|g)$/i.test(t[i + 1] ?? '')) || /^(?:mg|mcg|ml)$/i.test(w))).join(' '), sentence = spelled(said).replace(/(?<!\p{L})\d+(?:[.]\d+)? ?(?:mg|mcg|ml|g)(?!\p{L})/giu, ' ').split(/\s+/).filter((w) => !words(w).length || !words(w).every((x) => /\d/.test(x) && mine.has(bare(x)))).join(' ');
  const { places, loose } = placesIn(sentence, today), t = words(sentence), low = t.map(bare), used = new Set<number>(places.flatMap((p) => Array.from({ length: p.end - p.i + 1 }, (_, k) => p.i + k))), ends = ENDS.test(text), found: { first: Day; last?: Day }[] = [];
  const kal = low.findIndex((w, i) => /^(?:kal|repu|nalai|nalaiku|nalaikku|naalai|naalaiku|naalaikku|parso)$/.test(w) && !used.has(i)); if (kal >= 0) { const d = addDays(today, low[kal] === 'parso' ? 2 : 1); used.add(kal); places.push({ i: kal, end: kal, from: d, to: d, in: ['hi'], back: low.slice(0, kal).reverse(), ahead: low.slice(kal + 1), lead: '' } as Place); }
  // "For three days", "do hafte": from the day that is said, or from today.
  const span = low.map((w, i) => { const u = UNIT.find(([r]) => r.test(w)), n = u && !used.has(i) && i ? count(low[i - 1]) : undefined; return n && !used.has(i - 1) ? { i, days: n * u![1] } : undefined; }).find((x) => x);
  if (span) { used.add(span.i); used.add(span.i - 1); }
  const rest = low.filter((w, i) => !used.has(i) && !mine.has(w) && !SMALL.has(w) && !LEAD.test(w) && !partOf(w) && !ENDS.test(t[i]) && !LEAVES.test(t[i]) && !saysMedicine(t[i]) && !/^(?:more|out|skip|baje|am|pm)$/.test(w) && t[i].search(TODAY) < 0 && !namedIn(`${t[i]} tablet`, [m]).length && !HOURS().has(w) && !(/^\d{1,2}$/.test(w) && /^(?:am|pm|baje|oclock|o|uhr)$/.test(low[i + 1] ?? '')) && !(/^\d\d$/.test(w) && /^\d{1,2}$/.test(low[i - 1] ?? '')) && !(w === 'clock'));
  // "20 December", said on the 23rd, is the one that is over and not a year of silence. Nobody said the year.
  const far = (off: Off): boolean => typeof off !== 'string' && !/\d{4}/.test(said) && off.some((x) => [x.first, x.last].some((d) => d && d > addDays(today, 270)));
  const is = (off: Off) => ({ off: far(off) ? 'unclear' as const : off, left: rest }); if (AFTER_TODAY.test(said)) return rest.filter((w) => !/^(?:after|baad|despues|depois|apres|nach|dopo)$/.test(w)).length || places.some((p) => p.to > today) ? { off: 'unclear', left: rest } : { off: [{ first: addDays(today, 1) }], left: [] };
  if (hear(said, m.name).not || PAST.test(said)) return is('unclear');
  const real = places.filter((p) => !(p.from === today && p.to === today));
  // "In two weeks" may be when it begins, or for how long. No day is offered for it.
  if (span && (/^(?:in|within|dans|en|em|tra|fra|after|nach)$/.test(low[span.i - 2] ?? '') || /^(?:mein|me|lo|baad|later|tarvata|kazhichu)$/.test(low[span.i + 1] ?? ''))) return is('unclear');
  // "Today and tomorrow" begins today. Said in any other way beside another day, today is nobody's to place.
  const now = sentence.search(TODAY) >= 0; if (now && real.length) return is(real.length === 1 && real[0].from === addDays(today, 1) && TODAY_AND.test(sentence) ? [{ first: today, last: real[0].to }] : 'unclear');
  if ([...real].sort((x, y) => x.i - y.i).some((p, i, t) => i > 0 && p.from < t[i - 1].from)) return is('unclear');   // "from 7 January to 5 January"
  if (span) { const from = real.find((p) => p.to > today)?.from ?? today; if (real.length > 1) return is('unclear'); return is([{ first: from, last: addDays(from, span.days - 1) }]); }
  if (!real.length) return is(loose.length ? 'unclear' : 'now');   // a day that only a reader wrote is on no button
  // "Repu nunchi", "February irundhu": the word that leads on stands behind the day.
  if (real.length === 1 && /^(?:nunchi|nundi|nunci|irundhu|irunthu|iruntu)$/.test(bare(real[0].ahead[0] ?? ''))) return is([{ first: real[0].from }]);
  if (loose.length) return is('unclear'); const off = takenOff({}, sentence, m.name, { names: [m.name], repeats: true, turns: Array.from({ length: 60 }, (_, i) => ({ id: String(i), day: addDays(today, i) })) }, places, today);
  // "Tomorrow and Thursday": days that follow each other are one time. With a gap between them each is a button of its own.
  const row = [...real].sort((a, b) => (a.from < b.from ? -1 : 1)); if (row.length > 1 && 'ask' in off && row.every((p, i) => !i || p.from === addDays(row[i - 1].to, 1))) return is([{ first: row[0].from, last: row.at(-1)!.to }]);
  if ('unread' in off || 'all' in off) return is('unclear'); if ('span' in off) found.push({ first: off.span[0], last: off.span[1] }); else if ('on' in off) found.push({ first: off.on });
  else if (real.length === 1) { const [p] = real, lead = off.ask.some((x) => x.on && x.on !== today); found.push({ first: p.from, last: p.to }); if (ends || lead) found.push({ first: p.from }); }
  else for (const x of off.ask) found.push(x.span ? { first: x.span[0], last: x.span[1] } : { first: x.on! });
  const ahead = found.filter((x) => !x.last || x.last >= today).map((x) => ({ ...x, first: x.first < today ? today : x.first })); if (!ahead.length || ahead.some((x) => x.last && x.last < x.first)) return is('unclear');
  return is(ahead.some((x) => !x.last && x.first === today) && ahead.length === 1 ? 'now' : ahead);
}

/** "Morgen" and "mañana" are the morning as well as tomorrow, so no list of days holds them. A reader's "tomorrow" is what decides, and "heute Morgen" is none. */
const OR_MORNING = /(?<!\p{L})(?<!(?:heute|am|jeden|jeder|guten|la|cada|esta) )(?:morgen|mañana)(?!\p{L})/iu;
/** The question with its days, or nothing where no day is certain. Then the rule for every stop asks (stop-sure.ts): only this once, or for good? Nothing is offered that nobody understood whole. */
/** The part of the sentence that refuses this medicine, and nothing beside it: the day of the scan and the day of another medicine stand in other parts. Undefined where another one is named in it, or none of it stands apart. */
const REASON = /[,;.!]+|(?<!\p{L})(?:because|since|kyu?nki|kyuki|क्योंकि|weil|denn|wegen|porque|parce que|perch[eé])(?!\p{L})/giu;
function ownPart(said: string, m: Medicine, all: Medicine[]): string | undefined {
  const parts = said.split(REASON).map((x) => x.trim()).filter(Boolean), of = parts.filter((x) => namedIn(x, [m]).length); if (parts.length < 2 || of.length !== 1 || !(ENDS.test(of[0]) || LEAVES.test(of[0]))) return undefined;
  return namedIn(of[0], all.filter((x) => fold(x.name) !== fold(m.name) && !fold(m.name).includes(fold(x.name)))).length ? undefined : of[0];
}
/** `reads`: the days that a reader gave it, one for each act: "tomorrow and Wednesday" may be two. The first is `read`. Where it is a day to come and the words say it too, what is left over ("I have a scan") does not turn it into today: the days are buttons, beside the end for good (#167, J). */
export function offAsks(said: string, m: Medicine, h: Hands, v: Voice, reads: (Day | undefined)[] = []): Asks | 'now' {
  const all = h.me.medicines ?? [], today = h.me.today, x = hear(said, m.name); if (x.not || x.how === 'told') return 'now'; const read = reads[0], next = addDays(today, 1), whole0 = daysOff(said, m, today), own = whole0.left.length && read && read > today && !daySaid(said, read, today) ? ownPart(said, m, all) : undefined, words0 = own ?? said, heard = own ? daysOff(own, m, today) : whole0;
  const tomorrow = heard.off === 'now' && read === next && OR_MORNING.test(words0.normalize('NFC')) && words0.search(TODAY) < 0, off: Off = tomorrow ? [{ first: next, last: next }] : heard.off, left = tomorrow ? heard.left.filter((w) => w !== 'morgen') : heard.left, beside = own !== undefined;
  // What nobody understood in that part: the rule for every stop asks, as before. A day that the reader gave and that part does not say is on no button.
  if (typeof off === 'string' || left.length) return 'now';
  // Each day that was read stands in that part, and today is none of them: "tonight and tomorrow" would take this afternoon's as well.
  if (beside && (off.some((x) => x.first <= today) || !reads.every((r) => !!r && off.some((x) => x.first <= r && (!x.last || r <= x.last))))) return 'now';
  const quiet = { ...v, address: '' }, hours = [...new Map(all.filter((y) => fold(y.name) === fold(m.name) && y.at).map((y) => [y.id, y])).values()], leave: Option = { key: 'leave', label: say('leaveIt', {}, v) };
  const base: Deed = { do: 'drop', what: m.name, dose: m.name, id: m.id, when: {} };
  // One of two hours: only where it is said, and surely.
  const whole = spelled(words0), { places } = placesIn(whole, today), t = [...whole.normalize('NFC').matchAll(/[\p{L}\p{M}]+|\d+/gu)], bareOf = t.filter((_, i) => !places.some((p) => i >= p.i && i <= p.end)).map((x) => x[0]).join(' '), saidAt = hoursIn(bareOf), part = partSaid(bareOf), inPart = (at: string) => { const x = +at.slice(0, 2); return part === 'morning' ? x >= 4 && x < 12 : part === 'afternoon' ? x >= 11 && x < 18 : x >= 16 || x < 4; };
  const one = hours.length < 2 ? hours : saidAt.length ? hours.filter((x) => saidAt.some((y) => y.includes(x.at!))) : part ? hours.filter((x) => inPart(x.at!)) : hours, which = one.length ? one : hours, at: Clock | undefined = which.length === 1 && hours.length > 1 ? which[0].at : undefined, thing = at ? `${m.name}, ${h.f.clock(`${today}T${at}`)}` : m.name;
  const plans = off.flatMap((x) => { const d = sayOff({ ...base, pause: { ...x, ...(at ? { at } : {}) } }, which.map((y) => y.id), thing, h, v); return d ? [d] : []; });
  if (beside) return plans.length ? { text: sureLine('good', v, { thing }), options: [...plans.slice(0, 3).map((p, i) => ({ key: `p${i + 1}`, sure: true as const, label: p.line, deeds: [p.deed] })), ...(at ? [] : [{ key: 'good', sure: true as const, label: sureLine('stop', v, {}), deeds: [base] }]), leave] } : 'now';
  if (!plans.length) return { text: say('offNothing', { thing }, quiet), options: [{ key: 'today', sure: true, label: say('offToday', {}, quiet), deeds: [{ ...base, when: { day: today } }] }, leave] };
  if (plans.length === 1) return { text: `${plans[0].line} ${say('isItSo', {}, quiet)}`, options: [{ key: 'end', label: say('yesMedicine', {}, v), deeds: [plans[0].deed] }, leave] };
  return { text: say('offWhich', { thing }, quiet), options: [...plans.slice(0, 4).map((p, i) => ({ key: `p${i + 1}`, sure: true as const, label: p.line, deeds: [p.deed] })), leave] };
}
/** The days in full, with what rings last and what rings next. Nothing when none of its doses lies in them. */
function sayOff(deed: Deed, ids: string[], thing: string, h: Hands, v: Voice): { deed: Deed; line: string } | undefined {
  // One that rings already and is not marked goes with them, so its day is named as well.
  const due = new Set((h.me.medicines ?? []).flatMap((m) => m.doses ?? []).filter((x) => !x.took).map((x) => x.id));
  const { first, last } = deed.pause!, turns = ids.flatMap((id) => h.stands?.(id, addDays(last ?? first, 62))?.turns ?? []).filter((t) => !t.over || due.has(t.id)).map((t) => t.day).sort(), gone = turns.filter((d) => d >= first && (!last || d <= last)), next = last && turns.find((d) => d > last); if (!gone.length) return undefined;
  const lastly = turns.filter((d) => d < first).at(-1), said = { first: gone[0], last: last ? gone.at(-1)! : undefined, next, before: lastly }; const d: Deed = { ...deed, pause: { ...deed.pause!, says: said } }; return { deed: d, line: offLine(d, thing, h, v) };
}
/** Before anything is filed, whoever read it and also after "Which one?": the days that were said are asked, and never lost. */
export function offFirst(deeds: Deed[], said: string, h: Hands, v: Voice): { question: Asks; rest: Deed[]; later?: boolean } | undefined {
  const meds = h.me.medicines ?? [], of = (d: Deed): Medicine | undefined => ((d.do === 'drop' || (d.do === 'log' && d.left && (!d.when.day || d.when.day >= h.me.today))) && !d.pause && !d.turn ? meds.find((x) => x.at && (x.id === d.id || (!!d.dose && fold(x.name) === fold(d.dose)))) : undefined), beside = new Set<string>();
  // One medicine is asked about once, however many acts a reader made of its days: a second time would come after "for good", and promise that it rings again.
  const asks = deeds.flatMap((d) => { const m = of(d), name = m && fold(m.name); if (!m || beside.has(name!)) return []; const all = deeds.filter((x) => { const y = of(x); return y && fold(y.name) === name; }), q = offAsks(said, m, h, v, all.map((x) => x.when.day)); if (q === 'now') return []; if (all.length > 1) beside.add(name!); return [{ d, q, all }]; });
  return asks.length ? { question: { ...asks[0].q, ...(asks.length > 1 ? { next: asks.slice(1).map((x) => x.q) } : {}) }, rest: deeds.filter((d) => !asks.some((x) => x.all.includes(d))),
    // "No Telma today, no Metformin on Wednesday": what may ring today is asked about first.
    ...(asks.every((x) => x.d.when.day && x.d.when.day > h.me.today) && deeds.some((d) => d.do === 'drop' && d.dose && d.when.day === h.me.today) ? { later: true } : {}) } : undefined;
}
/** For the phone alone, which carries out only what it understands whole: the medicine and the question, or nothing. */
export function offAlone(said: string, h: Hands, v: Voice): Asks | undefined {
  if (!(ENDS.test(said) || LEAVES.test(said)) || /[?？]/.test(said)) return undefined; const all = h.me.medicines ?? [], said1 = new Set(words(said).map(bare)), by = namedIn(said, all), named = (by.length ? by : all.filter((x) => { const own = words(x.name).filter((w) => !saysMedicine(w) && !/^\d+$/.test(w)).map(bare); return own.length > 0 && own.every((w) => said1.has(w)); })).filter((x) => x.at), [m] = named; if (!m || new Set(named.map((x) => fold(x.name))).size !== 1) return undefined;
  const { off, left } = daysOff(said, m, h.me.today); if (off === 'now' || left.length) return undefined; const q = offAsks(said, m, h, v); return q === 'now' ? undefined : q;
}
const AGAIN = /^(?:please |pls )?(?:(?:start|begin|resume|restart|continue|unpause)(?: (?:taking|ringing|reminding me (?:of|about)|the reminders? (?:for|of)|with))? (.+?)(?: again| now| please)*|(.+?) (?:phir se|fir se|wapas|dobara|दोबारा|फिर से) (?:shuru|chalu|start|शुरू|चालू) (?:karo|kar do|kijiye|करो|कर दो|कीजिए)|(?:do not|don['’]?t) (?:stop|end|pause) (.+?)(?: (?:in|from|on|until|for) .+?)?,? after all)$/iu;
/** "Start it again", and not a word more: which medicine it is. Its hours stand on record, so none is asked for. */
function resumed(said: string, h: Hands): Medicine | undefined {
  const m = AGAIN.exec(said.trim().replace(/[.!]+$/, '')), what = m?.[1] ?? m?.[2] ?? m?.[3]; if (!what || (!/again|resume|restart|continue|unpause/i.test(said) && m?.[1])) return undefined; const all = (h.me.medicines ?? []).filter((x) => x.at), last = (h.me.here ?? h.me.last)?.id;
  if (/^(?:it|that|ise|isko|use|usko|इसे|उसे)$/iu.test(what)) return all.find((x) => x.id === last || last?.startsWith(`${x.id}@`)) ?? (new Set(all.map((x) => fold(x.name))).size === 1 ? all[0] : undefined); const by = namedIn(what, all); return new Set(by.map((x) => fold(x.name))).size === 1 && !hear(what, by[0].name).left.length ? by[0] : undefined;
}
/** What was left out rings again. Where an end stands, whether it goes on after that is asked: it may be the last day of a course, and nobody makes that longer by guessing. */
export async function startAgain(said: string, h: Hands, v: Voice): Promise<Pick<Answer, 'state' | 'line' | 'question' | 'change'> | undefined> {
  const m = resumed(said, h); if (!m) return undefined; const quiet = { ...v, address: '' }, mine = (h.me.medicines ?? []).filter((x) => x.at && fold(x.name) === fold(m.name)), deed: Deed = { do: 'task', what: m.name, dose: m.name, id: m.id, resumes: true, when: { at: m.at! } };
  const done = await h.commit([deed]), last = done.rings?.map((x) => x.last).find((x) => x), first = done.rings?.map(({ last: _, ...x }) => x), line = done.change ? [`${m.name}, ${[...new Set(mine.map((x) => x.says ?? ''))].join('; ')}.`, ringsSay(first, h, v)].filter(Boolean).join(' ') : undefined;
  if (last) return { state: 'asking', ...(done.change ? { change: done.change, line } : {}), question: { text: say('goOn', { thing: m.name, day: dayIn(h, v)(last) }, quiet), options: [{ key: 'yes', sure: true, label: say('yesMedicine', {}, v), deeds: [{ ...deed, ...(m.daily ? { repeat: 'daily' as const } : {}), goesOn: true }] }, { key: 'leave', label: say('leaveIt', {}, v) }] } };
  return { state: 'done', ...(done.change ? { change: done.change, line } : { line: [ringsOn(m, h, v), ringsSay(first, h, v)].filter(Boolean).join(' ') }) };
}
