// "Every Monday except on the 28th": the days that are left out of what comes again (#73). Said on Thursday 17 December at ten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Day } from '@vidura/core';
import { type Act, life as begin, type Life } from './acted.ts';

const YOGA: Act = { do: 'event', what: 'Yoga', time: '19:00', every: 'week', on: [1] }, DAILY: Act = { do: 'event', what: 'Yoga', time: '19:00', every: 'day' }, not = (day: Day, until?: Day, what = 'Yoga'): Act => ({ do: 'drop', what, day, ...(until ? { until } : {}) }), MONDAYS = ['12-21', '12-28', '01-04', '01-11', '01-18'];
const days = (l: Life, to: Day = '2027-01-18', name = 'Yoga'): string[] => { const id = l.e.store.things('rhythm').filter((x) => x.name === name && x.state !== 'dropped').map((x) => x.id); return l.e.store.between('2026-12-17', to).filter((h) => h.act === 'do' && h.state === 'planned' && id.includes(h.thing!)).map((h) => h.when.day.slice(5)); };
const life = () => begin('2026-12-17T10:00');

test('a day that is left out is left out and said, does not ring, and one Undo takes all of it back', async () => {
  const l = await life(), t = await l.say('Remind me to put the bins out every Monday at 8 except 28 December', [{ do: 'task', what: 'Bins', time: '20:00', every: 'week', on: [1] }, not('2026-12-28', undefined, 'Bins')]); assert.deepEqual(days(l, '2027-01-18', 'Bins'), MONDAYS.filter((d) => d !== '12-28')); assert.match(t.line!, /[Ee]xcept Mon 28/); const rings = (await l.rung((x) => /bins/i.test(x.title))).map((x) => x.slice(0, 5)); assert.ok(rings.includes('12-21') && rings.includes('01-04') && !rings.includes('12-28'), rings.join()); await l.undo(t); assert.deepEqual(days(l, '2027-01-18', 'Bins'), []);
});
test('several days, a week and a stretch over the new year: each is left out, and no other', async () => {
  for (const [acts, gone] of [[[YOGA, not('2027-01-04')], ['01-04']], [[YOGA, not('2026-12-28'), not('2027-01-04')], ['12-28', '01-04']], [[YOGA, not('2026-12-21', '2026-12-27')], ['12-21']], [[YOGA, not('2027-01-01', '2027-01-31')], ['01-04', '01-11', '01-18']]] as [Act[], string[]][]) { const l = await life(); await l.say('x', acts); assert.deepEqual(days(l), MONDAYS.filter((d) => !gone.includes(d)), gone.join()); }
  const l = await life(); await l.say('x', [DAILY, not('2026-12-28', '2027-01-04')]); assert.deepEqual(days(l, '2027-01-06').slice(-4), ['12-26', '12-27', '01-05', '01-06']);
});
test('of what is on record already a day is left out with its own sign, and an Undo brings it back', async () => {
  const l = await life(); await l.say('Yoga', [YOGA]); const t = await l.say('not on the 28th', [{ do: 'drop', of: 'Yoga', day: '2026-12-28' }]); assert.deepEqual(days(l), MONDAYS.filter((d) => d !== '12-28')); await l.undo(t); assert.deepEqual(days(l), MONDAYS);
});
test('every day but Sunday is a rule, and "every Monday" alone leaves nothing out', async () => {
  const l = await life(); await l.say('x', [{ do: 'task', what: 'Water the plants', every: 'week', on: [1, 2, 3, 4, 5, 6] }]); assert.deepEqual(l.e.store.things('rhythm')[0].rule!.on, [1, 2, 3, 4, 5, 6]); assert.equal(l.haps().filter((h) => h.state === 'skipped').length, 0); const b = await life(); await b.say('x', [YOGA]); assert.deepEqual(days(b), MONDAYS);
});
test('the start and the day of the month stay as they were said', async () => {
  const l = await life(); await l.say('x', [{ do: 'task', what: 'Yoga', every: 'month', on: [5], time: '09:00' }, not('2027-01-05')]); assert.deepEqual(days(l, '2027-03-31'), ['02-05', '03-05']); const s = await life(); await s.say('x', [{ ...YOGA, day: '2027-01-04' }, not('2027-01-04')]); assert.deepEqual(days(s, '2027-01-25'), ['01-11', '01-18', '01-25']);
});
test('the year that is said counts, and only a day on which it comes is left out', async () => {
  const l = await life(); await l.say('x', [{ ...YOGA, on: [2] }, not('2027-12-28')]); const on = (d: Day) => l.e.store.between(d, d).some((h) => h.act === 'do' && h.state === 'planned'); assert.deepEqual([on('2026-12-29'), on('2027-12-21'), on('2027-12-28'), on('2028-01-04')], [true, true, false, true]);
  const none = await life(); await none.say('x', [YOGA, not('2026-12-29')]); assert.deepEqual(days(none), MONDAYS); assert.equal(none.haps().filter((h) => h.state === 'skipped').length, 0, 'and no entry stands for a day that was none of its days');
});
test('an exception belongs to the thing it was said of', async () => {
  const P: Act = { do: 'task', what: 'Water the plants', time: '08:00', every: 'day' }; for (const acts of [[P, YOGA, not('2026-12-28')], [YOGA, not('2026-12-28'), P]]) { const l = await life(); await l.say('x', acts); assert.deepEqual(days(l), MONDAYS.filter((d) => d !== '12-28')); assert.ok(days(l, '2026-12-31', 'Water the plants').includes('12-28')); }
});
