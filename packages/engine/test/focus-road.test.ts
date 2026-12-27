// A focus on the one road (#191, #192): what the model understood is done as it says it. The model here is invented, and no rule looks at the sentence.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Done } from '../../assistant/src/acting.ts';
import { createEngine } from '../src/host.ts';

async function life() {
  let next: () => unknown = () => null, open = '', now = Date.parse('2026-12-22T10:00:00+05:30'); const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job, input) => { if (job !== 'act') return { ok: false, why: 'late' }; open = (input as { open?: string }).open ?? ''; return { ok: true, out: next() }; } });
  await e.run({ do: 'connect', source: 'model', on: true }); const haps = () => [...e.store.haps()].filter((h) => h.act === 'do' && h.state !== 'skipped');
  return { e, haps, open: () => open, wait: (m: number) => { now += m * 60_000; }, async say(said: string, acts: Partial<Done>[] | (() => Partial<Done>[])) { next = () => ({ acts: typeof acts === 'function' ? acts() : acts, sure: true }); const t = await e.say(said); return e.once('turn', { id: t.id }); }, [Symbol.dispose]: () => e.stop() };
}
test('begun with an end, given more time, and ended an hour that was', async () => {
  using l = await life(); let t = await l.say('x', [{ do: 'focus', what: 'Meridian deck', end: '11:30' }]); assert.match(t.line ?? '', /until 11:30\.$/); assert.equal(l.haps()[0].when.minutes, 90); t = await l.say('x', [{ do: 'focus_more', n: 15 }]); assert.match(t.line ?? '', /until 11:45\.$/);
  l.wait(60); t = await l.say('x', [{ do: 'focus_end', time: '10:50' }]); assert.match(t.line ?? '', /^50m on .*, 10:00 to 10:50\.$/); assert.deepEqual([l.haps()[0].state, l.haps()[0].when.minutes], ['done', 50]); await l.e.run({ do: 'undo', change: t.change! }); assert.equal(l.haps()[0].state, 'planned');
});
test('for a task on record it hangs on that, and hours can be told afterwards', async () => {
  using l = await life(); await l.say('x', [{ do: 'task', what: 'Write the pitch', day: '2026-12-29' }]); await l.say('x', [{ do: 'focus', id: 'T1', n: 1.5, unit: 'h' }]); const f = l.haps().find((h) => h.focus)!; assert.ok(f.thing); assert.equal(f.when.minutes, 90); assert.equal(l.e.ctx().s.find(f.thing)!.name, 'Write the pitch');
  await l.say('x', [{ do: 'worked', id: 'T1', n: 3, unit: 'hours', day: '2026-12-21' }]); assert.ok(l.haps().some((h) => h.when.day === '2026-12-21' && h.when.minutes === 180 && h.state === 'done'));
});
test('what cannot be changes nothing, and is said: none runs, an hour before it began, hours still to come', async () => {
  using l = await life(); for (const a of [{ do: 'focus_end' }, { do: 'focus_more', n: 10 }, { do: 'worked', what: 'deck', day: '2026-12-23', n: 60 }, { do: 'worked', what: 'deck', time: '11:00', end: '12:00' }, { do: 'focus', what: 'deck', n: 2000 }] as Partial<Done>[]) { const t = await l.say('x', [a]); assert.equal(l.haps().length, 0, a.do); assert.match(t.line ?? '', a.do === 'worked' ? /that are over/ : a.do === 'focus' ? /hours to come/ : /No focus is running/); assert.ok(!t.change); }
  const t = await l.say('worked on it', [{ do: 'worked', what: 'deck' }]); assert.match(t.line ?? '', /did not understand/); assert.equal(l.haps().length, 0);
});
test('stopped at an hour before it began, and stopped in the minute it began', async () => {
  using l = await life(); await l.say('x', [{ do: 'focus', what: 'Deck' }]); let t = await l.say('x', [{ do: 'focus_end', time: '09:30' }]); assert.match(t.line ?? '', /began at 10:00/); assert.ok(!t.change); assert.equal(l.haps()[0].state, 'planned');
  t = await l.say('x', [{ do: 'focus_end' }]); assert.match(t.line ?? '', /less than a minute/); assert.equal(l.haps().length, 0);
});
test('one sentence can end one and begin the next, or tell of two, and one Undo takes all of it back', async () => {
  using l = await life(); await l.say('x', [{ do: 'focus', what: 'The deck' }]); assert.equal(l.haps()[0].focus?.art, 'the'); l.wait(60);
  let t = await l.say('x', [{ do: 'focus_end', time: '10:45' }, { do: 'focus', what: 'My thesis', end: '12:00' }]); assert.equal(t.line, '45m on the deck, 10:00 to 10:45. You are on your thesis until 12:00.');
  assert.deepEqual(l.haps().map((h) => [h.text, h.state, h.when.minutes]).sort(), [['deck', 'done', 45], ['thesis', 'planned', 60]]); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(l.haps().map((h) => [h.text, h.state]), [['deck', 'planned']]);
  t = await l.say('x', [{ do: 'worked', what: 'Website', n: 2, unit: 'h', day: '2026-12-21' }, { do: 'worked', what: 'Taxes', n: 40, unit: 'min', day: '2026-12-21' }]); assert.deepEqual(l.haps().filter((h) => h.when.day === '2026-12-21').map((h) => h.when.minutes).sort(), [120, 40]);
});
test('done with something that no focus is on: the thing itself is done, and a focus on another one goes on', async () => {
  using l = await life(); await l.say('x', [{ do: 'task', what: 'Write the pitch', day: '2026-12-29' }, { do: 'task', what: 'Call the plumber', day: '2026-12-28' }]); const id = (n: string) => [...l.e.store.things()].find((x) => x.name === n)!, sign = (n: string) => new RegExp(`(T\\d+) ${n}`).exec(l.open())![1];
  await l.say('x', () => [{ do: 'focus', id: sign('Write the pitch') }]); let t = await l.say('x', () => [{ do: 'focus_end', id: sign('Call the plumber') }]); assert.equal(id('Call the plumber').state, 'done', t.line); assert.equal(l.haps().find((h) => h.focus)!.state, 'planned');
  l.wait(30); t = await l.say('x', () => [{ do: 'focus_end', id: sign('Write the pitch') }]); assert.equal(l.haps().find((h) => h.focus)!.state, 'done', t.line); assert.notEqual(id('Write the pitch').state, 'done', 'a stretch of work is over, and not the task');
  t = await l.say('x', () => [{ do: 'focus_end', id: sign('Write the pitch') }]); assert.equal(id('Write the pitch').state, 'done', t.line);
});
