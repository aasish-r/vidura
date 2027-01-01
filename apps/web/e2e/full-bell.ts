// A bell with every kind of thing in it, out of records as the app writes them: for the pictures, and to see that each has its button.
import type { Host } from '@vidura/engine/host';
import { ownEngine, told } from './own.ts';

const AT = Date.parse('2026-12-17T10:00:00+05:30');
type Records = Parameters<Host['store']['commit']>[1];
/** `medicines`: false where the server has closed them, and the line on top says so. */
export async function fullBell(o: { medicines?: boolean } = {}): Promise<Host> {
  const row = (id: string, name: string, note: string, right: string, fresh?: true) => ({ id, name, note, right, off: [`here:${id}`], ...(fresh ? { fresh } : {}) });
  const make = (medicines = true) => ownEngine({ medicines, clock: () => AT, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'web', own: 'google', notice: 'No locked copy since Monday. I try again by myself.', told: [row('told:3:0', 'Firefox on Windows came in', 'With your Google account', 'today', true), { ...row('told:2', '2 new devices came in', 'Tap to see which', 'Tue'), rows: [row('told:2:0', 'Safari on iPhone came in', 'With your Google account', 'Tue'), row('told:1:0', 'Chrome on Mac came in', 'With your Google account', 'Tue')] }] }) as never }), e = make();
  await told(e, 'Take on the Meridian website, 44 hours, due the 24th');
  const me = e.ctx().w.me, who = { by: me, via: 'said' }, asked = { role: 'question', by: 'vidura', via: 'worked', state: 'open' }, put = (...r: object[]) => e.change(() => e.store.commit(me, r as Records));
  put({ id: 'gas', role: 'task', name: 'Gas bill', ...who, state: 'open', due: { day: '2026-12-18' } }, { id: 'dose', role: 'line', name: 'Metformin', ...who, line: { unit: 'dose', shape: 'sum', kind: 'body' } }, { id: 'pill', role: 'rhythm', name: 'Metformin', ...who, state: 'open', serves: 'dose', rule: { freq: 'day', from: '2026-12-17', at: '20:00' }, does: [{ thing: 'dose', kind: 'reads', n: 1, unit: 'dose' }] });
  put({ id: 'amma', role: 'person', name: 'Amma', ...who }, { id: 'yes', role: 'known', name: 'Amma is allergic to nuts', about: 'amma', ...who }, { id: 'no', role: 'known', name: 'Amma is not allergic to nuts', about: 'amma', ...who });
  const ways = [{ label: 'Keep it' }, { label: 'Leave it' }]; put({ id: 'both:x', ...asked, name: 'both', question: { kind: 'both', of: 'pill', ways: [] } }, { id: 'q-pill', ...asked, name: 'Metformin: the evening one as well?', question: { kind: 'other', of: 'pill', expires: '2026-12-18T18:00', ways } }, { id: 'q-gas', ...asked, name: 'Pay the gas bill by standing order?', question: { kind: 'other', of: 'gas', ways } }, { id: 'q-old', ...asked, name: 'Lunch with Kiran on Friday?', question: { kind: 'other', of: 'gas', ways } });
  await e.run({ do: 'answer', id: 'q-old', key: 'way:0' }); if (o.medicines !== false) return e;
  // The server has closed medicines since: the same records, in an engine that was told so.
  const closed = make(false); closed.change(() => { closed.store.join(e.store.snapshot()); }); e.stop(); return closed;
}
