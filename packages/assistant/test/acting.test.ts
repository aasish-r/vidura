// The form of what the one reader gives back (src/acting.ts), and of a medicine on its card (src/medicine-act.ts). Code looks at the form and at nothing else, so what has no form is named and never bent. What is done with it: packages/engine/test/one-road.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { asMedicine, cardRow, type Done, heard, worked } from '../src/acting.ts';
import { medicineAct } from '../src/medicine-act.ts';

const IDS = new Set(['T1', 'M1', 'P1']), of = (...acts: object[]) => heard({ acts, sure: true }, IDS)!;

test('a sum is worked out of figures, four signs and brackets, and nothing else is one', async () => {
  for (const [s, n] of [['600', 600], ['2*350', 700], ['840/2', 420], ['(1200+300)/3', 500], ['1,20,000', 120000], ['12.5 * 2', 25], ['100-(20+30)', 50], ['--5', 5]] as const) assert.equal(worked(s), n, s);
  for (const s of ['', 'abc', '2x3', '1+', '(2', '2)', '0', '5-9', '1/0', 'process.exit()', '1;2', '5 6', '9'.repeat(61), '1e5', '..']) assert.equal(worked(s), undefined, s);
  await fc.assert(fc.property(fc.string({ maxLength: 40, unit: fc.constantFrom(...'0123456789+-*/(). ,') }), (s) => { const n = worked(s); assert.ok(n === undefined || (Number.isFinite(n) && n > 0), s); }), { numRuns: 2000 });
});
test('an act of the right form is taken, what is empty in it is left out, and one of a wrong form is named with its field', () => {
  assert.deepEqual(of({ do: 'spend', what: 'milk', sum: '60', who: '', day: null, on: [] }).got.acts, [{ do: 'spend', what: 'milk', sum: '60' }]);
  for (const [act, field] of [[{ do: 'dance' }, 'do'], [{ do: 'task', day: '2026-02-30' }, 'day'], [{ do: 'task', day: 'friday' }, 'day'], [{ do: 'task', time: '24:00' }, 'time'], [{ do: 'event', time: '9:00' }, 'time'], [{ do: 'spend' }, 'sum'], [{ do: 'spend', sum: 'sixty' }, 'sum'], [{ do: 'done', id: 'T9' }, 'id'], [{ do: 'med_set' }, 'name'], [{ do: 'med_set', name: 'x', times: ['8'] }, 'times'], [{ do: 'task', on: [32] }, 'on'], [{ do: 'task', each: 0 }, 'each'], [{ do: 'task', remind: 0.5 }, 'remind'], [{ do: 'cannot', kind: 'dance' }, 'kind'], [{ do: 'task', day: '2026-12-20', until: '2026-12-19' }, 'until'], [{ do: 'week_was', day: '2026-12-20' }, 'day'], [{ do: 'avoid' }, 'what']] as const) {
    const { got, bad } = of(act, { do: 'note', what: 'x' }); assert.deepEqual(bad.map((b) => b.field), [field], JSON.stringify(act)); assert.deepEqual(got.acts.map((a) => a.do), ['note'], 'and the other act stands');
  }
});
test('an answer of no form is none, and what it says of itself is believed only as it should be written', () => {
  for (const out of [null, undefined, 'x', {}, { acts: 'x' }, { acts: [null] }, { acts: ['x'] }]) assert.equal(heard(out, IDS), undefined, JSON.stringify(out));
  const x = heard({ acts: [], sure: false, hard: true, answers: true, ask: 'Which one?', options: ['a', 3, 'b', 'c', 'd', 'e'] }, IDS)!.got; assert.deepEqual(x, { acts: [], sure: false, hard: true, answers: true, ask: { text: 'Which one?', options: ['a', 'b', 'c', 'd'] } });
  assert.deepEqual(heard({ acts: [], hard: 'yes', answers: 1, ask: '' }, IDS)!.got, { acts: [], sure: true });
});
test('half an order for others is none, and the act itself stands', () => {
  assert.deepEqual(of({ do: 'task', what: 'milk', shared: { how: 'put', with: ' family ', things: ['Milk'], more: 1 } }).got.acts[0].shared, { how: 'put', with: 'family', things: ['Milk'] });
  for (const shared of ['put', { how: 'send' }, { how: 'put', things: 'Milk' }, { how: 'put', things: [1] }, { how: 'put', things: Array(31).fill('x') }]) assert.deepEqual(of({ do: 'task', what: 'milk', shared }).got.acts, [{ do: 'task', what: 'milk' }], JSON.stringify(shared));
});
test('whatever may be a medicine goes onto its card, whichever verb the model took, and only "no" keeps it off', () => {
  const as = (a: Done) => asMedicine(a).do; for (const medicine of ['yes', 'unsure'] as const) for (const d of ['task', 'event'] as const) assert.equal(as({ do: d, medicine, what: 'Telma' }), 'med_set'); assert.equal(as({ do: 'task', medicine: 'no', what: 'Telma' }), 'task'); assert.equal(as({ do: 'spend', medicine: 'yes', sum: '60' }), 'spend', 'what was paid for it is money');
  for (const [d, is] of [['task', 'med_set'], ['move', 'med_set'], ['correct', 'med_set'], ['drop', 'med_stop'], ['forget', 'med_stop'], ['done', 'med_taken'], ['log', 'med_doubt'], ['remember', 'med_doubt'], ['put_in', 'med_doubt']] as const) assert.equal(as({ do: d, id: 'M1' }), is, d); assert.equal(as({ do: 'drop', id: 'M1', day: '2026-12-20' }), 'med_skip', 'one day of it, and not all'); assert.equal(as({ do: 'done', id: 'T1' }), 'done');
  assert.deepEqual(asMedicine({ do: 'task', medicine: 'yes', what: 'Telma', who: 'P1', time: '08:00', day: '2026-12-20' }), { do: 'med_set', medicine: 'yes', name: 'Telma', whose: 'P1', times: ['08:00'], day: '2026-12-20', until: '2026-12-20' }, 'said for one day, it is for that day alone');
  assert.deepEqual(asMedicine({ do: 'move', id: 'M1', time: '09:00' }), { do: 'med_set', id: 'M1', times: ['09:00'], one: true }, 'one hour becomes another'); assert.equal(asMedicine({ do: 'correct', id: 'M1' }).medicine, 'unsure', 'nothing was named that could change');
});
test('the row of the card says the same facts: an end is the last day with a dose, and a day of the month its next one', () => {
  const row = (a: Done, sure = true) => cardRow(a, { sure }, '2026-12-17'); assert.equal(row({ do: 'med_taken', id: 'M1' }), undefined);
  assert.deepEqual(row({ do: 'med_stop', id: 'M1', day: '2027-01-04' }), { do: 'medicine', how: 'end', ref: 'M1', until: '2027-01-03' }, 'from the 4th without'); assert.deepEqual(row({ do: 'med_stop', id: 'M1', until: '2027-01-04' }), { do: 'medicine', how: 'end', ref: 'M1', until: '2027-01-04' });
  assert.deepEqual(row({ do: 'med_set', name: 'D3', every: 'month', on: [31] }), { do: 'medicine', how: 'set', name: 'D3', every: { n: 1, unit: 'month' }, from: '2026-12-31' }); assert.equal(row({ do: 'med_set', name: 'D3', every: 'month', on: [5] })?.from, '2027-01-05'); assert.equal(row({ do: 'med_set', name: 'D3', every: 'month', on: [5, 20] })?.unplaced, 'on 5, 20 of the month', 'what has no field is named');
  assert.deepEqual(row({ do: 'med_set', name: 'x' }, false)?.unsure, ['name']);
});
test('what has not the form of a medicine is left out of the card, and its field is asked for and never guessed', () => {
  const m = (o: object) => medicineAct({ do: 'medicine', how: 'set', name: 'Telma', ...o }); for (const x of [null, 'x', {}, { do: 'medicine' }, { do: 'medicine', how: 'eat' }, { do: 'task', how: 'set' }]) assert.equal(medicineAct(x), undefined);
  assert.deepEqual(m({ times: ['20:00', '08:00', '08:00'] }), { do: 'medicine', how: 'set', name: 'Telma', times: ['08:00', '20:00'] });
  for (const [o, field] of [[{ times: ['8 am'] }, 'times'], [{ times: '08:00' }, 'times'], [{ times: ['08:00', '25:00'] }, 'times'], [{ on: [7] }, 'days'], [{ every: { n: 0, unit: 'day' } }, 'days'], [{ from: '2026-02-30' }, 'from'], [{ until: 'friday' }, 'until'], [{ from: '2026-12-20', until: '2026-12-19' }, 'until'], [{ name: 'x'.repeat(81) }, 'name']] as const) assert.ok(m(o)?.unsure?.includes(field), JSON.stringify(o));
});
