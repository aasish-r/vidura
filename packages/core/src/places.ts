// A reminder with a place: which hour stands behind it, and what of it may be trusted. The place may only bring the hour forward (docs/decisions/171).
import type { ByPlace, Clock, Day, Happening, Spot, Thing, Wall } from './schema.ts';
import { addDays, dayNo, minWall, wall, wallMin } from './time.ts';

const WHOLE = (n: unknown, most: number): n is number => Number.isInteger(n) && Math.abs(n as number) <= most;
/** Where it is, if that can be read at all. */
export const spotOf = (t: Thing | undefined): Spot | undefined => t?.role === 'place' && t.state !== 'dropped' && !t.gone && t.spot && WHOLE(t.spot.lat, 9_000_000) && WHOLE(t.spot.lon, 18_000_000) ? { lat: t.spot.lat, lon: t.spot.lon, ...(typeof t.spot.net === 'string' && t.spot.net ? { net: t.spot.net } : {}) } : undefined;
export const placeOf = (h: Happening): ByPlace | undefined => { const p = h.byPlace; return p && typeof p.place === 'string' && (p.on === 'come' || p.on === 'go' || p.on === 'there') && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.from?.at) && WHOLE(p.from.back, 400) ? p : undefined; };
/** From when on the place counts, for this hour. It moves with the hour. */
export const countsFrom = (p: ByPlace, hour: Wall): Wall => wall(addDays(hour.slice(0, 10), -p.from.back), p.from.at);
/** The same moment, as it is written beside an hour. */
export const beforeHour = (from: Wall, hour: Wall, said = false): ByPlace['from'] => ({ at: from.slice(11, 16), back: dayNo(hour.slice(0, 10)) - dayNo(from.slice(0, 10)), ...(said ? { said: true as const } : {}) });

export type Meal = 'breakfast' | 'lunch' | 'dinner';
/** Not before this: whoever is back at five was not at dinner. */
export const MEAL_FROM: Record<Meal, Clock> = { breakfast: '07:00', lunch: '12:00', dinner: '19:00' };
/** When most people are back from it, and a little later. */
const AFTER: Record<Meal, Clock> = { breakfast: '11:00', lunch: '15:30', dinner: '22:30' };
/** The hour behind a place when nobody said one. Always ahead, at least half an hour. Vidura's own guess, and shown as one. `end`: when their day usually ends. The guess lies half an hour before that, while there is still time. */
export function hourBehind(now: Wall, o: { meal?: Meal; on?: ByPlace['on']; day?: Day; end?: Clock } = {}): Wall {
  const today = now.slice(0, 10), day = o.day && o.day > today ? o.day : today, least = minWall(wallMin(now) + 30);
  const could = [...(o.meal ? [AFTER[o.meal]] : o.on === 'go' ? ['19:00'] : []), '21:00', '22:30'].map((at) => wall(day, at)), bed = o.end && o.end >= '18:00' ? minWall(wallMin(wall(day, o.end)) - 30) : undefined;
  if (bed && bed >= least) for (const [i, x] of could.entries()) if (x > bed) could[i] = bed;
  // In the small hours it is for the morning that comes.
  return (now.slice(11) < '04:00' && day === today ? undefined : could.find((x) => x >= least)) ?? [wall(day, '09:00'), wall(addDays(day, 1), '09:00')].find((x) => x >= least)!;
}
/** It rang by its hour, and is wanted when they are back after all: the hour that stands behind it from then on. */
export const hourAfter = (rang: Wall): Wall => rang.slice(11) < '17:00' && rang.slice(11) >= '04:00' ? wall(rang.slice(0, 10), '21:00') : wall(rang.slice(11) < '04:00' ? rang.slice(0, 10) : addDays(rang.slice(0, 10), 1), '09:00');
