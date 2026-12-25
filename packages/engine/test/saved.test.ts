import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { type Change, mergeOf, Store, type Thing } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import * as fc from 'fast-check';
import { load, Newer, save, searchable } from '../src/saved.ts';
import { drifted, nodeSql, onDisk, whole } from './node-sql.ts';

const dir = mkdtempSync(join(tmpdir(), 'saved-')), T0 = 1_797_000_000_000; after(() => rmSync(dir, { recursive: true }));
const note = (id: string, text: string, more: Partial<Thing> = {}): Thing => ({ id, role: 'note', name: `note ${id}`, text, by: 'me', via: 'said', ...more });
const fresh = (file?: string) => { let t = T0; const sql = nodeSql(file), life = load(sql, () => (t += 1000), () => 'aaaa'); return { sql, life }; };

test('a whole life comes back as it was: records, stamps, history, and the clock', () => {
  const { sql, life } = fresh(join(dir, 'life.db')), from = meera(); life.store.join(from.snapshot()); for (const c of from.log.values()) life.store.log.set(c.at, c); save(sql, life);
  life.store.commit('me', [note('n', 'after')]); save(sql, life); sql.db.close();
  const again = load(nodeSql(join(dir, 'life.db')), () => 0, () => 'bbbb').store; assert.equal(again.device, 'aaaa', 'the tag is made once'); assert.equal(again.face(), life.store.face());
  const next = again.commit('me', [note('m', 'x')]).at; assert.ok(next > [...life.store.seen.values()].sort().at(-1)!, 'even with a clock that starts at zero');
});
test('stopped between any two statements, the records are as before or as after, never between', () => {
  const file = join(dir, 'crash.db'), { sql, life } = fresh(file); const words = 'monsoon '.repeat(400);
  life.store.commit('me', Array.from({ length: 40 }, (_, i) => note(`n${i}`, `${words}${i}`))); save(sql, life);
  sql.run('PRAGMA cache_size = 5');                                 // so that half of a change reaches the file before it is finished
  let k = 0, spilled = 0; const before = whole(life.store), shots: { at: string; file: string }[] = [], clean = readFileSync(file);
  sql.step = (at) => { const f = join(dir, `shot${k++}.db`); copyFileSync(file, f); if (existsSync(`${file}-journal`)) copyFileSync(`${file}-journal`, `${f}-journal`); if (at !== 'after' && !readFileSync(f).equals(clean)) spilled++; shots.push({ at, file: f }); };
  life.store.commit('me', [...Array.from({ length: 30 }, (_, i) => ({ ...life.store.thing(`n${i}`), text: `${words}changed ${i}` })), note('new', words)]); save(sql, life);
  assert.ok(shots.length > 90); assert.ok(spilled > 10, 'the test must see half-written files, or it proves nothing');
  for (const s of shots) { const db = nodeSql(s.file); assert.equal(onDisk(db), s.at === 'after' ? whole(life.store) : before, `stopped at: ${s.at}`); assert.equal(db.all<{ integrity_check: string }>('PRAGMA integrity_check')[0].integrity_check, 'ok'); db.db.close(); }
});
const act = fc.record({ what: fc.constantFrom('write', 'edit', 'remove', 'forget', 'undo', 'other', 'join', 'trim'), n: fc.nat(5), w: fc.constantFrom('chai', 'kharcha', 'review', 'rent') });
test('after any run of changes the disk and the store agree, and so does the search index', async () => {
  await fc.assert(fc.property(fc.array(act, { maxLength: 25 }), (steps) => {
    const { sql, life } = fresh(), s = life.store; let t = T0 + 5e6; const other = new Store('cccc', () => (t += 1000)), mine: Change[] = [];
    /** What is written again under a forgotten name is kept nowhere, so there is nothing to undo either. */
    const did = (c: Change) => { if (c.ops.length) mine.push(c); };
    for (const x of steps) { const id = `n${x.n}`;
      if (x.what === 'write' || x.what === 'edit') did(s.commit('me', [note(id, `${x.w} ${mine.length}`)])); if (x.what === 'remove' && s.get(id)) did(s.commit('me', [{ id, gone: true }])); if (x.what === 'forget') s.forget(id, 'me');
      if (x.what === 'undo' && mine.length && !s.log.get(mine.at(-1)!.at)!.old) s.undo(mine.at(-1)!.at, 'me'); if (x.what === 'other') s.receive(other.commit('me', [note(id, `far ${x.w}`)])); if (x.what === 'join') for (const p of mergeOf(other).parts()) mergeOf(s).join(p); if (x.what === 'trim') s.trim(T0 + x.n * 3000);
      save(sql, life); }
    assert.equal(onDisk(sql), whole(s)); assert.deepEqual(drifted(sql, s, searchable as never), []); sql.db.close();
  }), { numRuns: 150, examples: [[[{ what: 'forget', n: 1, w: 'chai' }, { what: 'write', n: 1, w: 'chai' }, { what: 'undo', n: 0, w: 'chai' }]]] });
});
test('forgotten words are nowhere in the file: not in the record, the history, the index or a free page', () => {
  const file = join(dir, 'forget.db'), { sql, life } = fresh(file); life.store.commit('me', [note('a', 'saffron elephant'), note('b', 'plain')]); save(sql, life); life.store.commit('me', [{ ...life.store.thing('a'), text: 'saffron elephants twice' }]); save(sql, life);
  sql.transaction([{ sql: 'INSERT INTO file VALUES (?, ?)', args: ['a', new TextEncoder().encode('saffron scan')] }]);
  assert.ok(readFileSync(file).includes('saffron')); assert.equal(sql.all("SELECT rowid FROM words WHERE words MATCH 'text : \"saffron\"'").length, 1);
  life.store.forget('a', 'me'); save(sql, life); assert.equal(sql.all("SELECT rowid FROM words WHERE words MATCH 'text : \"saffron\"'").length, 0); sql.db.close();
  const raw = readFileSync(file); for (const w of ['saffron', 'elephant', 'saf', 'eph']) assert.ok(!raw.includes(w), w); assert.ok(raw.includes('plain'));
});
test('records written by a later Vidura are refused and left alone', () => {
  const file = join(dir, 'newer.db'), { sql, life } = fresh(file); life.store.commit('me', [note('a', 'x')]); save(sql, life); sql.run('PRAGMA user_version = 99'); sql.db.close(); const raw = readFileSync(file);
  assert.throws(() => load(nodeSql(file), () => 0, () => 'x'), Newer); assert.ok(readFileSync(file).equals(raw));
});
test('a failed write leaves the disk as it was, and unknown fields survive it all', () => {
  const { sql, life } = fresh(), odd = { ...note('a', 'x'), role: 'orbit', tilt: { deg: 23 } } as unknown as Thing; life.store.commit('me', [odd]); save(sql, life); const before = onDisk(sql); let n = 0;
  sql.step = () => { if (++n === 3) throw new Error('disk full'); }; life.store.commit('me', [note('b', 'y')]); assert.throws(() => save(sql, life)); assert.equal(onDisk(sql), before);
  assert.deepEqual(load(sql, () => 0, () => '').store.get('a'), odd);
});
test('what was taken away is not found, and is found again when that is undone', () => {
  const { sql, life } = fresh(), hits = () => sql.all("SELECT rowid FROM words WHERE words MATCH 'text : \"monsoon\"'").length; life.store.commit('me', [note('a', 'monsoon')]); save(sql, life); assert.equal(hits(), 1);
  const away = life.store.commit('me', [{ id: 'a', gone: true }]); save(sql, life); assert.equal(hits(), 0); life.store.undo(away.at, 'me'); save(sql, life); assert.equal(hits(), 1);
});
test('a snapshot that changes no record is still remembered as taken in', () => {
  const { sql, life } = fresh(), far = new Store('cccc', () => T0); life.store.forget('a', 'me'); save(sql, life); far.commit('me', [note('a', 'x')]);
  for (const p of mergeOf(far).parts()) mergeOf(life.store).join(p); save(sql, life); assert.equal(life.store.floor.size, 1); assert.equal(onDisk(sql), whole(life.store));
});
test('a device given a new number starts again with it, and its old rows of the log are gone', () => {
  const { sql, life } = fresh(), s = life.store; s.commit('me', [note('a', 'sent')]); const mine = s.commit('me', [note('b', 'not sent')]); save(sql, life);
  const [again] = s.renumber('bbbb', [mine]); save(sql, life);
  const back = load(sql, () => 0, () => 'cccc').store; assert.equal(back.device, 'bbbb'); assert.ok(back.log.has(again.at)); assert.ok(!back.log.has(mine.at)); assert.equal(whole(back), whole(s));
});
