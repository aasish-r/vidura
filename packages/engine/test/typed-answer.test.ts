// Vidura asks, and then somebody types something, an answer or a new sentence (#131). The danger on both sides: an open question must not swallow a new sentence, and an answer must not be filed twice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';

async function life() {
  let now = Date.parse('2026-12-23T15:26:00+05:30'); const ai = mind(), e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: ai.relay });
  const moved = (name: string) => [...e.store.haps()].flatMap((h) => h.effects.filter((x) => x.kind === 'moves' && e.store.find(e.store.find(x.thing)?.about)?.name === name).map((x) => x.n! / 100)), spent = () => [...e.store.haps()].flatMap((h) => h.effects.filter((x) => x.kind === 'moves' && x.n! < 0).map((x) => x.n! / 100));
  return { e, ai, moved, spent, open: async (id: string) => (await e.once('turn', { id })).state === 'asking' };
}
const DINNER: Says[] = [{ do: 'spend', what: 'Dinner', sum: '900' }, { do: 'lend', what: 'Dinner', sum: '300', who: 'Kiran' }];

test('a new sentence is no answer: the question stays open, nothing is filed for it, and its buttons still do what stands on them, once', async () => {
  for (const [key, act] of [['part', { do: 'task', what: 'Call Asha', day: '2026-12-25' }], ['apart', { do: 'spend', what: 'Tea', sum: '40' }], ['part', { do: 'words', what: 'Friday was hard' }]] as [string, Says][]) {
    const l = await life(), q = await l.ai.say(l.e, 'dinner 900, Kiran 300', DINNER); assert.equal(q.state, 'asking'); await l.ai.say(l.e, 'something else', [act]); assert.deepEqual([l.moved('Kiran'), await l.open(q.id)], [[], true], key);
    assert.ok((await l.e.run({ do: 'choose', turn: q.id, key })).ok); assert.deepEqual([l.moved('Kiran'), await l.open(q.id)], [[300], false]); assert.equal((await l.e.run({ do: 'choose', turn: q.id, key })).ok, false, 'a second tap'); assert.deepEqual(l.moved('Kiran'), [300]);
  }
});
test('"undo", said while a question stands open, takes nothing older away unasked, and the question can still be answered', async () => {
  const l = await life(); await l.ai.say(l.e, 'lunch 400', [{ do: 'spend', what: 'Lunch', sum: '400' }]); const q = await l.ai.say(l.e, 'plumber 640?', [], { sure: false, ask: 'Did you pay the plumber?', options: ['Yes', 'No'] }), u = await l.ai.say(l.e, 'take that back', [{ do: 'undo' }]); assert.equal(u.state, 'asking'); assert.match(u.question!.text, /Lunch/); assert.deepEqual(l.spent(), [-400]);
  l.ai.next([{ do: 'spend', what: 'Plumber', sum: '640' }]); assert.ok((await l.e.run({ do: 'choose', turn: q.id, key: 's1' })).ok); assert.deepEqual(l.spent().sort(), [-400, -640].sort()); assert.equal(await l.open(q.id), false);
});
test('a question that was answered in words is over: a tap on it afterwards files nothing a second time', { todo: 'nothing tells the program that a sentence was the answer to the question before it, so the question stays open and the same money is filed twice' }, async () => {
  const l = await life(), q = await l.ai.say(l.e, 'plumber 640?', [], { sure: false, ask: 'Did you pay the plumber, or did the plumber pay you?', options: ['I paid', 'The plumber paid'] }), pay: Says[] = [{ do: 'spend', what: 'Plumber', sum: '640' }]; await l.ai.say(l.e, 'I paid', pay); assert.deepEqual(l.spent(), [-640]);
  await l.e.run({ do: 'choose', turn: q.id, key: 's1' }); assert.deepEqual(l.spent(), [-640]); assert.equal(await l.open(q.id), false);
});
