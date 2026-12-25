// The search that says "the server can read nothing" must find words when they are there. Otherwise its answer means nothing.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { lies, search } from '../e2e/world/search.ts';

const WORDS = 'Water the plants', around = (b: Uint8Array | string, k = 0) => Buffer.concat([randomBytes(200 + k), Buffer.from(b), randomBytes(99)]);
test('words in a row are found as text, as base64 wherever it begins, and squeezed; locked words are not', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'search-')), db = new DatabaseSync(path.join(dir, 'one.sqlite')); t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });
  db.exec('PRAGMA journal_mode = WAL; CREATE TABLE log (box BLOB); CREATE TABLE alarm (at INTEGER); INSERT INTO alarm VALUES (1797999084635000000)'); const put = (b: Uint8Array) => { db.exec('DELETE FROM log; VACUUM; PRAGMA wal_checkpoint(TRUNCATE)'); db.prepare('INSERT INTO log VALUES (?)').run(b); return search(dir, WORDS); };
  const locked = randomBytes(1024); assert.deepEqual(put(locked), []); assert.ok(lies(dir, 'log', locked.subarray(0, 24))); assert.ok(!lies(dir, 'log', randomBytes(24))); assert.ok(!lies(dir, 'other', locked.subarray(0, 24)));
  assert.deepEqual(put(around(WORDS)), ['text']); assert.deepEqual(put(around(Buffer.from(WORDS, 'utf16le'))), ['text']); assert.deepEqual(put(around(Buffer.from(WORDS).toString('hex'))), ['hex']);
  for (const before of ['', 'a', 'ab', 'abc']) for (const how of ['base64', 'base64url'] as const) assert.deepEqual(put(around(Buffer.from(`${before}${WORDS} and more`).toString(how))), ['base64'], `${how} after "${before}"`);
  for (const k of [0, 1, 7]) assert.deepEqual(put(around(deflateRawSync(Buffer.from(`{"name":"${WORDS}","by":"me","made":"2026-12-17"}`.repeat(3))), k)), ['squeezed']);
});
test('bytes that happen to look like the beginning of something stored and not squeezed do not make plain words into squeezed ones', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'search-')), db = new DatabaseSync(path.join(dir, 'one.sqlite')); t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); }); db.exec('CREATE TABLE log (box BLOB)');
  // Two bits that say "stored", then a length and the same length turned round. After them the bytes come out as they lie. Among random bytes that is there now and then.
  const head = Buffer.from([0x00, 0xff, 0x0f, 0x00, 0xf0]), put = (...all: (Uint8Array | string)[]) => { db.exec('DELETE FROM log; VACUUM'); for (const b of all) db.prepare('INSERT INTO log VALUES (?)').run(Buffer.from(b as string)); return search(dir, WORDS); }, squeezed = deflateRawSync(Buffer.from(`{"name":"${WORDS}"}`.repeat(3)));
  assert.deepEqual(put(Buffer.concat([head, around(WORDS)])), ['text']); assert.deepEqual(put(Buffer.concat([head, around(Buffer.from(WORDS).toString('base64'))])), ['base64']);
  assert.deepEqual(put(Buffer.concat([head, around(WORDS)]), squeezed), ['squeezed', 'text'], 'squeezed beside it is still found'); assert.deepEqual(put(squeezed), ['squeezed']);
});
test('the server tidies up while its disk is read: what moved out of the journal meanwhile is found all the same', () => {
  // The words lie in the journal only. After the first file has been read, SQLite writes them into the main file and takes the journal away.
  const dir = mkdtempSync(path.join(tmpdir(), 'vidura-tidy-'));
  try {
    const db = new DatabaseSync(path.join(dir, 'a.sqlite')); db.exec("PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; CREATE TABLE log (box BLOB); INSERT INTO log VALUES ('nothing')"); db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    db.prepare('INSERT INTO log VALUES (?)').run(Buffer.from('Call the bank today')); assert.ok(!readFileSync(path.join(dir, 'a.sqlite')).includes('Call the bank'));
    let read = 0; assert.deepEqual(search(dir, 'Call the bank', () => { if (++read === 1) db.close(); }), ['text']); assert.ok(read > 1); assert.deepEqual(readdirSync(dir), ['a.sqlite']);
    // A disk that never holds still is not called clean.
    let n = 0; assert.throws(() => search(dir, 'Call the bank', () => { writeFileSync(path.join(dir, 'busy'), 'x'.repeat(++n)); }), /never held still/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
