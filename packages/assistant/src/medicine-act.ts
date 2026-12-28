// What a model hands over when somebody speaks of a medicine (#192). It has understood the sentence: the name, the hours, the days and whose it is are settled here, or it says of which it is not sure.
// Code looks at the form and at nothing else: an hour is an hour, a date is a date, and what it points at is on record. It never reads the sentence.
import type { Clock, Day, Id } from '@vidura/core';

export type MedicineField = 'name' | 'dose' | 'who' | 'times' | 'days' | 'from' | 'until';
const FIELDS: readonly MedicineField[] = ['name', 'dose', 'who', 'times', 'days', 'from', 'until'];
/** set: a new one. change: another hour, day, end, name or dose. end: it stops. pause: it is left out from one day to another. taken, left: one dose. */
export const HOWS = ['set', 'change', 'end', 'pause', 'taken', 'left'] as const;
export interface MedicineAct {
  do: 'medicine'; how: (typeof HOWS)[number];
  ref?: string;                  // which one on record, by the sign it had in the list that the model was given. None: a new one
  name?: string;                 // with its strength, where one was said: "Telma 40 mg"
  dose?: string;                 // how much each time: "2 tablets"
  needed?: true;                 // only when it is needed: it stands on record and never rings
  who?: string;                  // a person on record by their sign, or a name. None: the person's own
  times?: Clock[];
  one?: true;                    // `times` names only the hour that becomes another one. Its other hours ring on
  on?: number[];                 // days of the week, 0 is Sunday
  every?: { n: number; unit: 'day' | 'week' | 'month' };
  daily?: true;                  // "every day" was said as such, and not left out
  from?: Day; until?: Day;
  turn?: { day: Day; at?: Clock };
  count?: number;
  unsure?: MedicineField[]; ask?: string; unplaced?: string;
}

const text = (x: unknown, most: number): string | undefined => (typeof x === 'string' && x.trim() && x.length <= most ? x.trim() : undefined);
export const isClock = (x: unknown): x is Clock => { if (typeof x !== 'string' || x.length !== 5 || x[2] !== ':') return false; const [h, m] = [Number(x.slice(0, 2)), Number(x.slice(3))]; return Number.isInteger(h) && Number.isInteger(m) && h >= 0 && h < 24 && m >= 0 && m < 60; };
export const isDay = (x: unknown): x is Day => { if (typeof x !== 'string' || x.length !== 10) return false; const t = new Date(`${x}T00:00:00Z`); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === x; };
const whole = (x: unknown, least: number, most: number): x is number => Number.isInteger(x) && (x as number) >= least && (x as number) <= most;

/** The form of one act. What does not have it is left out and its field is named as not sure, so that it is asked for and never guessed. Undefined: this is no such act. */
export function medicineAct(raw: unknown): MedicineAct | undefined {
  if (!raw || typeof raw !== 'object') return undefined; const x = raw as Record<string, unknown>; if (x.do !== 'medicine' || !HOWS.includes(x.how as never)) return undefined;
  const unsure = new Set<MedicineField>(Array.isArray(x.unsure) ? FIELDS.filter((f) => (x.unsure as unknown[]).includes(f)) : []), has = (v: unknown): boolean => v !== undefined && v !== null && v !== '';
  const times = Array.isArray(x.times) ? [...new Set((x.times as unknown[]).filter(isClock))].sort() : []; if (Array.isArray(x.times) ? times.length !== new Set(x.times).size : has(x.times)) unsure.add('times');
  const on = Array.isArray(x.on) ? [...new Set((x.on as unknown[]).filter((d): d is number => whole(d, 0, 6)))].sort() : []; if (Array.isArray(x.on) ? on.length !== new Set(x.on).size : has(x.on)) unsure.add('days');
  const e = x.every as { n?: unknown; unit?: unknown } | undefined, every = e && whole(e.n, 1, 60) && ['day', 'week', 'month'].includes(e.unit as string) ? { n: e.n, unit: e.unit as 'day' | 'week' | 'month' } : undefined; if (has(e) && !every) unsure.add('days');
  const from = isDay(x.from) ? x.from : undefined, until = isDay(x.until) ? x.until : undefined; if (has(x.from) && !from) unsure.add('from'); if (has(x.until) && !until) unsure.add('until'); if (from && until && until < from) unsure.add('until');
  const t = x.turn as { day?: unknown; at?: unknown } | undefined, turn = t && isDay(t.day) ? { day: t.day, ...(isClock(t.at) ? { at: t.at } : {}) } : undefined;
  const [ref, name, dose, who, ask, unplaced] = [text(x.ref, 12), text(x.name, 80), text(x.dose, 40), text(x.who, 80), text(x.ask, 300), text(x.unplaced, 300)]; if (has(x.name) && !name) unsure.add('name');
  return { do: 'medicine', how: x.how as MedicineAct['how'], ...(ref ? { ref } : {}), ...(name ? { name } : {}), ...(dose ? { dose } : {}), ...(x.needed === true ? { needed: true as const } : {}), ...(who ? { who } : {}), ...(times.length ? { times, ...(x.one === true ? { one: true as const } : {}) } : {}), ...(on.length && on.length < 7 ? { on } : {}), ...(every && (every.n > 1 || every.unit !== 'day') ? { every } : {}), ...(every?.n === 1 && every.unit === 'day' && !on.length || on.length === 7 ? { daily: true as const } : {}), ...(from ? { from } : {}), ...(until ? { until } : {}), ...(turn ? { turn } : {}), ...(whole(x.count, 1, 20) ? { count: x.count } : {}), ...(unsure.size ? { unsure: FIELDS.filter((f) => unsure.has(f)) } : {}), ...(ask ? { ask } : {}), ...(unplaced ? { unplaced } : {}) };
}

/** What stands of one medicine: today on record, or on the card. */
export interface Stands { name: string; dose: string; who: Id | ''; whoName: string; /** It never rings. */ needed?: true; times: Clock[]; on: number[]; every?: { n: number; unit: 'day' | 'week' | 'month' }; from: Day; until?: Day; /** What takes over from a day on, on record already. */ next?: { from: Day; times: Clock[] } }
/** One row of the card. `of`: the one on record that it changes. `before`: what stands there today. `lacks`: without it nothing can ring, so it cannot be confirmed yet. `pause`: the days that are left out. */
export interface CardRow { key: string; how: 'set' | 'change' | 'end' | 'pause'; of?: Id; now: Stands; before?: Stands; pause?: { first: Day; last?: Day; /** Only these hours of it. The others ring. */ at?: Clock[] }; /** Which hours were named, and on which days it is taken after all: what was left out of them rings again, where the row changes nothing else. */ again?: { first?: Day; last?: Day; at?: Clock[]; all?: true }; unsure: MedicineField[]; /** Named, and it was so already. Beside a change on another device it counts as said (both-parts.ts). */ said?: ('days' | 'hour')[]; /** Hours of today that were still to come when it was said, and are over since. */ late?: Clock[]; unplaced?: string; ask?: string; lacks: MedicineField[] }
