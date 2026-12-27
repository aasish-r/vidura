// A chore with a day and an hour rings (proposal 074). "Take out the bins every Tuesday at 8 pm" was filed as an appointment, answered with "Noted", and silent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';
import type { Agenda } from '../src/phone.ts';

const START = '2026-12-23T14:00', at = (wall: string) => Date.parse(`${wall}:00+05:30`), wall = (ms: number) => new Date(ms + 19_800_000).toISOString().slice(0, 16);
async function said(a: Told) {
  let now = at(START); const h = hands(), e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay }); await e.run({ do: 'ringing', ring: 'yes' }); h.hear(a); const t = await e.say('that, please'); await e.idle();
  /** All that rings within three days of this moment, by its hour. */
  const rings = async (from: string) => { now = at(from); e.tick(); let x: Agenda | undefined; const stop = e.agenda((y) => { x = y; }); await new Promise((r) => { setTimeout(r, 3); }); stop(); return x!.entries.filter((y) => !y.after && y.about).map((y) => wall(y.at)); };
  return { e, t, rings, [Symbol.dispose]: () => { e.stop(); } };
}
const BINS = { do: 'task', what: 'Take out the bins', time: '20:00' } as const;
test('a chore with an hour rings on each of its days, however often it comes, and is said with its hour', async () => {
  // Seen from shortly before it, so that a day that is weeks away is looked at too.
  for (const [more, from, rings] of [[{ every: 'day' }, START, '2026-12-23T20:00'], [{ every: 'week', on: [1, 2, 3, 4, 5] }, START, '2026-12-23T20:00'], [{ every: 'week', on: [1, 4] }, START, '2026-12-24T20:00'], [{ in: 1 }, START, '2026-12-24T20:00'], [{ every: 'week', on: [2] }, '2026-12-28T14:00', '2026-12-29T20:00'], [{ every: 'month', on: [5] }, '2027-01-04T14:00', '2027-01-05T20:00'], [{ every: 'week', each: 2, in: 6 }, '2027-01-11T14:00', '2027-01-12T20:00']] as [Partial<Told>, string, string][]) {
    using l = await said({ ...BINS, ...more }); assert.equal(l.t.state, 'done'); assert.match(l.t.line ?? '', /20:00/, JSON.stringify(more)); assert.ok((await l.rings(from)).includes(rings), `${JSON.stringify(more)}: ${l.t.line}`);
  }
});
test('an appointment stands on its day and does not ring as something to do', async () => { using l = await said({ do: 'event', what: 'Concert in the park', in: 2, time: '19:00' }); assert.match(l.t.line!, /Concert in the park/); assert.deepEqual(await l.rings('2026-12-25T00:30'), []); });
test('one of its days put on another that has its own is left out, and that day has one and not two', async () => {
  using l = await said({ ...BINS, every: 'day' }); const id = l.e.store.things('rhythm')[0].id, on = (day: string) => l.e.store.between(day as never, day as never).filter((h) => h.act === 'do').map((h) => `${h.state} ${h.when.start}`);
  assert.ok((await l.e.run({ do: 'move', id: `${id}@2026-12-24`, day: '2026-12-25' })).ok); assert.deepEqual([on('2026-12-24'), on('2026-12-25')], [['skipped 2026-12-24T20:00'], ['planned 2026-12-25T20:00']]);
});
