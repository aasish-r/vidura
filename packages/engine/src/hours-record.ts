// When somebody works, as they said it: a stretch of their days that holds, and nothing to be done. There is one of it, whichever way it was told (#148).
import { addDays, type Clock, type Day, dayNo, days, dow, type Happening, type Id, LIMIT_IDS, occurrence, type Rec, type Rule, type Thing, MEMORY } from '@vidura/core';
import type { HoursTold } from '@vidura/assistant';
import type { Ctx } from './views/types.ts';

/** `more`: a second stretch, of the same days after a long break, or of days of its own ("and on Friday until one"). `from`: the day on which they begin, where that is still to come. */
export interface Works { on: number[]; at: Clock; minutes: number; more?: { on?: number[]; at: Clock; minutes: number }; from?: Day }
/** The usual hours that hold now. What held before stays on the days that are over, and hours for some days only are none of them. */
export const holdsOf = (c: Ctx): Thing[] => [...c.s.things('rhythm')].filter((t) => t.give === 'hold' && !t.forDays && t.state !== 'dropped' && !t.gone && (t.rule?.until ?? '9') >= c.today).sort((a, b) => ((a.rule?.at ?? '') < (b.rule?.at ?? '') ? -1 : 1));
/** Those of them that count today. Nobody works twice a day because other hours begin next month. Where none has begun yet, those that come. */
export const holdsToday = (c: Ctx): Thing[] => { const all = holdsOf(c), now = all.filter((t) => t.rule!.from <= c.today); return now.length ? now : all; };
export function workRecs(c: Ctx, w: Works): Rec[] {
  const from = w.from && w.from > c.today ? w.from : c.today, now = holdsOf(c), mine = { by: c.w.me, via: 'said' as const, made: c.now }, want = [w, ...(w.more ? [{ on: w.on, ...w.more }] : [])], taken = new Set<Id>();
  // One that began today is put right. An older one ends yesterday, and the days that are over keep it.
  const next = want.map((x, i): Rec => { const had = now.find((t) => t.rule?.from === from && !taken.has(t.id)), n = i ? `-${i + 1}` : '', id = had?.id ?? (c.s.recs.has(`hours${n}`) && !c.s.find(`hours${n}`)?.gone && now.length ? `hours${n}-${from}` : `hours${n}`); taken.add(id); return { ...(had ?? { ...mine, id, role: 'rhythm' as const, name: 'Work', give: 'hold' as const, state: 'open' as const }), rule: { freq: 'week', on: x.on, from, at: x.at, minutes: x.minutes } } as Rec; });
  return [...next, ...now.filter((t) => !taken.has(t.id)).map((t) => (t.rule!.from >= from ? { ...t, state: 'dropped' as const, closed: c.now } : { ...t, rule: { ...t.rule!, until: earlier(t.rule!.until, addDays(from, -1)) } }))];
}
/** Hours that already end before that keep their own end. */
const earlier = (until: Day | undefined, d: Day): Day => (until && until < d ? until : d);
/** The usual hours that were to begin later, and that these take the place of. */
export const noMore = (c: Ctx, w: Works): Day | undefined => { const from = w.from && w.from > c.today ? w.from : c.today; return holdsOf(c).map((t) => t.rule!.from).filter((d) => d > from).sort()[0]; };
/** Hours that were named for some days only. No `on`: the days of these that they usually work. */
export interface Stretch { from: Day; until: Day; on?: number[]; at: Clock; minutes: number }
/** Further ahead than this nobody names hours for some days only. */
const FAR = 740;
const monday = (d: Day): Day => addDays(d, -((dow(d) + 6) % 7));
/** Hours for some days only (docs/decisions/257): a record beside the usual ones, which stay as they are. `from`: the sentence. `usual`: new usual hours of the same sentence. Undefined: no day of it is still to come, or it is no such thing. */
export function stretchRecs(c: Ctx, all: Stretch[], from: Id, usual?: Works): { recs: Rec[]; told: HoursTold[] } | undefined {
  const rules: Rule[] = usual ? [usual, ...(usual.more ? [usual.more] : [])].map((x) => ({ freq: 'week', on: (x as { on?: number[] }).on ?? usual.on, from: c.today, at: x.at, minutes: x.minutes })) : holdsOf(c).map((t) => t.rule!);
  // Counted on, so that of two sentences of one minute the later one holds.
  const n = String(c.s.things('rhythm').filter((t) => t.forDays).length + 1).padStart(3, '0'), recs: Rec[] = [], told: HoursTold[] = [];
  for (const [i, x] of all.entries()) {
    const first = x.from > c.today ? x.from : c.today; if (x.until < first || dayNo(x.until) - dayNo(c.today) > FAR || !good(x)) return undefined;
    // Other usual hours can begin in the middle: each day has those of its own.
    const on = new Set(rules.filter((r) => r.from <= x.until && (r.until ?? '9') >= first).flatMap((r) => r.on ?? [])), works = on.size ? on : new Set([1, 2, 3, 4, 5]);
    const ruleFor = (d: number[]): Rule => ({ freq: 'week', on: d, from: first, until: x.until, at: x.at, minutes: x.minutes }), named = (d: number[]): Day[] => (d.length ? days(ruleFor(d), first, x.until) : []);
    // "Saturday until one", by somebody who works Monday to Friday: the days that were named are meant, whatever is usual.
    const own = [x.on ?? [...works], [0, 1, 2, 3, 4, 5, 6]].find((d) => named(d).length)!, list = named(own), t: Thing = { id: `hours:${n}:${from}${i ? `-${i + 1}` : ''}`, role: 'rhythm', name: 'Work', by: c.w.me, via: 'said', made: c.now, format: 3, give: 'hold', state: 'open', forDays: from, rule: ruleFor(own) };
    // A day off that was taken before stays one, unless this very day is named alone.
    const off = list.length > 1 ? list.filter((d) => c.s.between(d, d).every((h) => c.s.find(h.thing)?.give !== 'hold' || h.state === 'skipped') && c.s.stored(d, d).some((h) => c.s.find(h.thing)?.give === 'hold' && h.state === 'skipped')) : [];
    recs.push(t, ...off.map((d): Happening => ({ ...occurrence(t, d), state: 'skipped' })));
    const left = list.filter((d) => !off.includes(d)), week = monday(first), whole = list.length > 1 && x.until <= addDays(week, 6) && [0, 1, 2, 3, 4, 5, 6].map((k) => addDays(week, k)).every((d) => d < c.today || !works.has(dow(d)) || list.includes(d)) ? week === monday(c.today) ? 'this' as const : week === addDays(monday(c.today), 7) ? 'next' as const : undefined : undefined;
    told.push({ days: left, at: x.at, minutes: x.minutes, ...(whole ? { whole } : {}), ...(off.length ? { off } : {}), ...(left.every((d) => { const r = rules.filter((y) => y.on?.includes(dow(d)) && y.from <= d && (y.until ?? '9') >= d); return r.length === 1 && r[0].at === x.at; }) ? { starts: true as const } : {}) });
  }
  return { recs, told };
}
/** The first day of work after this one: from there on it is as it was before the sentence. */
export const backOn = (c: Ctx, after: Day): Day | undefined => c.s.between(addDays(after, 1), addDays(after, 14)).find((h) => h.state === 'planned' && c.s.find(h.thing)?.give === 'hold')?.when.day;
/** The last day that has hours of its own, from today on. */
export const lastOnly = (c: Ctx): Day | undefined => [...c.s.hoursOnly(c.today, addDays(c.today, FAR)).keys()].sort().at(-1);
const good = (x: { at: string; minutes: number }): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(x.at) && x.minutes >= 60 && x.minutes <= 960;
/** A rule that a tap or an address could have broken is none. */
export const goodWorks = (w: Works): boolean => w.on.length > 0 && new Set(w.on).size === w.on.length && w.on.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) && good(w) && (!w.more || (good(w.more) && (!w.more.on || goodWorks({ on: w.more.on, at: w.more.at, minutes: w.more.minutes }))));

/** What somebody wants at most: a line of what is known, that can be read, changed and forgotten like any other. Without it stands what everybody starts with. */
export type Limits = { day?: number; extra?: number };
const hoursOf = (n: number): string => (n === 60 ? 'one hour' : n < 60 ? `${n} minutes` : `${Math.round(n / 15) / 4} hours`);
export const limitName = (k: 'day' | 'extra', n: number): string => (k === 'day' ? `At most ${hoursOf(n)} of work a day` : n ? `At most ${hoursOf(n)} on top of a day of work` : 'Nothing on top of a day of work');
export const limitRecs = (c: Ctx, l: Limits): Rec[] => (['day', 'extra'] as const).flatMap((k): Rec[] => { const n = l[k], id = LIMIT_IDS[k], had = c.s.find(id); return n === undefined || (had && had.state !== 'dropped' && had.minutes === n) ? [] : [{ ...(had ?? { id, role: 'note' as const, tagWords: [MEMORY], about: c.w.me, by: c.w.me, via: 'said' as const }), made: c.now, state: 'open', name: limitName(k, n), minutes: n } as Rec]; });
/** The longest day that is usual, in minutes. Nothing where nobody has said when they work. */
export function usualDay(c: Ctx): number { const by = new Map<number, number>(); for (const t of holdsToday(c)) for (const d of t.rule?.on ?? []) by.set(d, (by.get(d) ?? 0) + (t.rule!.minutes ?? 0)); return Math.max(0, ...by.values()); }
/** What cannot be: a day of more than 24 hours, or a longest day that is shorter than a usual one. Everything else is theirs, and nothing is said about it. */
export const limitWrong = (c: Ctx, l: Limits): 'no' | 'usual' | undefined => (Object.values(l).some((n) => n !== undefined && (!Number.isInteger(n) || n < 0 || n > 1440)) || l.day === 0 ? 'no' : l.day !== undefined && l.day < usualDay(c) ? 'usual' : undefined);
