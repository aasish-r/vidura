// Time in the apps of the phone (#185): not how long the screen was on, but how long went to what the person says takes their time.
// An app is a "service" on record. Under which of the three words it stands is its `parent`, and `guessed` says that the word is ours and not theirs. The minutes stand by the app and by the part of the day, never by the word,
// so a word that is changed holds for the days before too. A reading has no words, so no list, search or answer comes upon it, and no request to a model ever holds the name of an app from here.
import { addDays, type Day, type Happening, type Id, type Thing } from '@vidura/core';
import type { AppWord } from './app-words.ts';
import type { Ctx } from './views/types.ts';

export type { AppWord };
/** After lights out goes before work: nobody is asked twice about one minute. */
export type AppPart = 'late' | 'work' | 'free';
export const APP = 'app:', READING = 'apps:', SITES_READ = 'sites:', under = (w: AppWord): Id => `${READING}${w}`;
export const isApp = (t: Thing | undefined): t is Thing => t?.role === 'service' && t.id.startsWith(APP);
export const wordOf = (t: Thing): AppWord => (t.parent === under('takes') ? 'takes' : t.parent === under('useful') ? 'useful' : 'none');

export interface AppSum { minutes: number; apps: { id: Id; name: string; minutes: number; guessed?: true }[] }
export interface AppTime {
  /** What takes their time, with when it did. A part that no day of the stretch knew is absent. */
  takes: AppSum & { parts: { late?: number; work?: number; free: number } };
  /** Beside it, and never added to it. */
  useful: AppSum;
  /** Seen, and not counted. */
  none: AppSum;
  /** The days that were read whole, and those of which nothing is known. No day is ever a zero because nobody looked. */
  read: Day[]; missing: Day[];
  /** Which devices told of it. */
  on: 'phone' | 'computer' | 'both';
}
/** A reading of the phone, or of a computer (#189): which device, and which part of the day. */
const PART = /^(apps|sites:[\w-]+):\d{4}-\d\d-\d\d:(late|work|free)$/, RANK: Record<AppWord, number> = { takes: 0, useful: 1, none: 2 };
/** A minute that two devices show is one minute. It goes to what takes their time, before what is useful, before what does not count. By the reading and the app: how many minutes have to go. */
function twice(c: Ctx, day: { h: Happening; device: string }[]): Map<string, number> {
  const out = new Map<string, number>(); if (new Set(day.map((x) => x.device)).size < 2) return out; const taken: (string | undefined)[] = [];
  const all = day.flatMap(({ h, device }) => (h.spells ?? []).flatMap((s) => { const t = c.s.find(s.thing); return isApp(t) ? [{ device, key: `${h.id} ${s.thing}`, rank: RANK[wordOf(t)], from: +s.at.slice(0, 2) * 60 + +s.at.slice(3), n: s.minutes }] : []; })).sort((a, b) => a.rank - b.rank || (a.device < b.device ? -1 : a.device > b.device ? 1 : a.from - b.from));
  for (const x of all) for (let m = x.from; m < x.from + x.n; m++) { taken[m] ??= x.device; if (taken[m] !== x.device) out.set(x.key, (out.get(x.key) ?? 0) + 1); }
  return out;
}
/** Where the time in apps went, by the words as they stand now. */
export function appTime(c: Ctx, from: Day, until: Day): AppTime {
  const by = new Map<Id, number>(), parts: AppTime['takes']['parts'] = { free: 0 }, days = new Map<Day, { h: Happening; device: string; part: AppPart }[]>();
  for (const h of c.s.between(from, until)) { const m = h.act === 'reading' && !h.gone ? PART.exec(h.id) : null; if (m) days.set(h.when.day, [...days.get(h.when.day) ?? [], { h, device: m[1], part: m[2] as AppPart }]); }
  for (const day of days.values()) { const less = twice(c, day); for (const { h, part } of day) { parts[part] ??= 0; for (const e of h.effects) { const t = c.s.find(e.thing), n = Math.max(0, (e.n ?? 0) - (less.get(`${h.id} ${e.thing}`) ?? 0)); if (!isApp(t) || !n) continue; by.set(t.id, (by.get(t.id) ?? 0) + n); if (wordOf(t) === 'takes') parts[part]! += n; } } }
  // Where a phone is read, a day of which only the computer tells is not known: it would look like one with little in it.
  const has = (of: (device: string) => boolean) => [...days].filter(([, x]) => x.some((y) => of(y.device))).map(([d]) => d), phone = has((d) => d === 'apps'), read = new Set(phone.length ? phone : has(() => true));
  const sum = (w: AppWord): AppSum => { const apps = [...by].flatMap(([id, minutes]) => { const t = c.s.find(id)!; return wordOf(t) === w ? [{ id, name: t.name, minutes, ...(t.guessed?.includes('parent') ? { guessed: true as const } : {}) }] : []; }).sort((a, b) => b.minutes - a.minutes || (a.name < b.name ? -1 : 1)); return { minutes: apps.reduce((n, a) => n + a.minutes, 0), apps }; };
  const missing: Day[] = []; for (let d = from; d <= until && d < c.today; d = addDays(d, 1)) if (!read.has(d)) missing.push(d);
  return { takes: { ...sum('takes'), parts }, useful: sum('useful'), none: sum('none'), read: [...read].sort(), missing, on: !has((d) => d !== 'apps').length ? 'phone' : phone.length ? 'both' : 'computer' };
}
/** The person's own word for an app. From then on it is no guess any more. */
export const wordFor = (c: Ctx, id: Id, as: AppWord): Thing[] => { const t = c.s.find(id); return isApp(t) ? [{ ...t, parent: under(as), guessed: (t.guessed ?? []).filter((g) => g !== 'parent') }] : []; };
export const appsNow = (c: Ctx): { id: Id; name: string }[] => c.s.things('service').filter(isApp).map((t) => ({ id: t.id, name: t.name }));
