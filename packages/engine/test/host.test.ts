import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IST, meera, NOW } from '@vidura/core/demo';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const at = NOW * 60_000, base = { clock: () => at, random: (n: number) => new Uint8Array(n).fill(7), zone: IST, locale: 'en-IN', me: 'meera' }, DAY = { day: '2026-12-17' };
test('the same life with a database gives the same answers, and is there after a restart', async () => {
  const sql = nodeSql(), a = createEngine({ ...base, records: meera(), sql }), mem = demoEngine(); assert.deepEqual(await a.once('day', DAY), await mem.once('day', DAY));
  const done = await a.run({ do: 'tick', id: 'review1', done: true }); assert.ok(done.ok); assert.equal(onDisk(sql), whole(a.store));
  const b = createEngine({ ...base, sql }); assert.deepEqual(await b.once('day', DAY), await a.once('day', DAY)); assert.ok((await b.run({ do: 'undo', change: done.change! })).ok, 'an undo works after a restart'); assert.deepEqual(await b.once('day', DAY), await mem.once('day', DAY));
});
test('when the disk refuses, nothing changed: not on the screen, not in memory, not on disk', async () => {
  const sql = nodeSql(), e = createEngine({ ...base, records: meera(), sql }), before = onDisk(sql), drawn: unknown[] = []; e.watch('day', DAY, (d) => drawn.push(d)); await new Promise((r) => setTimeout(r)); let n = 0;
  sql.step = () => { if (++n === 2) throw new Error('disk full'); }; const done = await e.run({ do: 'tick', id: 'review1', done: true }); delete sql.step;
  assert.deepEqual(done, { ok: false, line: 'I could not write that down. Nothing was changed.' }); assert.equal(onDisk(sql), before); assert.equal(whole(e.store), before); assert.equal(drawn.length, 1);
  assert.ok((await e.run({ do: 'tick', id: 'review1', done: true })).ok, 'and the next try works');
});
test('after thirty days the undo history no longer holds old values', async () => {
  let t = at; const sql = nodeSql(), e = createEngine({ ...base, clock: () => t, records: meera(), sql }); const d = await e.run({ do: 'move', id: 'flights', day: '2026-12-22' }); t += 31 * 864e5; e.tick();
  assert.equal(e.store.log.get(d.change!)!.old, true); assert.deepEqual(await e.run({ do: 'undo', change: d.change! }), { ok: false, line: 'I can no longer undo that. What was there before is kept for thirty days.' }); assert.equal(onDisk(sql), whole(e.store));
});
