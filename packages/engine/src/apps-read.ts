// What a day of the phone's apps writes (#185). It comes with the facts of the phone and nowhere else. The words for the apps, and the sums, are in apps.ts.
import { addDays, type Clock, type Day, giveOf, goesBy, type Happening, isNight, type Id, sideOf, span, type Thing, wallAt } from '@vidura/core';
import { guessOf } from './app-words.ts';
import { APP, type AppPart, type AppWord, isApp, READING, under, wordOf } from './apps.ts';
import type { Ctx } from './views/types.ts';

export interface AppDay { id: string; name: string; kind?: string; minutes: number; at: [from: number, to: number][] }
type Span = [number, number];
/** The minutes of `a` that lie in none and in some of `b`. */
function cut(a: Span[], b: Span[]): { inside: Span[]; outside: Span[] } {
  let outside = a; const inside: Span[] = [];
  for (const [x, y] of b) outside = outside.flatMap(([p, q]): Span[] => { if (q <= x || p >= y) return [[p, q]]; inside.push([Math.max(p, x), Math.min(q, y)]); return [...(p < x ? [[p, x] as Span] : []), ...(q > y ? [[y, q] as Span] : [])]; });
  return { inside, outside };
}
/** When it was night and when it was work on that day, as far as it is on record. Undefined: nobody knows, and then nothing is said of it. */
function hoursOf(c: Ctx, day: Day): { late?: Span[]; work?: Span[] } {
  const ms = (h: Happening): Span[] => { const x = span(h.when, c.w.zone); return x && x[1] > x[0] ? [[x[0] * 60_000, x[1] * 60_000]] : []; }, near = c.s.between(addDays(day, -1), addDays(day, 1)).filter((h) => h.act === 'do' && h.state !== 'skipped' && !!h.when.start);
  const slept = near.filter((h) => h.state === 'done' && h.effects.some((e) => goesBy(e.thing, 'sleep'))), late = (slept.length ? slept : near.filter((h) => isNight(c.s, h))).flatMap(ms);
  const work = near.filter((h) => h.when.day === day && giveOf(c.s, h) === 'hold' && sideOf(c.s, c.s.find(h.thing)) !== 'personal').flatMap(ms);
  return { ...(late.length ? { late } : {}), ...(work.length ? { work } : {}) };
}
/** The stretches of one app as they are drawn: to five minutes, two that nearly touch are one, and what is shorter stands in the sum alone. So nobody can read from it how often a phone was taken up. */
function spellsOf(c: Ctx, thing: Id, all: Span[]): NonNullable<Happening['spells']> {
  const FIVE = 300_000, joined: Span[] = []; for (const [a, b] of [...all].sort((x, y) => x[0] - y[0])) { const l = joined.at(-1); if (l && a - l[1] <= FIVE) l[1] = Math.max(l[1], b); else joined.push([a, b]); }
  return joined.flatMap(([a, b]) => { const n = Math.round((b - a) / FIVE) * 5; if (n < 5) return []; const from = Math.floor(a / FIVE) * 5; return [{ thing, at: wallAt(from, c.w.zone).slice(11) as Clock, minutes: n }]; });
}
/** What one whole day of the phone writes: each app it has not met, and up to three readings. A part without its hours has none, and one with its hours and no minute in it has one that is empty. */
export function dayOfApps(c: Ctx, day: Day, apps: AppDay[], reading: (id: Id, when: Happening['when'], effects: Happening['effects'], spells: Happening['spells']) => Happening, mark = `${READING}${day}:`): { things: Thing[]; readings: Happening[] } {
  const hours = hoursOf(c, day), sums: Record<AppPart, { thing: Id; ms: number; spells: NonNullable<Happening['spells']> }[]> = { late: [], work: [], free: [] }, seen = apps.filter((a) => a.id && a.minutes > 0);
  for (const a of seen) { const thing = `${APP}${a.id}`, n = cut(a.at, hours.late ?? []), w = cut(n.outside, hours.work ?? []); for (const [part, all] of [['late', n.inside], ['work', w.inside], ['free', w.outside]] as const) sums[part].push({ thing, ms: all.reduce((s, [x, y]) => s + y - x, 0), spells: spellsOf(c, thing, all) }); }
  const things = seen.filter((a) => !c.s.get(`${APP}${a.id}`)).map((a): Thing => ({ id: `${APP}${a.id}`, role: 'service', name: a.name.slice(0, 80), by: c.w.me, via: 'measured', made: c.now, parent: under(guessOf(a.id, a.kind)), guessed: ['parent'] }));
  const parts: AppPart[] = [...(hours.late ? ['late' as const] : []), ...(hours.work ? ['work' as const] : []), 'free'];
  return { things, readings: parts.map((p) => reading(`${mark}${p}`, { day }, sums[p].map((x) => ({ thing: x.thing, kind: 'reads' as const, n: Math.round(x.ms / 60_000), unit: 'min' })).filter((e) => e.n > 0), sums[p].flatMap((x) => x.spells).sort((a, b) => (a.at + a.thing < b.at + b.thing ? -1 : 1)))) };
}
/** What the small window of the extension needs (#189): the word of each site that was counted there and stands on record, and today's hours of work. Nothing else of the records leaves for the unlocked list of the extension. */
export const toldOfSites = (c: Ctx, ids: string[]): { words: Record<string, AppWord>; work: [from: number, to: number][] } => ({ words: Object.fromEntries(ids.flatMap((id) => { const t = c.s.find(`${APP}${id}`); return isApp(t) ? [[id, wordOf(t)]] : []; })), work: hoursOf(c, c.today).work ?? [] });
