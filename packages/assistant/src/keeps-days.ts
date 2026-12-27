// A medicine that rings on some days only, or until a day, and an hour that is said without a word about how often (proposal 044, #95). The hour changes, and nothing else does: a weekly medicine that rings every day can kill.
// No native speaker has read these lines.
import { addDays, type Clock, counted, type Day, dow, firstDays, fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { cap, daysText, ringsSay } from './confirm.ts';
import { bare } from './daywords.ts';
import type { Asks, Hands, Medicine, Option, Pending } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn } from './medicine.ts';
import { onDays, type Rhythm } from './rhythm.ts';
import { askTime, atHour, atHours, does, none, oneStart, since, timesOf } from './turn.ts';
import { hoursIn, partSaid } from './which.ts';

const LINE = {
  stands: ['{thing} rings already: {had}.', '{thing} pehle se bajti hai: {had}.', '{thing} ya suena: {had}.', '{thing} já toca: {had}.', '{thing} sonne déjà : {had}.', '{thing} klingelt schon: {had}.', '{thing} suona già: {had}.'],
  instead: ['Shall it ring at {time} instead?', 'Kya uski jagah {time} par baje?', '¿Que suene a las {time} en su lugar?', 'Deve tocar às {time} no lugar?', 'Doit-il sonner à {time} à la place ?', 'Soll es stattdessen um {time} klingeln?', 'Deve suonare alle {time} al suo posto?'],
  also: ['Shall it ring at {time} as well, on the same days?', 'Kya {time} par bhi baje, unhi dinon?', '¿Que suene también a las {time}, los mismos días?', 'Deve tocar também às {time}, nos mesmos dias?', 'Doit-il sonner aussi à {time}, les mêmes jours ?', 'Soll es auch um {time} klingeln, an denselben Tagen?', 'Deve suonare anche alle {time}, negli stessi giorni?'],
  every: ['Shall it ring {fresh} instead?', 'Kya uski jagah {fresh} baje?', '¿Que suene {fresh} en su lugar?', 'Deve tocar {fresh} no lugar?', 'Doit-il sonner {fresh} à la place ?', 'Soll es stattdessen {fresh} klingeln?', 'Deve suonare {fresh} al suo posto?'],
  either: ['Shall it ring {fresh} instead, or as well?', 'Uski jagah {fresh} baje, ya dono?', '¿Que suene {fresh} en su lugar, o también?', 'Deve tocar {fresh} no lugar, ou também?', 'Doit-il sonner {fresh} à la place, ou aussi ?', 'Soll es stattdessen {fresh} klingeln, oder zusätzlich?', 'Deve suonare {fresh} al suo posto, o anche?'],
};
const line = (k: keyof typeof LINE, v: Voice, slots: Record<string, string>): string => LINE[k][v.other ? (CLAIMED as readonly string[]).indexOf(v.other) + 2 : v.lang === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, s: string) => slots[s] ?? '');

/** They said themselves that it is every day's. A word that is not known here leaves the days as they are, which is said. */
const EVERY_DAY = /(?<!\p{L})(?:(?:every|each) ?(?:single )?(?:day|morning|afternoon|evening|night)|all days|daily|nightly|everyday|(?:once|twice|\d+ times|times|x) (?:a|per) day|(?:har )?roj|roz|rozana|rojana|(?:har|prati|pratyek) ?(?:din|subah|dopahar|shaam|sham|raat|rat|roju)|roju|rojoo|protidin|dinamum|tinamum|cada (?:dia|manana|tarde|noche|manha|noite)|tod[ao]s (?:l?[ao]s) (?:dias|mananas|tardes|noches|manhas|noites)|todo dia|a diario|diariamente|(?:tous|toutes) les (?:jours|matins|soirs|nuits)|chaque (?:jour|matin|soir|nuit)|quotidien\p{L}*|jede[nr]? (?:tag|morgen|abend|nacht)|taglich|ogni (?:giorno|mattina|sera|notte)|tutti i giorni|quotidianamente)(?!\p{L})/u;
const NOT_EVERY = /(?<!\p{L})(?:not|no longer|never|don['’]?t|nicht|non|no|nao|pas|nahi+n?|mat)(?: \p{L}+){0,3} (?:every|each|daily|everyday|roj|roz|har|cada|todos|todo|tous|chaque|jeden|taglich|ogni|tutti)(?!\p{L})/u;
export const everyDaySaid = (said: string): boolean => { const s = bare(said); return EVERY_DAY.test(s) && !NOT_EVERY.test(s); };

const NO = /^\s*(?:no|nah|nahi+n?|nein|non|n[aã]o)\s*[,.;!:]+\s*/iu;
/** "No, every day at 9 pm": every day, perhaps an hour, and not a word more. */
export const everyDayAlone = (raw: string): boolean => { const s = bare(raw.replace(NO, '')); return everyDaySaid(s) && !/\p{L}{2,}/u.test(s.replace(EVERY_DAY, ' ').replace(/(?<!\p{L})(?:at|am|pm|by|a las?|um|uhr|baje|in the|morning|evening|night|subah|shaam|sham|raat|noon|midday|midnight|please|sir|madam|it is|its|take it|and)(?!\p{L})/gu, ' ')); };

type Ring = Medicine & { at: Clock };
/** How often it is, said in full with its hour: "every Sunday, 20:00". */
const howOften = (d: Deed, at: string, h: Hands, v: Voice): string => `${daysText(d, h, v)}, ${h.f.clock(`${h.me.today}T${at}`)}`;
const stood = (m: Ring): Deed => onDays({ do: 'task', what: m.name, repeat: 'daily', when: {} }, m.often ?? {}), all = (ms: Ring[], h: Hands, v: Voice): string => ms.map((m) => howOften(stood(m), m.at, h, v)).join('; ');
/** The first day on which it rings at that hour, on the days of `m`. What comes every two weeks is counted from there. */
const nextDay = (m: Ring, at: Clock, h: Hands): Day | undefined => h.stands?.(m.id)?.turns.map((t) => t.day).filter((d) => `${d}T${at}` > h.me.now).sort()[0];
const onThoseOf = (x: Deed, m: Ring, h: Hands): Deed => { const from = nextDay(m, x.when.at!, h); return { ...onDays(x, { ...m.often, ...(from ? { from } : {}) }), beside: true }; };

/** What an hour does to a medicine whose days are not simply every day. Nothing: every ring of it is every day's, and other-hour.ts goes on.
 *  `mine`: the hours that were said, `rings`: the ones it has. `as`: the deed that puts this ring at the first new hour, with today's dose seen to. */
export function keepsDays(deeds: Deed[], mine: Deed[], has: Ring[], said: string, h: Hands, v: Voice, more: boolean, as: (m: Ring, d: Deed) => Partial<Deed>): { question: Asks; rest: Deed[] } | { kept: string; rest: Deed[] } | undefined {
  if (!mine.length || !has.some((m) => m.often)) return undefined; const quiet = { ...v, address: '' }, clock = (at: string) => h.f.clock(`${h.me.today}T${at}` as `${string}T${string}`), rest = deeds.filter((x) => !mine.includes(x)), leave = { key: 'leave', label: say('leaveIt', {}, v) };
  // One whose last day stands, and nothing of it is left to come: an hour alone would never ring. What is said then begins something new, and that is asked as well.
  const live = has.filter((m) => !m.often?.until || h.stands?.(m.id)?.turns.some((t) => !t.over)), rings = live.length ? live : has;
  const open = (x: Deed) => x.repeat === 'daily' && !x.days && !x.but?.length && !x.when.day && !x.when.untilDay && !x.everyDay && !everyDaySaid(said), fresh = mine.filter((x) => !rings.some((m) => m.at === x.when.at)), name = mine[0].dose!, had = line('stands', v, { thing: name, had: all(rings, h, quiet) }), times = fresh.map((x) => clock(x.when.at!)).join(', ');
  if (!live.length || !mine.every(open)) {
    const full = (xs: Deed[]) => xs.map((x) => howOften(x, x.when.at!, h, quiet)).join('; '), take = (m: Ring, y: Deed): Deed[] => mine.map((x) => (x === y ? { ...x, ...as(m, x) } : { ...x, beside: true }));
    if (fresh.length) return { rest, question: { text: `${had} ${line('either', v, { fresh: full(mine) })}`, options: [...rings.slice(0, 4).map((m) => ({ key: `i${m.at.replace(':', '')}`, label: say('insteadOf', { time: clock(m.at) }, v), deeds: take(m, fresh[0]) })), { key: 'well', label: say('asWell', {}, v), deeds: mine.map((x): Deed => ({ ...x, beside: true })) }, leave] } };
    // One that rings every day until its last one only goes on, as it always did.
    const some = (m: Ring) => !!m.often && (!live.length || Object.keys(m.often).some((k) => k !== 'until'));
    // The hour it has, and now every day: "daily" may have been said of something else, so it is never done unasked. Other days, or a last one, have been said back in full already.
    if (!mine.some((x) => x.repeat === 'daily' && !x.days && !x.when.day && !x.when.untilDay && rings.some((m) => m.at === x.when.at && some(m)))) return undefined;
    return { rest, question: { text: `${had} ${line('every', v, { fresh: full(mine) })}`, options: [{ key: 'every', label: say('yesMedicine', {}, v), deeds: mine.map((y): Deed => ({ ...y, beside: true })) }, leave] } };
  }
  // The hours it has: nothing is written, and it is said when it rings.
  if (!fresh.length) { const next = rings.flatMap((m) => h.stands?.(m.id)?.turns ?? []).filter((t) => !t.over).map((t) => t.day).sort()[0]; return { rest, kept: [had, next && next > h.me.today ? ringsSay([{ dose: name, next }], h, v) : ''].filter(Boolean).join(' ') }; }
  // Those that were said are no longer asked about. Where none is left to give way, or "also" was said, the new hour is one more on the same days.
  const free = rings.filter((m) => !mine.some((x) => x.when.at === m.at)), one = new Set(rings.map((m) => daysText(stood(m), h, quiet))).size === 1;
  if (more || !free.length) {
    // On the last day, at an hour that is over: it would be filed and never ring.
    const can = (one ? rings.slice(0, 1) : rings.slice(0, 4)).filter((m) => fresh.every((x) => nextDay(m, x.when.at!, h))); if (!can.length) return { rest, kept: had };
    return { rest, question: { text: `${had} ${line('also', v, { time: times })}`, options: [...can.map((m, i) => ({ key: `w${i + 1}`, label: one ? say('asWell', {}, v) : fresh.map((x) => howOften(stood(m), x.when.at!, h, quiet)).join('; '), deeds: fresh.map((x) => onThoseOf(x, m, h)) })), leave] } };
  }
  return { rest, question: { text: `${had} ${line('instead', v, { time: times })}`, options: [...free.slice(0, 4).map((m) => ({ key: `i${m.at.replace(':', '')}`, label: say('insteadOf', { time: clock(m.at) }, v), deeds: [{ do: 'move' as const, id: m.id, what: name, dose: name, when: { at: fresh[0].when.at! }, ...as(m, fresh[0]) }, ...fresh.slice(1).filter((x) => nextDay(m, x.when.at!, h)).map((x) => onThoseOf(x, m, h))] })), leave] } };
}
/** Its strength is no other medicine: "Methotrexate 10 mg". "Metformin" beside "Metformin SR" is. */
const bareName = (n: string): string => n.replace(/ ?\d+(?:[.,]\d+)? ?(?:mg|mcg|ml|iu|g)(?!\p{L})/giu, '').replace(/\s+/g, ' ').trim();
/** Does one of these days come before the last one? A tablet for three days that rings on Sundays would never ring. */
const comes = (o: Rhythm, from: Day, until: Day | undefined): boolean => { if (!until || (!o.on && !o.monthDay)) return true; for (let d = from, n = 0; d <= until && n < 400; d = addDays(d, 1), n++) if (o.on ? o.on.includes(dow(d)) : +d.slice(8) === o.monthDay) return true; return false; };
/** Was "every day" said of this one? In its own part, or in a part that says nothing else ("..., with food, every day"), or behind it where it has no hour of its own ("Metformin and Dolo every day at 9 pm"). "Metformin every day at 8 and Methotrexate at 9 pm" says it of the other. */
function saysDaily(said: string, name: string): boolean {
  if (!everyDaySaid(said)) return false; const parts = said.split(/[,;]|(?<!\p{L})(?:and|aur|y|e|et|und)(?!\p{L})/iu).filter((x) => x.trim()); if (parts.length < 2) return true;
const names = (x: string) => namedIn(x, [{ id: '', name: bareName(name) }]).length > 0, own = parts.findIndex(names); if (parts.some((x) => names(x) && everyDaySaid(x)) || parts.some(everyDayAlone)) return true;
  const hour = own < 0 || /\d/.test(parts[own]) ? undefined : parts.slice(own + 1).find((x) => /\d/.test(x)); return !!hour && everyDaySaid(hour);
}
/** An hour alone, of one that rings no more and did not ring every day. A first or a last day that is said says nothing of the days between. `own`: on the days it had, `every`: every day, `rest`: whatever else was said. */
function asItWas(deeds: Deed[], raw: string, h: Hands): { own: Deed[]; every: Deed[]; rest: Deed[] } | undefined {
  const said = raw.replace(NO, ''), lives = (n: string) => h.me.medicines?.some((m) => m.at && fold(m.name) === fold(n));
  const had = (d: Deed) => { const x = d.do === 'task' && d.dose && d.repeat === 'daily' && d.when.at && !d.days && !d.but?.length && !d.everyDay && !d.resumes && !lives(d.dose) ? h.me.before?.find((y) => fold(bareName(y.name)) === fold(bareName(d.dose!))) : undefined; return x && comes(x.often, d.when.day ?? (d.when.at! <= h.me.now.slice(11, 16) ? addDays(h.me.today, 1) : h.me.today), d.when.untilDay) && !saysDaily(said, d.dose!) ? x : undefined; };
  const one = deeds.find(had), was = one && had(one)!; if (!was) return undefined; const mine = deeds.filter((d) => had(d) === was);
  return { own: mine.map((d) => onDays(d, { ...was.often, ...(d.when.day ? { from: d.when.day } : {}), ...(d.when.untilDay ? { until: d.when.untilDay } : {}) })), every: mine.map((d) => ({ ...d, everyDay: true as const })), rest: deeds.filter((d) => !mine.includes(d)) };
}
/** "Methotrexate, every Sunday, at 21:00. Is that right?", and every day beside it. */
export function askOwn(deeds: Deed[], said: string, h: Hands, v: Voice): { question: Asks; rest: Deed[] } | undefined {
  const x = asItWas(deeds, said, h); if (!x) return undefined; const q = isRight(x.own, h, v); q.options.splice(1, 0, { key: 'daily', label: does(timesOf(x.every, h), x.every[0], h, v), deeds: x.every }); return { question: q, rest: x.rest };
}
/** An old button, and the medicine rings another way by now or not at all: what is asked in its place, or the hour to be asked about once more. Nothing where all is as it was. */
export function askedAnew(o: Option, howRings: (name: string, h: Hands) => string, h: Hands, v: Voice): { question: Asks } | { deed: Deed } | undefined {
  const dose = o.deeds!.find((d) => d.dose && d.do === 'task'); if (!dose) return undefined; const now = howRings(dose.dose!, h); if (now === o.was && (!dose.replaces || h.me.medicines?.some((m) => m.at && m.id === dose.replaces))) return undefined;
  const { beside, another: _, replaces: __, days, ...rest } = dose, { day: ___, ...when } = dose.when, d: Deed = { ...rest, ...(beside ? { repeat: 'daily' as const, when } : { ...(days ? { days } : {}), when: dose.when }) }; return now ? { deed: d } : { question: isRight([d], h, v) };
}
type AtTime = Extract<Pending, { need: 'time' }>;
/** "Every Sunday, is that right?" "No, every day." The days are what is put right, and the hour stays unless another one is said. */
export function everyDayAnswer(text: string, p: AtTime, h: Hands, v: Voice): { deeds: Deed[]; q: AtTime } | { question: Asks } | undefined {
  if (!everyDayAlone(text)) return undefined; const { days, when: { day: _, untilDay, ...when }, ...rest } = p.deed, d: Deed = { ...rest, repeat: 'daily', everyDay: true, when: { ...when, ...(untilDay && days ? { untilDay } : {}) } }, hours = hoursIn(text), part = partSaid(text); if (!hours.length && /\d/.test(text)) return undefined;
  // "Every morning", and nine in the evening was said back: at what time is what is open now.
  const q: AtTime = { ...p, deed: part && !hours.length ? { ...d, when: { ...d.when, part } } : d, every: undefined, at: undefined }, got: ReturnType<typeof atHours> = hours.length ? atHours(q, hours, h, v) : !part && p.at?.length ? { deeds: p.at.map((at) => atHour(d, at, h)) } : { question: askTime(q, h, v) };
  return 'deeds' in got ? { deeds: got.deeds, q } : got;
}
/** "Methotrexate, every 2 weeks, Thursday, at 09:00. First Thu 24 Dec, then Thu 7 Jan. Is that right?" Nothing rings before the yes. */
export function isRight(given: Deed[], h: Hands, v: Voice): Asks {
  const all = oneStart(given, h);
  // A reader writes "weekly" and a day. Which day that is has to be said.
  const asOften = (d: Deed): Deed => (d.days || !d.repeat || d.repeat === 'daily' ? d : { ...d, days: d.repeat === 'monthly' ? { months: 1 } : d.repeat === 'weekdays' ? { on: [1, 2, 3, 4, 5] } : { weeks: 1 } }), deeds = all.map((d) => counted(asOften(d), since(d, h))), [d] = deeds, thing = cap(d.dose || d.what), time = timesOf(deeds, h), day = (x: string) => h.f.day(x, { from: h.me.today, long: true }), [first, next] = [...new Set(deeds.flatMap((x) => firstDays(x, since(x, h), 2)))].sort(), { day: _, ...own } = d.when, last = deeds.map((x) => x.when.untilDay).filter((x) => !!x).sort().at(-1), when = last ? { ...own, untilDay: last } : own;
  const text = first && next ? say('isRight', { thing, days: daysText({ ...d, when }, h, v), time, first: day(first), next: day(next) }, v) : say('onceRight', { thing, day: day(first ?? d.when.day ?? h.me.today), time }, v);
  const { at: _at, ...open } = given[0].when, p: Extract<Pending, { need: 'time' }> = { deed: { ...given[0], when: open }, need: 'time', right: true, at: deeds.map((x) => x.when.at!), ...(all.length > 1 ? { times: all.length } : {}), rings: [] };
  // One dose on one day cannot wait for an answer: at its hour the question itself is brought up. It names no medicine and no button stands beside it.
  if (!next) p.rings = deeds.map((x) => x.when.at!);
  // A question without an hour is brought up at ten or at six (open-hour.ts). Is the first dose before that, it is brought up at that dose, or the dose would pass in silence.
  else { const now = h.me.now, tz = now.slice(0, 10), at = deeds.filter((x) => firstDays(x, since(x, h), 1)[0] === first).map((x) => x.when.at!).sort()[0], up = now.slice(11) < '10:00' ? `${tz}T10:00` : now.slice(11) < '18:00' ? `${tz}T18:00` : `${addDays(tz, 1)}T10:00`; if (`${first}T${at}` < up) p.rings = [at]; }
  return { text, rings: p.rings!, aside: text, pending: p, options: [{ key: 'right', label: say('yesMedicine', {}, v), deeds: deeds.map((x) => { const on = firstDays(x, since(x, h), 1)[0]; return on === h.me.now.slice(0, 10) && !x.when.day ? { ...x, when: { ...x.when, day: on } } : x; }) }, { key: 'other', label: say('anotherTime', {}, v), pending: { ...p, at: undefined } }, ...none(p, v)] };
}
