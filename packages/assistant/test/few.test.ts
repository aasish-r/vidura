// When the phone answers a question about the past by itself, while there are fewer calls (docs/decisions/283).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Query } from '../src/acts.ts';
import type { Looked } from '../src/hands.ts';
import { byItself } from '../src/road-answers.ts';

const spent = { do: 'ask_records', what: 'Petrol', about: 'spent', when: {}, said: 'x' } as Query, sum = { value: '₹1,250', kind: 'an amount', covers: 'Petrol' }, count = { value: '2', kind: 'a count', covers: 'entries that make it up' }, looked = (sums: object[], missing: string[] = []) => ({ found: [], sums, missing }) as unknown as Looked;
test('one figure is the whole answer, and a gap beside it, a second figure or an open question is not', () => {
  assert.ok(byItself(spent, looked([sum]))); assert.ok(byItself(spent, looked([sum, count])));
  assert.ok(!byItself(spent, looked([sum], ['2027-05-03']))); assert.ok(!byItself(spent, looked([sum, { ...sum, value: '$20' }]))); assert.ok(!byItself(spent, looked([count]))); assert.ok(!byItself(spent, looked([])));
  for (const about of ['open', 'dose', undefined]) assert.ok(!byItself({ ...spent, about } as Query, looked([sum])));
});
