// Several things put on record at once, and one of them is a medicine: the answer names every one with its hour and its day. "Two things, both kept." told nobody that a tablet they had just left off rings from now on (#159).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { hearing, type Said } from './read-as.ts';

const pill = (name: string, time: `${number}:${number}`): Said => ({ do: 'med_set', name, times: [time], every: 'day' }), task = (what: string, more: Partial<Said> = {}): Said => ({ do: 'task', what, ...more });
async function answer(said: string, acts: Said[]) {
  let now = Date.parse('2026-12-23T15:26:00+05:30'); const h = hearing(), e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay });
  await e.run({ do: 'connect', source: 'model', on: true }); await h.say(e, 'Dentist on Saturday at 4', { do: 'event', what: 'Dentist', day: '2026-12-26', time: '16:00' });
  const { id } = await h.say(e, said, ...acts), t = await e.once('turn', { id }); return { t, e, line: t.line ?? '', on: () => e.store.things('rhythm').filter((x) => !e.store.isOff(x.id) && x.state !== 'dropped' && x.rule?.at).map((x) => x.name).sort() };
}
test('several medicines of one sentence are all on the card, by name and hour, and after "Right" each of them rings and nothing else', async () => {
  const all = ['Metformin', 'Ecosprin', 'Zorvex', 'Thyronorm', 'Xyzol'], a = await answer('Every day at 8 pm Metformin, Ecosprin, Zorvex, Thyronorm and Xyzol', all.map((x) => pill(x, '20:00'))); assert.deepEqual(a.t.medicines!.rows.map((r) => [r.now.name, r.now.times]), all.map((x) => [x, ['20:00']])); assert.deepEqual(a.on(), []);
  assert.ok((await a.e.run({ do: 'medicines', turn: a.t.id, rows: a.t.medicines!.rows.map((r) => ({ key: r.key })) })).ok); assert.deepEqual(a.on(), [...all].sort());
});
test('beside a medicine everything else is filed and named at once, before the card is answered', async () => {
  const a = await answer('Take Metformin at 8 pm every day and call Asha tomorrow at 5 pm', [pill('Metformin', '20:00'), task('Call Asha', { day: '2026-12-24', time: '17:00' })]); assert.equal(a.t.medicines?.rows.length, 1); assert.match(a.line, /Call Asha/); assert.match(a.line, /17:00/); assert.ok([...a.e.store.things()].some((x) => x.name === 'Call Asha')); assert.deepEqual(a.on(), []);
});
test('where nothing is a medicine the short line stays', async () => {
  assert.ok((await answer('Buy milk and call Asha tomorrow', [task('Buy milk'), task('Call Asha', { day: '2026-12-24' })])).line.startsWith('Two things, both kept.'));
});
