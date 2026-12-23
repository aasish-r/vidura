// A reminder that a place may bring forward. The place has no ring of its own: it only calls the ring of the hour early, under the same id. So it cannot ring twice,
// and whatever goes wrong with the place, the hour is on the phone already (docs/decisions/171).
import { addDays, type ByPlace, type Clock, countsFrom, goesBy, type Happening, hourAfter, instant, isDose, placeOf, spotOf, type Thing, type Wall } from '@vidura/core';
import type { Circle, Early, Entry } from './phone.ts';
import { L } from './lines.ts';
import type { Ctx } from './views/types.ts';

/** As small as Android advises. It tells a building and never a room. */
export const METRES = 150;
/** The place belongs to the phone it was said on, so that two do not both call. The hour asks nobody and rings on each of them: once too often is a small thing, and never is not. */
const watchesHere = (c: Ctx, p: ByPlace): boolean => !p.phone || p.phone === c.s.device;
/** Where it is and what is asked of it, if this phone may look at all. In doubt nothing: then the hour rings, which is always there. A dose never comes this far. */
export function watched(c: Ctx, h: Happening): { p: NonNullable<ReturnType<typeof placeOf>>; t: Thing; circle: Circle } | undefined {
  const p = placeOf(h), t = p && c.s.find(p.place), at = spotOf(t); if (!p || !t || !at || c.place.kind !== 'phone' || c.place.where !== 'yes' || !watchesHere(c, p) || isDose(c.s, h)) return undefined;
  return { p, t, circle: { id: t.id, ...at, metres: METRES } };
}
/** What the phone is handed beside the ring of the hour: the circle, the words for ringing early, and the ring that stands after "Still when I am back", with an hour of its own. */
export function broughtForward(c: Ctx, h: Happening, when: Wall, ring: Entry, last: string, again: (start: Wall) => Entry): { entries: Entry[]; circle: Circle; early: Early[] } | undefined {
  const w = watched(c, h); if (!w) return undefined; const { p, circle } = w, ms = (x: Wall) => instant(x, c.w.zone) * 60_000;
  const early = (e: Entry): Early => ({ entry: e.id, circle: circle.id, on: p.on, from: ms(e === ring ? countsFrom(p, when) : when), ...(e === ring && p.from.said ? { evening: true as const } : {}), title: e.title, body: L.place.early[p.on] }), then = hourAfter(when);
  const next = then.slice(0, 10) <= addDays(last, 1) ? { ...again(then), about: `still@${ring.about}`, after: `${ring.about}/still` } : undefined;
  return { entries: [{ ...ring, body: L.place.byHour(c.f.clock(when), p.on), buttons: next ? [...ring.buttons, { key: 'still', label: L.place.still[p.on] }] : ring.buttons }, ...(next ? [next] : [])], circle, early: [early(ring), ...(next ? [early(next)] : [])] };
}
/** When their day usually ends: the hour of sleep they set, or the middle one of the last nights that were measured, of five at least. After midnight it says nothing about an evening. */
export function dayEnds(c: Ctx): Clock | undefined {
  for (const t of c.s.things('rhythm')) if (t.rule?.at && t.state !== 'dropped' && goesBy(t.serves, 'sleep')) return t.rule.at >= '18:00' ? t.rule.at : undefined;
  const nights = c.s.between(addDays(c.today, -14), c.today).filter((h) => h.state === 'done' && !!h.when.start && (h.when.minutes ?? 0) >= 180 && h.effects.some((e) => goesBy(e.thing, 'sleep'))).map((h) => h.when.start!.slice(11)).filter((x) => x >= '18:00' || x < '06:00').sort((a, b) => ((a < '12:00' ? `1${a}` : `0${a}`) < (b < '12:00' ? `1${b}` : `0${b}`) ? -1 : 1)), middle = nights.length >= 5 ? nights[nights.length >> 1] : undefined; return middle && middle >= '18:00' ? middle : undefined;
}
/** "Today, 22:30, or when you are back": what stands under the thing, once the place is known. */
export function orWhen(c: Ctx, h: Happening): string { const p = placeOf(h); return p && spotOf(c.s.find(p.place)) ? `, ${L.place.or[p.on]}` : ''; }
