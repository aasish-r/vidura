// What was changed by those who came in with an account alone, and taking it back (docs/decisions/140). They are looked at together: what one of them wrote over the other is
// nobody's word but theirs, so whoever takes back takes back all of it.
import { type Id, ownName, type Store } from '@vidura/core';
import { nameOf } from './answers/rows.ts';
import type { Done, Out } from './api.ts';
import { L } from './lines.ts';
import type { Ctx, Place } from './views/types.ts';

type Guests = NonNullable<Place['guests']>;
/** The note that a device makes of its own name stays, or the list would not say any more who it was. */
const own = (g: Guests) => ownName(new Set([...g.values()].map((id) => `holder:${id}`)));
/** The records in which their words stand now, the newest first. `here`: this device was there when it came, so it knows what stood there before. */
const stands = (s: Store, g: Guests): { id: Id; at: string; here: boolean }[] => {
  const log = s.history; return [...s.standsOf(new Set(g.keys()), own(g))].map(([id, at]) => { const c = log.get(at); return { id, at, here: !!c && !c.old }; }).sort((a, b) => (a.at < b.at ? 1 : -1));
};
export const changedBy = (s: Store, g: Guests | undefined): number => (g?.size ? stands(s, g).filter((x) => x.here).length : 0);

const MOST = 20;
export function changes(c: Ctx, id: Id): Out<'device'>['changed'] {
  const g = c.place.guests; if (!g || ![...g.values()].includes(id)) return undefined; const all = stands(c.s, g), here = all.filter((x) => x.here), month = c.w.now * 60_000 - 30 * 864e5, elsewhere = all.filter((x) => !x.here && parseInt(x.at.slice(0, 11), 36) / 1000 > month).length;
  if (!here.length && !elsewhere) return undefined;
  const rows = here.slice(0, MOST).map(({ id: r, at }) => { const x = c.s.recs.get(r), name = !x ? '' : 'role' in x ? x.name : nameOf(c.s, x); return { id: `changed:${r}`, name: name || L.keys.guest.something, ...(x?.gone ? { note: L.keys.guest.out } : {}), right: c.wrote?.(at).when ?? '' }; });
  return { title: L.keys.guest.title, rows, ...(here.length > MOST ? { more: L.keys.guest.more(here.length - MOST) } : {}), ...(elsewhere ? { elsewhere: L.keys.guest.elsewhere(elsewhere) } : {}), can: here.length > 0 && !c.place.guestHere };
}
export function takeBack(c: Ctx): Done {
  const g = c.place.guests; if (c.place.guestHere) return { ok: false, line: L.keys.guest.notHere }; if (!g?.size) return { ok: false };
  const { changes: made, left, back } = c.s.takeBack(new Set(g.keys()), c.w.me, own(g)); if (!made.length) return { ok: false, line: left.length ? L.keys.guest.none(left.length) : L.keys.guest.nothing };
  // Also one that no page can read: it is not as it was, so it is named, or at least counted.
  const names = [...new Set(left.map((id) => { const r = c.s.recs.get(id); return (r && ('role' in r ? r.name : c.s.get(id) && nameOf(c.s, r))) || L.keys.guest.something.toLowerCase(); }))];
  return { ok: true, change: made.map((x) => x.at).join(' '), line: names.length ? L.leftAlone(names) : L.keys.guest.back(back.length) };
}
