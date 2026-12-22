// The search that says "the server can read nothing" must find words when they are there. Otherwise its answer means nothing.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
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
