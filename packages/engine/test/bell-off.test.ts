// What can be taken off the bell, and what cannot (the owner, 31 December: "Allow dismissing notifications").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { begun } from './begun.ts';

const life = async () => { const { e } = await begun(), me = e.ctx().w.me, put = (...r: Rec[]) => e.change(() => e.store.commit(me, r)), bill = (day: string) => put({ id: 'bill', role: 'task', name: 'Gas bill', by: me, via: 'said', state: 'open', parent: 'personal', due: { day } }); put({ id: 'personal', role: 'side', name: 'Personal', by: me, via: 'said' }); bill('2026-12-30');
  const ask = (id: string, of: string) => put({ id, role: 'question', name: `About ${of}`, by: 'vidura', via: 'worked', state: 'open', question: { kind: 'other', of, ways: [{ label: 'Keep it' }, { label: 'Leave it' }] } } as Rec); return { e, me, put, bill, ask, bell: () => e.once('bell', {}), n: () => e.once('bell', {}).then((v) => v.tasks.length + v.questions.length) }; };

test('a task that is taken off the bell stays a task, Undo brings it back, and another last day asks again', async () => {
  const l = await life(), row = (await l.bell()).tasks.find((r) => r.name === 'Gas bill')!; assert.ok(row.off); const d = await l.e.run({ do: 'dismiss', key: row.off! }); assert.ok(d.change); assert.equal(await l.n(), 0); assert.equal(l.e.store.thing('bill').state, 'open');
  await l.e.run({ do: 'undo', change: d.change! }); assert.equal(await l.n(), 1); await l.e.run({ do: 'dismiss', key: row.off! }); assert.equal(await l.n(), 0); l.bill('2026-12-31'); assert.equal(await l.n(), 1);
});
test('a question can be put away, and one about a medicine cannot', async () => {
  const l = await life(); l.put({ id: 'dose', role: 'line', name: 'Metformin', by: l.me, via: 'said', line: { unit: 'dose', shape: 'sum' } } as Rec, { id: 'pill', role: 'rhythm', name: 'Metformin', by: l.me, via: 'said', state: 'open', serves: 'dose', rule: { freq: 'day', from: '2026-12-28', at: '08:00' }, does: [{ thing: 'dose', kind: 'reads', n: 1, unit: 'dose' }] } as Rec); l.ask('q1', 'bill'); l.ask('q2', 'pill');
  const qs = (await l.bell()).questions; assert.deepEqual(qs.map((q) => [q.id, !!q.off]).sort(), [['q1', true], ['q2', false]]); assert.equal((await l.e.run({ do: 'dismiss', key: 'ask:q2' })).ok, false); assert.ok((await l.e.run({ do: 'dismiss', key: 'ask:q1' })).ok); assert.deepEqual((await l.bell()).questions.map((q) => q.id), ['q2']);
});
test('only what stands there can be named', async () => { const l = await life(); for (const key of ['', 'eight', 'apart:pan', 'told', 'task:nobody:']) assert.equal((await l.e.run({ do: 'dismiss', key })).ok, false, key); });
