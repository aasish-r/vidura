// What was finished stays at the bottom of the page of tasks for a while, and a tap there takes it back or marks it again (the owner, 2 January 2027). It begins on an empty app, on Monday 28 December 2026 at nine.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { begun, DAY } from './begun.ts';
import { hands, type Told } from './hands.ts';

const HOUR = 3_600_000, pill = (name: string, ...times: string[]): Told => ({ do: 'task', medicine: 'yes', name, times }), daily = (what: string, time?: string): Told => ({ do: 'task', what, every: 'day', ...(time ? { time } : {}) });
const own = async () => {
  const h = hands(), l = await begun(h), { e } = l, page = async (filter?: string) => (await e.once('tasks', filter ? { filter } : {})), group = async (id: string, filter?: string) => (await page(filter)).groups.find((g) => g.id === id);
  const done = async (filter?: string) => (await group('done', filter))?.rows.map((r) => `${r.name}, ${r.right}`) ?? [], open = async () => (await page()).groups.filter((g) => g.id !== 'done').flatMap((g) => g.rows.map((r) => `${r.name}, ${r.right ?? ''}${r.tick ? ` (${r.tick})` : ''}`));
  const row = async (name: string, where?: string) => (await page()).groups.filter((g) => !where || g.id === where).flatMap((g) => g.rows).find((r) => r.name === name)!, tick = async (name: string, to: boolean, where?: string) => { const r = await row(name, where), d = await e.run({ do: 'tick', id: r.of ?? r.id, done: to }); assert.ok(d.ok, name); return r; };
  return { ...l, h, page, group, done, open, row, tick, put: (name: string, tag: string) => e.run({ do: 'tag', id: e.store.things('task').find((t) => t.name === name)!.id, name: tag, on: true }) };
};

test('a finished task stands at the bottom for the day on which it was marked and the two after it, the newest first, and nothing is deleted', async () => {
  const l = await own(); for (const x of ['Buy a stamp', 'Oil the door', 'Call Asha']) await l.say(x, [{ do: 'task', what: x }]);
  await l.tick('Oil the door', true); await l.go(HOUR); await l.tick('Buy a stamp', true); assert.deepEqual(await l.done(), ['Buy a stamp, today', 'Oil the door, today']); assert.equal((await l.page()).groups.at(-1)!.id, 'done'); assert.equal((await l.row('Buy a stamp')).go?.to, 'task');
  await l.go(DAY); await l.tick('Call Asha', true); assert.deepEqual(await l.done(), ['Call Asha, today', 'Buy a stamp, yesterday', 'Oil the door, yesterday']); assert.equal(String((await l.page()).line), 'Nothing waiting here.');
  await l.go(DAY); assert.deepEqual(await l.done(), ['Call Asha, yesterday', 'Buy a stamp, Monday', 'Oil the door, Monday']); await l.go(DAY); assert.deepEqual(await l.done(), ['Call Asha, Tuesday']); await l.go(DAY); assert.deepEqual(await l.done(), []); assert.equal(l.e.store.things('task').filter((t) => t.state === 'done').length, 3);
});
test('a one-time task with an hour that is taken back stands where it stood and rings again, and is done again with one more tap', async () => {
  const l = await own(); await l.say('stamp', [{ do: 'task', what: 'Buy a stamp' }]); await l.say('call', [{ do: 'task', what: 'Call Asha', day: '2026-12-28', time: '17:00' }]); const before = await l.open(), rings = await l.rings(); assert.ok(rings.some((r) => r === '2026-12-28T17:00 Call Asha'), rings.join());
  await l.tick('Call Asha', true); assert.ok(!(await l.rings()).some((r) => /Call Asha/.test(r))); await l.tick('Call Asha', false, 'done'); assert.deepEqual(await l.open(), before); assert.deepEqual(await l.done(), []); assert.deepEqual(await l.rings(), rings);
  await l.tick('Call Asha', true); assert.deepEqual(await l.done(), ['Call Asha, today']); assert.ok(!(await l.rings()).some((r) => /Call Asha/.test(r)));
});
test('a task without a day has none again after it was taken back, however often it is marked and taken back', async () => {
  const l = await own(); for (const x of ['Buy a stamp', 'Oil the door']) await l.say(x, [{ do: 'task', what: x }]); const before = await l.open(); for (let i = 0; i < 3; i++) { await l.tick('Buy a stamp', true); assert.deepEqual(await l.done(), ['Buy a stamp, today']); await l.go(60_000); await l.tick('Buy a stamp', false, 'done'); assert.deepEqual([await l.open(), await l.done()], [before, []], `${i}`); await l.go(60_000); }
});
test('a tablet and a habit are marked and taken back as often as a finger slips, also within one minute', async () => {
  for (const step of [0, 60_000]) { const l = await own(); await l.say('telma', [pill('Telma 40', '10:00')]); await l.say('plants', [daily('Water the plants', '10:00')]); await l.go(1.1 * HOUR); const before = await l.open(); for (const x of ['Telma 40', 'Water the plants']) for (let i = 0; i < 3; i++) { await l.tick(x, true); assert.equal((await l.done()).length, 1, `${x} ${i}`); await l.go(step); await l.tick(x, false, 'done'); assert.deepEqual([await l.open(), await l.done()], [before, []], `${x} ${i}`); await l.go(step); } }
});
test('each hour of a medicine is a row of its own with its hour, one is taken back alone, and the next one stays where it is', async () => {
  const l = await own(); await l.say('telma', [pill('Telma 40', '10:00', '18:00')]); await l.go(1.1 * HOUR); await l.tick('Telma 40', true); await l.go(8 * HOUR); await l.tick('Telma 40', true); assert.deepEqual(await l.done(), ['Telma 40, today 18:00', 'Telma 40, today 10:00']); assert.deepEqual(await l.open(), ['Telma 40, tomorrow 10:00']);
  const [, ten] = (await l.group('done'))!.rows; assert.equal(ten.mark, 'Taken'); assert.ok((await l.e.run({ do: 'tick', id: ten.id, done: false })).ok); assert.deepEqual(await l.done(), ['Telma 40, today 18:00']); assert.deepEqual(await l.open(), ['Telma 40, 10:00 (open)']);
  assert.ok((await l.e.run({ do: 'tick', id: ten.id, done: true })).ok); assert.deepEqual((await l.done()).sort(), ['Telma 40, today 10:00', 'Telma 40, today 18:00']); await l.go(DAY / 2); assert.ok(!(await l.done()).length, 'it leaves with the day');
});
test('a turn of yesterday that is marked only today stands there today, as yesterday', async () => {
  const l = await own(); await l.say('telma', [pill('Telma 40', '18:00')]); await l.go(DAY); const dose = l.e.store.between('2026-12-28', '2026-12-28').find((h) => h.act === 'do' && h.thing && h.state === 'planned')!; await l.e.run({ do: 'tick', id: dose.id, done: true }); assert.deepEqual(await l.done(), ['Telma 40, yesterday 18:00']); await l.go(DAY); assert.deepEqual(await l.done(), []);
});
test('a dose that was marked before its hour and is taken back rings at its hour', async () => {
  const l = await own(); await l.say('telma', [pill('Telma 40', '12:00')]); const rings = await l.rings(); assert.ok(rings.some((r) => r.startsWith('2026-12-28T12:00')), rings.join()); const dose = l.e.store.between('2026-12-28', '2026-12-28').find((h) => h.act === 'do' && h.thing && h.state === 'planned')!;
  await l.e.run({ do: 'tick', id: dose.id, done: true }); assert.deepEqual(await l.done(), ['Telma 40, today 12:00']); assert.ok(!(await l.rings()).some((r) => r.startsWith('2026-12-28T12:00'))); await l.e.run({ do: 'tick', id: dose.id, done: false }); assert.deepEqual(await l.rings(), rings); assert.deepEqual(await l.done(), []);
});
test('a daily habit stands there for its day, is taken back for that day alone and marked again, with and without an hour', async () => {
  const l = await own(); await l.say('plants', [daily('Water the plants')]); await l.say('walk', [daily('Walk', '18:00')]); const rings = await l.rings(), before = await l.open();
  for (const x of ['Water the plants', 'Walk']) await l.tick(x, true); assert.deepEqual((await l.done()).map((x) => x.split(',')[0]), ['Walk', 'Water the plants']); assert.equal((await l.done())[1], 'Water the plants, today'); assert.ok((await l.open()).every((x) => /tomorrow/.test(x)), (await l.open()).join()); assert.ok(!(await l.rings()).some((r) => r.startsWith('2026-12-28T18:00 Walk')));
  for (const x of ['Water the plants', 'Walk']) await l.tick(x, false, 'done'); assert.deepEqual(await l.open(), before); assert.deepEqual(await l.rings(), rings); assert.deepEqual(await l.done(), []);
  await l.tick('Water the plants', true); await l.go(DAY); assert.deepEqual(await l.done(), [], 'the next day it is gone'); assert.ok((await l.open()).some((x) => x === 'Water the plants,  (open)'), (await l.open()).join(' | '));
});
test('under a tag stand only its finished ones, also when the last open one was ticked', async () => {
  const l = await own(); for (const x of ['Mend the gate', 'Call Asha', 'Draw the plan']) await l.say(x, [{ do: 'task', what: x }]); await l.put('Mend the gate', 'Garden'); await l.put('Draw the plan', 'Work'); for (const x of ['Mend the gate', 'Call Asha', 'Draw the plan']) await l.tick(x, true);
  assert.deepEqual([await l.done('tag:garden'), await l.done('tag:work'), (await l.done()).length], [['Mend the gate, today'], ['Draw the plan, today'], 3]); assert.equal(String((await l.page('tag:garden')).line), 'Nothing waiting here.'); assert.equal((await l.page()).example, undefined);
});
test('a deleted task never stands there, and one that was deleted after it was done leaves', async () => {
  const l = await own(); for (const x of ['Buy a stamp', 'Oil the door']) await l.say(x, [{ do: 'task', what: x }]); const { id } = await l.tick('Buy a stamp', true), d = await l.e.run({ do: 'delete', id: (await l.row('Oil the door')).id }); assert.ok(d.ok); assert.deepEqual(await l.done(), ['Buy a stamp, today']); await l.e.run({ do: 'delete', id }); assert.deepEqual(await l.done(), []);
});
test('many at once: all of today, and of the older ones five before "Show all"', async () => {
  const l = await own(), many = async (n: number, from: string) => { for (let i = 1; i <= n; i++) { await l.say('x', [{ do: 'task', what: `${from} ${i}` }]); await l.tick(`${from} ${i}`, true); } }; await many(7, 'Old'); await l.go(DAY); await many(6, 'New');
  const g = (await l.group('done'))!; assert.deepEqual([g.rows.length, g.rows[0].name, g.rows.at(-1)!.name, g.rest?.label, g.rest?.rows.map((r) => r.name)], [11, 'New 6', 'Old 3', 'Show all 13', ['Old 2', 'Old 1']]);
});
test('what goes along with a sentence says which ones are done, the open ones first, and "I did not finish that after all" opens it again', async () => {
  for (const act of [{ do: 'move' }, { do: 'correct' }, { do: 'correct', what: 'Buy a stamp' }] as Told[]) {
    const l = await own(); for (const x of ['Buy a stamp', 'Oil the door']) await l.say(x, [{ do: 'task', what: x }]); await l.tick('Buy a stamp', true); l.h.hear({ ...act, id: 'S1' }); const t = await l.e.say('I did not finish the second one after all', { to: 'tasks' }); await l.e.idle();
    assert.match(l.h.sent.findLast((x) => x.job === 'act')!.input.screen, /\nT1\b.*\nS1 Buy a stamp, done today$/); assert.equal(t.line, 'Buy a stamp: open again.'); assert.deepEqual([await l.done(), (await l.open()).length], [[], 2]);
    await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(await l.done(), ['Buy a stamp, today']);
  }
  const l = await own(); await l.say('plants', [daily('Water the plants')]); await l.tick('Water the plants', true); l.h.hear({ do: 'move', of: 'Water the plants' }); const t = await l.e.say('I have not watered them after all', { to: 'tasks' }); await l.e.idle(); assert.equal(t.line, 'Water the plants: open again.'); assert.deepEqual(await l.done(), []);
});
