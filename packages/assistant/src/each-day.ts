// Several days in one sentence, each with an hour of its own: "today at 5 pm and tomorrow at 9 am" (#149). Two hours are two rings, and none of them is put on the other's day.
// Read word for word on the phone, and only where every word has its place. Anything else goes the usual way, which asks. No native speaker has read the words.
import { addDays, type Day } from '@vidura/core';
import { act, type Deed } from './acts.ts';
import { clocked } from './clock.ts';
import { cap, plainVoice } from './confirm.ts';
import { placesIn, rhythmIn, type Said, TOO } from './days-said.ts';
import type { Answer, Hands, Medicine, Pending } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { doseIn } from './medicine.ts';
import { onDays } from './rhythm.ts';
import { ANY, askTime, does, filed, gate, namesOf, none, nothing, withoutHour } from './turn.ts';
import { hoursIn, partSaid } from './which.ts';
import { ofOwner } from './whose.ts';
import { dosesAlone, hoursSaid, onlyWhen } from './dose-alone.ts';

/** The words for today and tomorrow that a list of dates does not have. "Kal" is also yesterday, but nothing that is still to ring was yesterday. */
const NEAR: [RegExp, string][] = [[/(?<![\p{L}\p{M}])(?:आज|ఈ ?రోజు|ఇవాళ|ఇవ్వాళ|ee ?roju|iroju|ivala|ivvala)(?![\p{L}\p{M}])/giu, 'today'], [/(?<![\p{L}\p{M}])(?:कल|రేపు|kal|repu|mañana(?= a las?)|morgen(?= um))(?![\p{L}\p{M}])/giu, 'tomorrow']];
/** A choice, a condition, an end or an exception is more than two days. */
const MORE = /(?<!\p{L})(?:or|ya|oder|ou|if|unless|until|till|from|except|but|not|no|agar|tak|se|bis|hasta|jusqu\p{L}*|after|before|every|each)(?!\p{L})/iu;
const PARTED = /\s*(?:[,;&]|(?<!\p{L})(?:and|aur|then|phir|और|फिर|మరియు|y|e|et|und)(?!\p{L}))\s*/iu;
export interface Piece { day: Day; /** Its words without the day. */ words: string; /** A day of the week that is today's: it may be today or the one in a week. */ twice?: true }
/** The sentence in its pieces, one day in each. Undefined where it has not two of them, or where it is not clear which hour goes with which. */
export function eachDay(said: string, today: Day): Piece[] | undefined {
  let s = NEAR.reduce((x, [re, to]) => x.replace(re, to), clocked(said.trim()).replace(/[.!]+$/, '')).normalize('NFC'); if (s.length > 240 || TOO.test(s) || MORE.test(s) || /[?;"“”]/.test(s)) return undefined;
  // "At 5 pm and tomorrow at 9 am": the first is today's. Not "at 5 pm and 9 am tomorrow", where the day may be for both.
  s = s.replace(/^(.*\d.*?)((?:\s*,\s*|\s+)(?:(?:and|aur|और|మరియు|y|e|et|und) )?)(?=tomorrow(?!\p{L}).*\d)/iu, (all, a: string, b: string) => (placesIn(a, today).places.length || !hoursSaid(a).length || !/\S/.test(b) || (!/[,]|\p{L}/u.test(b)) ? all : `${a} today${b}`));
  const at = (x: string) => { const t = [...x.matchAll(/[\p{L}\p{M}]+|\d+/gu)]; return placesIn(x, today).places.map((p) => ({ p, from: t[p.i].index, to: t[p.end].index + t[p.end][0].length })); }, all = at(s); if (all.length < 2 || all.length > 4 || all.some(({ p }) => p.whole || p.from < today) || new Set(all.map(({ p }) => (p.twice ? today : p.from))).size !== all.length) return undefined;
  // First where a comma or an "and" parts them, else in front of each day.
  let parts = s.split(PARTED).filter((x) => x.trim()); if (parts.length !== all.length || parts.some((x) => at(x).length !== 1)) parts = all.map((x, i) => s.slice(i ? x.from : 0, all[i + 1]?.from ?? s.length)); if (parts.some((x) => at(x).length !== 1)) return undefined;
  return parts.map((x) => { const [{ p, from, to }] = at(x), words = `${x.slice(0, from).replace(/(?<![\p{L}\d]|\d )(?:on|this|am|el|le|il|on the) *$/iu, ' ')} ${x.slice(to).replace(/^ *(?:ko)(?!\p{L})/iu, ' ')}`.replace(/(?:^|\s)(?:and|aur|और|మరియు|y|e|et|und)\s*$|^[\s,]+|[\s,]+$/giu, ' ').replace(/\s+/g, ' ').trim(); return { day: p.twice ? today : p.from, words, ...(p.twice ? { twice: true as const } : {}) }; });
}
export interface DoseDay { name: string; day: Day; hours: string[]; odd?: true; twice?: true }
/** The same about medicines. One that stands in only one piece is meant in the others too. */
export function dosesByDay(said: string, today: Day, meds: Medicine[] = [], names: string[] = []): DoseDay[] | undefined {
  const all = eachDay(said, today); if (!all) return undefined;
  const read = (x: string) => { const d = dosesAlone(x, meds, names) ?? dosesAlone(`remind me ${x}`, meds, names); return d?.length === 1 && d[0].hours.length === 1 ? d[0] : undefined; }, own = all.map((x) => (onlyWhen(x.words) ? undefined : read(x.words))); if (all.some((x, i) => !own[i] && !onlyWhen(x.words))) return undefined;
  const first = own.find((x) => x); if (!first) return undefined; let last = first; const out: DoseDay[] = [];
  for (const [i, x] of all.entries()) { last = own[i] ?? last; const hours = own[i] ? own[i]!.hours : hoursSaid(x.words); if (hours.length !== 1) return undefined; out.push({ name: last.act.what, day: x.day, hours: hours[0], ...(x.twice ? { twice: true as const } : {}), ...(last.odd ? { odd: true as const } : {}) }); }
  return out;
}
/** "Today at 5 pm and tomorrow at 9 am" : a ring for each, once. Nothing is offered that is over, and where an hour can be read two ways a button says everything that it sets. */
export async function onTheirDays(whole: string, h: Hands, v: Voice, keep: string, sayDays: (deeds: Deed[], h: Hands, v: Voice) => string): Promise<Answer | undefined> {
  const me = h.me, tz = me.now.slice(0, 10), clock = me.now.slice(11, 16), quiet = plainVoice(v), all = dosesByDay((await gate()).withoutAsking(whole), tz, me.medicines, namesOf(me)); if (!all) return undefined;
  const left = all.map((x) => ({ ...x, hours: x.day === tz ? x.hours.filter((at) => at > clock) : x.hours })), open = left.filter((x) => x.hours.length || x.twice), over = all.filter((x, i) => !left[i].hours.length && !x.twice); if (!open.length) return undefined;
  const like = [...new Set(all.map((x) => x.name))].map((what) => doseIn(act('task', { what, repeat: 'daily' }), me.medicines, namesOf(me))?.like).find((x) => x?.length); if (like && new Set(all.map((x) => x.name)).size > 1) return undefined;
  const deed = (x: (typeof all)[number], at: string): Deed => { const name = ofOwner(x.name, whole); return { do: 'task', what: name, dose: name, when: { day: x.day, at: at as NonNullable<Deed['when']['at']> } }; };
  const ways = open.reduce<Deed[][]>((sofar, x) => sofar.flatMap((w) => [...x.hours.map((at) => [...w, deed(x, at)]), ...(x.twice ? all.find((y) => y.day === x.day)!.hours.map((at) => [...w, deed({ ...x, day: addDays(x.day, 7) as Day }, at)]) : [])]), [[]]).slice(0, 4), o = like ? { like } : {}; if (ways.length === 1 && !over.length && !open.some((x) => x.twice)) return filed(ways[0], o, h, quiet, keep, undefined, true);
  const p: Extract<Pending, { need: 'time' }> = { deed: ways[0][0], need: 'time', ...o, rings: [] }, gone = over.length ? `${say('hourGone', { time: [...new Set(over.flatMap((x) => x.hours))].map((at) => h.f.clock(`${tz}T${at}`)).join(', ') }, quiet)} ` : '';
  return { ...nothing(keep), state: 'asking', question: { text: `${gone}${say('ringsNot', {}, quiet)}`, rings: [], pending: p, options: [...ways.map((deeds, i) => ({ key: `e${i + 1}`, label: sayDays(deeds, h, v), deeds, ...(like ? { time: { like } } : {}) })), ...none(p, v)] } };
}
const clockless = (s: string): string => s.replace(/(?:(?<!\p{L})at )?(?<!\d)\d{1,2}(?::\d\d)? ?(?:[ap]\.?m\.?|baje|uhr)(?!\p{L})|(?<!\p{L})at \d{1,2}(?::\d\d)?|\d{1,2}:\d\d/giu, ' ').replace(/\s+/g, ' ').trim();
/** "The 25th", "the last day", "5": the answer to which day of the month. */
export async function onMonthDay(text: string, p: Extract<Pending, { need: 'time' }>, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  const t = clockless(text.trim().replace(/[.!]+$/, '')), hours = hoursSaid(text.replace(/\d+(?:st|nd|rd|th)(?!\p{L})/giu, ' ')), at = /(?:[ap]\.?m\.?|baje|uhr|:\d\d|\bat \d)/iu.test(text) && hours.length === 1 && hours[0].length === 1 ? hours[0][0] : undefined, many = t.split(/\s*(?:,|&|(?<!\p{L})(?:and|aur|y|e|et|und)(?!\p{L}))\s*/iu).filter((x) => x), read = (one: string) => { const bare = one.replace(/^(?:on |am |an dem |el |le |il |l['’]|o |no )?(?:the |dia |day )?/iu, ''); return [one, `on the ${bare} of every month`, `har mahine ki ${bare}`, `prati nela ${bare}`].map((x) => rhythmIn(x, h.me.today)).find((x) => x && !x.odd && x.months && x.monthDay && !/[\p{L}\p{N}]/u.test(x.rest)); }, r = read(t), hour = at ?? p.deed.when.at; if (!hour) return undefined;
  // One medicine has one day of the month in the records. Two of them are asked again, because the second would be lost behind a yes.
  if (!r) return many.length > 1 && many.every(read) ? { ...nothing(keep), state: 'asking', answers: true, question: { text: say('whichMonthDay', { thing: cap(p.deed.dose || p.deed.what), time: h.f.clock(`${h.me.today}T${hour}`) }, plainVoice(v)), rings: [], pending: p, options: none(p, v) } } : undefined;
  const deeds = [p.deed, ...(at ? [] : p.beside ?? [])].map((d): Deed => ({ ...d, repeat: 'monthly', days: { months: p.deed.days?.months ?? r.months, monthDay: r.monthDay }, when: { ...d.when, ...(at ? { at: at as NonNullable<Deed['when']['at']> } : {}) } })); return { ...await filed(deeds, p, h, plainVoice(v), keep), answers: true };
}
/** How often stands in the words, and only the hour is open: every button says the days as well. What of the days nobody understood is named, and then no day is offered. */
export function hourOfThem(d: Deed, often: Said, its: string, h: Hands, v: Voice): NonNullable<Answer['question']> | undefined {
  if (!(often.odd || often.months || often.weeks || often.on || often.every)) return undefined; const quiet = plainVoice(v), told = hoursIn(its, partSaid(its)), p: Extract<Pending, { need: 'time' }> = { deed: often.odd ? d : onDays(d, often), need: 'time', filed: true, rings: [] }, q = often.odd ? undefined : withoutHour(askTime(p, h, v, told.length === 1 ? told[0] : [...ANY]));
  return { ...(q ?? {}), text: [often.odd && say('notUnderstood', { words: often.odd }, quiet), say('ringsNot', {}, quiet)].filter(Boolean).join(' '), options: q ? q.options.map((o) => (o.deeds ? { ...o, label: does(h.f.clock(`${h.me.today}T${o.deeds[0].when.at}`), o.deeds[0], h, v) } : o)) : none(p, v) };
}
