// When somebody works, as they said it: a stretch of their days that holds, and nothing to be done. There is one of it, whichever way it was told (#148).
import type { Clock, Rec, Thing } from '@vidura/core';
import type { Ctx } from './views/types.ts';

export interface Works { on: number[]; at: Clock; minutes: number }
/** The stretches on record. The same id on every device, so that two that are told the same have one. */
export const holdsOf = (c: Ctx): Thing[] => [...c.s.things('rhythm')].filter((t) => t.give === 'hold' && t.state !== 'dropped' && !t.gone);
export function workRecs(c: Ctx, w: Works): Rec[] {
  const [had, ...rest] = holdsOf(c).sort((a, b) => Number(b.id === 'hours') - Number(a.id === 'hours') || (a.id < b.id ? -1 : 1)), mine = { by: c.w.me, via: 'said' as const, made: c.now }, rule = { freq: 'week' as const, on: w.on, from: c.today, at: w.at, minutes: w.minutes };
  return [...(c.s.find('work') ? [] : [{ ...mine, id: 'work', role: 'side' as const, name: 'Work' }]), had ? { ...had, rule } : { ...mine, id: 'hours', role: 'rhythm' as const, name: 'Work', parent: 'work', give: 'hold' as const, state: 'open' as const, rule }, ...rest.map((t) => ({ ...t, state: 'dropped' as const, closed: c.now }))];
}
/** A rule that a tap or an address could have broken is none. */
export const goodWorks = (w: Works): boolean => w.on.length > 0 && new Set(w.on).size === w.on.length && w.on.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) && /^([01]\d|2[0-3]):[0-5]\d$/.test(w.at) && w.minutes >= 60 && w.minutes <= 960;
