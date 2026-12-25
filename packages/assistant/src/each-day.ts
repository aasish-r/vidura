// Several days in one sentence, each with an hour of its own: "today at 5 pm and tomorrow at 9 am" (#149). Two hours are two rings, and none of them is put on the other's day.
// Read word for word on the phone, and only where every word has its place. Anything else goes the usual way, which asks. No native speaker has read the words.
import type { Day } from '@vidura/core';
import type { Medicine } from './hands.ts';
import { clocked } from './clock.ts';
import { placesIn, TOO } from './days-said.ts';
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
