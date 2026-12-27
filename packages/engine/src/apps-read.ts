// What a day of the phone's apps writes (#185). It comes with the facts of the phone and nowhere else. The words for the apps, and the sums, are in apps.ts.
import { addDays, type Clock, type Day, giveOf, goesBy, type Happening, isNight, type Id, sideOf, span, type Thing, wallAt } from '@vidura/core';
import { APP, type AppPart, type AppWord, READING, under } from './apps.ts';
import type { Ctx } from './views/types.ts';

export interface AppDay { id: string; name: string; kind?: string; minutes: number; at: [from: number, to: number][] }
const BY_KIND: Record<string, AppWord> = { social: 'takes', game: 'takes', video: 'takes', productivity: 'useful', maps: 'none', audio: 'none' };
/** Well-known apps that may give Android no kind. Whatever is not here and gives none does not count until the person says so. */
/** Messages are how people reach each other, whatever Android calls them. */
const MESSAGES = new Set(['com.whatsapp', 'com.whatsapp.w4b', 'org.telegram.messenger', 'org.thoughtcrime.securesms', 'com.google.android.apps.messaging']);
const KNOWN: Record<string, AppWord> = Object.fromEntries('com.instagram.android com.instagram.barcelona com.facebook.katana com.facebook.lite com.zhiliaoapp.musically com.snapchat.android com.twitter.android com.reddit.frontpage com.pinterest com.google.android.youtube com.netflix.mediaclient com.amazon.avod.thirdpartyclient in.startv.hotstar com.jio.media.ondemand com.discord tv.twitch.android.app in.mohalla.sharechat in.mohalla.video'.split(' ').map((id) => [id, 'takes' as const]));
export const guessOf = (id: string, kind?: string): AppWord => (MESSAGES.has(id) ? 'useful' : undefined) ?? BY_KIND[kind ?? ''] ?? KNOWN[id] ?? 'none';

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
export function dayOfApps(c: Ctx, day: Day, apps: AppDay[], reading: (id: Id, when: Happening['when'], effects: Happening['effects'], spells: Happening['spells']) => Happening): { things: Thing[]; readings: Happening[] } {
  const hours = hoursOf(c, day), sums: Record<AppPart, { thing: Id; ms: number; spells: NonNullable<Happening['spells']> }[]> = { late: [], work: [], free: [] }, seen = apps.filter((a) => a.id && a.minutes > 0);
  for (const a of seen) { const thing = `${APP}${a.id}`, n = cut(a.at, hours.late ?? []), w = cut(n.outside, hours.work ?? []); for (const [part, all] of [['late', n.inside], ['work', w.inside], ['free', w.outside]] as const) sums[part].push({ thing, ms: all.reduce((s, [x, y]) => s + y - x, 0), spells: spellsOf(c, thing, all) }); }
  const things = seen.filter((a) => !c.s.get(`${APP}${a.id}`)).map((a): Thing => ({ id: `${APP}${a.id}`, role: 'service', name: a.name.slice(0, 80), by: c.w.me, via: 'measured', made: c.now, parent: under(guessOf(a.id, a.kind)), guessed: ['parent'] }));
  const parts: AppPart[] = [...(hours.late ? ['late' as const] : []), ...(hours.work ? ['work' as const] : []), 'free'];
  return { things, readings: parts.map((p) => reading(`${READING}${day}:${p}`, { day }, sums[p].map((x) => ({ thing: x.thing, kind: 'reads' as const, n: Math.round(x.ms / 60_000), unit: 'min' })).filter((e) => e.n > 0), sums[p].flatMap((x) => x.spells).sort((a, b) => (a.at + a.thing < b.at + b.thing ? -1 : 1)))) };
}

