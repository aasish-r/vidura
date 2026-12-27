// When somebody works, as they said it: a stretch of their days that holds, and nothing to be done. There is one of it, whichever way it was told (#148).
import { addDays, type Clock, EVENED, type Id, type Rec, type Thing } from '@vidura/core';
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
