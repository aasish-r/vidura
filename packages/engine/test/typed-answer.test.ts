// Vidura asks, and then somebody types something, an answer or a new sentence (#131). The danger on both sides: an open question must not swallow a new sentence, and an answer must not be filed twice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';

async function life() {
  let now = Date.parse('2026-12-23T15:26:00+05:30'); const wait = (m: number) => { now += m * 60_000; }, ai = mind(), e = createEngine({ clock: () => (now += 5), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: ai.relay });
  const moved = (name: string) => [...e.store.haps()].flatMap((h) => h.effects.filter((x) => x.kind === 'moves' && e.store.find(e.store.find(x.thing)?.about)?.name === name).map((x) => x.n! / 100)), spent = () => [...e.store.haps()].flatMap((h) => h.effects.filter((x) => x.kind === 'moves' && x.n! < 0).map((x) => x.n! / 100));
  return { e, ai, moved, spent, wait, open: async (id: string) => (await e.once('turn', { id })).state === 'asking' };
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
test('a question that was answered in words is over: a tap on it afterwards files nothing a second time', async () => {
  const l = await life(), q = await l.ai.say(l.e, 'plumber 640?', [], { sure: false, ask: 'Did you pay the plumber, or did the plumber pay you?', options: ['I paid', 'The plumber paid'] }), pay: Says[] = [{ do: 'spend', what: 'Plumber', sum: '640' }]; await l.ai.say(l.e, 'I paid', pay, { answers: true }); assert.deepEqual(l.spent(), [-640]);
  await l.e.run({ do: 'choose', turn: q.id, key: 's1' }); assert.deepEqual(l.spent(), [-640]); assert.equal(await l.open(q.id), false);
});
const ASKS = { sure: false, ask: 'Did you pay the plumber?', options: ['Yes', 'No'] }, YES = { answers: true }, PAID: Says[] = [{ do: 'spend', what: 'Plumber', sum: '640' }];
test('an answer in words reaches the question that was put a moment ago, counted from when it was put, and none of long ago', async () => {
  const l = await life(), q = await l.ai.say(l.e, 'plumber 640?', [], ASKS); l.wait(14); await l.ai.say(l.e, 'yes', PAID, YES); assert.equal(await l.open(q.id), false);
  const old = await life(), p = await old.ai.say(old.e, 'plumber 640?', [], ASKS); old.wait(17); await old.ai.say(old.e, 'yes', PAID, YES); assert.equal(await old.open(p.id), true, 'what somebody says later is not taken for its answer');
  // It waited for a connection, and was put when it came: a moment ago, though it was said long before.
  const late = await life(); await late.e.run({ do: 'connect', source: 'model', on: true }); late.ai.out('offline'); const w = await late.e.say('plumber 640?'); await late.e.idle(); late.wait(40); late.ai.out(); late.ai.next([], ASKS); await late.e.run({ do: 'readOlder' }); late.e.tick(); await late.e.idle(); assert.equal(await late.open(w.id), true);
  await late.ai.say(late.e, 'yes', PAID, YES); assert.equal(await late.open(w.id), false);
});
