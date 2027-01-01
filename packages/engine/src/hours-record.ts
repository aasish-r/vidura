// When somebody works, as they said it: a stretch of their days that holds, and nothing to be done. There is one of it, whichever way it was told (#148).
import { addDays, type Clock, type Day, dow, type Happening, type Id, LIMIT_IDS, type Rec, type Thing, wall } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** `more`: a second stretch of the same days, after a long break, or of other days. `from`: the day it begins, where that is still to come. */
export interface Works { on: number[]; at: Clock; minutes: number; more?: { on?: number[]; at: Clock; minutes: number }; from?: Day; until?: Day }
/** The stretches that hold now, or from a day on that is still to come. What held before stays on the days that are over. */
export const holdsOf = (c: Ctx): Thing[] => [...c.s.things('rhythm')].filter((t) => t.give === 'hold' && t.state !== 'dropped' && !t.gone && (t.rule?.until ?? '9') >= c.today).sort((a, b) => ((a.rule?.at ?? '') < (b.rule?.at ?? '') ? -1 : 1));
/** The ones that count today. Nothing is usual twice because other hours begin next month. */
export const holdsToday = (c: Ctx): Thing[] => { const all = holdsOf(c), now = all.filter((t) => (t.rule?.from ?? '') <= c.today); return now.length ? now : all; };
export function workRecs(c: Ctx, w: Works): Rec[] {
  const from = w.from && w.from > c.today ? w.from : c.today, last = addDays(from, -1), end = w.until ? { until: w.until } : {}, now = holdsOf(c), mine = { by: c.w.me, via: 'said' as const, made: c.now }, want = [w, ...(w.more ? [{ on: w.on, ...w.more }] : [])], taken = new Set<Id>();
  // One that began today is put right. An older one ends yesterday, and the days that are over keep it.
  const next = want.map((x, i): Rec => { const had = now.find((t) => t.rule?.from === from && !taken.has(t.id)), n = i ? `-${i + 1}` : '', id = had?.id ?? (c.s.recs.has(`hours${n}`) && !c.s.find(`hours${n}`)?.gone && now.length ? `hours${n}-${from}` : `hours${n}`); taken.add(id); return { ...(had ?? { ...mine, id, role: 'rhythm' as const, name: 'Work', give: 'hold' as const, state: 'open' as const }), rule: { freq: 'week', on: x.on, from, ...end, at: x.at, minutes: x.minutes } } as Rec; });
  return [...next, ...keptDays(c, now, next as Thing[], from), ...now.filter((t) => !taken.has(t.id)).map((t) => (t.rule!.from >= from ? { ...t, state: 'dropped' as const, closed: c.now } : { ...t, rule: { ...t.rule!, until: t.rule!.until && t.rule!.until < last ? t.rule!.until : last } }))];
}
/** Days with hours of their own, from `from` on, keep them under the new rule: "usually 9 to 5" says nothing about this week, which was told by itself. So does what stood with an end, before anybody had said what is usual. */
function keptDays(c: Ctx, now: Thing[], next: Thing[], from: Day): Rec[] {
  const ids = new Set(now.map((t) => t.id)), turns = (d: Day) => c.s.between(d, d).filter((h) => h.act === 'do' && ids.has(h.thing ?? '')).sort((a, b) => ((a.when.start ?? '') < (b.when.start ?? '') ? -1 : 1)), days = new Set([...c.s.haps()].filter((h) => h.act === 'do' && h.state !== 'done' && ids.has(h.thing ?? '') && h.when.day >= from && !c.s.isOff(h.id)).map((h) => h.when.day));
  for (const t of now) if (t.rule!.until && !now.some((x) => x.rule!.from > t.rule!.until!)) for (let d = t.rule!.from > from ? t.rule!.from : from; d <= t.rule!.until && days.size < SOME; d = addDays(d, 1)) if (turns(d).length) days.add(d);
  return [...days].sort().flatMap((d): Rec[] => {
    const had = turns(d), under = next.filter((t) => t.rule!.from <= d && (t.rule!.until ?? '9') >= d && t.rule!.on!.includes(dow(d))), first = under[0] ?? next[0], id = (i: number) => (under[i] ? `${under[i].id}@${d}` : `${first.id}@${d}${i ? `:${i + 1}` : ''}`);
    const moved = had.map((h, i): Happening => { const { slot: _, ...rest } = h; return { ...rest, id: id(i), thing: (under[i] ?? first).id, ...(i && !under[i] ? {} : { slot: d }) }; }), over = under.slice(had.length).map((t): Happening => ({ id: `${t.id}@${d}`, act: 'do', by: c.w.me, via: 'said', thing: t.id, slot: d, effects: [], state: 'skipped', when: { day: d, start: wall(d, t.rule!.at!), minutes: t.rule!.minutes! } })), here = new Set([...moved, ...over].map((h) => h.id));
    return [...moved, ...over, ...had.filter((h) => !here.has(h.id) && c.s.recs.has(h.id)).map((h) => ({ ...h, gone: true as const }))];
  });
}
/** So many days may have hours of their own. Longer than that is no exception any more. */
const SOME = 92;
/** "This week I work until 7": the turns of these days get those hours, and the rule stays what it is. Days that were not said keep theirs. Where nobody has said the usual hours yet, a rule with an end holds them. */
export function someRecs(c: Ctx, w: Omit<Works, 'on' | 'more'> & { on: number[]; more?: { at: Clock; minutes: number } }, until: Day): Rec[] {
  const holds = holdsOf(c), from = w.from ?? c.today, ids = new Set(holds.map((t) => t.id)), usual = [...new Set(holdsToday(c).flatMap((t) => t.rule?.on ?? []))], on = w.on.length ? w.on : from === until ? [dow(from)] : usual.length ? usual : [1, 2, 3, 4, 5];
  if (!holds.length) return until < c.today ? [] : workRecs(c, { ...w, on, until });
  const days: Day[] = []; for (let d = from; d <= until; d = addDays(d, 1)) { if (days.length === SOME) return []; days.push(d); }
  return days.filter((d) => on.includes(dow(d))).flatMap((d): Rec[] => {
    const had = c.s.between(d, d).filter((h) => h.act === 'do' && ids.has(h.thing ?? '')).sort((a, b) => ((a.when.start ?? '') < (b.when.start ?? '') ? -1 : 1)), of = holds.find((t) => t.rule!.from <= d && (t.rule!.until ?? '9') >= d) ?? holds[0], want = [w, ...(w.more ? [w.more] : [])];
    return [...want.map((x, i): Happening => ({ ...(had[i] ?? { id: `${of.id}@${d}${i ? `:${i + 1}` : ''}`, act: 'do', by: c.w.me, via: 'said', thing: of.id, ...(i ? {} : { slot: d }), effects: [] }), state: 'planned', when: { day: d, start: wall(d, x.at), minutes: x.minutes } })), ...had.slice(want.length).map((h): Happening => ({ ...h, state: 'skipped' }))];
  });
}
const good = (x: { at: string; minutes: number }): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(x.at) && x.minutes >= 60 && x.minutes <= 960;
/** A rule that a tap or an address could have broken is none. */
export const goodWorks = (w: Works): boolean => w.on.length > 0 && new Set(w.on).size === w.on.length && w.on.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) && good(w) && (!w.more || (good(w.more) && (!w.more.on || goodWorks({ ...w.more, on: w.more.on }))));

/** What somebody wants at most: a line of what is known, that can be read, changed and forgotten like any other. Without it stands what everybody starts with. */
export type Limits = { day?: number; extra?: number };
const hoursOf = (n: number): string => (n === 60 ? 'one hour' : n < 60 ? `${n} minutes` : `${Math.round(n / 15) / 4} hours`);
export const limitName = (k: 'day' | 'extra', n: number): string => (k === 'day' ? `At most ${hoursOf(n)} of work a day` : n ? `At most ${hoursOf(n)} on top of a day of work` : 'Nothing on top of a day of work');
export const limitRecs = (c: Ctx, l: Limits): Rec[] => (['day', 'extra'] as const).flatMap((k): Rec[] => { const n = l[k], id = LIMIT_IDS[k], had = c.s.find(id); return n === undefined || (had && had.state !== 'dropped' && had.minutes === n) ? [] : [{ ...(had ?? { id, role: 'known' as const, about: c.w.me, by: c.w.me, via: 'said' as const }), made: c.now, state: 'open', name: limitName(k, n), minutes: n } as Rec]; });
/** The longest day that is usual, in minutes. Nothing where nobody has said when they work. */
export function usualDay(c: Ctx): number { const by = new Map<number, number>(); for (const t of holdsToday(c)) for (const d of t.rule?.on ?? []) by.set(d, (by.get(d) ?? 0) + (t.rule!.minutes ?? 0)); return Math.max(0, ...by.values()); }
/** What cannot be: a day of more than 24 hours, or a longest day that is shorter than a usual one. Everything else is theirs, and nothing is said about it. */
export const limitWrong = (c: Ctx, l: Limits): 'no' | 'usual' | undefined => (Object.values(l).some((n) => n !== undefined && (!Number.isInteger(n) || n < 0 || n > 1440)) || l.day === 0 ? 'no' : l.day !== undefined && l.day < usualDay(c) ? 'usual' : undefined);
