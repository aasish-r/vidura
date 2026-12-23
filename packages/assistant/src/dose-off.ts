// A medicine that is stopped or left out at another time than now: "Stop Metformin from February", "No Metformin next week", "for three days" (the LEAD's rule of 23 December, as for the days of a medicine that is set).
// It is said back with the first and the last day, and with the day it rings again, and nothing changes before the yes. The days are the person's own words, whatever a reader wrote; what nobody understood is asked and never taken for now.
// It comes with the gate for medicines. No native speaker has read these words.
import { addDays, type Clock, type Day, fold } from '@vidura/core';
import type { Deed, When } from './acts.ts';
import { HOURS } from './clock.ts';
import { offLine } from './confirm.ts';
import { bare, partOf } from './daywords.ts';
import { monthOf } from './day-names.ts';
import { type Place, placesIn } from './days-said.ts';
import type { Asks, Hands, Medicine, Option } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn, saysMedicine } from './medicine.ts';
import { spanOf, takenOff } from './right-one.ts';
import { hoursIn, partSaid } from './which.ts';

/** Ends it, leaves it out, or neither. */
const ENDS = /(?<!\p{L})(?:stop\w*|quit|end|ends|no more|never|not any ?more|discontinue\w*|pause|hold|suspend|band|bandh|roko|rok|aapu|aapeyi|aapey|niruth\w*|nirutt\w*|ఆపు|ఆపెయ్యి|நிறுத்து|बंद|रोको|deja|dejar|para|parar|suspende|arr[eê]te\w*|stoppe\w*|absetzen|setze?|pausier\w*|smett\w*|sospend\w*|interromp\w*)(?!\p{L}|\p{M})/iu;
const LEAVES = /(?<!\p{L})(?:no|not|skip|leave out|without|dont|don't|do not|nahi+n?|mat|chh?od\w*|vaddu|vendam|वद्दु|नहीं|मत|వద్దు|வேண்டாம்|sin|sem|sans|pas|ohne|kein\w*|nicht|senza|niente|nessun\w*|non|salta\w*|pula\w*|saute\w*)(?!\p{L}|\p{M})/iu;
/** Changes nothing about what is stopped, or when. */
const SMALL = new Set(`i im we my the a an to of for on in at it please pls kindly now just and then will shall want going am is are be take taking reminder reminders remind me about vidura sir madam do dont don t s ring rings ringing dose doses medicine tablet
 ko ki ka ke kar karo karna karni do dena de mera meri mere mujhe abhi se tak ke liye liye lena leni leta leti le hai hoon hun raha rahi din dino bhi toh to
 nenu na naa ni nu ku ki nunchi varaku kosam cheyyi cheyi naan en ennoda la irundhu varai varaikkum edukka edukkala pannu panna
 yo mi mis la el los las de del en por para durante que viene proximo proxima desde a partir hasta tomar tomo eu meu minha o os as do da no na durante proximo vem ate um uma je mon ma mes le les du des au pendant a partir de jusqu prochaine prochain prends plus ne n ich mein meine meinen meiner die der das den dem ab bis fur im am nachste nachsten nachster nehme nehmen io mio mia il lo gli di dal da per fino prossima prossimo prendo prendere this next coming last from until till through onwards starting between whole`.split(/\s+/)), LEAD = /^(?:from|until|till|til|to|through|thru|after|before|starting|beginning|onwards?|se|tak|ab|bis|nach|vor|desde|hasta|partir|ate|jusqu\w*|apres|avant|dopo|fino|dal|da|dalla|depois|despues|nunchi|varaku|varai|irundhu)$/;
const UNIT: [RegExp, number][] = [[/^(?:days?|din|dino|dinon|roju\w*|naal\w*|nal|natkal\w*|dias?|jours?|tage?n?|giorn[oi])$/, 1], [/^(?:weeks?|haft[ae]|hafton|haphte|varam|vaaram|varal\w*|vaaral\w*|semanas?|semaines?|wochen?|settiman[ae])$/, 7], [/^(?:fortnight)$/, 14]];
const words = (s: string): string[] => (s.normalize('NFC').match(/[\p{L}\p{M}]+|\d+/gu) ?? []);
const count = (w: string): number | undefined => (/^\d{1,2}$/.test(w) ? +w : /^(?:a|an|one|ek|oka|oru|una?|une|eine[rnm]?|uma?|un)$/.test(w) ? 1 : HOURS().get(w));

/** "From 28 to 30 December", "28-30 December", "del 28 al 30 de diciembre": the month belongs to both days. */
const spelled = (s: string): string => s.replace(/(?<!\d)(\d{1,2})(?:st|nd|rd|th|\.)?\s*(-|–|to|till|until|through|se|al|a|ao|au|bis|bis zum)\s*(\d{1,2})(?:st|nd|rd|th|\.)?\s+(?:(de|of|di)\s+)?(\p{L}{3,})/giu, (all, a: string, how: string, b: string, of: string | undefined, month: string) => (monthOf(month) ? `${a} ${of ? `${of} ` : ''}${month} ${/^[-–]$/.test(how) ? 'to' : how} ${b} ${of ? `${of} ` : ''}${month}` : all));
/** "Do not stop Metformin." */
const NOT_STOPPED = /(?<!\p{L})(?:do not|don['’]?t|never|not|mat|nahi+n?|no|nicht|ne|non|não)(?: \p{L}+){0,2} (?:stop\w*|end|pause|cancel|band|dejes?|par[ae]\w*|arr[eê]te\w*|smett\w*|absetzen)(?!\p{L})|(?<!\p{L})(?:band|bandh) (?:mat|nahi+n?)(?!\p{L})/iu;
/** `now`: nothing says a time, or only today. `unclear`: something does, and nobody can tell which. Else what may be meant, the likeliest first. */
export type Off = 'now' | 'unclear' | { first: Day; last?: Day }[];
/** `given`: the days a reader wrote. They count only where the words say none, and never alone without a question. */
export function offDays(said: string, m: Medicine, all: Medicine[], given: When, today: Day): Off { return daysOff(said, m, all, given, today).off; }
/** `left`: words that nobody understood. The phone alone carries out nothing where there are any. */
function daysOff(said: string, m: Medicine, all: Medicine[], given: When, today: Day): { off: Off; left: string[] } {
  // The strength goes first: the "40" of Telma 40 is no day. The name stays, because "from" ends a thing only beside it.
  const mine = new Set(words(m.name).map(bare)), text = words(said).filter((w, i, t) => !(mine.has(bare(w)) || (/^\d+$/.test(w) && /^(?:mg|mcg|ml|g)$/i.test(t[i + 1] ?? '')) || /^(?:mg|mcg|ml)$/i.test(w))).join(' '), sentence = spelled(said).replace(/(?<!\p{L})\d+(?:[.]\d+)? ?(?:mg|mcg|ml|g)(?!\p{L})/giu, ' ').split(/\s+/).filter((w) => !words(w).length || !words(w).every((x) => /\d/.test(x) && mine.has(bare(x)))).join(' ');
  const { places, loose } = placesIn(sentence, today), t = words(sentence), low = t.map(bare), used = new Set<number>(places.flatMap((p) => Array.from({ length: p.end - p.i + 1 }, (_, k) => p.i + k))), ends = ENDS.test(text), found: { first: Day; last?: Day }[] = [];
  const kal = low.findIndex((w, i) => /^(?:kal|repu|nalai|nalaiku|nalaikku|naalai|naalaiku|naalaikku|parso)$/.test(w) && !used.has(i)); if (kal >= 0) { const d = addDays(today, low[kal] === 'parso' ? 2 : 1); used.add(kal); places.push({ i: kal, end: kal, from: d, to: d, in: ['hi'], back: low.slice(0, kal).reverse(), ahead: low.slice(kal + 1), lead: '' } as Place); }
  // "For three days", "do hafte": from the day that is said, or from today.
  const span = low.map((w, i) => { const u = UNIT.find(([r]) => r.test(w)), n = u && !used.has(i) && i ? count(low[i - 1]) : undefined; return n && !used.has(i - 1) ? { i, days: n * u![1] } : undefined; }).find((x) => x);
  if (span) { used.add(span.i); used.add(span.i - 1); }
  const rest = low.filter((w, i) => !used.has(i) && !mine.has(w) && !SMALL.has(w) && !LEAD.test(w) && !partOf(w) && !ENDS.test(t[i]) && !LEAVES.test(t[i]) && !saysMedicine(t[i]) && !/^(?:today|tonight|aaj|aj|hoy|hoje|heute|oggi|eeroju|ivala|inniku|more|out|skip|baje|am|pm)$/.test(w) && !namedIn(`${t[i]} tablet`, all).length && !HOURS().has(w) && !(/^\d{1,2}$/.test(w) && /^(?:am|pm|baje|oclock|o|uhr)$/.test(low[i + 1] ?? '')) && !(/^\d\d$/.test(w) && /^\d{1,2}$/.test(low[i - 1] ?? '')) && !(w === 'clock'));
  const is = (off: Off) => ({ off, left: rest }); if (NOT_STOPPED.test(said) || rest.some((w) => /^\d{1,2}$/.test(w) && +w > 0 && +w < 32)) return is('unclear');   // "on 28 and 30 December": one of the two was not read
  const real = places.filter((p) => !(p.from === today && p.to === today)), vague = rest.some((w) => /^(?:week|weeks|weekend|month|months|year|hafte|hafta|mahine|mahina|mes|mois|monat|mese|when|while|during|unless|if|jab|cuando|quando|quand|wenn|sobald|fast|trip|finish\w*|over|after|before|until|baad|pehle)$/.test(w));
  if (span) { const from = real.find((p) => p.to > today)?.from ?? today; if (real.length > 1) return is('unclear'); return is([{ first: from, last: addDays(from, span.days - 1) }]); }
  if (!real.length) {
    // "During the trip", and a reader knows its days: they are offered, and not taken.
    const read = spanOf(given, today); if (read && read[0] > today) return is([{ first: read[0], last: read[1] }]);
    if (loose.length || vague || /(?<!\p{L})(?:from|until|till|desde|hasta|bis|ab|fino|jusqu\w*|tak)(?!\p{L})/iu.test(text)) return is('unclear');
    const g = spanOf(given, today); return is(!g || (g[0] === today && g[1] === today) || places.length ? 'now' : g[1] < today ? 'unclear' : [{ first: g[0] < today ? today : g[0], last: g[1] }]);
  }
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

/** The question, or nothing where it is simply now. `left`: they said to leave it out, not to end it. */
export function offAsks(said: string, m: Medicine, given: When, h: Hands, v: Voice): Asks | 'now' {
  const all = h.me.medicines ?? [], today = h.me.today, off = offDays(said, m, all, given, today); if (off === 'now') return 'now';
  const quiet = { ...v, address: '' }, hours = [...new Map(all.filter((x) => fold(x.name) === fold(m.name) && x.at).map((x) => [x.id, x])).values()], leave: Option = { key: 'leave', label: say('leaveIt', {}, v) };
  const base: Deed = { do: 'drop', what: m.name, dose: m.name, id: m.id, when: {} };
  // Nobody can tell when: today's only, or all of it. Nothing is taken for the likelier one.
  if (off === 'unclear') return { text: say('offWhen', { thing: m.name }, quiet), options: [{ key: 'today', label: say('offToday', {}, quiet), deeds: [{ ...base, when: { day: today } }] }, { key: 'all', label: say('endIt', {}, v), deeds: [base] }, leave] };
  // One of two hours: only where it is said, and surely.
  const whole = spelled(said), { places } = placesIn(whole, today), t = [...whole.normalize('NFC').matchAll(/[\p{L}\p{M}]+|\d+/gu)], bareOf = t.filter((_, i) => !places.some((p) => i >= p.i && i <= p.end)).map((x) => x[0]).join(' '), saidAt = hoursIn(bareOf), part = partSaid(bareOf), inPart = (at: string) => { const x = +at.slice(0, 2); return part === 'morning' ? x >= 4 && x < 12 : part === 'afternoon' ? x >= 11 && x < 18 : x >= 16 || x < 4; };
  const one = hours.length < 2 ? hours : saidAt.length ? hours.filter((x) => saidAt.some((y) => y.includes(x.at!))) : part ? hours.filter((x) => inPart(x.at!)) : hours, which = one.length ? one : hours, at: Clock | undefined = which.length === 1 && hours.length > 1 ? which[0].at : undefined, thing = at ? `${m.name}, ${h.f.clock(`${today}T${at}`)}` : m.name;
  const plans = off.flatMap((x) => { const d = sayOff({ ...base, pause: { ...x, ...(at ? { at } : {}) } }, which.map((y) => y.id), thing, h, v); return d ? [d] : []; });
  if (!plans.length) return { text: say('offNothing', { thing }, quiet), options: [{ key: 'today', label: say('offToday', {}, quiet), deeds: [{ ...base, when: { day: today } }] }, { key: 'all', label: say('endIt', {}, v), deeds: [base] }, leave] };
  if (plans.length === 1) return { text: `${plans[0].line} ${say('isItSo', {}, quiet)}`, options: [{ key: 'end', label: say('yesMedicine', {}, v), deeds: [plans[0].deed] }, leave] };
  return { text: say('offWhich', { thing }, quiet), options: [...plans.slice(0, 4).map((p, i) => ({ key: `p${i + 1}`, label: p.line, deeds: [p.deed] })), leave] };
}
/** The days in full, with what rings last and what rings next. Nothing when none of its doses lies in them. */
function sayOff(deed: Deed, ids: string[], thing: string, h: Hands, v: Voice): { deed: Deed; line: string } | undefined {
  const { first, last } = deed.pause!, turns = ids.flatMap((id) => h.stands?.(id, addDays(last ?? first, 62))?.turns ?? []).filter((t) => !t.over).map((t) => t.day).sort(), gone = turns.filter((d) => d >= first && (!last || d <= last)), next = last && turns.find((d) => d > last); if (!gone.length) return undefined;
  const lastly = turns.filter((d) => d < first).at(-1), said = { first: gone[0], last: last ? gone.at(-1)! : undefined, next, before: lastly }; const d: Deed = { ...deed, pause: { ...deed.pause!, says: said } }; return { deed: d, line: offLine(d, thing, h, v) };
}
/** For the phone alone, which carries out only what it understands whole: the medicine and the question, or nothing. */
export function offAlone(said: string, h: Hands, v: Voice): Asks | undefined {
  if (!(ENDS.test(said) || LEAVES.test(said)) || NOT_STOPPED.test(said) || /[?？]/.test(said)) return undefined; const all = h.me.medicines ?? [], said1 = new Set(words(said).map(bare)), by = namedIn(said, all), named = (by.length ? by : all.filter((x) => { const own = words(x.name).filter((w) => !saysMedicine(w) && !/^\d+$/.test(w)).map(bare); return own.length > 0 && own.every((w) => said1.has(w)); })).filter((x) => x.at), [m] = named; if (!m || new Set(named.map((x) => fold(x.name))).size !== 1) return undefined;
  const { off, left } = daysOff(said, m, all, {}, h.me.today); if (off === 'now' || left.length) return undefined; const q = offAsks(said, m, {}, h, v); return q === 'now' ? undefined : q;
}
