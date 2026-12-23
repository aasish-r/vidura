// The days of a medicine, on the deed and in words. How they are read from a sentence stands in days-said.ts, which is fetched with the gate when a medicine is spoken of.
import { addDays, type Day, days as daysOf, dow, type Rule } from '@vidura/core';
import type { Deed } from './acts.ts';

/** `on`: the days of the week, 0 = Sunday. `every`: each so many days, `weeks` and `months` so many of those. `monthDay`: which day of the month. `from`, `until`: the first and the last day. */
export interface Often { on?: number[]; every?: number; weeks?: number; months?: number; monthDay?: number }
export interface Rhythm extends Often { from?: Day; until?: Day }
/** The deed on the days that were said. They take the place of whatever a reader made of them. */
export function onDays(d: Deed, r: Rhythm | undefined): Deed {
  if (!r) return d; const { day: _, untilDay: __, ...when } = d.when, { days: ___, ...rest } = d;
  const often: Often = { ...(r.on ? { on: r.on } : {}), ...(r.every ? { every: r.every } : {}), ...(r.weeks ? { weeks: r.weeks } : {}), ...(r.months ? { months: r.months } : {}), ...(r.monthDay ? { monthDay: r.monthDay } : {}) };
  return { ...rest, repeat: r.months ? 'monthly' : r.on || r.weeks ? 'weekly' : 'daily', ...(Object.keys(often).length ? { days: often } : {}), when: { ...when, ...(r.from ? { day: r.from } : {}), ...(r.until ? { untilDay: r.until } : {}) } };
}

type Repeats = Pick<Deed, 'when' | 'repeat' | 'days'>;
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

type Tongue = { weeks(n: number): string; months(n: number): string; and: string; each(days: string): string; but(days: string): string; week: string; second: string; nth(n: number): string; from(day: string): string; until(day: string): string };
const WORDS: Record<string, Tongue> = {
  en: { weeks: (n) => (n === 1 ? 'every week' : `every ${n} weeks`), months: (n) => (n === 1 ? 'every month' : n === 12 ? 'every year' : `every ${n} months`), and: 'and', each: (d) => `every ${d}`, but: (d) => `every day but ${d}`, week: 'Monday to Friday', second: 'every other day', nth: (n) => `every ${n} days`, from: (d) => `from ${d}`, until: (d) => `until ${d}` },
  hi: { weeks: (n) => (n === 1 ? 'har hafte' : `har ${n} hafte`), months: (n) => (n === 1 ? 'har mahine' : n === 12 ? 'har saal' : `har ${n} mahine`), and: 'aur', each: (d) => `har ${d}`, but: (d) => `${d} chhodkar roz`, week: 'Monday se Friday', second: 'ek din chhodkar', nth: (n) => `har ${n} din par`, from: (d) => `${d} se`, until: (d) => `${d} tak` },
  es: { weeks: (n) => (n === 1 ? 'cada semana' : `cada ${n} semanas`), months: (n) => (n === 1 ? 'cada mes' : n === 12 ? 'cada año' : `cada ${n} meses`), and: 'y', each: (d) => `cada ${d}`, but: (d) => `cada día menos ${d}`, week: 'de lunes a viernes', second: 'un día sí y otro no', nth: (n) => `cada ${n} días`, from: (d) => `desde ${d}`, until: (d) => `hasta ${d}` },
  pt: { weeks: (n) => (n === 1 ? 'toda semana' : `a cada ${n} semanas`), months: (n) => (n === 1 ? 'todo mês' : n === 12 ? 'todo ano' : `a cada ${n} meses`), and: 'e', each: (d) => `cada ${d}`, but: (d) => `todos os dias menos ${d}`, week: 'de segunda a sexta', second: 'dia sim, dia não', nth: (n) => `a cada ${n} dias`, from: (d) => `a partir de ${d}`, until: (d) => `até ${d}` },
  fr: { weeks: (n) => (n === 1 ? 'chaque semaine' : `toutes les ${n} semaines`), months: (n) => (n === 1 ? 'chaque mois' : n === 12 ? 'chaque année' : `tous les ${n} mois`), and: 'et', each: (d) => `chaque ${d}`, but: (d) => `tous les jours sauf ${d}`, week: 'du lundi au vendredi', second: 'un jour sur deux', nth: (n) => `tous les ${n} jours`, from: (d) => `à partir de ${d}`, until: (d) => `jusqu'à ${d}` },
  de: { weeks: (n) => (n === 1 ? 'jede Woche' : `alle ${n} Wochen`), months: (n) => (n === 1 ? 'jeden Monat' : n === 12 ? 'jedes Jahr' : `alle ${n} Monate`), and: 'und', each: (d) => `jeden ${d}`, but: (d) => `jeden Tag außer ${d}`, week: 'Montag bis Freitag', second: 'jeden zweiten Tag', nth: (n) => `alle ${n} Tage`, from: (d) => `ab ${d}`, until: (d) => `bis ${d}` },
  it: { weeks: (n) => (n === 1 ? 'ogni settimana' : `ogni ${n} settimane`), months: (n) => (n === 1 ? 'ogni mese' : n === 12 ? 'ogni anno' : `ogni ${n} mesi`), and: 'e', each: (d) => `ogni ${d}`, but: (d) => `ogni giorno tranne ${d}`, week: 'da lunedì a venerdì', second: 'un giorno sì e uno no', nth: (n) => `ogni ${n} giorni`, from: (d) => `da ${d}`, until: (d) => `fino a ${d}` },
};
/** The same turned back into words, so that a button and a line say all that is filed: "every Monday and Thursday, until Friday 25 December". `day` writes one date. */
export function rhythmText(r: Rhythm, code: string, day: (d: Day) => string): string {
  const w = WORDS[code] ?? WORDS.en, tongue = w === WORDS.en || code === 'hi' ? 'en-GB' : code, name = (i: number) => new Intl.DateTimeFormat(tongue, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i));
  const list = (all: number[]) => { const x = [...all].sort((a, b) => (a || 7) - (b || 7)).map(name); return x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} ${w.and} ${x.at(-1)}`; }, on = r.on, week = !!on && on.length === 5 && !on.includes(0) && !on.includes(6);
  const main = r.months ? w.months(r.months) : r.weeks && r.weeks > 1 ? [w.weeks(r.weeks), on && list(on)].filter(Boolean).join(', ') : r.every && r.every > 1 ? r.every === 2 ? w.second : w.nth(r.every) : !on ? '' : week ? w.week : on.length === 6 ? w.but(list([0, 1, 2, 3, 4, 5, 6].filter((i) => !on.includes(i)))) : w.each(list(on));
  return [main, r.from && w.from(day(r.from)), r.until && w.until(day(r.until))].filter(Boolean).join(', ');
}
