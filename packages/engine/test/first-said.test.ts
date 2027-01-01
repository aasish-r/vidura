// Several things said in one breath (#178): each stands on record by itself, on its own day, and one Undo takes all of them back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { hearing, type Said } from './read-as.ts';
import { kindName } from '@vidura/core';

/** Wednesday 6 January, so that yesterday belongs to the same week. */
async function life() {
  let now = Date.parse('2027-01-06T10:15:00+05:30'); const h = hearing(), e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const things = (role: string) => [...e.store.things()].filter((t) => kindName(t) === role && t.state !== 'dropped').map((t) => t.name); return { e, say: (...acts: Said[]) => { now += 60_000; return h.say(e, 'said', ...acts); }, things, counts: () => [...e.store.things()].filter((t) => t.line?.unit === 'count' && t.state !== 'dropped').map((t) => t.name), times: (name: string) => { const t = [...e.store.things()].find((x) => x.name === name)!; return e.store.touching(t.id).flatMap((x) => (x.state === 'done' ? x.effects.filter((f) => f.thing === t.id).map((f) => `${x.when.day.slice(5)} ${f.n}`) : [])).sort(); } };
}
test('two things to count in one sentence are two counts, what is mentioned goes to its own on its own day, and one Undo takes both back', async () => {
  const l = await life(), t = await l.say({ do: 'track', what: 'Nights I am up' }, { do: 'track', what: 'Blood' }); assert.deepEqual(l.counts(), ['Nights I am up', 'Blood']);
  await l.say({ do: 'log', of: 'Nights I am up', day: '2027-01-05' }); await l.say({ do: 'log', of: 'Blood', n: 2, unit: 'times' }, { do: 'log', of: 'Nights I am up' }); assert.deepEqual([l.times('Nights I am up'), l.times('Blood')], [['01-05 1', '01-06 1'], ['01-06 2']]);
  const m = await life(), u = await m.say({ do: 'track', what: 'Coffees' }, { do: 'track', what: 'Cigarettes' }); await m.e.run({ do: 'undo', change: u.change! }); assert.deepEqual(m.counts(), []); assert.ok(t.change); await l.say({ do: 'track', what: 'Blood' }); assert.deepEqual(l.counts(), ['Nights I am up', 'Blood'], 'said again it is no second count');
});
test('a day, an errand, a fact and money that nobody can place in one sentence: each stands where it belongs, no money is counted, and one Undo takes all of it back', async () => {
  const l = await life(), t = await l.say({ do: 'event', what: 'Dentist', day: '2027-01-08' }, { do: 'task', what: 'Text the landlord about the heat' }, { do: 'remember', what: 'Marco has my Saturday', who: 'Marco' }, { do: 'note', what: 'Kamau wedding: 60k, half paid' });
  const all = () => [l.e.store.between('2027-01-08', '2027-01-08').filter((h) => h.act === 'do').map((h) => h.text), l.things('task'), l.things('known'), l.things('note'), [...l.e.store.haps()].filter((h) => h.effects.some((f) => f.kind === 'moves')).length]; assert.deepEqual(all(), [['Dentist'], ['Text the landlord about the heat'], ['Marco has my Saturday'], ['Kamau wedding: 60k, half paid'], 0]);
  await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(all(), [[], [], [], [], 0]);
});
test('what repeats has two hours, or two days, and each rings: nothing said in one breath is lost behind the other', async () => {
  const l = await life(), t = await l.say({ do: 'task', what: 'Call Amma', day: '2027-01-06', time: '17:00' }, { do: 'task', what: 'Call Amma', day: '2027-01-07', time: '09:00' }, { do: 'task', what: 'Water the plants', every: 'day', time: '07:00' }, { do: 'task', what: 'Water the plants', every: 'day', time: '19:00' });
  const at = () => l.e.store.between('2027-01-06', '2027-01-07').filter((h) => h.act === 'do' && h.state === 'planned').map((h) => h.when.start!.slice(8)).sort(); assert.deepEqual(at(), ['06T17:00', '06T19:00', '07T07:00', '07T09:00', '07T19:00']); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(at(), []);
});
