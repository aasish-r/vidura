// The days of a medicine, on the deed and in words. How they are read from a sentence stands in days-said.ts, which is fetched with the gate when a medicine is spoken of.
import type { Day } from '@vidura/core';
import type { Deed } from './acts.ts';

/** `on`: the days of the week, 0 = Sunday. `every`: each so many days. `from`, `until`: the first and the last day. */
export interface Rhythm { on?: number[]; every?: number; from?: Day; until?: Day }
/** The deed on the days that were said. They take the place of whatever a reader made of them. */
export function onDays(d: Deed, r: Rhythm | undefined): Deed {
  if (!r) return d; const { day: _, untilDay: __, ...when } = d.when, { days: ___, ...rest } = d;
  return { ...rest, repeat: r.on ? 'weekly' : 'daily', ...(r.on || r.every ? { days: { ...(r.on ? { on: r.on } : {}), ...(r.every ? { every: r.every } : {}) } } : {}), when: { ...when, ...(r.from ? { day: r.from } : {}), ...(r.until ? { untilDay: r.until } : {}) } };
}

type Tongue = { and: string; each(days: string): string; but(days: string): string; week: string; second: string; nth(n: number): string; from(day: string): string; until(day: string): string };
const WORDS: Record<string, Tongue> = {
  en: { and: 'and', each: (d) => `every ${d}`, but: (d) => `every day but ${d}`, week: 'Monday to Friday', second: 'every other day', nth: (n) => `every ${n} days`, from: (d) => `from ${d}`, until: (d) => `until ${d}` },
  hi: { and: 'aur', each: (d) => `har ${d}`, but: (d) => `${d} chhodkar roz`, week: 'Monday se Friday', second: 'ek din chhodkar', nth: (n) => `har ${n} din par`, from: (d) => `${d} se`, until: (d) => `${d} tak` },
  es: { and: 'y', each: (d) => `cada ${d}`, but: (d) => `cada día menos ${d}`, week: 'de lunes a viernes', second: 'un día sí y otro no', nth: (n) => `cada ${n} días`, from: (d) => `desde ${d}`, until: (d) => `hasta ${d}` },
  pt: { and: 'e', each: (d) => `cada ${d}`, but: (d) => `todos os dias menos ${d}`, week: 'de segunda a sexta', second: 'dia sim, dia não', nth: (n) => `a cada ${n} dias`, from: (d) => `a partir de ${d}`, until: (d) => `até ${d}` },
  fr: { and: 'et', each: (d) => `chaque ${d}`, but: (d) => `tous les jours sauf ${d}`, week: 'du lundi au vendredi', second: 'un jour sur deux', nth: (n) => `tous les ${n} jours`, from: (d) => `à partir de ${d}`, until: (d) => `jusqu'à ${d}` },
  de: { and: 'und', each: (d) => `jeden ${d}`, but: (d) => `jeden Tag außer ${d}`, week: 'Montag bis Freitag', second: 'jeden zweiten Tag', nth: (n) => `alle ${n} Tage`, from: (d) => `ab ${d}`, until: (d) => `bis ${d}` },
  it: { and: 'e', each: (d) => `ogni ${d}`, but: (d) => `ogni giorno tranne ${d}`, week: 'da lunedì a venerdì', second: 'un giorno sì e uno no', nth: (n) => `ogni ${n} giorni`, from: (d) => `da ${d}`, until: (d) => `fino a ${d}` },
};
/** The same turned back into words, so that a button and a line say all that is filed: "every Monday and Thursday, until Friday 25 December". `day` writes one date. */
export function rhythmText(r: Rhythm, code: string, day: (d: Day) => string): string {
  const w = WORDS[code] ?? WORDS.en, tongue = w === WORDS.en || code === 'hi' ? 'en-GB' : code, name = (i: number) => new Intl.DateTimeFormat(tongue, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i));
  const list = (all: number[]) => { const x = [...all].sort((a, b) => (a || 7) - (b || 7)).map(name); return x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} ${w.and} ${x.at(-1)}`; }, on = r.on, week = !!on && on.length === 5 && !on.includes(0) && !on.includes(6);
  const main = r.every && r.every > 1 ? r.every === 2 ? w.second : w.nth(r.every) : !on ? '' : week ? w.week : on.length === 6 ? w.but(list([0, 1, 2, 3, 4, 5, 6].filter((i) => !on.includes(i)))) : w.each(list(on));
  return [main, r.from && w.from(day(r.from)), r.until && w.until(day(r.until))].filter(Boolean).join(', ');
}
