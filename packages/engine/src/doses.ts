// The doses of today, with those of the night that belongs to it: a day goes on until four, and the one of 00:30 lies on the calendar's next day (#69).
import { addDays, type Happening, type Thing, type Wall, wall } from '@vidura/core';
import type { Ctx } from './views/types.ts';

/** The hour a dose is due at, also when it was taken at another one. */
export const hourOf = (t: Thing | undefined, h: Happening): Wall | undefined => { const at = t?.rule?.at; return h.state === 'done' && h.slot && !h.moves?.length ? at && wall(h.slot, at) : h.slot || h.state !== 'done' ? h.when.start : undefined; };
/** Every dose of these hours that is planned or taken, the earliest first. `at`: its hour, also when it was taken at another one. */
export function dosesNow(c: Ctx, of: Thing[]): { of: string; id: string; at: Wall; took?: Wall }[] {
  const ids = new Map(of.map((t) => [t.id, t])), next = addDays(c.today, 1), night = c.now.slice(0, 10) === next, hour = (h: Happening): Wall | undefined => hourOf(ids.get(h.thing!), h) ?? h.when.start;
  return c.s.between(c.today, night ? next : c.today).filter((h) => h.act === 'do' && !!h.slot && ids.has(h.thing!) && (h.state === 'planned' || h.state === 'done')).flatMap((h) => { const at = hour(h); return at && (h.when.day === c.today || at <= c.now) ? [{ of: h.thing!, id: h.id, at, ...(h.state === 'done' ? { took: h.when.start ?? at } : {}) }] : []; }).sort((a, b) => (a.at < b.at ? -1 : 1));
}
