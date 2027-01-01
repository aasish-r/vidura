// What lies further ahead than the list of a phone goes. A list of three weeks holds no vaccination in six weeks and no injection of each month, and while the app stays closed nobody writes the next one.
// So the next ring of each thing is looked up as well, up to a year ahead, and whether another one follows it.
import { addDays, type Day, days, type Happening, type Id, type Wall } from '@vidura/core';
import type { Ctx } from './views/types.ts';

export const YEAR = 365;
const MONTH = 31;
/** What is one thing here: every day of something that repeats is one, and an appointment that hangs on nothing is its own. */
export const thingOf = (h: Happening): Id => h.thing ?? h.id;
/** The first ring of each thing after `last`. `on`: one more comes after it. `when`: the hour at which it rings, if it does. */
export function farAhead(c: Ctx, last: Day, when: (h: Happening) => Wall | undefined): Map<Id, { h: Happening; on: boolean }> {
  const end = addDays(last, YEAR), all = new Map<Id, { h: Happening; at: Wall }[]>(), written = new Set<Id>();
  const add = (h: Happening): boolean => { const at = when(h); if (!at || at.slice(0, 10) <= last || at.slice(0, 10) > end) return false; const had = all.get(thingOf(h)); if (had) had.push({ h, at }); else all.set(thingOf(h), [{ h, at }]); return true; };
  // Days that somebody moved, left out or put there by hand. One may ring whole days before.
  for (const h of c.s.stored(addDays(last, 1), addDays(end, 30))) { written.add(h.id); add(h); }
  for (const t of c.s.things('rhythm')) if (t.rule && t.state !== 'dropped') {
    let found = 0; for (let a = addDays(last, 1); a <= end && found < 2; a = addDays(a, MONTH)) for (const d of days(t.rule, a, addDays(a, MONTH - 1))) {
      const h = c.s.between(d, d).find((x) => x.thing === t.id && x.slot === d); if (!h || written.has(h.id)) continue;
      // Its days are all alike: where one that nobody has touched does not ring, none does.
      if (!when(h)) { found = 2; break; } if (add(h) && ++found === 2) break;
    }
  }
  return new Map([...all].map(([id, xs]) => [id, { h: xs.sort((x, y) => (x.at < y.at ? -1 : 1))[0].h, on: xs.length > 1 }]));
}
