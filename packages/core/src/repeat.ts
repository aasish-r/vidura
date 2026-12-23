// What comes again, as it was said, made into the rule that the records keep. The lines that say it back and the rings are worked out from the same rule, so none of them can say something else.
import { addDays, days as daysOf, dow } from './time.ts';
import type { Day, Rule } from './schema.ts';

/** `on`: the days of the week, 0 = Sunday. `every`: each so many days, `weeks` and `months` so many of those. `monthDay`: which day of the month. */
export interface Often { on?: number[]; every?: number; weeks?: number; months?: number; monthDay?: number }
/** The part of a deed that says when: its first and its last day, how often, and on which days. */
export interface Repeats { when: { day?: Day; untilDay?: Day }; repeat?: 'daily' | 'weekdays' | 'weekly' | 'monthly'; days?: Often }
/** What comes every so many weeks or months is counted from its first day, so that day has to stand in the deed before anything is said or filed. `from`: the first day on which it can be. */
export function counted<T extends Repeats>(d: T, from: Day): T {
  const o = d.days; if (!o || !(o.weeks || o.months)) return d; const start = d.when.day ?? from, on = o.months ? undefined : o.on ?? [dow(start)];
  const first = o.monthDay ? daysOf({ freq: 'month', monthDay: o.monthDay, from: start }, start, addDays(start, 62))[0] : on ? [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(start, i)).find((x) => on.includes(dow(x)))! : start;
  return { ...d, days: { ...o, ...(on ? { on } : { monthDay: o.monthDay ?? +start.slice(8) }) }, when: { ...d.when, day: first } };
}
/** The days of a deed as a rule. The records and every line about it are made from this one. */
export function ruleOf(x: Repeats, from: Day): Rule {
  const d = counted(x, from), o = d.days, first = d.when.day ?? from, until = d.when.untilDay && d.when.untilDay >= first ? { until: d.when.untilDay } : {}, n = (every: number | undefined) => (every && every > 1 ? { every } : {});
  if (o?.months) return { freq: 'month', ...n(o.months), monthDay: o.monthDay!, from: first, ...until }; if (o?.on || o?.weeks) return { freq: 'week', ...n(o.weeks), on: o.on!, from: first, ...until }; if (o) return { freq: 'day', ...n(o.every), from: first, ...until };
  return x.repeat === 'daily' ? { freq: 'day', from: first, ...until } : x.repeat === 'weekdays' ? { freq: 'week', on: [1, 2, 3, 4, 5], from: first, ...until } : x.repeat === 'monthly' ? { freq: 'month', monthDay: +first.slice(8), from: first, ...until } : x.repeat === 'weekly' ? { freq: 'week', on: [dow(first)], from: first, ...until } : { freq: 'day', from: first, until: first };
}
/** The first days on which it falls. */
export const firstDays = (d: Repeats, from: Day, n: number): Day[] => { const r = ruleOf(d, from); return daysOf(r, r.from, addDays(r.from, 800)).slice(0, n); };

