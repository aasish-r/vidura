// "Paid 500 on 3 April" stood under today, and so in the wrong month's sum (#170). What was paid is on the day that was said, and counts in the month of that day. Sunday 27 December 2026.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands } from './hands.ts';

test('what was paid is on the day that was said, and in the sum of that month alone', async () => {
  const h = hands(), e = createEngine({ clock: () => Date.parse('2026-12-27T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay });
  h.hear({ do: 'spend', what: 'Petrol', sum: '500', day: '2026-04-03' }); await e.say('Paid 500 for petrol on 3 April'); h.hear({ do: 'spend', what: 'Lunch', sum: '400' }); await e.say('Lunch 400');
  assert.deepEqual([...e.store.haps()].filter((x) => x.act === 'do').map((x) => [x.text, x.when.day, x.state]), [['Petrol', '2026-04-03', 'done'], ['Lunch', '2026-12-27', 'done']]);
  const cards = (await e.once('track', { page: 'money' })).groups.flatMap((g) => g.cards); assert.match(cards.find((k) => k.name === 'Spending')!.value ?? '', /400/, 'and April is no part of December'); e.stop();
});
