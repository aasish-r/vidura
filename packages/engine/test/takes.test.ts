// Nobody's time is guessed (docs/decisions/234): a length is what somebody said, it is asked once, and a plan without it says so. Each begins on an empty app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening, Thing } from '@vidura/core';
import { begun, DAY } from './begun.ts';
import { hands } from './hands.ts';

const life = async () => {
  const l = await begun(hands()), { e } = l, find = (name: string): Thing => [...e.store.things('task')].find((t) => t.name === name)!, plan = (name: string): Happening | undefined => [...e.store.haps()].find((h) => h.state === 'planned' && (h.text === name || (!!h.thing && h.thing === find(name)?.id)));
  await l.say('Buy a stamp', [{ do: 'task', what: 'Buy a stamp', n: 5, unit: 'minutes' }]);      // the very first answer asks nothing
  return { ...l, find, plan, ask: async (id: string) => (await e.once('turn', { id })).takes, add: (what: string, more: object = {}) => l.say(what, [{ do: 'task', what, ...more }]), takes: (id: string, minutes: number, more: object = {}) => e.run({ do: 'takes', id, minutes, ...more }), week: () => l.say('Plan my week', [{ do: 'plan', kind: 'week' }]) };
};
test('a task without a length has none on record, is asked about once, and what is answered is its length', async () => {
  const l = await life(), t = await l.add('Fix the shelf'); assert.equal('minutes' in l.find('Fix the shelf'), false); assert.equal(l.find('Fix the shelf').guessed, undefined); const q = (await l.ask(t.id))!; assert.equal(q.text, 'How long will it take?'); assert.deepEqual(q.options.map((o) => o.minutes), [15, 30, 60, 120, 0]);
  const facts = async () => (await l.e.once('task', { id: q.id })).facts.find((f) => f.label === 'Takes')?.value; assert.equal(await facts(), undefined); const d = await l.takes(q.id, 45); assert.ok(d.ok); assert.equal(l.find('Fix the shelf').minutes, 45); assert.equal(await facts(), '45 min'); assert.equal(await l.ask(t.id), undefined, 'not twice'); assert.equal((await l.takes(q.id, 60)).ok, false);
  assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.equal(l.find('Fix the shelf').minutes, undefined); assert.ok(await l.ask(t.id), 'taken back, it can be answered again');
});
test('a skipped question never comes back, neither beside the answer nor with a plan, and the task stays as it is', async () => {
  const l = await life(), t = await l.add('Fix the shelf'); assert.ok((await l.takes((await l.ask(t.id))!.id, 0)).ok); assert.equal(await l.ask(t.id), undefined); assert.equal(l.find('Fix the shelf').minutes, undefined); assert.equal(l.find('Fix the shelf').state, 'open');
  const p = await l.week(); assert.equal(await l.ask(p.id), undefined); assert.match(p.line!, /One has no length yet, so I left it out\./); assert.equal(l.plan('Fix the shelf'), undefined);
});
test('nothing is asked where a length was said, about an appointment, a routine, a medicine, a payment, what is done, or on the very first answer', async () => {
  const l = await begun(hands()); assert.equal((await l.e.once('turn', { id: (await l.say('Fix the shelf', [{ do: 'task', what: 'Fix the shelf' }])).id })).takes, undefined, 'the first');
  for (const [text, act] of [['Write the report, 2 hours', { do: 'task', what: 'Write the report', n: 2, unit: 'hours' }], ['Dentist at 3', { do: 'event', what: 'Dentist', time: '15:00' }], ['Water the plants every day at 7 pm', { do: 'task', what: 'Water the plants', time: '19:00', every: 'day' }], ['Metformin every day at 8 pm', { do: 'med_set', name: 'Metformin', times: ['20:00'], every: 'day', medicine: 'yes' }], ['Pay the gas bill, 900 rupees', { do: 'task', what: 'Pay the gas bill', sum: '900', currency: 'INR' }]] as const) assert.equal((await l.e.once('turn', { id: (await l.say(text, [act])).id })).takes, undefined, text);
  const t = await l.say('Mend the gate', [{ do: 'task', what: 'Mend the gate' }]), id = (await l.e.once('turn', { id: t.id })).takes!.id; await l.e.run({ do: 'tick', id, done: true }); assert.equal((await l.e.once('turn', { id: t.id })).takes, undefined, 'done'); assert.equal((await l.e.run({ do: 'takes', id, minutes: 30 })).ok, false);
  const u = await l.say('Oil the door', [{ do: 'task', what: 'Oil the door' }]); assert.ok((await l.e.once('turn', { id: u.id })).takes); l.go(DAY); assert.equal((await l.e.once('turn', { id: u.id })).takes, undefined, 'on another day the old answer asks nothing');
});
test('an appointment without an end shows its hour and no end, on the day and in the week, and nothing is laid on top of it', async () => {
  const l = await life(); await l.say('Dentist at 3', [{ do: 'event', what: 'Dentist', time: '15:00' }]); assert.deepEqual(l.plan('Dentist')!.when, { day: '2026-12-28', start: '2026-12-28T15:00' }); const d = await l.e.once('day', { day: '2026-12-28' }), r = [...d.above, ...d.today, ...d.below].find((x) => x.name === 'Dentist')!; assert.deepEqual([r.time, r.note, r.right], [{ from: '15:00' }, undefined, undefined]);
  const b = (await l.e.once('week', { day: '2026-12-28' })).days.flatMap((x) => x.blocks).find((x) => x.name === 'Dentist')!; assert.equal(b.time, '15:00'); await l.add('Write the report', { n: 9, unit: 'hours' }); await l.e.run({ do: 'place', ids: 'all', from: '2026-12-28', to: '2026-12-28' }); const at = l.plan('Write the report')?.when.start; assert.ok(!at || at.slice(11) >= '16:00' || at.slice(0, 10) !== '2026-12-28', at);
});
test('a plan places what has a length, says how many it left out, asks about one at a time, and with the answer that one gets its place', async () => {
  const l = await life(); await l.add('Write the report', { n: 2, unit: 'hours' }); await l.add('Fix the shelf'); await l.add('Sort the photos'); const p = await l.week(); assert.match(p.line!, /2 have no length yet, so I left them out\.$/); assert.ok(l.plan('Write the report')?.when.start); assert.equal(l.plan('Fix the shelf'), undefined); assert.equal(l.plan('Sort the photos'), undefined);
  const q = (await l.ask(p.id))!; assert.ok(q.plan); const d = await l.takes(q.id, 30, { plan: q.plan }); assert.match(d.line!, /^Noted: 30m\. .+\d\d:\d\d\.$/); assert.equal(l.plan(q.name)!.when.minutes, 30); const other = (await l.ask(p.id))!; assert.notEqual(other.id, q.id); await l.takes(other.id, 0); assert.equal(await l.ask(p.id), undefined);
  assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.equal(l.plan(q.name), undefined, 'the place is taken back'); assert.equal(l.find(q.name).minutes, 30, 'and what they said stays');
});
test('what has an hour and no length gets the length that is answered, on the plan too, and keeps its ring', async () => {
  const l = await life(), t = await l.add('Call the bank', { time: '17:00' }); const rings = await l.rings(); assert.ok(rings.some((x) => /17:00 .*bank/i.test(x)), rings.join()); assert.equal(l.plan('Call the bank')!.when.minutes, undefined); await l.takes((await l.ask(t.id))!.id, 20); assert.deepEqual(l.plan('Call the bank')!.when, { day: '2026-12-28', start: '2026-12-28T17:00', minutes: 20 }); assert.deepEqual(await l.rings(), rings);
});
test('"What now?" names nothing without a length as small, and says that there is some', async () => { const l = await life(); await l.e.run({ do: 'tick', id: l.find('Buy a stamp').id, done: true }); await l.add('Fix the shelf'); const v = await l.e.once('whatNow', {}); assert.deepEqual(v.can, []); assert.match(v.line, /One thing has no length yet\./); assert.doesNotMatch(v.line, /minutes/); });
test('an answer that is no length changes nothing', async () => { const l = await life(), t = await l.add('Fix the shelf'), { id } = (await l.ask(t.id))!; for (const n of [-5, 7.5, 6001, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal((await l.takes(id, n)).ok, false, `${n}`); assert.equal((await l.takes('nobody', 30)).ok, false); assert.equal(l.find('Fix the shelf').minutes, undefined); });
