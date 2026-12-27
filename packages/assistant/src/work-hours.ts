// When somebody works, said back in one line (#148). Fetched when hours of work are filed.
import type { Clock } from '@vidura/core';
import type { Voice } from './lines.ts';

/** `on`: 0 is Sunday. */
export interface WorkHours { on?: number[]; at: Clock; minutes: number; more?: { at: Clock; minutes: number } }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The days as one says them: Monday to Friday. */
export function daysSaid(on: number[]): string {
  if (on.length === 7) return 'every day'; const from = on.find((d) => !on.includes((d + 6) % 7))!, run = Array.from({ length: on.length }, (_, i) => (from + i) % 7), name = (d: number) => DAYS[d];
  if (on.length > 2 && run.every((d) => on.includes(d))) return `${name(from)} to ${name(run.at(-1)!)}`; const all = [...on].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(name); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0];
}
/** Said back, in the words of the lead: "Work, Monday to Friday, 10:00 to 18:00." */
export const hoursLine = (w: WorkHours & { on: number[] }, clock: (c: Clock) => string, v: Voice): string => { const part = (x: { at: Clock; minutes: number }) => { const end = (+x.at.slice(0, 2) * 60 + +x.at.slice(3) + x.minutes) % 1440, to = `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}` as Clock; return v.lang === 'hi' ? `${clock(x.at)} se ${clock(to)}` : `${clock(x.at)} to ${clock(to)}`; }, hours = [w, ...(w.more ? [w.more] : [])].map(part).join(v.lang === 'hi' ? ' aur ' : ' and '); return `${v.lang === 'hi' ? 'Kaam' : 'Work'}, ${daysSaid(w.on)}, ${hours}.`; };
