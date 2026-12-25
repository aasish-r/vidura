// What is left out of SQLite when the app is built (tools/sqlite.ts): only what we never start, and what is left does all that the engine asks of it.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { slim } from '../tools/sqlite.ts';

const from = path.resolve(import.meta.dirname, '../../../packages/engine/vendor'), whole = readFileSync(path.join(from, 'sqlite3.mjs'), 'utf8');
type Lib = { oo1: { DB: new (f: string) => { exec(o: unknown): unknown; close(): void } }; capi: Record<string, unknown> };
const opened = async (code: string): Promise<Lib> => {
  const dir = mkdtempSync(path.join(tmpdir(), 'sqlite-')), file = path.join(dir, 'sqlite3.mjs'); writeFileSync(file, code);
  // A browser's thread, as far as the library looks.
  try { const { default: init } = await import(pathToFileURL(file).href) as { default: (o: object) => Promise<Lib> }; (globalThis as Record<string, unknown>).sqlite3ApiConfig = { disable: { vfs: { opfs: true, 'opfs-wl': true, kvvfs: true } }, warn() {}, error() {}, log() {}, debug() {} }; const bytes = readFileSync(path.join(from, 'sqlite3.wasm')); return await init({ print() {}, printErr() {}, instantiateWasm(imports: WebAssembly.Imports, done: (i: WebAssembly.Instance, m: WebAssembly.Module) => void) { void WebAssembly.compile(bytes).then(async (m) => { done(await WebAssembly.instantiate(m, imports), m); }); } }); } finally { rmSync(dir, { recursive: true, force: true }); }
};
test('the parts that no phone needs are gone, and the one way of keeping files that we use is there', () => {
  const less = slim(whole); assert.ok(whole.length - less.length > 80_000, `${whole.length - less.length} letters less`); for (const w of ['initWorker1API', 'sqlite3.opfs = ', 'JsStorageDb = ', 'sqlite3.vtab = ']) assert.ok(!less.includes(w), w); assert.ok(less.includes('sqlite3.installOpfsSAHPoolVfs = '));
  assert.ok(!less.includes("Module['_sqlite3_open']")); assert.throws(() => slim(whole.replace('sqlite3.installOpfsSAHPoolVfs = ', 'sqlite3.x = _sqlite3_open; sqlite3.installOpfsSAHPoolVfs = ')), /_sqlite3_open is used by its second name/);
});
test('a library that is not the one we know stops the build', () => { assert.throws(() => slim(whole.replace('sqlite3.vtab = vtab;', '')), /SQLite/); assert.throws(() => slim('nothing')); });
test('what is left gives what the whole one gives: every call and every number of it, and the same answers', async () => {
  const [a, b] = [await opened(whole), await opened(slim(whole))], names = (l: Lib) => Object.keys(l.capi).sort(); assert.deepEqual(names(a).filter((n) => !names(b).includes(n)), []);
  const ask = (l: Lib) => { const db = new l.oo1.DB(':memory:'), out = ['PRAGMA cipher = \'chacha20\'', "CREATE VIRTUAL TABLE w USING fts5(t, tokenize = 'trigram')", "INSERT INTO w VALUES ('the lake house'), ('a bus')", 'CREATE TABLE r(n INTEGER PRIMARY KEY, b TEXT) ', "INSERT INTO r VALUES (1, '{\"a\":[1,2]}')"].map((sql) => { db.exec(sql); return sql; }); const rows = ["SELECT t FROM w WHERE w MATCH 'lake'", "SELECT json_extract(b, '$.a[1]') AS x, json_quote('é') AS q FROM r", 'SELECT sqlite_version() AS v, sqlite3mc_version() AS m', "SELECT value FROM json_each('[3,4]')"].map((sql) => db.exec({ sql, rowMode: 'object', returnValue: 'resultRows' })); assert.throws(() => db.exec('SELECT nothing')); db.close(); return JSON.stringify([out.length, rows]); };
  assert.equal(ask(b), ask(a));
});
