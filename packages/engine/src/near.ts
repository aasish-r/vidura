// A reminder that a place may bring forward. The place has no ring of its own: it only calls the ring of the hour early, under the same id. So it cannot ring twice,
// and whatever goes wrong with the place, the hour is on the phone already (docs/decisions/171).
import { addDays, type Happening, hourAfter, instant, isDose, placeOf, spotOf, type Thing, type Wall } from '@vidura/core';
import type { Circle, Early, Entry } from './phone.ts';
import { L } from './lines.ts';
import type { Ctx } from './views/types.ts';

/** As small as Android advises. It tells a building and never a room. */
export const METRES = 150;
/** Of two phones one rings: the one it was said on. The other is silent about it, by the place and by the hour. A reminder that names no phone rings as any other does. */
export const ringsHere = (c: Ctx, h: Happening): boolean => { const p = placeOf(h); return !p?.phone || p.phone === c.s.device; };
/** Where it is and what is asked of it, if this phone may look at all. In doubt nothing: then the hour rings, which is always there. A dose never comes this far. */
export function watched(c: Ctx, h: Happening): { p: NonNullable<ReturnType<typeof placeOf>>; t: Thing; circle: Circle } | undefined {
  const p = placeOf(h), t = p && c.s.find(p.place), at = spotOf(t); if (!p || !t || !at || c.place.kind !== 'phone' || c.place.where !== 'yes' || !ringsHere(c, h) || isDose(c.s, h)) return undefined;
  return { p, t, circle: { id: t.id, ...at, metres: METRES, ...(typeof t.net === 'string' && t.net ? { net: t.net } : {}) } };
}
/** What the phone is handed beside the ring of the hour: the circle, the words for ringing early, and the ring that stands after "Still when I am back", with an hour of its own. */
export function broughtForward(c: Ctx, h: Happening, when: Wall, ring: Entry, last: string, again: (start: Wall) => Entry): { entries: Entry[]; circle: Circle; early: Early[] } | undefined {
  const w = watched(c, h); if (!w) return undefined; const { p, circle } = w, ms = (x: Wall) => instant(x, c.w.zone) * 60_000;
  const early = (e: Entry): Early => ({ entry: e.id, circle: circle.id, on: p.on, ...(p.from && e === ring ? { from: ms(p.from) } : {}), title: e.title, body: L.place.early[p.on] }), then = hourAfter(when);
  const next = then.slice(0, 10) <= addDays(last, 1) ? { ...again(then), about: `still@${ring.about}`, after: `${ring.about}/still` } : undefined;
  return { entries: [{ ...ring, body: L.place.byHour(c.f.clock(when), p.on), buttons: next ? [...ring.buttons, { key: 'still', label: L.place.still[p.on] }] : ring.buttons }, ...(next ? [next] : [])], circle, early: [early(ring), ...(next ? [early(next)] : [])] };
}
