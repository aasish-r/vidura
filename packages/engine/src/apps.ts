// Time in the apps of the phone (#185): not how long the screen was on, but how long went to what the person says takes their time.
// An app is a "service" on record. Under which of the three words it stands is its `parent`, and `guessed` says that the word is ours and not theirs. The minutes stand by the app and by the part of the day, never by the word,
// so a word that is changed holds for the days before too. A reading has no words, so no list, search or answer comes upon it, and no request to a model ever holds the name of an app from here.
import { addDays, type Clock, type Day, giveOf, goesBy, type Happening, isNight, type Id, sideOf, span, type Thing, wallAt } from '@vidura/core';
import type { Ctx } from './views/types.ts';

export type AppWord = 'takes' | 'useful' | 'none';
/** After lights out goes before work: nobody is asked twice about one minute. */
export type AppPart = 'late' | 'work' | 'free';
export interface AppDay { id: string; name: string; kind?: string; minutes: number; at: [from: number, to: number][] }
export const APP = 'app:', READING = 'apps:', under = (w: AppWord): Id => `${READING}${w}`;
export const isApp = (t: Thing | undefined): t is Thing => t?.role === 'service' && t.id.startsWith(APP);
export const wordOf = (t: Thing): AppWord => (t.parent === under('takes') ? 'takes' : t.parent === under('useful') ? 'useful' : 'none');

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
