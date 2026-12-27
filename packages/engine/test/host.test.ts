import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { IST, meera, NOW } from '@vidura/core/demo';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from '../src/host.ts';
import { keep } from '../src/saved.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { stands } from './stands.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..'), at = NOW * 60_000, base = { clock: () => at, random: (n: number) => new Uint8Array(n).fill(7), zone: IST, locale: 'en-IN', me: 'meera' }, DAY = { day: '2026-12-17' };
test('the same life with a database gives the same answers, and is there after a restart', async () => {
  const sql = nodeSql(), a = createEngine({ rules: true, ...base, records: meera(), sql }), mem = demoEngine(); assert.deepEqual(await a.once('day', DAY), await mem.once('day', DAY));
  const done = await a.run({ do: 'tick', id: 'review1', done: true }); assert.ok(done.ok); assert.equal(onDisk(sql), whole(a.store));
  const b = createEngine({ rules: true, ...base, sql }); assert.deepEqual(await b.once('day', DAY), await a.once('day', DAY)); assert.ok((await b.run({ do: 'undo', change: done.change! })).ok, 'an undo works after a restart'); assert.deepEqual(await b.once('day', DAY), await mem.once('day', DAY));
});
test('when the disk refuses, nothing changed: not on the screen, not in memory, not on disk', async () => {
  const sql = nodeSql(), e = createEngine({ rules: true, ...base, records: meera(), sql }), before = onDisk(sql), drawn: unknown[] = []; e.watch('day', DAY, (d) => drawn.push(d)); await new Promise((r) => setTimeout(r)); let n = 0;
  sql.step = () => { if (++n === 2) throw new Error('disk full'); }; const done = await e.run({ do: 'tick', id: 'review1', done: true }); delete sql.step;
  assert.deepEqual(done, { ok: false, line: 'I could not write that down. Nothing was changed.' }); assert.equal(onDisk(sql), before); assert.equal(whole(e.store), before); assert.equal(drawn.length, 1);
  assert.ok((await e.run({ do: 'tick', id: 'review1', done: true })).ok, 'and the next try works');
});
test('after thirty days the undo history no longer holds old values', async () => {
  let t = at; const sql = nodeSql(), e = createEngine({ rules: true, ...base, clock: () => t, records: meera(), sql }); const d = await e.run({ do: 'move', id: 'flights', day: '2026-12-22' }); t += 31 * 864e5; e.tick(); for (let i = 0; i < 40 && onDisk(sql) !== whole(e.store); i++) await new Promise((r) => { setTimeout(r, 25); });       // in the first quiet moment, and not in the same breath
  assert.equal(e.store.log.get(d.change!)!.old, true); assert.deepEqual(await e.run({ do: 'undo', change: d.change! }), { ok: false, line: 'I can no longer undo that. What was there before is kept for thirty days.' }); assert.equal(onDisk(sql), whole(e.store));
});
/** A note that was written over twice, thirty-one days ago, on a disk that nobody has tidied since. `lies`: do its old words still lie there? */
async function monthAgo() {
  const t = { now: at }, sql = nodeSql(), one = createEngine({ rules: true, ...base, clock: () => t.now, records: meera(), sql, shown: new Promise(() => {}) }); const note = await one.run({ do: 'write', text: 'xylophone lessons' }), id = (note.go as { id: string }).id; await one.run({ do: 'write', id, text: 'marimba lessons' }); const last = (await one.run({ do: 'write', id, text: 'cello lessons' })).change!; one.stop(); t.now += 31 * 864e5;
  return { t, sql, last, lies: () => sql.all<{ body: string }>('SELECT body FROM log').some((x) => x.body.includes('marimba')) };
}
const quiet = async (done: () => boolean) => { for (let i = 0; i < 60 && !done(); i++) await new Promise((r) => { setTimeout(r, 25); }); };
test('after thirty days nobody gets at an old value, though it still lies on the disk: no undo, no page, no other device', async () => {
  const { t, sql, last, lies } = await monthAgo(), e = createEngine({ rules: true, ...base, clock: () => t.now, sql, shown: new Promise(() => {}) }); assert.ok(lies(), 'nothing has been tidied, or the rest would prove nothing');
  const c = e.store.history.get(last)!; assert.equal(c.old, true); assert.ok(c.ops.every((o) => !('v' in o) && !('was' in o))); assert.ok([...e.store.history.values()].every((x) => x.old));
  assert.deepEqual(await e.run({ do: 'undo', change: last }), { ok: false, line: 'I can no longer undo that. What was there before is kept for thirty days.' });
  const page = (x: typeof e) => x.once('changed', { change: last }), was = [await page(e), stands(e)]; assert.ok(was[1].toString().includes('cello') && !JSON.stringify(was).includes('marimba')); assert.ok(lies()); e.stop();
  // And what a page and the records say is the same before and after the disk is tidied.
  const tidied = createEngine({ rules: true, ...base, clock: () => t.now, sql }); await quiet(() => !lies()); assert.ok(!lies()); assert.deepEqual([await page(tidied), stands(tidied)], was); tidied.stop();
});
test('old values are taken off the disk after the first day, and a page that was closed before that does it the next time', async () => {
  const { t, sql, lies } = await monthAgo(); const closed = createEngine({ rules: true, ...base, clock: () => t.now, sql, shown: new Promise(() => {}) }); await new Promise((r) => { setTimeout(r, 120); }); closed.stop(); assert.ok(lies());
  const next = createEngine({ rules: true, ...base, clock: () => t.now, sql, shown: Promise.resolve() }); await quiet(() => !lies()); assert.ok(!lies()); assert.equal(onDisk(sql), whole(next.store)); next.stop();
});
test('a clock that is wrong by a month: what was said a minute ago can still be undone, and none of it leaves the disk', async () => {
  const sql = nodeSql(), t = { now: at, open: 0 }, e = createEngine({ rules: true, ...base, clock: () => t.now, open: () => t.open, records: meera(), sql }); await e.idle();
  const { change } = await e.run({ do: 'move', id: 'flights', day: '2026-12-22' }); t.now += 31 * 864e5; t.open += 60_000; e.tick(); await new Promise((r) => { setTimeout(r, 120); });
  assert.ok(e.store.log.get(change!)!.ops.every((o) => 'v' in o), 'it lies there whole'); assert.ok(!e.store.history.get(change!)!.old); assert.equal((await e.run({ do: 'undo', change: change! })).ok, true);
  // Open for a month, it is old like any other.
  const d = await e.run({ do: 'move', id: 'flights', day: '2026-12-23' }); t.now += 31 * 864e5; t.open += 31 * 864e5; assert.equal(e.store.history.get(d.change!)!.old, true); e.stop();
});
test('with a vault nothing leaves the disk on the word of this device alone: the server says what is old', async () => {
  const { t, sql, last, lies } = await monthAgo(); sql.run('CREATE TABLE sync_slot (name TEXT PRIMARY KEY, bytes BLOB)'); sql.run("INSERT INTO sync_slot VALUES ('vault', x'00')"); const joins = { seeds: {}, name: 'x', base: '', host: '' } as never;
  const away = createEngine({ rules: true, ...base, clock: () => t.now, sql, joins, reach: () => false }); await new Promise((r) => { setTimeout(r, 150); }); assert.ok(lies(), 'the server has not been heard'); assert.equal(away.store.history.get(last)!.old, true, 'and nobody sees it meanwhile'); away.stop();
  sql.transaction([keep('copied', t.now)]); const again = createEngine({ rules: true, ...base, clock: () => t.now, sql, joins, reach: () => false }); await quiet(() => !lies()); assert.ok(!lies(), 'it was in step after the thirty days'); again.stop();
});
test('only what saves, sends and tidies reads the history as it lies there; every page and every command reads what a person may see', () => {
  for (const f of globSync('packages/engine/src/**/*.ts', { cwd: ROOT })) if (!/\/(?:saved|vault|host)\.ts$/.test(f)) assert.doesNotMatch(readFileSync(`${ROOT}/${f}`, 'utf8'), /\b(?:s|store)\.log\b/, f);
});
test('old values are off the disk a minute after the opening, though the first day never came and somebody speaks all the time', async (ctx) => {
  const { t, sql, lies } = await monthAgo(); ctx.mock.timers.enable({ apis: ['setTimeout'] }); const e = createEngine({ rules: true, ...base, clock: () => t.now, sql, shown: new Promise(() => {}), reading: () => new Promise(() => {}) }); void e.say('Lunch 400').catch(() => {});
  ctx.mock.timers.tick(59_000); assert.ok(lies(), 'not while it can wait'); ctx.mock.timers.tick(1_100); assert.ok(!lies()); e.stop();
});
test('a window that is closing fetches no rules any more, so nothing fails there that nobody hears', async () => {
  let asked = 0; const e = createEngine({ rules: true, ...base, clock: () => Date.UTC(2026, 11, 17, 6, 30), shown: new Promise(() => {}), reading: async () => { asked++; throw new Error('not there'); } });
  e.stop(); await e.ready(async () => {}); await new Promise((r) => { setTimeout(r, 5); }); assert.equal(asked, 0);
});

test('a window that has ended fetches no rules, and rules that do not come leave no error that nobody catches', async () => {
  const wrong: unknown[] = [], hear = (e: unknown) => { wrong.push(e); }, rest = () => new Promise<void>((r) => { setTimeout(r, 20); }); process.on('unhandledRejection', hear);
  try {
    for (const ended of [true, false]) {
      let asked = 0; const e = createEngine({ rules: true, ...base, clock: () => Date.parse('2026-12-20T10:00:00+05:30'), shown: new Promise(() => {}), reading: async () => { asked++; throw new Error('not there'); } });
      if (ended) e.stop(); await e.ready(rest).catch(() => {}); await rest(); e.stop();
      assert.deepEqual(wrong, []); if (ended) assert.equal(asked, 0); else assert.ok(asked > 0);
    }
  } finally { process.off('unhandledRejection', hear); }
});
