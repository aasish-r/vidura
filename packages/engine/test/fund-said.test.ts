// How much is in a fund (#184): what is said to be there stands there, what is put in moves it, and what was spent beside it never does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';

/** Tuesday 22 December, with a goal: 60,000 for a trip by March. */
const goal = (what: string, sum: string): Told => ({ do: 'goal', what, sum, until: '2027-03-31' });
async function life(told = [goal('Trip', '60000')]) {
  let t = Date.parse('2026-12-22T08:43:00+05:30'); const h = hands(), e = createEngine({ clock: () => (t += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay });
  const say = async (words: string, ...acts: Told[]) => { h.hear(...acts); return e.say(words); }; for (const g of told) assert.equal((await say(`Save ${g.sum} for a ${g.what} by March`, g)).state, 'done', g.what);
  return { e, say, trip: async () => (await e.once('track', { page: 'goals' })).groups.flatMap((g) => g.cards).find((k) => k.name === 'Trip')!, moved: () => { const s = e.ctx().s, f = [...s.things('line')].find((x) => x.name === 'Trip')!; return [...s.haps()].filter((h) => h.effects.some((x) => x.thing === f.id)).length; }, spent: async () => (await e.once('track', { page: 'money' })).groups.flatMap((g) => g.cards).find((k) => k.name === 'Spending')!, [Symbol.dispose]: () => e.stop() };
}
test('from an empty app to a line that moves: the goal, what is there, and what is put there, and nothing of it is spent', async () => {
  using l = await life(); assert.equal((await l.trip()).value, 'Not said yet'); const t = await l.say('The trip fund has 10,000', { do: 'log', of: 'Trip', sum: '10000' }); assert.equal(t.state, 'done'); let k = await l.trip(); assert.equal(k.value, '₹10,000'); assert.equal(k.drawing!.lived.flat().length, 1, 'a dot on Now'); assert.ok(k.drawing!.path, 'and its way to the day'); assert.equal((await l.spent()).value, 'nothing yet');
  await l.say('Put 5,000 into the trip fund', { do: 'put_in', of: 'Trip', sum: '5000' }); k = await l.trip(); assert.equal(k.value, '₹15,000'); assert.equal((await l.spent()).value, 'nothing yet'); await l.e.run({ do: 'undo', change: t.change! }); assert.notEqual((await l.trip()).value, '₹15,000');
});
test('what was spent on the trip, what is only weighed, and what names no fund never goes into it', async () => {
  for (const [s, a] of [['Paid 400 for the trip', { do: 'spend', what: 'Trip', sum: '400' }], ['Should I put 5000 into the trip fund?', { do: 'choice', what: 'Put money into the trip fund', sum: '5000', of: 'Trip', kind: 'go' }], ['I will put 5000 into the trip fund', { do: 'task', what: 'Put 5,000 into the trip fund', sum: '5000' }], ['I have 10000 for the wedding', { do: 'note', what: '10,000 for the wedding', sum: '10000' }], ['Put 5000 into the car fund', { do: 'put_in', what: 'Car', sum: '5000' }], ['I have 2 days for the trip', { do: 'words', what: '2 days for the trip' }]] as [string, Told][]) { using l = await life(); await l.say(s, a); assert.deepEqual([(await l.trip()).value, l.moved()], ['Not said yet', 0], s); }
  // And each fund has its own.
  using m = await life([goal('Trip', '60000'), goal('Coat', '9000')]); await m.say('I have 500 for the coat', { do: 'log', of: 'Coat', sum: '500' }); assert.equal(m.moved(), 0);
});
