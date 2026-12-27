// "Every 2 weeks" is how often, and "for 2 weeks" is how long. A weekly medicine that rings every day can kill (issue 73, number 1): it is said back on its card, nothing rings before "Right", and then it rings on those days and on no other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, dayNo } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { hands, type Told } from './hands.ts';
import { rings } from './medicines.ts';

const NOW = Date.parse('2026-12-23T10:40:00+05:30'), PILL = { do: 'med_set', name: 'BP tablet', times: ['09:00'] } as const;
async function life(now = NOW) {
  const h = hands(), e = createEngine({ clock: () => now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'ringing', ring: 'yes' });
  const days = (r = [...e.store.things('rhythm')][0]) => (r ? e.store.between('2026-12-23', '2027-12-31').filter((x) => x.thing === r.id).map((x) => x.when.start!) : []);
  return { e, days, say: async (...a: Told[]) => { h.hear(...a); return e.say('that, please'); }, right: async (t: { id: string; medicines?: { rows: { key: string }[] } }) => { assert.ok((await e.run({ do: 'medicines', turn: t.id, rows: t.medicines!.rows.map((r) => ({ key: r.key })) })).ok); }, [Symbol.dispose]: () => { e.stop(); } };
}
test('every so many weeks, days or months: on the card, nothing filed before "Right", and then on those days alone', async () => {
  for (const [more, gap, n] of [[{ every: 'week' }, 7], [{ every: 'week', each: 2 }, 14], [{ every: 'day', each: 14 }, 14], [{ every: 'day', each: 10 }, 10], [{ every: 'week', each: 2, on: [5] }, 14], [{ every: 'week', on: [1] }, 7], [{ every: 'month' }, 'month', 1], [{ every: 'month', each: 3 }, 'month', 3], [{ every: 'month', day: '2027-01-05' }, 'month', 1]] as [Partial<Told>, number | 'month', number?][]) {
    using l = await life(); const t = await l.say({ ...PILL, ...more }), why = JSON.stringify(more);  assert.equal(t.medicines?.rows.length, 1, why); assert.equal([...l.e.store.things('rhythm')].length, 0, why); assert.deepEqual(await rings(l.e), [], why); await l.right(t);
    const on = l.days(), [a, b, c] = on.map((x) => x.slice(0, 10)), day = (d: string) => +d.slice(8), months = (x: string, y: string) => (+y.slice(0, 4) - +x.slice(0, 4)) * 12 + +y.slice(5, 7) - +x.slice(5, 7); assert.ok(on.every((x) => x.endsWith('T09:00')), why); assert.equal([...l.e.store.things('rhythm')].length, 1, why);
    if (gap === 'month') assert.deepEqual([day(b), months(a, b), months(b, c)], [day(a), n, n], why); else assert.deepEqual([dayNo(b) - dayNo(a), dayNo(c) - dayNo(b)], [gap, gap], `${why}: ${a}, ${b}`); if (more.on) assert.equal(new Date(`${a}T00:00:00Z`).getUTCDay(), more.on[0], why);
  }
});
test('counted days of which one hour is over today begin together, on the day that the card shows', async () => {
  using l = await life(); const t = await l.say({ ...PILL, times: ['08:00', '20:00'], every: 'day', each: 14 }), from = t.medicines!.rows[0].now.from; assert.equal(from, '2026-12-24'); await l.right(t);
  assert.deepEqual([...l.e.store.things('rhythm')].map((r) => l.days(r).slice(0, 2)).sort(), [['2026-12-24T08:00', '2027-01-07T08:00'], ['2026-12-24T20:00', '2027-01-07T20:00']]);
});
test('how often in words that no field holds stands on the card word for word', async () => { using l = await life(); const t = await l.say({ ...PILL, every: 'week', what: 'twice a week' }); assert.match(JSON.stringify(t.medicines!.rows[0]), /twice a week/); assert.deepEqual(await rings(l.e), []); });
test('for so many days is how long: the last day is kept, and it does not ring behind it', async () => {
  for (const [until, times] of [['2026-12-24', ['21:00']], ['2026-12-23', ['21:00']], ['2027-03-31', ['21:00']], ['2026-12-30', ['08:00', '20:00']], [addDays('2026-12-24', 13), ['09:00']]] as [string, string[]][]) { using l = await life(); await l.right(await l.say({ do: 'med_set', name: 'Eye drops', times, every: 'day', until } as Told)); const all = l.e.store.between('2026-12-23', '2027-12-31').filter((x) => x.slot); assert.deepEqual([all.at(-1)!.when.day, new Set(all.map((x) => x.when.start!.slice(11))).size], [until, times.length], until); assert.ok(!all.some((x) => x.when.day > until)); }
});
test('one dose on one day rings on that day and on no other, also when it is said after midnight', async () => {
  for (const [now, day, time] of [[NOW, '2026-12-23', '21:00'], [NOW, '2026-12-25', '14:00'], [Date.parse('2026-12-24T00:10:00+05:30'), '2026-12-24', '21:00'], [Date.parse('2026-12-24T00:10:00+05:30'), '2026-12-24', '01:00']] as const) { using l = await life(now); await l.right(await l.say({ do: 'med_set', name: 'BP tablet', times: [time], day, until: day })); assert.deepEqual(l.days(), [`${day}T${time}`]); assert.deepEqual([...new Set((await rings(l.e)).map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(0, 16)))][0], `${day}T${time}`); }
});
