// The form of what the one reader gives back (src/acting.ts). Code looks at the form and at nothing else, so what has no form is named and never bent. What is done with it: packages/engine/test/one-road.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { type Done, heard, plainly, worked } from '../src/acting.ts';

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
test('a medicine has no act of its own: what is about one is a task, a move, a drop or a done like any other, and is marked as a medicine', () => {
  const is = (a: Done) => { const p = plainly(a); return [p.do, p.medicine, p.kind, p.from].filter((x) => x !== undefined).join(' '); };
  for (const [a, want] of [
    [{ do: 'task', medicine: 'yes', what: 'Telma' }, 'task yes'], [{ do: 'event', medicine: 'unsure', what: 'Telma' }, 'task unsure'], [{ do: 'task', medicine: 'no', what: 'Milk' }, 'task no'], [{ do: 'spend', medicine: 'yes', sum: '60' }, 'spend yes'],
    [{ do: 'task', id: 'M1' }, 'move yes'], [{ do: 'correct', id: 'M1' }, 'move yes'], [{ do: 'move', id: 'M1' }, 'move yes'], [{ do: 'drop', id: 'M1' }, 'drop yes'], [{ do: 'forget', id: 'M1' }, 'forget yes'], [{ do: 'done', id: 'M1' }, 'done yes'], [{ do: 'done', id: 'T1' }, 'done'],
    ...(['log', 'remember', 'put_in', 'take_out'] as const).map((d) => [{ do: d, id: 'M1' }, 'done yes doubt'] as [Done, string]),
  ] as [Done, string][]) assert.equal(is(a), want, JSON.stringify(a));
});
test('the six acts that medicines had are read as the ordinary ones: "for that day" and "from that day on" stay apart', () => {
  const is = (a: Done) => { const { medicine, ...p } = plainly(a); assert.equal(medicine, 'yes'); return p; };
  assert.deepEqual(is({ do: 'med_set', name: 'Telma', times: ['08:00'], day: '2026-12-20' }), { do: 'task', name: 'Telma', times: ['08:00'], from: '2026-12-20' });
  assert.deepEqual(is({ do: 'med_set', id: 'M1', times: ['08:00'], day: '2026-12-20', until: '2026-12-20' }), { do: 'move', id: 'M1', times: ['08:00'], day: '2026-12-20', until: '2026-12-20' });
  assert.deepEqual(is({ do: 'med_stop', id: 'M1', day: '2027-01-04' }), { do: 'drop', id: 'M1', from: '2027-01-04' }, 'from the 4th without'); assert.deepEqual(is({ do: 'med_stop', id: 'M1', until: '2027-01-04' }), { do: 'drop', id: 'M1', from: '2027-01-05' }, 'until the 4th, and that day still');
  assert.deepEqual(is({ do: 'med_skip', id: 'M1', day: '2026-12-20', until: '2026-12-20' }), { do: 'drop', id: 'M1', day: '2026-12-20', until: '2026-12-20' });
  assert.deepEqual([is({ do: 'med_taken', id: 'M1' }), is({ do: 'med_missed', id: 'M1' }), is({ do: 'med_doubt', id: 'M1' })], [{ do: 'done', id: 'M1' }, { do: 'drop', kind: 'missed', id: 'M1' }, { do: 'done', kind: 'doubt', id: 'M1' }]);
});
