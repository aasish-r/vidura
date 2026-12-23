// What was changed by those who came in with an account alone, and taking it back (docs/decisions/140). It lies on the person's own records as a layer (core/guest.ts), and goes back as a whole.
import { type Id, ownName, type Store } from '@vidura/core';
import { nameOf } from './answers/rows.ts';
import type { Done, Out, Row } from './api.ts';
import { L } from './lines.ts';
import type { Ctx, Place } from './views/types.ts';

type Guests = NonNullable<Place['guests']>;
/** The note that a device makes of its own name stays, or the list would not say any more who it was. */
const own = (g: Guests) => ownName(new Set([...g.values()].map((id) => `holder:${id}`)));
export const changedBy = (s: Store, g: Guests | undefined): number => (g?.size ? s.standsOf(own(g)).size : 0);
const called = (c: Ctx, id: Id): string => { const r = c.s.recs.get(id); return (r && ('role' in r ? r.name : c.s.get(id) && nameOf(c.s, r))) || L.keys.guest.something; };

const MOST = 20;
export function changes(c: Ctx, id: Id): Out<'device'>['changed'] {
  const g = c.place.guests; if (!g || ![...g.values()].includes(id)) return undefined; const all = [...c.s.standsOf(own(g))].sort(([, a], [, b]) => b - a); if (!all.length) return undefined;
  const rows = all.slice(0, MOST).map(([r, got]) => ({ id: `changed:${r}`, name: called(c, r), ...(c.s.recs.get(r)?.gone ? { note: L.keys.guest.out } : {}), right: c.came?.(got) ?? '' }));
  return { title: L.keys.guest.title, rows, ...(all.length > MOST ? { more: L.keys.guest.more(all.length - MOST) } : {}), can: !c.place.guestHere };
}
/** For the list of devices: a way to what was changed, when everybody who changed it is out. */
export function changedOut(c: Ctx, here: Id[]): { out?: Row } {
  const g = c.place.guests, ids = [...g?.values() ?? []], n = changedBy(c.s, g), last = ids.at(-1); if (!n || !last || ids.some((id) => here.includes(id))) return {};
  return { out: { id: last, name: L.keys.guest.title, note: L.keys.guest.count(n), go: { to: 'device', id: last } } };
}
export function takeBack(c: Ctx): Done {
  const g = c.place.guests; if (c.place.guestHere) return { ok: false, line: L.keys.guest.notHere }; if (!g?.size) return { ok: false };
  const { changes: made, back, left } = c.s.takeBack(c.w.me, own(g)), names = [...new Set(left.map((id) => called(c, id)))]; if (!made.length) return { ok: false, line: left.length ? L.keys.guest.none(left.length) : L.keys.guest.nothing };
  return { ok: true, change: made.map((x) => x.at).join(' '), line: names.length ? L.leftAlone(names) : L.keys.guest.back(back.length) };
}
