// When somebody works, as they said it: a stretch of their days that holds, and nothing to be done. There is one of it, whichever way it was told (#148).
import { addDays, type Clock, EVENED, type Id, LIMIT_IDS, type Rec, type Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** `more`: a second stretch of the same days, after a long break. */
export interface Works { on: number[]; at: Clock; minutes: number; more?: { at: Clock; minutes: number } }
/** The stretches that hold now. What held before stays on the days that are over. */
export const holdsOf = (c: Ctx): Thing[] => [...c.s.things('rhythm')].filter((t) => t.give === 'hold' && t.state !== 'dropped' && !t.gone && (t.rule?.until ?? '9') >= c.today).sort((a, b) => ((a.rule?.at ?? '') < (b.rule?.at ?? '') ? -1 : 1));
/** The two sides are there before anything is hung on them, or it would stand on no list. They are nobody's act, so no Undo takes them away from under what hangs there since. */
export function sides(c: Ctx): void { const missing = (['work', 'personal'] as const).filter((id) => !c.s.find(id)); if (missing.length) c.s.commit('vidura', missing.map((id): Rec => ({ id, role: 'side', name: id === 'work' ? 'Work' : 'Personal', by: c.w.me, via: 'said', made: c.now })), { say: EVENED }); }
export function workRecs(c: Ctx, w: Works): Rec[] {
  const now = holdsOf(c), mine = { by: c.w.me, via: 'said' as const, made: c.now }, want = [w, ...(w.more ? [{ on: w.on, ...w.more }] : [])], taken = new Set<Id>();
  // One that began today is put right. An older one ends yesterday, and the days that are over keep it.
  const next = want.map((x, i): Rec => { const had = now.find((t) => t.rule?.from === c.today && !taken.has(t.id)), n = i ? `-${i + 1}` : '', id = had?.id ?? (c.s.recs.has(`hours${n}`) && !c.s.find(`hours${n}`)?.gone && now.length ? `hours${n}-${c.today}` : `hours${n}`); taken.add(id); return { ...(had ?? { ...mine, id, role: 'rhythm' as const, name: 'Work', parent: 'work', give: 'hold' as const, state: 'open' as const }), rule: { freq: 'week', on: x.on, from: c.today, at: x.at, minutes: x.minutes } } as Rec; });
  return [...next, ...now.filter((t) => !taken.has(t.id)).map((t) => (t.rule!.from >= c.today ? { ...t, state: 'dropped' as const, closed: c.now } : { ...t, rule: { ...t.rule!, until: addDays(c.today, -1) } }))];
}
const good = (x: { at: string; minutes: number }): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(x.at) && x.minutes >= 60 && x.minutes <= 960;
/** A rule that a tap or an address could have broken is none. */
export const goodWorks = (w: Works): boolean => w.on.length > 0 && new Set(w.on).size === w.on.length && w.on.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) && good(w) && (!w.more || good(w.more));

/** What somebody wants at most: a line of what is known, that can be read, changed and forgotten like any other. Without it stands what everybody starts with. */
export type Limits = { day?: number; extra?: number };
const hoursOf = (n: number): string => (n === 60 ? 'one hour' : n < 60 ? `${n} minutes` : `${Math.round(n / 15) / 4} hours`);
export const limitName = (k: 'day' | 'extra', n: number): string => (k === 'day' ? `At most ${hoursOf(n)} of work a day` : n ? `At most ${hoursOf(n)} on top of a day of work` : 'Nothing on top of a day of work');
export const limitRecs = (c: Ctx, l: Limits): Rec[] => (['day', 'extra'] as const).flatMap((k): Rec[] => { const n = l[k], id = LIMIT_IDS[k], had = c.s.find(id); return n === undefined || (had && had.state !== 'dropped' && had.minutes === n) ? [] : [{ ...(had ?? { id, role: 'known' as const, about: c.w.me, by: c.w.me, via: 'said' as const }), made: c.now, state: 'open', name: limitName(k, n), minutes: n } as Rec]; });
/** The longest day that is usual, in minutes. Nothing where nobody has said when they work. */
export function usualDay(c: Ctx): number { const by = new Map<number, number>(); for (const t of holdsOf(c)) for (const d of t.rule?.on ?? []) by.set(d, (by.get(d) ?? 0) + (t.rule!.minutes ?? 0)); return Math.max(0, ...by.values()); }
/** What cannot be: a day of more than 24 hours, or a longest day that is shorter than a usual one. Everything else is theirs, and nothing is said about it. */
export const limitWrong = (c: Ctx, l: Limits): 'no' | 'usual' | undefined => (Object.values(l).some((n) => n !== undefined && (!Number.isInteger(n) || n < 0 || n > 1440)) || l.day === 0 ? 'no' : l.day !== undefined && l.day < usualDay(c) ? 'usual' : undefined);
/** The usual hours, ending so much earlier that no day is longer than this. Only where they are one stretch: of two nobody knows which. */
export function shorter(c: Ctx, day: number): Works | undefined { const [t, more] = holdsOf(c); return t?.rule?.at && t.rule.on && !more && day >= 60 ? { on: t.rule.on, at: t.rule.at, minutes: day } : undefined; }
