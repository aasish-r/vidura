// The doses of today, with those of the night that belongs to it: a day goes on until four, and the one of 00:30 lies on the calendar's next day (#69).
import { addDays, type Day, days, doseName, dow, fold, type Happening, type Id, isDose, isThing, occurrence, type Often, type Rec, type Rule, sameDose, type Store, type Thing, type Wall, wall } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** The hour a dose is due at, also when it was taken at another one. */
export const hourOf = (t: Thing | undefined, h: Happening): Wall | undefined => { const at = t?.rule?.at; return h.state === 'done' && h.slot && !h.moves?.length ? at && wall(h.slot, at) : h.slot || h.state !== 'done' ? h.when.start : undefined; };
/** Every dose of these hours that is planned or taken, the earliest first. `at`: its hour, also when it was taken at another one. */
export function dosesNow(c: Ctx, of: Thing[]): { of: string; id: string; at: Wall; took?: Wall }[] {
  // The one of one at night can be taken at half past ten: from four hours before on it is there.
  const ids = new Map(of.map((t) => [t.id, t])), next = addDays(c.today, 1), soon = new Date(Date.parse(`${c.now.slice(0, 16)}:00Z`) + 240 * 60_000).toISOString().slice(0, 16), night = soon.slice(0, 10) === next, hour = (h: Happening): Wall | undefined => hourOf(ids.get(h.thing!), h) ?? h.when.start;
  return c.s.between(c.today, night ? next : c.today).filter((h) => h.act === 'do' && !!h.slot && ids.has(h.thing!) && (h.state === 'planned' || h.state === 'done')).flatMap((h) => { const at = hour(h); return at && (h.when.day === c.today || at <= soon) ? [{ of: h.thing!, id: h.id, at, ...(h.state === 'done' ? { took: h.when.start ?? at } : {}) }] : []; }).sort((a, b) => (a.at < b.at ? -1 : 1));
}
/** The days of a rule as they were said, where they are not simply every day without an end: what an hour alone must not change (#95). */
export function oftenOf(r: Rule | undefined): Often & { until?: Day } | undefined {
  if (!r || r.until === r.from) return undefined; const n = r.every ?? 1, until = r.until ? { until: r.until } : {};
  if (r.freq === 'month') return { months: n, monthDay: r.monthDay ?? +r.from.slice(8), ...until }; if (r.freq === 'week') return { on: r.on?.length ? r.on : [dow(r.from)], ...(n > 1 ? { weeks: n } : {}), ...until };
  return n > 1 || r.until ? { ...(n > 1 ? { every: n } : {}), ...until } : undefined;
}
/** The minutes at which this medicine is due between two days, as the records would stand with a draft on top: `of` its rules, `put` what the draft writes, `gone` what it takes away. */
export const dosesOf = (...x: Parameters<typeof turnsOf>) => (a: Day, b: Day): Wall[] => turnsOf(...x)(a, b).filter((h) => h.state === 'planned').map((h) => h.when.start!);
/** The same with what each of them is, and those that were taken. */
export function turnsOf(s: Store, name: string, of: Thing[], put: Rec[], gone: Set<Id>): (a: Day, b: Day) => Happening[] {
  const mine = of.filter((t) => t.state !== 'dropped' && !!t.rule && !gone.has(t.id) && isDose(s, t) && fold(doseName(s, t).trim()) === name), over = new Map(put.flatMap((r) => (isThing(r) ? [] : [[r.id, r] as const])));
  return (a, b) => mine.flatMap((t) => {
    const kept = new Map([...s.touching(t.id), ...over.values()].filter((h) => h.thing === t.id && h.act === 'do' && !gone.has(h.id)).map((h) => [h.id, over.get(h.id) ?? h]));
    return [...kept.values(), ...days(t.rule!, a, b).map((d) => occurrence(t, d)).filter((h) => !kept.has(h.id))];
  }).filter((h) => h.when.day >= a && h.when.day <= b && !!h.when.start && (h.state === 'planned' || h.state === 'done'));
}
/** How many of them are one too many: two at one minute. */
export const twice = (at: Wall[]): number => at.length - new Set(at).size;
