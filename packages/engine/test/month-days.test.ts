// The last day of a month, and two hours on two days. Said on Thursday 17 December at 14:00.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import { type Act, life as begin } from './acted.ts';

const M: Act = { do: 'task', medicine: 'yes', name: 'Methotrexate', times: ['09:00'], every: 'month' }, ENDS = ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'], days = (l: Awaited<ReturnType<typeof begin>>, a: string, b: string, name: RegExp): string[] => { const out: string[] = []; for (let d = a; d <= b; d = addDays(d, 1)) for (const h of l.e.store.between(d, d)) if (h.act === 'do' && h.thing && name.test(l.e.store.find(h.thing)?.name ?? '')) out.push(d); return out; };

test('what is no medicine comes on the last day as well, and on the first', async () => {
  for (const [on, want] of [[31, ENDS], [1, ['2027-01-01', '2027-02-01', '2027-03-01', '2027-04-01', '2027-05-01']]] as const) { const l = await begin('2026-12-17T14:00'); await l.say('Remind me to pay rent', [{ do: 'task', what: 'Pay rent', every: 'month', on: [on], time: '09:00' }]); assert.deepEqual(days(l, '2026-12-17', '2027-05-01', /rent/), want); }
});
test('a call today and again tomorrow rings twice as well', async () => {
  const l = await begin('2026-12-17T14:00'); await l.say('x', [{ do: 'task', what: 'Call Asha', day: '2026-12-17', time: '17:00' }, { do: 'task', what: 'Call Asha', day: '2026-12-18', time: '09:00' }]); assert.deepEqual(await l.rung(), ['12-17 17:00 Call Asha', '12-18 09:00 Call Asha']);
});
test('"on the 31st" of every month is said back as the last day', async () => {
  const l = await begin('2026-12-17T14:00'); assert.match((await l.say('Rent on the 31st', [{ do: 'spend', what: 'Rent', sum: '20000', every: 'month', on: [31], day: '2026-12-31' }])).line!, /every month on the last day/);
});
