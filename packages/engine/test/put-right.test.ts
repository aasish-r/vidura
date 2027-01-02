// The page of a payment says what can be said to put it right (docs/decisions/258), and each of those sentences does it: also for a payment of last week, and for one that came from the bank.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening, Rec } from '@vidura/core';
import type { Go } from '../src/api.ts';
import { createOwn as createEngine } from './ai.ts';
import { type Says, signed } from './hears.ts';
import { nodeSql } from './node-sql.ts';

const T = { by: 'me', via: 'said', made: '2026-12-10T09:00' }, line = (id: string, name: string, kind: string) => ({ id, role: 'line', name, line: { kind, unit: 'INR', shape: kind === 'account' ? 'level' : 'sum' }, ...T });
const paid = (id: string, text: string, n: number, more: object = {}) => ({ id, act: 'do', state: 'done', text, effects: [{ thing: 'cash', kind: 'moves', n: -n, unit: 'INR' }, { thing: 'food', kind: 'moves', n, unit: 'INR' }], when: { day: '2026-12-10' }, ...T, ...more });
async function life(yes = true) {
  let acts: Says[] = []; const sent: string[] = [], e = createEngine({ clock: () => Date.parse('2026-12-17T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), relay: async (job, input) => { sent.push(JSON.stringify(input)); return (job === 'act' ? { ok: true, out: { acts: signed(acts, input), sure: true } } : { ok: false, why: 'late' }) as never; } });
  if (yes) await e.run({ do: 'connect', source: 'model', on: true }); e.change(() => { e.store.commit('me', [line('cash', 'Bank', 'account'), line('food', 'Food', 'spend'), paid('p', 'Swiggy', 42_000), paid('b', 'Sample Bistro', 61_240, { via: 'read' })] as unknown as Rec[]); });
  return { e, sent, async say(s: string, here: Go | undefined, ...as: Says[]) { acts = as; const t = await e.say(s, here); await e.idle(); return t; }, at: (id: string) => e.store.get(id) as Happening, sum: (id: string) => (e.store.get(id) as Happening).effects.find((x) => x.n! > 0)! };
}
const on = (id: string): Go => ({ to: 'line', id });

test('the line stands on the page of a payment, and not where nothing that is said would be read', async () => {
  const l = await life(); const v = await l.e.once('line', { id: 'p' }); assert.equal(v.note, 'Something wrong? Say it here: “it was 480”, “it was yesterday” or “it was travel”.'); l.e.stop(); const no = await life(false); assert.equal((await no.e.once('line', { id: 'p' })).note, undefined); no.e.stop();
});
for (const id of ['p', 'b']) test(`each of its sentences puts right the payment whose page is open, with one Undo: ${id === 'p' ? 'one that was said last week' : 'one from the bank'}`, async () => {
  const l = await life(), was = JSON.stringify(l.at(id)); const undo = async (change: string | undefined) => { assert.ok(change); assert.ok((await l.e.run({ do: 'undo', change })).ok); assert.deepEqual([l.at(id).when, l.at(id).effects, l.at(id).text], [JSON.parse(was).when, JSON.parse(was).effects, JSON.parse(was).text]); };
  const a = await l.say('it was 480', on(id), { do: 'correct', sum: '480' }); assert.equal(a.state, 'done', a.line); assert.equal(l.sum(id).n, 48_000); await undo(a.change);
  const b = await l.say('it was yesterday', on(id), { do: 'correct', day: '2026-12-16' }); assert.equal(l.at(id).when.day, '2026-12-16'); await undo(b.change);
  const c = await l.say('it was travel', on(id), { do: 'correct', what: 'travel' }); assert.equal(l.sum(id).thing, 'travel'); assert.equal(l.at(id).text, JSON.parse(was).text, 'the shop keeps its name'); await undo(c.change); l.e.stop();
});
test('with its own name in the sentence only the sum changes, and what it was for stays', async () => {
  const l = await life(); await l.say('it was travel', on('p'), { do: 'correct', what: 'travel' }); const t = await l.say('Swiggy was 480', on('p'), { do: 'correct', what: 'Swiggy', sum: '480' }); assert.equal(t.state, 'done', t.line); assert.deepEqual([l.sum('p').n, l.sum('p').thing, l.at('p').text], [48_000, 'travel', 'Swiggy']); l.e.stop();
});
test('on another page it is not taken for that payment, what is named by its id is that one, and the AI hears of the page it is said on and of no other (288)', async () => {
  const l = await life(), was = JSON.stringify([l.at('p'), l.at('b')]); for (const here of [undefined, { to: 'tasks' } as Go, on('food')]) { await l.say('it was 480', here, { do: 'correct', sum: '480' }); assert.equal(JSON.stringify([l.at('p'), l.at('b')]), was); }
  assert.ok(!/Swiggy/.test(l.sent[0]), 'said nowhere, and nothing of a page goes'); l.sent.length = 0; await l.say('it was 480', on('p'), { do: 'correct', sum: '480' }); assert.ok(l.sent.length); assert.match(l.sent[0], /S1 Swiggy, open now/); l.e.stop();
});
