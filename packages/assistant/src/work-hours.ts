// When somebody works, said back in one line (#148). Fetched when hours of work are filed.
import { addDays, type Clock, type Day, dayNo, dow } from '@vidura/core';
import type { Hands, HoursTold } from './hands.ts';
import type { Voice } from './lines.ts';

/** `on`: 0 is Sunday. */
export interface WorkHours { on?: number[]; at: Clock; minutes: number; more?: { on?: number[]; at: Clock; minutes: number } }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The days as one says them: Monday to Friday. */
export function daysSaid(on: number[]): string {
  if (on.length === 7) return 'every day'; const from = on.find((d) => !on.includes((d + 6) % 7))!, run = Array.from({ length: on.length }, (_, i) => (from + i) % 7), name = (d: number) => DAYS[d];
  if (on.length > 2 && run.every((d) => on.includes(d))) return `${name(from)} to ${name(run.at(-1)!)}`; const all = [...on].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(name); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0];
}
const endOf = (x: { at: Clock; minutes: number }): Clock => { const end = (+x.at.slice(0, 2) * 60 + +x.at.slice(3) + x.minutes) % 1440; return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}` as Clock; };
/** The usual hours that a sentence tells, one or two stretches, all from the same day on. Two that meet on a day are no two shifts: that day has the hours that were said for fewer days, and else the later ones. */
export function usualFrom(x: { on: number[]; at: Clock; minutes: number }, y?: { on: number[]; at: Clock; minutes: number }): WorkHours & { on: number[] } {
  const first = { ...x, on: x.on.length ? x.on : [1, 2, 3, 4, 5] }; if (!y) return first; const second = { ...y, on: y.on.length ? y.on : first.on }, same = first.on.length === second.on.length && first.on.every((d) => second.on.includes(d)); if (same) return { ...first, more: { at: y.at, minutes: y.minutes } };
  const start = (h: { at: Clock }) => +h.at.slice(0, 2) * 60 + +h.at.slice(3), meet = start(first) < start(second) + second.minutes && start(second) < start(first) + first.minutes, [wide, few] = first.on.length > second.on.length ? [first, second] : [second, first], left = meet ? wide.on.filter((d) => !few.on.includes(d)) : wide.on;
  if (!left.length) return few; const [a, b] = wide === first ? [{ ...first, on: left }, second] : [first, { ...second, on: left }]; return { ...a, more: b };
}
/** Said back, in the words of the lead: "Work, Monday to Friday, 10:00 to 18:00." `from`: they begin on a day that is still to come. */
export const hoursLine = (w: WorkHours & { on: number[] }, clock: (c: Clock) => string, v: Voice, from?: string, had?: boolean): string => { const part = (x: { at: Clock; minutes: number }) => `${clock(x.at)} to ${clock(endOf(x))}`, hours = [w, ...(w.more && !w.more.on ? [w.more] : [])].map(part).join(' and '); return `Work, ${daysSaid(w.on)}, ${hours}${w.more?.on ? `, and ${daysSaid(w.more.on)}, ${part(w.more)}` : ''}${from ? `, from ${from}${had ? '. Until then as before' : ''}` : ''}.`; };
/** Hours for some days only, with the days: "This week until 19:00. From Monday as before." So whoever meant their usual hours sees at once that it was heard otherwise. */
export function onlyLine(x: { told: HoursTold[]; back?: Day; stays?: Day; gone?: Day }, f: Hands['f'], today: Day): string {
  const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), day = (d: Day): string => { const n = dayNo(d) - dayNo(today); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? DAYS[dow(d)] : f.day(d, { from: today }); };
  const span = (ds: Day[]): string => { const a = ds[0], b = ds.at(-1)!; if (ds.length < 2) return day(a); if (ds.length === 2 && addDays(a, 1) !== b) return `${day(a)} and ${day(b)}`; const named = `${day(a)} to ${day(b)}`, on = [...new Set(ds.map(dow))]; return dayNo(b) - dayNo(a) + 1 === ds.length ? named : `${named}, ${daysSaid(on)}`; };
  const one = (t: HoursTold): string => { const [name, on] = t.whole ? [`${t.whole} week`, ''] : span(t.days).split(/, (.*)/); return `${upper(name)}${on ? `, ${on},` : t.starts ? '' : ','} ${t.starts ? `until ${f.clock(endOf(t))}` : `${f.clock(t.at)} to ${f.clock(endOf(t))}`}.${t.off ? ` ${upper(t.off.map(day).join(' and '))} stay${t.off.length > 1 ? '' : 's'} free.` : ''}`; };
  return [...x.told.filter((t) => t.days.length).map(one), x.back ? `From ${x.told.length === 1 && x.told[0].whole === 'this' ? DAYS[dow(x.back)] : day(x.back)} as before.` : '', x.stays ? `The other hours that you named for days up to ${f.day(x.stays, { from: today })} stay.` : '', x.gone ? `The hours that were to begin on ${f.day(x.gone, { from: today })} are no longer planned.` : ''].filter(Boolean).join(' ');
}
