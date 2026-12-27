// A medicine that rings on some days only, or until a day, and an hour that is said without a word about how often (proposal 044, #95). The hour changes, and nothing else does: a weekly medicine that rings every day can kill.
// No native speaker has read these lines.
import { addDays, type Clock, type Day, dow, fold } from '@vidura/core';
import { CLAIMED } from './abroad.ts';
import type { Deed } from './acts.ts';
import { daysText, ringsSay } from './confirm.ts';
import { bare } from './daywords.ts';
import type { Asks, Hands, Medicine } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn } from './medicine.ts';
import { onDays, type Rhythm } from './rhythm.ts';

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
export function asItWas(deeds: Deed[], raw: string, h: Hands): { own: Deed[]; every: Deed[]; rest: Deed[] } | undefined {
  const said = raw.replace(NO, ''), lives = (n: string) => h.me.medicines?.some((m) => m.at && fold(m.name) === fold(n));
  const had = (d: Deed) => { const x = d.do === 'task' && d.dose && d.repeat === 'daily' && d.when.at && !d.days && !d.but?.length && !d.everyDay && !d.resumes && !lives(d.dose) ? h.me.before?.find((y) => fold(bareName(y.name)) === fold(bareName(d.dose!))) : undefined; return x && comes(x.often, d.when.day ?? (d.when.at! <= h.me.now.slice(11, 16) ? addDays(h.me.today, 1) : h.me.today), d.when.untilDay) && !saysDaily(said, d.dose!) ? x : undefined; };
  const one = deeds.find(had), was = one && had(one)!; if (!was) return undefined; const mine = deeds.filter((d) => had(d) === was);
  return { own: mine.map((d) => onDays(d, { ...was.often, ...(d.when.day ? { from: d.when.day } : {}), ...(d.when.untilDay ? { until: d.when.untilDay } : {}) })), every: mine.map((d) => ({ ...d, everyDay: true as const })), rest: deeds.filter((d) => !mine.includes(d)) };
}
