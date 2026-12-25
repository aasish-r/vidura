// "I work Monday to Friday, 10 to 6": when somebody works, read by the phone alone (#148). Fetched when a sentence names work and an hour.
// Only what says it whole and says nothing else is taken for it: "Work 10 to 6 tomorrow" is one day, and "I worked 10 to 6" is over. English and Hindi in Latin letters.
import type { Clock } from '@vidura/core';
import type { Voice } from './lines.ts';

/** `on`: 0 is Sunday. Not there when no day was said, and then it is asked. */
export interface WorkHours { on?: number[]; at: Clock; minutes: number; more?: { at: Clock; minutes: number } }
const DAY = '(?:sun|mon|tue|tues|wed|weds|thu|thur|thurs|fri|sat)(?:days?|sdays?|nesdays?|rsdays?|urdays?)?s?|itwaar|ravivaar|som(?:vaar|waar)|mangal(?:vaar|waar)|budh(?:vaar|waar)|guru(?:vaar|waar)|shukra?(?:vaar|waar)|shani(?:vaar|waar)';
const NAMES = [/^(?:sun|itw|rav)/, /^(?:mon|som)/, /^(?:tue|man)/, /^(?:wed|bud)/, /^(?:thu|gur)/, /^(?:fri|shu)/, /^(?:sat|sha)/], dayOf = (x: string): number => NAMES.findIndex((r) => r.test(x));
const HOUR = String.raw`(\d{1,2})(?:[:.](\d\d))?\s*(a\.?m\.?|p\.?m\.?)?(?:\s*baje)?`, HOURS = new RegExp(String.raw`(?:from |between |subah )?${HOUR}\s*(?:to|till|until|and|se|-|–|—)\s*(?:shaam )?${HOUR}(?:\s*tak)?(?![\d:])`, 'i');
const FROM_TO = new RegExp(`(?:from )?(${DAY})\\s*(?:to|till|through|se|-|–|—)\\s*(${DAY})(?:\\s*tak)?`, 'i'), ONE = new RegExp(`(?<!\\p{L})(${DAY})(?!\\p{L})`, 'giu'), WEEKDAYS = /(?:every |on |all )?(?:week|working |work)\s?days?(?!\p{L})/iu, EVERY = /(?<!\p{L})(?:every ?day|daily|seven days a week|all week|roz|har din)(?!\p{L})/iu;
const SAYS = /(?<!\p{L})(?:work|working|office|job|duty|shift|kaam|my hours)(?!\p{L})/iu, REST = /^(?:i'm|i|we|mornings?|afternoons?|evenings?|nights?|then|again|am|is|are|my|mera|meri|mere|main|mai|the|a|in|at|on|and|from|usually|normally|always|generally|work|working|works|office|job|duty|shift|kaam|hours?|timings?|times?|time|every|each|weekly|days?|karta|karti|karte|hoon|hu|hun|hai|hain|ka|ki|ke|ko|se|tak|jaata|jaati|jata|jati|rehta|rehti|hota|remember|that|note|please|o'clock|of)$/iu;
const mins = (h: number, m: number): number => h * 60 + m;
/** "6 to 8 hours", "4 to 6 days": how much, and not from when. */
const AMOUNT = /^\s*(?:hours?|hrs?|h(?!\p{L})|days?|ghant\p{L}*|people|persons|times|minutes?|mins?|weeks?|months?|%)(?!\p{L})/iu, NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], WORDS = new RegExp(`(?<!\\p{L})(?:${NUMBERS.join('|')})(?!\\p{L})(?! days a week)`, 'gu');
/** The hour as it is meant. Without am or pm the day begins between six and noon, and ends within twelve hours after that. */
function stretch(m: RegExpExecArray): { at: Clock; minutes: number } | undefined {
  const [, h1, m1 = '0', p1, h2, m2 = '0', p2] = m, a = +h1, b = +h2; if (a > 23 || b > 24 || +m1 > 59 || +m2 > 59 || ((p1 || p2) && (a > 12 || b > 12))) return undefined;
  const half = (h: number, p: string) => (h % 12) + (/^p/i.test(p) ? 12 : 0), start = p1 ? half(a, p1) : a > 12 || a === 0 ? a : a >= 6 ? a : a + 12; let from = mins(start, +m1), to = p2 ? mins(half(b, p2), +m2) : mins(b, +m2);
  // "10 to 6 pm" and "9 to 5": the end is the next such hour. "10 pm to 6 am" goes over midnight.
  if (!p1 && p2 && a <= 12) { const am = mins(a % 12, +m1), pm = am + 720, near = (x: number) => (to - x + 1440) % 1440; from = near(am) <= 960 && near(am) > 0 ? am : pm; }
  if (!p2) while (to <= from && to + 720 <= from + 960) to += 720;
  let minutes = to - from; if (minutes <= 0) minutes += 1440; from %= 1440; return minutes >= 60 && minutes <= 960 ? { at: `${String(Math.floor(from / 60)).padStart(2, '0')}:${String(from % 60).padStart(2, '0')}` as Clock, minutes } : undefined;
}
/** From and to, wherever they stand in the words: for a reader that knew the days and left the end out. */
export const hoursIn = (text: string): { at: Clock; minutes: number } | undefined => { const m = HOURS.exec(text.normalize('NFC').toLowerCase()); return m ? stretch(m) : undefined; };
export function workHours(text: string): WorkHours | undefined {
  const s = text.normalize('NFC').toLowerCase().replace(/[’]/g, "'").replace(/[.!]+$/, '').replace(WORDS, (x) => String(NUMBERS.indexOf(x) + 1)).replace(/(?<!\p{L})(?:5|6|five|six) days a week(?!\p{L})/u, ' ').trim(); if (s.length > 120 || /\?/.test(s) || !SAYS.test(s)) return undefined;
  const m = HOURS.exec(s), when = m && stretch(m); if (!m || !when || AMOUNT.test(s.slice(m.index + m[0].length))) return undefined; let rest = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`, on: number[] | undefined;
  // "9 to 1 and 4 to 8": two stretches of one day, the second after the first.
  const n = HOURS.exec(rest), more = n ? stretch(n) : undefined; if (n) { if (!more || AMOUNT.test(rest.slice(n.index + n[0].length))) return undefined; const a = (x: { at: Clock }) => +x.at.slice(0, 2) * 60 + +x.at.slice(3); if (a(more) < a(when) + when.minutes) return undefined; rest = rest.replace(n[0], ' '); }
  if (HOURS.test(rest)) return undefined; const span = FROM_TO.exec(rest); if (span) { const a = dayOf(span[1].toLowerCase()), b = dayOf(span[2].toLowerCase()); if (a === b) return undefined; on = Array.from({ length: ((b - a + 7) % 7) + 1 }, (_, i) => (a + i) % 7); rest = rest.replace(span[0], ' '); }
  else if (WEEKDAYS.test(rest) && /week|working days?|workdays?/.test(WEEKDAYS.exec(rest)![0])) { on = [1, 2, 3, 4, 5]; rest = rest.replace(WEEKDAYS, ' '); }
  else if (/(?<!\p{L})weekends?(?!\p{L})/u.test(rest)) { on = [0, 6]; rest = rest.replace(/(?<!\p{L})weekends?(?!\p{L})/u, ' '); }
  else if (EVERY.test(rest)) { on = [0, 1, 2, 3, 4, 5, 6]; rest = rest.replace(EVERY, ' '); }
  // One bare day is that day and no rule: "Office on Monday, 10 to 6". "On Mondays", "every Monday", or several are one.
  const named = [...rest.matchAll(ONE)].map((x) => x[1]); if (named.length) { if (named.length === 1 && !on && !/s$/.test(named[0]) && !/(?:every|each|har) /.test(rest)) return undefined; on = [...new Set([...on ?? [], ...named.map(dayOf)])]; rest = rest.replace(ONE, ' '); }
  if ((rest.match(/[\p{L}\p{M}\p{N}']+/gu) ?? []).some((w) => !REST.test(w))) return undefined;
  return { ...(on ? { on: on.sort((a, b) => a - b) } : {}), ...when, ...(more ? { more } : {}) };
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The days as one says them: Monday to Friday. */
export function daysSaid(on: number[]): string {
  if (on.length === 7) return 'every day'; const from = on.find((d) => !on.includes((d + 6) % 7))!, run = Array.from({ length: on.length }, (_, i) => (from + i) % 7), name = (d: number) => DAYS[d];
  if (on.length > 2 && run.every((d) => on.includes(d))) return `${name(from)} to ${name(run.at(-1)!)}`; const all = [...on].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(name); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0];
}
/** Said back, in the words of the lead: "Work, Monday to Friday, 10:00 to 18:00." */
export const hoursLine = (w: WorkHours & { on: number[] }, clock: (c: Clock) => string, v: Voice): string => { const part = (x: { at: Clock; minutes: number }) => { const end = (+x.at.slice(0, 2) * 60 + +x.at.slice(3) + x.minutes) % 1440, to = `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}` as Clock; return v.lang === 'hi' ? `${clock(x.at)} se ${clock(to)}` : `${clock(x.at)} to ${clock(to)}`; }, hours = [w, ...(w.more ? [w.more] : [])].map(part).join(v.lang === 'hi' ? ' aur ' : ' and '); return `${v.lang === 'hi' ? 'Kaam' : 'Work'}, ${daysSaid(w.on)}, ${hours}.`; };
export const whichDays = (v: Voice): { text: string; labels: [string, string, string] } => (v.lang === 'hi' ? { text: 'Kaun se din kaam karte hain?', labels: ['Monday se Friday', 'Monday se Saturday', 'Har din'] } : { text: 'On which days do you work?', labels: ['Monday to Friday', 'Monday to Saturday', 'Every day'] });
