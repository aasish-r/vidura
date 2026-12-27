// Several things in one sentence, each with days, hours and an end of its own: "Take Metformin every day at 8 pm and Methotrexate every Sunday" (#110). A weekly tablet that rings every day can kill. Said on Tuesday 22 December at ten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin, type Life } from './acted.ts';

const D = '2026-12-22', DAYS = Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10)), med = (name: string, more: Act = {}): Act => ({ do: 'med_set', name, times: ['20:00'], ...more }), SUN: Act = { every: 'week', on: [0] }, call: Act = { do: 'task', what: 'Call Asha', time: '21:00', ...SUN };
/** On which days of the week it comes, of the next two weeks, and at which hours: "0 20:00". */
const of = (l: Life, name: string): string => { const ids = l.e.store.things('rhythm').filter((x) => x.name === name && x.state !== 'dropped').map((x) => x.id), all = DAYS.flatMap((d) => l.e.store.between(d, d).filter((h) => h.act === 'do' && h.state === 'planned' && ids.includes(h.thing!)).map((h) => [new Date(`${d}T00:00:00Z`).getUTCDay(), h.when.start?.slice(11, 16) ?? ''] as const)), on = [...new Set(all.map(([d]) => d))].sort(); return `${on.length === 7 ? 'daily' : on.join()} ${[...new Set(all.map(([, h]) => h))].sort().join('+')}`.trim(); };
const said = async (...acts: Act[]) => { const l = await begin(`${D}T10:00`); await l.say('x', acts); return l; };

test('of a daily and a weekly medicine each keeps its own days, whichever is said first and also with names that are alike', async () => {
  for (const [day, week] of [['Metformin', 'Methotrexate'], ['Vitamin B12', 'Vitamin D'], ['Telma', 'Telma H'], ['BP tablet', 'Bone tablet']]) for (const turned of [false, true]) { const acts = [med(day), med(week, SUN)], l = await said(...(turned ? acts.reverse() : acts)); assert.equal(of(l, day), 'daily 20:00'); assert.equal(of(l, week), '0 20:00'); assert.equal(l.meds().length, 2); }
});
test('a medicine for every day stays that beside anything with days of its own, and a weekly one stays weekly', async () => {
  for (const other of [call, { do: 'task', what: 'Pay the rent', every: 'month', on: [5] }, { do: 'event', what: 'Gym', time: '18:00', every: 'week', on: [1, 4] }, { do: 'event', what: 'Meet Kiran', day: '2026-12-25', time: '17:00' }] as Act[]) for (const [more, days] of [[{}, 'daily 20:00'], [SUN, '0 20:00'], [{ every: 'week', on: [1, 2, 3, 4, 5, 6] }, '1,2,3,4,5,6 20:00']] as [Act, string][]) for (const turned of [false, true]) { const acts = [med('Methotrexate', more), other], l = await said(...(turned ? acts.reverse() : acts)); assert.equal(of(l, 'Methotrexate'), days, JSON.stringify([more, other])); }
});
test('of two things that come again, each comes on all of its days, at its own hour', async () => {
  const l = await said({ do: 'event', what: 'Gym', time: '18:00', every: 'week', on: [1, 4] }, { do: 'task', what: 'Call Amma', time: '17:00', ...SUN }, { do: 'task', what: 'Pay the maid', every: 'week', on: [6] }, { do: 'task', what: 'Feed the cat', time: '09:00', every: 'day' }); assert.deepEqual(['Gym', 'Call Amma', 'Pay the maid', 'Feed the cat'].map((x) => of(l, x)), ['1,4 18:00', '0 17:00', '6', 'daily 09:00']);
});
test('the hour of one thing is no hour of the other: what has none is filed without one', async () => {
  const l = await said({ do: 'spend', what: 'Dinner', sum: '900', day: '2026-12-21', time: '20:00' }, { do: 'task', what: 'Call Asha', day: '2026-12-25' }); assert.deepEqual(l.haps().filter((h) => h.when.day === '2026-12-25').map((h) => h.when.start), [undefined]); const t = await l.asks('and Telma', [{ do: 'med_set', name: 'Telma' }, { ...call, what: 'Call Divya' }]); assert.deepEqual(t.medicines!.rows[0].lacks, ['times']);
});
test('two courses in one sentence: each ends on its own day, and beside a third that goes on', async () => {
  const l = await said(med('Azithral', { until: '2026-12-24' }), med('Pantop', { times: ['07:00'], until: '2026-12-26' }), med('Metformin')); assert.deepEqual(DAYS.slice(0, 5).map((d) => l.open(d).map((x) => x.slice(9)).join('+')), ['Pantop+Azithral+Metformin', 'Pantop+Azithral+Metformin', 'Pantop+Metformin', 'Pantop+Metformin', 'Metformin']);
});
test('three times a day beside a weekly one, and an end or a start that belongs to one of them', async () => {
  const l = await said(med('Metformin', { times: ['08:00', '14:00', '20:00'] }), med('Methotrexate', { ...SUN, day: '2026-12-28' }), med('Dolo', { times: ['08:00'], day: '2026-12-30' })); assert.equal(of(l, 'Metformin'), 'daily 08:00+14:00+20:00'); assert.deepEqual(DAYS.filter((d) => l.open(d).some((x) => /Metho/.test(x))), ['2027-01-03']); assert.equal(DAYS.find((d) => l.open(d).some((x) => /Dolo/.test(x))), '2026-12-30');
});
test('what comes again beside another thing keeps its end and its start', async () => {
  const l = await said({ do: 'task', what: 'Water the plants', time: '08:00', every: 'week', on: [1, 4], day: '2026-12-28', until: '2027-01-02' }, call); assert.deepEqual(DAYS.filter((d) => l.e.store.between(d, d).some((h) => h.act === 'do' && l.e.store.find(h.thing ?? '')?.name === 'Water the plants')), ['2026-12-28', '2026-12-31']); assert.equal(of(l, 'Call Asha'), '0 21:00');
});
test('one of two is asked about: the other is filed, and neither the card nor the question is lost', async () => {
  const l = await begin(`${D}T10:00`), t = await l.asks('Alendronate on Sundays, and pay Kiran', [med('Alendronate', SUN), { do: 'task', what: 'Buy milk' }], { sure: false, ask: 'Which Kiran?', options: ['Kiran Rao', 'Kiran Shah'] }); assert.ok(l.things('task').includes('Buy milk')); assert.ok(t.medicines || t.question, JSON.stringify(t)); assert.equal(of(l, 'Alendronate'), ''); if (t.medicines) { await l.right(t); assert.equal(of(l, 'Alendronate'), '0 20:00'); }
});
