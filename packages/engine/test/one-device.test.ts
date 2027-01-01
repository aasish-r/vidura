// The card of a medicine on one device, where life went on meanwhile (#141): what was over, stopped or changed since it was drawn never comes about unasked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Clock, Day } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { mind, type Says } from './hears.ts';

const set = (name: string, at: Clock, m: Says = {}): Says => ({ do: 'task', medicine: 'yes', name, times: [at], ...m }), SUNDAYS: Says = { every: 'week', on: [0] };
async function life() {
  let now = Date.parse('2026-12-22T10:00:00+05:30'); const ai = mind(), e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: ai.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = (...acts: Says[]) => ai.say(e, 'about my tablets', acts);
  return { e, say, async has(...acts: Says[]) { const t = await say(...acts); assert.ok(t.change, t.line); return t; }, to: (at: string) => { now = Date.parse(`${at}:00+05:30`); }, rings: (from: Day, to: Day) => e.store.between(from, to).filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.start) };
}
test('a medicine that was taken and is on no record is written down, and nobody is called about it later', async () => {
  const l = await life(), t = await l.say({ do: 'done', medicine: 'yes', name: 'Metformin' }); assert.equal(t.state, 'done', t.line); assert.equal(l.e.store.things('rhythm').length, 0); assert.deepEqual(l.rings('2026-12-22', '2027-01-22'), []); assert.ok((await l.e.run({ do: 'undo', change: t.change! })).ok); assert.deepEqual([...l.e.store.haps()].filter((h) => h.act === 'do'), []);
});
test('"10 pm today", then "No, today 11 pm": it is at 23:00 today, and every other day as before', async () => {
  const l = await life(), D = '2026-12-22'; await l.has(set('Metformin', '20:00', { every: 'day' })); await l.has({ do: 'move', medicine: 'yes', of: 'Metformin', times: ['22:00'], day: D, until: D }); assert.deepEqual(l.rings(D, '2026-12-23'), [`${D}T22:00`, '2026-12-23T20:00']);
  await l.has({ do: 'correct', of: 'Metformin', time: '23:00', day: D }); assert.deepEqual(l.rings(D, '2026-12-23'), [`${D}T23:00`, '2026-12-23T20:00']);
});
test('a weekly tablet that is over or was stopped, and now said with an hour alone: it comes back on the days that it had, and the answer says them', async () => {
  for (const stop of [true, false]) for (const [days, more] of [[SUNDAYS, 4], [{ every: 'day', each: 2 } as Says, 12]] as const) for (const name of ['Methotrexate', 'Methotrexate 10 mg']) {
    const l = await life(), what = `${stop ? 'stopped' : 'over'}, ${JSON.stringify(days)}, ${name}`; await l.has(set('Methotrexate', '20:00', { ...days, ...(stop ? {} : { until: '2026-12-27' }) })); if (stop) { l.to('2026-12-23T10:00'); await l.has({ do: 'drop', medicine: 'yes', of: 'Methotrexate' }); } l.to('2026-12-29T10:00');
    const t = await l.say(set(name, '21:00')); assert.match(t.line!, days === SUNDAYS ? /Sun, weekly at 21:00/ : /every other day at 21:00/, what);
    const got = l.rings('2026-12-29', '2027-01-20'); assert.ok(Math.abs(got.length - more) <= 1 && got.every((x) => x!.endsWith('21:00')), `${what}: ${got}`); l.e.stop();
  }
  const l = await life(); await l.has(set('Metformin', '20:00', { every: 'day', until: '2026-12-27' })); l.to('2026-12-29T10:00'); await l.say(set('Metformin', '21:00')); assert.equal(l.rings('2026-12-29', '2027-01-07').length, 10, 'one that was every day is every day');
});
test('"every day", said of a weekly tablet, is asked first, for it is seven times as much, and rings every day after the yes', async () => {
  const l = await life(); await l.has(set('Metformin', '20:00', SUNDAYS)); const t = await l.say({ do: 'move', medicine: 'yes', of: 'Metformin', every: 'day' }); assert.equal(t.question?.text, 'Metformin is taken Sun. Every day from now on?'); assert.equal(l.rings('2026-12-23', '2026-12-29').length, 1); assert.ok((await l.e.run({ do: 'choose', turn: t.id, key: 'daily' })).ok); assert.equal(l.rings('2026-12-23', '2026-12-29').length, 7);
});
test('a medicine that is begun anew after it was over rings from now on, and its old last day is gone', async () => {
  const l = await life(); await l.has(set('Metformin', '20:00', { ...SUNDAYS, until: '2026-12-27' })); l.to('2026-12-29T10:00'); await l.has(set('Metformin', '20:00', { every: 'day' })); assert.equal(l.rings('2026-12-29', '2027-01-07').length, 10);
  const three = await life(); await three.has(set('Metformin', '20:00', { ...SUNDAYS, until: '2026-12-27' })); three.to('2026-12-29T10:00'); await three.has(set('Metformin', '21:00', { every: 'day', until: '2026-12-31' })); assert.deepEqual(three.rings('2026-12-29', '2027-01-10'), ['2026-12-29T21:00', '2026-12-30T21:00', '2026-12-31T21:00']);
});
test('after a correction that could not be, or that changed nothing, every sentence that follows is heard and kept', async () => {
  for (const [what, act] of [['a day that is over', { do: 'correct', of: 'Metformin', time: '09:00', day: '2026-12-21' }], ['the hour it has', { do: 'correct', of: 'Metformin', time: '20:00' }], ['said once more', set('Metformin', '20:00', { every: 'day' })]] as [string, Says][]) { const l = await life(); await l.has(set('Metformin', '20:00', { every: 'day' })); await l.say(act); const t = await l.say({ do: 'task', what: 'buy milk' }); assert.equal(t.state, 'done', `${what}: ${t.line}`); assert.deepEqual(l.e.store.things('task').map((x) => x.name), ['Buy milk'], what); }
});
