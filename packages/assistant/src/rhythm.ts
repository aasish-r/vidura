// The days of a medicine, on the deed and in words. How they are read from a sentence stands in days-said.ts, which is fetched with the gate when a medicine is spoken of.
import type { Day, Often } from '@vidura/core';
import type { Deed } from './acts.ts';

/** `from`, `until`: the first and the last day. How often: `Often` in core/src/repeat.ts. */
export interface Rhythm extends Often { from?: Day; until?: Day }
/** The deed on the days that were said. They take the place of whatever a reader made of them. */
export function onDays(d: Deed, r: Rhythm | undefined): Deed {
  if (!r) return d; const { day: _, untilDay: __, ...when } = d.when, { days: ___, ...rest } = d;
  const often: Often = { ...(r.on ? { on: r.on } : {}), ...(r.every ? { every: r.every } : {}), ...(r.weeks ? { weeks: r.weeks } : {}), ...(r.months ? { months: r.months } : {}), ...(r.monthDay ? { monthDay: r.monthDay } : {}) };
  return { ...rest, repeat: r.months ? 'monthly' : r.on || r.weeks ? 'weekly' : 'daily', ...(Object.keys(often).length ? { days: often } : {}), when: { ...when, ...(r.from ? { day: r.from } : {}), ...(r.until ? { untilDay: r.until } : {}) } };
}

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });
/** The same turned back into words, so that a button and a line say all that is filed: "every Monday and Thursday, until Friday 25 December". `day` writes one date. */
export function rhythmText(r: Rhythm, day: (d: Day) => string): string {
  const name = (i: number) => WEEKDAY.format(Date.UTC(2026, 11, 20 + i)), weeks = (n: number) => (n === 1 ? 'every week' : `every ${n} weeks`), months = (n: number) => (n === 1 ? 'every month' : n === 12 ? 'every year' : `every ${n} months`);
  const list = (all: number[]) => { const x = [...all].sort((a, b) => (a || 7) - (b || 7)).map(name); return x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`; }, on = r.on, week = !!on && on.length === 5 && !on.includes(0) && !on.includes(6);
  const main = r.months ? `${months(r.months)}${r.monthDay === 31 ? ' on the last day' : ''}` : r.weeks && r.weeks > 1 ? [weeks(r.weeks), on && list(on)].filter(Boolean).join(', ') : r.every && r.every > 1 ? r.every === 2 ? 'every other day' : `every ${r.every} days` : !on ? r.weeks ? 'every week' : '' : week ? 'Monday to Friday' : on.length === 6 ? `every day but ${list([0, 1, 2, 3, 4, 5, 6].filter((i) => !on.includes(i)))}` : `every ${list(on)}`;
  return [main, r.from && `from ${day(r.from)}`, r.until && `until ${day(r.until)}`].filter(Boolean).join(', ');
}
