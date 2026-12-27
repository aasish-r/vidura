// A reminder that a place may bring forward, filed as the engine files it, for the tests of what rings and when (docs/decisions/171). No sentence makes one here: how one is said is no matter of these tests.
import type { Deed } from '@vidura/assistant';
import type { Rec } from '@vidura/core';
import { file } from '../src/deeds.ts';
import type { Host } from '../src/host.ts';

export interface Placed { what: string; place: string; on: 'come' | 'go' | 'there'; /** The hour that rings in any case. */ at: string; /** Not before this hour, where one was said. */ from?: string; day?: string }
export const DINNER: Placed = { what: 'Call Asha', place: 'Room', on: 'come', at: '22:30', from: '19:00' }, HOME: Placed = { what: 'Call Asha', place: 'Home', on: 'come', at: '21:00' }, OFFICE: Placed = { what: 'Buy milk', place: 'Office', on: 'go', at: '19:00' }, PLANTS: Placed = { what: 'Water the plants', place: 'Home', on: 'there', at: '21:00', from: '20:00' };
/** `ids`: the task and the place under these, where a file of cases names them. */
export async function remind(e: Host, r: Placed, ids?: { task: string; place: string }): Promise<{ change: string }> {
  const c = e.ctx(), ch = e.change(() => {
    const said = c.id(), day = r.day ?? c.today, deed: Deed = { do: 'task', what: r.what, when: { day, at: r.at } as Deed['when'], byPlace: { name: r.place, on: r.on, ...(r.from ? { from: `${day}T${r.from}` } : {}), guessed: true } };
    c.s.commit(c.w.me, [{ id: said, act: 'said', by: c.w.me, via: 'said', text: r.what, state: 'done', effects: [], when: { day: c.today, start: c.now } }]); let recs = file(c, [deed], said, 'INR').recs as Rec[];
    if (ids) { const of = (role: string) => recs.find((x) => 'role' in x && x.role === role)!.id; recs = JSON.parse(JSON.stringify(recs).replaceAll(of('task'), ids.task).replaceAll(of('place'), ids.place)) as Rec[]; }
    return c.s.commit(c.w.me, recs, { from: said });
  }); await e.idle(); return { change: ch.at };
}
