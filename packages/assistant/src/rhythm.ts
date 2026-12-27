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

type Tongue = { last: string; weeks(n: number): string; months(n: number): string; and: string; each(days: string): string; but(days: string): string; week: string; second: string; nth(n: number): string; from(day: string): string; until(day: string): string };
const WORDS: Record<string, Tongue> = {
  en: { last: 'on the last day', weeks: (n) => (n === 1 ? 'every week' : `every ${n} weeks`), months: (n) => (n === 1 ? 'every month' : n === 12 ? 'every year' : `every ${n} months`), and: 'and', each: (d) => `every ${d}`, but: (d) => `every day but ${d}`, week: 'Monday to Friday', second: 'every other day', nth: (n) => `every ${n} days`, from: (d) => `from ${d}`, until: (d) => `until ${d}` },
};
/** The same turned back into words, so that a button and a line say all that is filed: "every Monday and Thursday, until Friday 25 December". `day` writes one date. */
export function rhythmText(r: Rhythm, code: string, day: (d: Day) => string): string {
  const w = WORDS[code] ?? WORDS.en, tongue = w === WORDS.en || code === 'hi' ? 'en-GB' : code, name = (i: number) => new Intl.DateTimeFormat(tongue, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i));
  const list = (all: number[]) => { const x = [...all].sort((a, b) => (a || 7) - (b || 7)).map(name); return x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} ${w.and} ${x.at(-1)}`; }, on = r.on, week = !!on && on.length === 5 && !on.includes(0) && !on.includes(6);
  const main = r.months ? `${w.months(r.months)}${r.monthDay === 31 ? ` ${w.last}` : ''}` : r.weeks && r.weeks > 1 ? [w.weeks(r.weeks), on && list(on)].filter(Boolean).join(', ') : r.every && r.every > 1 ? r.every === 2 ? w.second : w.nth(r.every) : !on ? r.weeks ? w.weeks(1) : '' : week ? w.week : on.length === 6 ? w.but(list([0, 1, 2, 3, 4, 5, 6].filter((i) => !on.includes(i)))) : w.each(list(on));
  return [main, r.from && w.from(day(r.from)), r.until && w.until(day(r.until))].filter(Boolean).join(', ');
}
/** A last day was said and nobody can read it: "until Easter". Then the button says that there is none. */
export const END_SAID = /^(?:until|till|til|up to|hasta|até|ate|jusqu|bis|fino)(?!\p{L})/iu;
