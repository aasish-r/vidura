// "Undo", said, takes back the last thing that was done, also when that was taking something away. And a task that is done late is done once (#73, 4 and 6).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening, Id } from '@vidura/core';
import type { Command } from '../src/api.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host } from '../src/host.ts';

const ms = (wall: string) => Date.parse(`${wall}:00+05:30`);
function life(start = '2026-12-17T10:00') {
  let now = ms(start); const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
  return { e, set: (wall: string) => { now = ms(wall); e.tick(); } };
}
const task = (e: Host, name: string) => e.store.things('task').find((t) => t.name === name)!;
const plans = (e: Host, id: Id): Happening[] => e.store.touching(id).filter((h) => h.act === 'do' && h.thing === id);
const row = async (e: Host, day: string, name: string) => { const d = await e.once('day', { day }); return [...d.above, ...d.today, ...d.below].filter((r) => r.name === name); };

const GONE: [string, (id: Id) => Command][] = [
  ['its day is taken away', (id) => ({ do: 'move', id, day: null })], ['the day is cleared', () => ({ do: 'clear', day: '2026-12-17' })],
];
for (const [what, take] of GONE) test(`"undo", said after ${what}, puts that back and leaves the task`, async () => {
  const { e } = life(); await e.say('Remind me to call Asha at 5 pm'); const { id } = task(e, 'Call Asha'), was = plans(e, id)[0].when;
  assert.ok((await e.run(take(id))).ok); assert.equal(plans(e, id).length, 0);
  assert.equal((await e.say('undo')).line, 'Back as it was.'); assert.equal(task(e, 'Call Asha')?.state, 'open'); assert.deepEqual(plans(e, id).map((h) => h.when), [was]);
  // Said again, it goes one step further back, to the sentence itself.
  await e.say('undo'); assert.equal(task(e, 'Call Asha'), undefined);
});
test('what a button has put back is not taken back once more by "undo"', async () => {
  const { e } = life(); await e.say('Remind me to buy milk today'); await e.say('Remind me to call Asha at 5 pm'); const { id } = task(e, 'Call Asha');
  const d = await e.run({ do: 'move', id, day: null }); await e.run({ do: 'undo', change: d.change! }); assert.equal(plans(e, id).length, 1);
  await e.say('undo'); assert.equal(task(e, 'Call Asha'), undefined); assert.ok(task(e, 'Buy milk'));
});

const NAME = 'Pay the electricity bill', BILL = 'electricity', LATE = Date.UTC(2026, 11, 18, 5), bills = (e: Host) => e.store.touching('bills').filter((h) => h.state === 'done').length;
/** The bill of yesterday, ticked today. */
const late = async () => { const e = demoEngine({ at: LATE }), before = bills(e); assert.equal((await row(e, '2026-12-17', NAME))[0].tick, 'open'); const d = await e.run({ do: 'tick', id: BILL, done: true }); return { e, before, d }; };
test('a task of yesterday that is ticked today is done once: yesterday is not open, and the bill is booked today', async () => {
  const { e, before } = await late(); assert.equal(bills(e), before + 1); assert.deepEqual(plans(e, BILL).map((h) => [h.id, h.state, h.when.day, h.slot]), [['bill1', 'done', '2026-12-18', '2026-12-17']]);
  assert.ok((await row(e, '2026-12-17', NAME)).every((r) => r.tick !== 'open'));
  await e.run({ do: 'tick', id: 'bill1', done: true }); await e.run({ do: 'tick', id: BILL, done: true }); assert.equal(bills(e), before + 1, 'pressed again, on either row');
});
test('a task without money that is ticked a day late stands in today as done, and not in yesterday', async () => {
  const l = life('2026-12-16T09:00'); await l.e.say('Remind me to call Asha at 5 pm'); l.set('2026-12-17T10:00'); await l.e.run({ do: 'tick', id: task(l.e, 'Call Asha').id, done: true });
  assert.deepEqual([(await row(l.e, '2026-12-16', 'Call Asha')).length, (await row(l.e, '2026-12-17', 'Call Asha')).map((r) => r.tick)], [0, ['done']]);
});
test('the late tick taken off, or taken back, puts yesterday where it was', async () => {
  for (const back of [(e: Host) => e.run({ do: 'tick', id: BILL, done: false }), (e: Host, change: string) => e.run({ do: 'undo', change }), async (e: Host) => { await e.say('undo'); }]) {
    const { e, before, d } = await late(); await back(e, d.change!); assert.equal(bills(e), before); assert.deepEqual(plans(e, BILL).map((h) => [h.id, h.state, h.when.day, h.slot]), [['bill1', 'planned', '2026-12-17', undefined]]); assert.equal((await row(e, '2026-12-17', NAME))[0].tick, 'open');
  }
});
test('two records from before this was so: the one left on yesterday shows as done, and a tick on it books nothing', async () => {
  const e = demoEngine({ at: LATE }), t = e.store.thing(BILL), before = bills(e);
  e.change(() => e.store.commit(e.ctx().w.me, [{ ...t, state: 'done', closed: '2026-12-18T10:00' }, { id: `done:${BILL}`, act: 'do', by: e.ctx().w.me, via: 'said', thing: BILL, state: 'done', when: { day: '2026-12-18' }, effects: t.does! }]));
  assert.equal(bills(e), before + 1); assert.equal((await row(e, '2026-12-17', NAME))[0].tick, 'done');
  await e.run({ do: 'tick', id: 'bill1', done: true }); assert.equal(bills(e), before + 1);
});
test('a task with a day gone by and one to come: the tick takes the one to come, as before', async () => {
  const l = life('2026-12-16T09:00'); await l.e.say('Remind me to call Asha at 5 pm'); const { id } = task(l.e, 'Call Asha'); l.set('2026-12-17T10:00');
  l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'more', act: 'do', by: l.e.ctx().w.me, via: 'said', thing: id, state: 'planned', when: { day: '2026-12-18' }, effects: [] }]));
  await l.e.run({ do: 'tick', id, done: true }); assert.equal(plans(l.e, id).find((h) => h.id === 'more')!.state, 'done');
  assert.ok((await row(l.e, '2026-12-16', 'Call Asha')).every((r) => r.tick !== 'open'));
});
