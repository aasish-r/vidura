// When somebody works: what the acts of a sentence make of it, said back in one line (#148). Fetched when hours of work are filed.
import { addDays, type Clock, type Day, dow } from '@vidura/core';
import type { Done } from './acting.ts';
import { plainVoice } from './confirm.ts';
import type { Answer, Hands } from './hands.ts';
import { say, type Voice } from './lines.ts';

/** `on`: 0 is Sunday. */
export interface WorkHours { on?: number[]; at: Clock; minutes: number; more?: { on?: number[]; at: Clock; minutes: number } }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The days as one says them: Monday to Friday. */
export function daysSaid(on: number[]): string {
  if (on.length === 7) return 'every day'; const from = on.find((d) => !on.includes((d + 6) % 7))!, run = Array.from({ length: on.length }, (_, i) => (from + i) % 7), name = (d: number) => DAYS[d];
  if (on.length > 2 && run.every((d) => on.includes(d))) return `${name(from)} to ${name(run.at(-1)!)}`; const all = [...on].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(name); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0];
}
const ends = (x: { at: Clock; minutes: number }): Clock => { const end = (+x.at.slice(0, 2) * 60 + +x.at.slice(3) + x.minutes) % 1440; return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}` as Clock; }, parts = (w: WorkHours, clock: (c: Clock) => string): string => [w, ...(w.more && !w.more.on ? [w.more] : [])].map((x) => `${clock(x.at)} to ${clock(ends(x))}`).join(' and ');
/** Said back, in the words of the lead: "Work, Monday to Friday, 10:00 to 18:00." `from`: it begins on a day that is still to come. */
export const hoursLine = (w: WorkHours & { on: number[] }, clock: (c: Clock) => string, from?: string): string => `Work, ${daysSaid(w.on)}, ${parts(w, clock)}${w.more?.on ? `, and ${daysSaid(w.more.on)}, ${parts(w.more, clock)}` : ''}${from ? `, from ${from}` : ''}.`;
/** Hours that hold on some days alone: until when, and that the usual ones are what they were. */
export const someHoursLine = (w: WorkHours, days: { from: string; until: string; one: boolean; usual: boolean }, clock: (c: Clock) => string): string => `Work${w.on?.length && !days.one ? `, ${daysSaid(w.on)}` : ''}, ${parts(w, clock)}, ${days.one ? `only ${days.until}` : `${days.from ? `from ${days.from} ` : ''}until ${days.until}`}.${days.usual ? ' Your usual hours stay as they are.' : ''}`;
/** The usual hours are one rule. Hours that have a last day hold on those days alone, and the usual ones stay what they are. */
export async function hours(all: Done[], h: Hands, v: Voice): Promise<{ did: Pick<Answer, 'line' | 'change'>[]; left: Done[] }> {
  const quiet = plainVoice(v), out: { did: Pick<Answer, 'line' | 'change'>[]; left: Done[] } = { did: [], left: [] }, on = (x: Done) => (x.on ?? []).filter((d) => d < 7), no = { line: say('notChanged', {}, quiet) };
  const of = (x: Done) => ({ at: x.time!, minutes: (Date.parse(`2026-01-01T${x.end}:00Z`) - Date.parse(`2026-01-01T${x.time}:00Z`) + 864e5) % 864e5 / 6e4 });
  // One day alone: it was given with no last day, and no other day of the week beside it.
  const once = (x: Done) => !!x.day && !x.until && !x.every && on(x).every((d) => d === dow(x.day!)), some = (x: Done) => !!x.until || once(x), sets = all.filter((x) => x.time), caps = all.filter((x) => !x.time), most = caps.length ? Math.round(caps[0].n! * (caps[0].unit?.trim().toLowerCase()[0] === 'm' ? 1 : 60)) : undefined;
  const [first, second, ...rest] = sets.filter((x) => !some(x)), days = first ? on(first).length ? on(first) : [1, 2, 3, 4, 5] : []; out.left.push(...rest, ...caps.slice(1));
  if (first) {
    const other = second && on(second).length && on(second).join() !== days.join() ? { on: on(second) } : {}, from = first.day && first.day > h.me.today ? { from: first.day } : {}, w = { on: days, ...of(first), ...(second ? { more: { ...of(second), ...other } } : {}), ...from };
    const change = await h.worksAt!(w); out.did.push(change ? { change, line: hoursLine(w, h.f.clock, from.from && h.f.day(from.from, { from: h.me.today })) } : no);
  }
  // The longest day, held against the hours that were just said. One that cannot be is left out, and the line says why.
  if (most !== undefined) out.did.push(await h.atMost!(most));
  // Two stretches of the same days are said as two acts.
  const same = new Map<string, Done[]>(); for (const x of sets.filter(some)) { const k = [x.day, x.until, on(x)].join('/'); same.set(k, [...same.get(k) ?? [], x]); }
  for (const [x, y, ...more] of same.values()) {
    const span = { from: x.day ?? h.me.today, until: x.until ?? x.day! }, w = { on: on(x), ...of(x), ...(y ? { more: of(y) } : {}), ...span }, change = await h.worksAt!(w), day = (d: Day) => h.f.day(d, { from: h.me.today }); out.left.push(...more);
    out.did.push(change ? { change, line: someHoursLine(w, { from: span.from > h.me.today ? day(span.from) : '', until: day(span.until), one: span.from === span.until, usual: !!h.me.hours || !!first }, h.f.clock) } : addDays(span.from, 92) <= span.until ? { line: say('hoursLong', {}, quiet) } : no);
  }
  return out;
}
