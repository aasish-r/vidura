// What the owner agreed to on 1 January 2027 from the designer's review: whoever lets a subscription go gets the task to cancel it, and a bill put off on its last day stays in sight until the day is over.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import type { Options } from '../src/host.ts';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';

const BY = { by: 'me', via: 'said' as const, made: '2026-12-01T09:00' }, D = '2026-12-17';
function life(recs: object[], at = `${D}T10:00`) {
  let now = Date.parse(`${at}:00+05:30`); const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), weighs: () => true, relay: (async () => ({ ok: false, why: 'late' })) as never } as Options); e.change(() => { e.store.commit('me', recs as Rec[]); });
  return { e, async go(s: string) { now = Date.parse(`${s}:00+05:30`); e.tick(); await e.idle(); }, async today(d = D) { const v = await e.once('day', { day: d }); return [...v.today, ...v.putOff ?? []].map((r) => [r.name, r.note, r.right]); } };
}
const sub = (day = 18) => [{ ...BY, id: 'r0', role: 'rhythm', name: 'Hotstar, 1499', state: 'open', parent: 'goa', rule: { freq: 'month', monthDay: day, from: `2026-12-${day}` } }, { ...BY, id: 'goa', role: 'goal', name: 'Goa trip', state: 'open' }], Q = 'renew:r0@2026-12-18', C = 'cancel:r0@2026-12-18';

test('“Let it lapse” puts the cancelling on the list with its last day, and the line says who has to act', async () => {
  const l = life(sub(), '2026-12-15T10:00'); await l.go('2026-12-15T10:01'); const d = await l.e.run({ do: 'answer', id: Q, key: 'way:1' }); assert.ok(d.ok);
  const t = l.e.store.find(C)!; assert.deepEqual([t.name, t.role, t.due?.day, t.parent], ['Cancel Hotstar', 'task', '2026-12-17', 'goa']); assert.ok((await l.e.once('tasks', {})).groups.some((g) => g.rows.some((r) => r.name === 'Cancel Hotstar')));
  const title = async () => (await l.e.once('bell', {})).questions.find((q) => q.id === Q)!.title; assert.match(await title(), /^You let Hotstar go\. Cancel it there by Thursday, or it renews on Friday\.$/);
  // Cancelled: only then is it true that it lapses. One Undo takes the choice and the task back.
  await l.e.run({ do: 'tick', id: C, done: true }); assert.match(await title(), /^Hotstar lapses on Friday\.$/); await l.e.run({ do: 'tick', id: C, done: false });
  assert.ok((await l.e.run({ do: 'undo', change: d.change! })).ok); assert.equal(l.e.store.find(Q)!.state, 'open'); l.e.stop();
});
test('untouched, one Undo takes the task too, and a second “Let it lapse” brings it again, once', async () => {
  const l = life(sub()); await l.go(`${D}T10:01`); const d = await l.e.run({ do: 'answer', id: Q, key: 'way:1' }); assert.equal(l.e.store.find(C)!.due!.day, D); assert.equal((await l.e.once('bell', {})).questions.find((q) => q.id === Q)!.title, 'You let Hotstar go. Cancel it there today, or it renews tomorrow.');
  await l.e.run({ do: 'undo', change: d.change! }); assert.equal(l.e.store.find(C), undefined); await l.e.run({ do: 'answer', id: Q, key: 'way:1' }); assert.equal(l.e.store.things('task').filter((t) => /Cancel/.test(t.name)).length, 1); l.e.stop();
});
test('“Renew” puts nothing on the list', async () => { const l = life(sub()); await l.go(`${D}T10:01`); await l.e.run({ do: 'answer', id: Q, key: 'way:0' }); assert.equal(l.e.store.things('task').length, 0); l.e.stop(); });

const bill = (due = D) => [{ ...BY, id: 'b', role: 'task', name: 'Electricity bill', state: 'open', due: { day: due } }, { ...BY, id: 'h', act: 'do', thing: 'b', state: 'planned', effects: [], when: { day: D } }, { ...BY, id: 'x', role: 'task', name: 'Order milk', state: 'open', due: { day: D } }], ROW = [['Electricity bill', 'put off', 'last day']];
test('a bill put off on its last day keeps one quiet row until the day is over', async () => {
  const l = life(bill()); assert.deepEqual(await l.today(), [['Electricity bill', undefined, 'last day']]); const d = await l.e.run({ do: 'move', id: 'b', day: null }); assert.ok(d.ok); assert.deepEqual(await l.today(), ROW, 'and what never stood on the day does not come to stand there');
  const v = await l.e.once('day', { day: D }); assert.equal(v.putOff![0].tone, 'attention'); assert.ok(!v.loose?.some((r) => r.name === 'Electricity bill'), 'named once'); await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(await l.today(), [['Electricity bill', undefined, 'last day']]);
  await l.e.run({ do: 'move', id: 'b', day: null }); await l.go('2026-12-18T08:00'); assert.deepEqual(await l.today('2026-12-18'), []); assert.deepEqual(await l.today(), []); l.e.stop();
});
test('moved to tomorrow on its last day it stays in sight as well; ticked from that row, it is done', async () => {
  const l = life(bill()); await l.e.run({ do: 'move', id: 'b', day: '2026-12-18' }); assert.deepEqual(await l.today(), ROW); assert.ok((await l.e.run({ do: 'tick', id: 'b', done: true })).ok); assert.equal(l.e.store.find('b')!.state, 'done'); assert.ok(!(await l.today()).some((r) => r[1] === 'put off')); l.e.stop();
});
test('put off before its last day, or planned by Vidura and taken back, it leaves no row', async () => {
  const l = life(bill('2026-12-20')); await l.e.run({ do: 'move', id: 'b', day: null }); assert.deepEqual(await l.today(), []); l.e.stop();
  const m = life([bill()[2]]), d = await m.e.run({ do: 'move', id: 'x', day: D }); assert.equal((await m.today()).length, 1); await m.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(await m.today(), []); m.e.stop();
});
