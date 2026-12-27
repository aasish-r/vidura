// How much is in a fund, said without a model (#184). Before, "The trip fund has 10,000" was asked whether it had been spent, and a goal that somebody had just made could never move.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

/** Tuesday 22 December, with a goal: 60,000 for a trip by March. */
async function life(model = false, told = ['Save 60000 for a trip by March']) {
  let t = Date.parse('2026-12-22T08:43:00+05:30'), asked = 0; const e = createEngine({ clock: () => (t += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async () => { asked++; return { ok: false, why: 'late' }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: false }); for (const s of told) assert.equal((await e.say(s)).state, 'done', s); if (model) await e.run({ do: 'connect', source: 'model', on: true });
  return { e, asked: () => asked, trip: async () => (await e.once('track', { page: 'goals' })).groups.flatMap((g) => g.cards).find((k) => k.name === 'Trip')!, moved: () => { const s = e.ctx().s, f = [...s.things('line')].find((x) => x.name === 'Trip')!; return [...s.haps()].filter((h) => h.effects.some((x) => x.thing === f.id)).length; }, spent: async () => (await e.once('track', { page: 'money' })).groups.flatMap((g) => g.cards).find((k) => k.name === 'Spending')!, [Symbol.dispose]: () => e.stop() };
}
test('from an empty app to a line that moves: the goal, what is there, and what is put there, and nobody else is asked', async () => {
  for (const model of [false, true]) {
    using l = await life(model); assert.equal((await l.trip()).value, 'Not said yet'); const t = await l.e.say('The trip fund has 10,000'); assert.equal(t.state, 'done'); let k = await l.trip(); assert.equal(k.value, '₹10,000'); assert.equal(k.drawing!.lived.flat().length, 1, 'a dot on Now'); assert.ok(k.drawing!.path, 'and its way to the day'); assert.equal((await l.spent()).value, 'nothing yet');
    await l.e.say('Put 5,000 into the trip fund'); k = await l.trip(); assert.equal(k.value, '₹15,000'); assert.equal(l.asked(), 0, `model ${model}`); await l.e.run({ do: 'undo', change: t.change! }); assert.notEqual((await l.trip()).value, '₹15,000');
  }
});
test('it is heard in the words people have for it', async () => {
  for (const s of ['There is 10,000 in the trip fund', 'I have 10000 for the trip', 'Trip fund has 10k in it now', '10,000 is put aside for the trip', 'My trip fund is at 10000']) { using l = await life(); assert.equal((await l.e.say(s)).state, 'done', s); assert.equal((await l.trip()).value, '₹10,000', s); assert.equal((await l.spent()).value, 'nothing yet', s); }
});
test('what was spent on the trip, what is only meant, and what names no fund never goes into it', async () => {
  for (const s of ['Paid 400 for the trip', 'Spent 400 on the trip', '400 for the trip', 'Trip 400', 'Should I put 5000 into the trip fund?', 'I will put 5000 into the trip fund', 'I want to put 5000 into the trip fund', 'I have 10000 for the wedding', 'Put 5000 into the car fund', 'I have 2 days for the trip']) { using l = await life(); await l.e.say(s); assert.deepEqual([(await l.trip()).value, l.moved()], ['Not said yet', 0], s); }
  // And each fund has its own.
  using m = await life(false, ['Save 60000 for a trip by March', 'Save 9000 for a coat by March']); await m.e.say('I have 500 for the coat'); assert.equal(m.moved(), 0);
});
