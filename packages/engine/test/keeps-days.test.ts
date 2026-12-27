// A medicine that is not simply for every day keeps its days, its count and its end when it gets another hour (#95). A weekly tablet that becomes a daily one can kill. Said on Tuesday 22 December at ten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import { type Act, life as begin } from './acted.ts';

const D = '2026-12-22', of = 'Methotrexate', M: Act = { do: 'med_set', name: of, times: ['20:00'] }, SUNDAY: Act = { ...M, every: 'week', on: [0] };
const SOME: Act[] = [SUNDAY, { ...M, every: 'week', on: [1, 4] }, { ...M, every: 'week', on: [2], each: 2 }, { ...M, every: 'day', each: 2 }, { ...M, every: 'month', day: '2027-01-05' }, { ...M, until: '2026-12-27' }, { ...M, every: 'week', on: [2], until: '2027-01-05' }];
const life = async (set: Act = SUNDAY, at = `${D}T10:00`) => { const l = await begin(`${D}T09:00`); await l.say('set', [set]); l.to(at); /** The days with their hours, of the next ten weeks: "12-27 20:00". */ const all = (a = D, n = 70) => Array.from({ length: n }, (_, i) => addDays(a, i)).flatMap((d) => l.open(d).map((x) => `${d.slice(5)} ${x.slice(3, 8)}`)); return { ...l, days: all }; };
const at = (xs: string[], h: string) => xs.map((x) => `${x.slice(0, 5)} ${h}`);

test('a new hour never makes a medicine every day\'s: seven ways of being not simply every day, four ways of saying it', async () => {
  for (const set of SOME) for (const act of [{ do: 'med_set', of, times: ['21:00'] }, { do: 'med_set', name: of, times: ['21:00'] }, { do: 'move', of, time: '21:00' }, { do: 'correct', of, time: '21:00' }] as Act[]) {
    const l = await life(set), was = l.days(), t = await l.asks('at 9 pm', [act]), what = `${JSON.stringify(set)} / ${JSON.stringify(act)}`; assert.ok(was.length); assert.deepEqual(l.days(), was, `${what}: before the answer`); await l.right(t, { key: 'm1', times: ['21:00'] }); assert.deepEqual(l.days(), at(was, '21:00'), what); await l.undo(await l.turn(t.id)); assert.deepEqual(l.days(), was, `${what}: Undo`);
  }
});
test('"every day" that was said of a weekly one is done, but only after its days were looked at, also at the hour it has', async () => {
  for (const time of ['20:00', '21:00']) { const l = await life(), was = l.days(), t = await l.asks('every day', [{ do: 'med_set', of, times: [time], every: 'day' }]), row = t.medicines!.rows[0]; assert.deepEqual(row.unsure, ['days']); assert.deepEqual([row.before!.on, row.now.on], [[0], []], 'the card shows both'); assert.deepEqual(l.days(), was); await l.right(t); assert.equal(l.days().length, 70); assert.ok(l.days().every((x) => x.endsWith(time))); }
});
test('"also at 9 am", and two hours in one sentence, keep the days as well', async () => {
  for (const set of [SOME[1], SOME[2], SOME[3]]) { const l = await life(set), was = l.days(); await l.say('also at 9 am', [{ do: 'med_set', of, times: ['09:00', '20:00'] }]); assert.deepEqual(l.days().filter((x) => x.endsWith('20:00')), was); assert.deepEqual(l.days('2026-12-23').filter((x) => x.endsWith('09:00')), at(was.filter((x) => !x.startsWith('12-22')), '09:00').concat(l.days('2027-03-02', 1).filter((x) => x.endsWith('09:00'))), JSON.stringify(set)); }
  const l = await life(); await l.say('at 9 and 9', [{ do: 'med_set', of, times: ['09:00', '21:00'] }]); assert.deepEqual([...new Set(l.days().map((x) => x.slice(0, 5)))], (await life()).days().map((x) => x.slice(0, 5)));
});
test('every second day, every second week and every month are counted from their own day, and not from the day on which another hour is said', async () => {
  for (const set of [SOME[2], SOME[3], SOME[4], { ...M, every: 'month', day: '2026-12-22' } as Act]) for (const now of ['2026-12-22T21:00', '2026-12-23T10:00', '2026-12-24T10:00', '2026-12-30T10:00', '2027-01-04T10:00']) for (const [times, ...hours] of [[['20:00'], '20:00'], [['21:30'], '21:30'], [['09:00', '20:00'], '09:00', '20:00'], [['01:00'], '01:00']] as [string[], ...string[]][]) {
    const l = await life(set, now), first = addDays(now.slice(0, 10), 1), was = l.days(first).map((x) => x.slice(0, 5)), due = l.days(now.slice(0, 10)).filter((x) => `${x < '12-01' ? 2027 : 2026}-${x.replace(' ', 'T')}` > now), t = await l.say('x', [{ do: 'med_set', of, times }]), is = l.days(first); if (times[0] === '01:00' && set.every === 'day') { assert.deepEqual(is.filter((x) => !(now.endsWith('T21:00') && x.startsWith('12-23'))).slice(0, 9).map((x) => x.slice(0, 5)), due.slice(0, 9).map((x) => addDays(`${x < '12-01' ? 2027 : 2026}-${x.slice(0, 5)}`, 1).slice(5)), `the same nights, ${now}: ${t.line}`); continue; }   // by the calendar the day after; the one that rang at eight and is not taken goes there tonight
    for (const h of hours) assert.deepEqual(is.filter((x) => x.endsWith(h)).map((x) => x.slice(0, 5)), was, `${JSON.stringify(set)}, ${now}, ${times}: ${t.line}`);
  }
});
test('the hour it has: nothing is written, and nothing that is not due rings', async () => {
  const l = await life(), was = l.days(), t = await l.say('at 8 pm', [{ do: 'med_set', name: of, times: ['20:00'] }, { do: 'task', what: 'Buy milk' }]); assert.deepEqual(l.days(), was); assert.equal(l.meds().length, 1); assert.ok(l.things('task').includes('Buy milk'), t.line);
});
test('today\'s dose stays where the new hour is over, a move keeps the days that are said, and an Undo gives the hour back', async () => {
  const set: Act = { ...M, every: 'week', on: [2] }, l = await life(set), t = await l.say('at 9 am', [{ do: 'med_set', of, times: ['09:00'] }]); assert.deepEqual(l.days().slice(0, 2), ['12-22 20:00', '12-29 09:00']); assert.match(t.line!, /today at 20:00/); await l.undo(t); assert.deepEqual(l.days().slice(0, 2), ['12-22 20:00', '12-29 20:00']);
});
test('beside another medicine in one sentence it keeps its days too, and the other one is seen to', async () => {
  const l = await life(); await l.say('Crocin at 9', [{ do: 'med_set', name: 'Crocin', times: ['08:00'] }]); await l.say('both', [{ do: 'med_set', of, times: ['21:00'] }, { do: 'med_set', of: 'Crocin', times: ['09:00'] }]); assert.deepEqual(l.meds(), ['Crocin 09:00', 'Methotrexate 21:00 on 0']);
});
test('one at night takes nobody a weekly dose, and nothing is moved to where it never rings', async () => {
  const set: Act = { ...M, every: 'week', on: [2] }, one: Act = { do: 'med_set', of, times: ['01:00'] }, l = await life(set); await l.say('at 1 am', [one]); const next = l.days(); assert.ok(next[0] === '12-22 20:00' || next[0] === '12-23 01:00', `this week's is not lost: ${next}`); assert.ok(next.length >= 10, 'nor is any other');
  // It rang at eight and is not taken: tonight's goes to one o'clock, or it stays open where it rang. It is not lost.
  for (const [first, now] of [[set, '2026-12-22T22:00'], [set, '2026-12-23T00:30'], [{ ...M, until: '2026-12-24' }, '2026-12-24T20:30']] as [Act, string][]) { const x = await life(first, now); await x.say('at 1 am', [one]); assert.ok(x.days(addDays(now.slice(0, 10), -1), 3).some((y) => y.endsWith('01:00') || y === `${now.slice(5, 10)} 20:00` || y === '12-22 20:00'), `${JSON.stringify(first)}, ${now}: ${x.days()}`); }
  // A course with none left: it is said, and it is not moved in silence.
  const none = await life({ ...set, until: '2026-12-29' }, '2026-12-30T10:00'), had = none.meds(); await none.say('at 9 pm', [{ do: 'med_set', name: of, times: ['21:00'] }]); assert.deepEqual(had, []); assert.ok(none.days('2026-12-30').length === 0 || none.days('2026-12-30')[0] === '12-30 21:00', 'nothing half');
});
test('with its strength it is still one medicine: no second one rings every day beside the weekly one (#95, a)', async () => {
  const l = await life(), was = l.days(); await l.say('10 mg at 9 pm', [{ do: 'med_set', of, name: of, dose: '10 mg', times: ['21:00'] }]); assert.deepEqual(l.days(), at(was, '21:00')); assert.equal(l.meds().length, 1);
});
test('beside the rent of every month a tablet is for every day, and not the month\'s', async () => {
  const l = await begin(`${D}T10:00`); await l.say('Metformin at 8 pm and the rent every month', [{ do: 'med_set', name: 'Metformin', times: ['20:00'] }, { do: 'task', what: 'Pay the rent', every: 'month' }]); assert.deepEqual(l.open('2026-12-23', '2026-12-24'), ['23 20:00 Metformin', '24 20:00 Metformin']);
});
test('a new one that is not for every day begins today while its hour is still to come, and tomorrow when it is over', async () => {
  for (const [time, first] of [['20:00', '12-22'], ['08:00', '12-23']]) { const l = await life({ ...M, times: [time], every: 'day', each: 2 }); assert.deepEqual(l.days().slice(0, 2), [`${first} ${time}`, `12-${+first.slice(3) + 2} ${time}`]); }
});
test('from a later day on, across the night: no night has two and none has none', async () => {
  const l = await life(M); await l.say('at 1 am from the 28th', [{ do: 'med_set', of, times: ['01:00'], day: '2026-12-28' }]); assert.deepEqual(l.days('2026-12-26', 5), ['12-26 20:00', '12-28 01:00', '12-29 01:00', '12-30 01:00']); await l.say('back to 8 pm from the 30th', [{ do: 'med_set', of, times: ['20:00'], day: '2026-12-30' }]); assert.deepEqual(l.days('2026-12-28', 4), ['12-28 01:00', '12-29 01:00', '12-30 01:00', '12-30 20:00', '12-31 20:00']);
});
test('a weekly dose that rang, was not taken and is put to an hour of the night: the line names the night on which it rings', async () => {
  const l = await life({ do: 'med_set', name: 'Methotrexate', times: ['09:30'], every: 'week', on: [new Date(`${D}T00:00:00Z`).getUTCDay()], day: D }); assert.match((await l.say('at 1 am', [{ do: 'med_set', of: 'Methotrexate', times: ['01:00'] }])).line!, /rings next on .* at 01:00/);
});
