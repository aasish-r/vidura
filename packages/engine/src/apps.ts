// Time in the apps of the phone (#185): not how long the screen was on, but how long went to what the person says takes their time.
// An app is a "service" on record. Under which of the three words it stands is its `parent`, and `guessed` says that the word is ours and not theirs. The minutes stand by the app and by the part of the day, never by the word,
// so a word that is changed holds for the days before too. A reading has no words, so no list, search or answer comes upon it, and no request to a model ever holds the name of an app from here.
import { addDays, type Day, type Id, type Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

export type AppWord = 'takes' | 'useful' | 'none';
/** After lights out goes before work: nobody is asked twice about one minute. */
export type AppPart = 'late' | 'work' | 'free';
export const APP = 'app:', READING = 'apps:', under = (w: AppWord): Id => `${READING}${w}`;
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
}
/** Where the time in apps went, by the words as they stand now. */
export function appTime(c: Ctx, from: Day, until: Day): AppTime {
  const by = new Map<Id, number>(), parts: AppTime['takes']['parts'] = { free: 0 }, read = new Set<Day>(), part = /^apps:\d{4}-\d\d-\d\d:(late|work|free)$/;
  for (const h of c.s.between(from, until)) {
    const p = h.act === 'reading' && !h.gone ? (part.exec(h.id)?.[1] as AppPart | undefined) : undefined; if (!p) continue; read.add(h.when.day); parts[p] ??= 0;
    for (const e of h.effects) { const t = c.s.find(e.thing); if (!isApp(t) || !e.n) continue; by.set(t.id, (by.get(t.id) ?? 0) + e.n); if (wordOf(t) === 'takes') parts[p]! += e.n; }
  }
  const sum = (w: AppWord): AppSum => { const apps = [...by].flatMap(([id, minutes]) => { const t = c.s.find(id)!; return wordOf(t) === w ? [{ id, name: t.name, minutes, ...(t.guessed?.includes('parent') ? { guessed: true as const } : {}) }] : []; }).sort((a, b) => b.minutes - a.minutes || (a.name < b.name ? -1 : 1)); return { minutes: apps.reduce((n, a) => n + a.minutes, 0), apps }; };
  const missing: Day[] = []; for (let d = from; d <= until && d < c.today; d = addDays(d, 1)) if (!read.has(d)) missing.push(d);
  return { takes: { ...sum('takes'), parts }, useful: sum('useful'), none: sum('none'), read: [...read].sort(), missing };
}
/** The person's own word for an app. From then on it is no guess any more. */
export const wordFor = (c: Ctx, id: Id, as: AppWord): Thing[] => { const t = c.s.find(id); return isApp(t) ? [{ ...t, parent: under(as), guessed: (t.guessed ?? []).filter((g) => g !== 'parent') }] : []; };
export const appsNow = (c: Ctx): { id: Id; name: string }[] => c.s.things('service').filter(isApp).map((t) => ({ id: t.id, name: t.name }));
