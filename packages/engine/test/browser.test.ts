import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { POOL, Unreadable, Vault } from '../src/browser.ts';
import type { PoolOptions, Sqlite } from '../vendor/sqlite3.mjs';

const root = new URL('../../../', import.meta.url), engine = new URL('../', import.meta.url);
test('the store is opened in one place, with both options that stop the library from deleting it', () => {
  assert.equal(POOL.preserveOnInitFailure, true); assert.equal(POOL.forceReinitIfPreviouslyFailed, true);
  const files = ['packages', 'apps', 'workers'].flatMap((d) => { try { return readdirSync(new URL(`${d}/`, root), { recursive: true }).map((f) => `${d}/${String(f)}`); } catch { return []; } }).filter((f) => /\.(ts|tsx|mjs|js)$/.test(f) && !/node_modules|\/vendor\/|\/dist\/|\/assets\/public\/|\/e2e\/|\/test\//.test(f));
  const calls = files.flatMap((f) => [...readFileSync(new URL(f, root), 'utf8').matchAll(/installOpfsSAHPoolVfs\(([^)]*)\)/g)].map((m) => `${f}: ${m[1]}`)); assert.deepEqual(calls, ['packages/engine/src/browser.ts: POOL']);
});
/** A stand-in for the library: the first starts fail, as after a reload. */
function lib(fails: number, code?: number) {
  const seen: PoolOptions[] = [], dbs: string[] = [], room: number[] = []; let left = fails, gone = 0;
  const s = { installOpfsSAHPoolVfs: async (o: PoolOptions) => { seen.push(o); if (left-- > 0) throw new Error('busy'); return { isPaused: () => false, pauseVfs() {}, unpauseVfs: async () => {}, getFileNames: () => [], unlink: () => { gone++; return true; }, wipeFiles: async () => { gone++; }, reserveMinimumCapacity: async (n: number) => { room.push(n); return n; } }; }, capi: { sqlite3mc_vfs_create: () => 0 },
    oo1: { DB: class { constructor(o: { filename: string }) { dbs.push(o.filename); } exec() { return []; } prepare() { throw new Error(); } selectValue() { if (code) throw Object.assign(new Error('x'), { resultCode: code }); return 0; } close() {} } } } as unknown as Sqlite; return { s, seen, dbs, room, gone: () => gone };
}
test('a start that fails is tried again every 50 ms with the same options, and then given up without an empty store', async () => {
  const waits: number[] = [], wait = async (ms: number) => { waits.push(ms); }, key = new Uint8Array(32), good = lib(3); await new Vault(good.s).open(key, { wait }); assert.deepEqual(waits, [50, 50, 50]); assert.ok(good.seen.every((o) => o === POOL));
  const never = lib(1e9); await assert.rejects(new Vault(never.s).open(key, { wait, seconds: 1 }), /busy/); assert.equal(never.seen.length, 21); assert.equal(never.dbs.length, 0);
});
test('before the records are opened the store has all its places, also when the very first start was cut off between them', async () => {
  const l = lib(0), v = new Vault(l.s); (await v.open(new Uint8Array(32))).close(); assert.deepEqual(l.room, [POOL.initialCapacity]); assert.ok(POOL.initialCapacity! >= 2, 'the records and their journal'); await v.open(new Uint8Array(32)); assert.equal(l.room.length, 2, 'at every start');
});
test('a file this key does not open is reported at once and not written over', async () => { const l = lib(0, 26); await assert.rejects(new Vault(l.s).open(new Uint8Array(32), { wait: async () => assert.fail('no second try') }), Unreadable); assert.equal(l.dbs[0], '/vault.db'); assert.equal(new Set(l.dbs).size, l.dbs.length, 'each is tried once'); assert.equal(l.gone(), 0, 'and none is removed'); });
test('the vendored library is the release it says it is', () => { const note = readFileSync(new URL('vendor/README.md', engine), 'utf8'); for (const f of ['sqlite3.mjs', 'sqlite3.wasm']) assert.ok(note.includes(createHash('sha256').update(readFileSync(new URL(`vendor/${f}`, engine))).digest('hex')), f); });
