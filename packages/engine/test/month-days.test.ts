// The last day of a month, and two hours on two days. Said on Thursday 17 December at 14:00.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import { type Act, life as begin } from './acted.ts';

const M: Act = { do: 'med_set', name: 'Methotrexate', times: ['09:00'], every: 'month' }, ENDS = ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'], days = (l: Awaited<ReturnType<typeof begin>>, a: string, b: string, name: RegExp): string[] => { const out: string[] = []; for (let d = a; d <= b; d = addDays(d, 1)) for (const h of l.e.store.between(d, d)) if (h.act === 'do' && h.thing && name.test(l.e.store.find(h.thing)?.name ?? '')) out.push(d); return out; };

test('a tablet on the last day of every month: nothing before the yes, and then on the 31st, the 28th and the 30th', async () => {
  for (const act of [{ ...M, day: '2026-12-31' }, { ...M, on: [31] }] as Act[]) { const l = await begin('2026-12-17T14:00'), t = await l.asks('x', [act]); assert.deepEqual(days(l, '2026-12-17', '2027-05-01', /Metho/), [], 'before the yes'); await l.right(t); assert.deepEqual(days(l, '2026-12-17', '2027-05-01', /Metho/), ENDS, `${JSON.stringify(act)}: ${JSON.stringify(t.medicines)}`); if (act.day) assert.ok(days(l, '2028-02-01', '2028-03-01', /Metho/).includes('2028-02-29'), 'a leap year has its 29 February'); }
});
test('what is no medicine comes on the last day as well, and on the first', async () => {
  for (const [on, want] of [[31, ENDS], [1, ['2027-01-01', '2027-02-01', '2027-03-01', '2027-04-01', '2027-05-01']]] as const) { const l = await begin('2026-12-17T14:00'); await l.say('Remind me to pay rent', [{ do: 'task', what: 'Pay rent', every: 'month', on: [on], time: '09:00' }]); assert.deepEqual(days(l, '2026-12-17', '2027-05-01', /rent/), want); }
});
test('a tablet today at one hour and tomorrow at another: both ring, once each, and nothing after that', async () => {
  const D = '2026-12-17', N = '2026-12-18', C = (day: string, ...times: string[]): Act => ({ do: 'med_set', name: 'Crocin', times, day, until: day }), l = await begin(`${D}T14:00`), t = await l.asks('x', [C(D, '17:00'), C(N, '09:00')]); await l.right(t); assert.deepEqual(l.open(D, '2026-12-21'), ['17 17:00 Crocin', '18 09:00 Crocin'], `${(await l.turn(t.id)).line} ${(await l.turn(t.id)).state}`);
  const two = await begin(`${D}T14:00`); await two.say('x', [C(D, '17:00'), { do: 'med_set', name: 'Dolo', times: ['09:00'], day: N, until: N }]); assert.deepEqual(two.open(D, '2026-12-21'), ['17 17:00 Crocin', '18 09:00 Dolo']);
});
test('a call today and again tomorrow rings twice as well', async () => {
  const l = await begin('2026-12-17T14:00'); await l.say('x', [{ do: 'task', what: 'Call Asha', day: '2026-12-17', time: '17:00' }, { do: 'task', what: 'Call Asha', day: '2026-12-18', time: '09:00' }]); assert.deepEqual(await l.rung(), ['12-17 17:00 Call Asha', '12-18 09:00 Call Asha']);
});
test('"on the 31st" of every month is said back as the last day', async () => {
  const l = await begin('2026-12-17T14:00'); assert.match((await l.say('Rent on the 31st', [{ do: 'spend', what: 'Rent', sum: '20000', every: 'month', on: [31], day: '2026-12-31' }])).line!, /every month on the last day/);
});
