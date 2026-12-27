// What the device worked out from the records and stored: the search index, and the day a record is found under. When the code that works it out changes, it is made again (docs/decisions/089).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fold, FORMAT, type Rec, type Thing } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine } from '../src/host.ts';
import { current, dayOf, kept, load, remaking, RULES, save, searchable } from '../src/saved.ts';
import { nodeSql, type NodeSql } from './node-sql.ts';
import { AS_IT_IS, RECORDS } from './worked-out.ts';

const dir = mkdtempSync(join(tmpdir(), 'remade-')); after(() => rmSync(dir, { recursive: true }));
const o = { clock: () => NOW * 60_000, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', me: 'meera' }, wait = (ms: number) => new Promise((r) => { setTimeout(r, ms); });

test('the alarm: what fold, searchable and dayOf give is what the devices have stored', () => {
  const now = RECORDS.map((r) => [r.id, dayOf(r), searchable(r), fold(searchable(r))]), at = AS_IT_IS[`${RULES}.${FORMAT}`];
  assert.ok(at, `RULES or FORMAT is new. Add what is given now to worked-out.ts, under '${RULES}.${FORMAT}':\n${JSON.stringify(now, null, 1)}`);
  assert.deepEqual(now, at, 'fold, searchable or dayOf gives something else than what is stored on every device. Is that meant? Then add one to RULES in packages/engine/src/saved.ts, so that each device makes its index again, and write the new list into worked-out.ts under the new number. Leave the old list as it is.');
});

const NAMES = ['కిరణ్', 'கிரண்', 'কিরণ', 'કિરણ', 'किरण', 'Kiran'];
/** A life as an older version saved it: it folded only Latin letters, and knew no number. */
function old(file?: string, extra = 0): NodeSql {
  const sql = nodeSql(file), life = load(sql, () => NOW * 60_000, () => 'aaaa'); life.store.join(meera().snapshot());
  life.store.commit('meera', [...NAMES.map((n, i): Thing => ({ id: `zk${i}`, role: 'note', name: `Zebra ${n}`, by: 'meera', via: 'said', made: '2026-12-10T10:00' })), ...Array.from({ length: extra }, (_, i): Thing => ({ id: `more${i}`, role: 'note', name: `Giraffe ${i}`, by: 'meera', via: 'said', made: '2026-12-10T10:00' }))]); save(sql, life);
  sql.transaction([{ sql: "UPDATE words SET fold = 'zebra' WHERE text LIKE 'Zebra%' AND text NOT LIKE '%Kiran'" }, { sql: "UPDATE rec SET day = '1999-01-01'" }, { sql: "DELETE FROM kept WHERE k = 'rules'" }]); return sql;
}
const indexed = (sql: NodeSql, w: string) => sql.all<{ id: string }>('SELECT rec.id FROM words JOIN rec ON rec.n = words.rowid WHERE words MATCH ? ORDER BY rec.id', [`fold : "${w}"`]).map((x) => x.id);
const found = async (e: ReturnType<typeof createEngine>, words: string) => (await e.once('find', { words })).groups.flatMap((g) => g.rows.map((r) => r.id)).filter((id) => id.startsWith('zk')).sort();
const ALL6 = NAMES.map((_, i) => `zk${i}`), whole = (sql: NodeSql, clock = NOW) => { const s = load(sql, () => clock, () => 'x').store; for (const r of s.recs.values()) assert.equal(sql.all<{ day: string | null }>('SELECT day FROM rec WHERE id = ?', [r.id])[0].day, dayOf(r), r.id); return s; };

test('after an update every search finds everything at once, and the index is made again after the first page', async () => {
  const sql = old(); assert.equal(indexed(sql, fold('Kiran')).filter((x) => x.startsWith('zk')).length, 1); assert.equal(current(sql), false);
  const e = createEngine({ rules: true, ...o, sql }); assert.deepEqual(await found(e, 'kiran'), ALL6, 'while it is not made'); await wait(600); assert.equal(current(sql), false, 'no page was drawn, so nothing was begun');
  let drawn = false; const stop = e.watch('day', { day: '2026-12-17' }, () => { assert.equal(kept(sql, 'remade'), undefined, 'the page came first'); drawn = true; }); for (let i = 0; i < 100 && !current(sql); i++) await wait(30);
  assert.ok(drawn && current(sql)); assert.equal(kept(sql, 'remade'), undefined); assert.deepEqual(indexed(sql, fold('Kiran')).filter((x) => x.startsWith('zk')), ALL6); assert.deepEqual(await found(e, 'కిరణ్'), ALL6); whole(sql); stop(); e.stop();
});
test('a sum over the name of a shop is whole while the index is not', async () => {
  const sql = old(), relay = async (job: string) => (job === 'understand' ? { ok: true as const, out: { acts: [{ do: 'ask_records', what: 'zepto', gloss: '', who: '', amount: '', day: '2026-12', time: '', until: '', repeat: '' }], unsure: 'none' } } : { ok: false as const, why: 'late' as const });
  const pay = (id: string, n: number): Rec => ({ id, act: 'do', state: 'done', text: 'Zepto', by: 'meera', via: 'said', when: { day: '2026-12-12' }, effects: [{ thing: 'account', kind: 'moves', n: -n, unit: 'INR' }, { thing: 'food', kind: 'moves', n, unit: 'INR' }] });
  const life = load(sql, () => NOW * 60_000, () => 'aaaa'); life.store.commit('meera', [pay('z1', 10_000), pay('z2', 20_000)]); save(sql, life); for (const _ of [1]) remaking(sql, () => life.store).next();   // the old index is gone, and nothing is in the new one
  const e = createEngine({ rules: true, ...o, sql, relay }); await e.run({ do: 'connect', source: 'model', on: true }); const t = await e.say('How much did I spend at Zepto this month?'); assert.match(JSON.stringify(t), /₹300/); e.stop();
});
test('it is made in pieces, a stop loses one of them, and what is saved, taken away or forgotten meanwhile is right in the end', () => {
  const file = join(dir, 'pieces.db'), sql = old(file, 900), life = load(sql, () => NOW * 60_000, () => 'aaaa'), written: number[] = [], real = sql.transaction.bind(sql); sql.transaction = (all) => { written.push(all.length); real(all); };
  const g = remaking(sql, () => life.store); g.next(); assert.equal(indexed(sql, fold('giraffe')).length, 0); g.next(); const some = indexed(sql, fold('giraffe')).length; assert.ok(some > 0 && some < 900, `${some}`);
  const at = kept<{ below: number }>(sql, 'remade')!.below, s = life.store; s.commit('meera', [{ ...s.thing('more899'), name: 'Okapi 1' }, { ...s.thing('more3'), name: 'Okapi 2' }, { id: 'more5', gone: true }]); s.forget('more7', 'meera'); const n = written.length; save(sql, life); written.length = n;
  // Closed here, and opened again: it goes on below the piece that was written last.
  const again = load(sql, () => NOW, () => 'x').store, h = remaking(sql, () => again); h.next(); assert.ok(kept<{ below: number }>(sql, 'remade')!.below < at); assert.ok(indexed(sql, fold('giraffe')).length > some, 'not from the beginning'); while (!h.next().done);
  assert.equal(current(sql), true); assert.deepEqual(indexed(sql, fold('okapi')), ['more3', 'more899']); assert.equal(indexed(sql, fold('giraffe')).length, 900 - 4); whole(sql); assert.ok(Math.max(...written.slice(2)) < 20, 'few statements at once');
  assert.deepEqual(sql.all<{ n: number }>('SELECT count(*) - count(DISTINCT rowid) AS n FROM words')[0].n, 0); sql.db.close(); const raw = readFileSync(file); assert.ok(!raw.includes('Giraffe 7\u0000') && !raw.includes('"Giraffe 7"'), 'what was forgotten is in no old page of the file');
});
test('a record that only this version can read comes into the index, and a new device has nothing to make again', () => {
  const fresh = nodeSql(); load(fresh, () => 1, () => 'a'); assert.equal(current(fresh), true);
  const sql = old(); sql.transaction([{ sql: `UPDATE kept SET v = '"${RULES}.0"' WHERE k = 'rules'` }, { sql: `INSERT OR REPLACE INTO kept VALUES ('rules', '"${RULES}.0"')` }, { sql: "DELETE FROM words WHERE rowid = (SELECT n FROM rec WHERE id = 'zk5')" }]); assert.equal(current(sql), false);
  const life = load(sql, () => 1, () => 'a'); for (const _ of remaking(sql, () => life.store)); assert.ok(indexed(sql, fold('Kiran')).includes('zk5')); assert.equal(current(sql), true);
});
test('a search over the name of a shop finds all of it while the index is not made', async () => {
  const sql = old(), pay = (id: string): Rec => ({ id, act: 'do', state: 'done', text: 'Zepto', by: 'meera', via: 'said', when: { day: '2026-12-12' }, effects: [] });
  const life = load(sql, () => NOW * 60_000, () => 'aaaa'); life.store.commit('meera', [pay('z1'), pay('z2')]); save(sql, life); remaking(sql, () => life.store).next();   // the old index is gone, and nothing is in the new one
  const e = createEngine({ rules: true, ...o, sql }), ids = (await e.once('find', { words: 'Zepto' })).groups.flatMap((g) => g.rows.map((r) => r.id)); assert.deepEqual(ids.sort(), ['z1', 'z2']); e.stop();
});
