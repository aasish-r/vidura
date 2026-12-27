// "Nothing was changed" is true, also when the disk is gone (the architect's proposal 025). What is drawn is what lies on the disk, or nothing new is drawn at all.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canon } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine, type Host, type Options } from '../src/host.ts';
import { readFirst } from '../src/look-first.ts';
import { prepare, save } from '../src/saved.ts';
import { longLife, NOW as THEN } from '../tools/life.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const NOTHING = 'I could not write that down. Nothing was changed.', DAY = { day: '2026-12-17' }, rest = (ms = 5) => new Promise<void>((r) => { setTimeout(r, ms); });
const base = { clock: () => NOW * 60_000, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera' };
/** A disk that can be taken away and given back. `asked`: what somebody wanted of it while it was away. */
function disk() {
  const sql = nodeSql(), { all, run, transaction } = sql, s = { sql, away: false, wrote: 0 }, gone = () => { if (s.away) throw new Error('disk I/O error'); };
  sql.all = ((q: string, a?: unknown[]) => { gone(); return all.call(sql, q, a); }) as typeof sql.all; sql.run = (q, a) => { gone(); run.call(sql, q, a); }; sql.transaction = (x) => { gone(); s.wrote++; transaction.call(sql, x); };
  return s;
}
/** What a page shows of the example life: its day, its tasks, a note and the state. */
function page(e: Host) { const seen: Record<string, string[]> = { day: [], tasks: [], note: [], status: [] }; e.watch('day', DAY, (v) => { seen.day.push(canon(v)); }); e.watch('tasks', { side: 'work' } as never, (v) => { seen.tasks.push(canon(v)); }); e.status((v) => { seen.status.push(canon(v)); }); return seen; }

for (const [what, cmd] of [['a tick', { do: 'tick', id: 'review1', done: true }], ['a forgetting', { do: 'forget', id: 'flights' }]] as const) test(`the disk takes nothing and gives nothing: ${what} is not on the page, not on the disk, and the engine says that it is lost`, async () => {
  const d = disk(); let lost = 0; const e = createEngine({ rules: true, ...base, records: meera(), sql: d.sql, lost: () => { lost++; } }), before = onDisk(d.sql), seen = page(e); await rest(); const drawn = structuredClone(seen);
  d.away = true; assert.deepEqual(await e.run(cmd as never), { ok: false, line: NOTHING }); assert.equal(lost, 1); assert.deepEqual(seen, drawn, 'nothing was drawn from what was half changed');
  // It is back, and this engine still writes nothing: what it holds is not what lies there.
  d.away = false; const wrote = d.wrote; assert.equal((await e.run({ do: 'write', text: 'Buy milk' } as never)).ok, false); await assert.rejects(e.once('day', DAY)); await assert.rejects(e.say('Lunch 400')); e.tick(); await rest(); assert.equal(d.wrote, wrote); assert.deepEqual(seen, drawn); assert.equal(onDisk(d.sql), before); assert.equal(lost, 1, 'it is said once'); e.stop();
  // The next one reads the disk, shows the same, and takes the same command.
  const again = createEngine({ rules: true, ...base, sql: d.sql }), then = page(again); await rest(); assert.equal(then.day[0], drawn.day[0]); assert.ok((await again.run(cmd as never)).ok); assert.equal(onDisk(d.sql), whole(again.store)); again.stop();
});
test('the disk is gone at any moment while somebody uses it: what was drawn last is what lies there', async () => {
  for (let at = 1; at < 24; at++) {
    const d = disk(), e = createEngine({ rules: true, ...base, records: meera(), sql: d.sql, lost: () => {} }), seen = page(e); await rest(); const { all, transaction } = d.sql; let n = 0;
    const count = () => { if (++n >= at) d.away = true; }; d.sql.all = ((q: string, a?: unknown[]) => { count(); return all(q, a); }) as typeof all; d.sql.transaction = (x) => { count(); transaction(x); };
    for (const c of [{ do: 'tick', id: 'review1', done: true }, { do: 'move', id: 'flights', day: '2026-12-22' }, { do: 'forget', id: 'flights' }, { do: 'write', text: 'Buy milk' }]) await e.run(c as never); await rest(); e.stop();
    d.away = false; d.sql.all = all; d.sql.transaction = transaction; const real = createEngine({ rules: true, ...base, sql: d.sql }), now = page(real); await rest(); assert.equal(seen.day.at(-1), now.day[0], `gone at the ${at}. question`); real.stop();
  }
});
test('when only the writing fails, the engine goes on', async () => {
  const d = disk(); let lost = 0; const e = createEngine({ rules: true, ...base, records: meera(), sql: d.sql, lost: () => { lost++; } }); let once = true; d.sql.step = () => { if (once) { once = false; throw new Error('disk full'); } };
  assert.equal((await e.run({ do: 'tick', id: 'review1', done: true })).line, NOTHING); assert.equal(lost, 0); assert.ok((await e.run({ do: 'tick', id: 'review1', done: true })).ok); e.stop();
});

const late = { ...base, clock: () => THEN };
/** A life of years with one line of its old history damaged, as it opens after the first look. */
async function damaged() {
  const d = disk(), years = longLife(6000); years.trim(THEN - 30 * 864e5); prepare(d.sql); save(d.sql, { store: years });
  const [{ key }] = d.sql.all<{ key: string }>("SELECT key FROM log WHERE instr(body, '\"wrote\":[') ORDER BY key LIMIT 1 OFFSET 2000"); const good = d.sql.all<{ body: string }>('SELECT body FROM log WHERE key = ?', [key])[0].body;
  d.sql.transaction([{ sql: "UPDATE log SET body = '{\"wrote\":[' WHERE key = ?", args: [key] }]); return { d, mend() { d.sql.transaction([{ sql: 'UPDATE log SET body = ? WHERE key = ?', args: [good, key] }]); } };
}
const opened = async (d: ReturnType<typeof disk>, o: Partial<Options> = {}): Promise<Host> => { const rows = await readFirst(d.sql, late, () => {}, async () => {}); assert.ok(rows?.later); return createEngine({ rules: true, ...late, sql: d.sql, rows: () => rows, ...o }); };
test('the old half of the history cannot be read, three times: the engine says so, and does not go on as if it were whole', async () => {
  const { d } = await damaged(); const why: unknown[] = []; const e = await opened(d, { lost: (x) => { why.push(x); } }); await e.ready(() => rest(0)); assert.deepEqual(why, ['old']); assert.equal((await e.run({ do: 'write', text: 'Buy milk' } as never)).ok, false); e.stop();
  // Whoever opens it next reads all of it at once, and does not come back here for ever.
  await assert.rejects(readFirst(d.sql, late, () => {}, async () => {}, true));
});
test('a disk that was busy twice is no loss: the old half comes', async () => {
  const { d, mend } = await damaged(); mend(); let n = 0; const why: unknown[] = [], e = await opened(d, { lost: (x) => { why.push(x); } }), { all } = d.sql;
  d.sql.all = ((q: string, a?: unknown[]) => { if (q.includes('AND key <=') && ++n <= 2) throw new Error('busy'); return all(q, a); }) as typeof all; await e.ready(() => rest(0)); assert.ok(n > 3); assert.deepEqual(why, []); assert.equal(e.store.log.size, all<{ n: number }>('SELECT count(*) AS n FROM log')[0].n); e.stop();
});
test('a forgetting asks for the old half before it changes anything', async () => {
  const { d } = await damaged(); const e = await opened(d), [note] = e.store.things('note').concat(e.store.things('task')), was = e.store.face(); assert.throws(() => e.store.forget(note.id, 'meera')); assert.equal(e.store.face(), was); assert.ok(e.store.find(note.id)); e.stop();
});
