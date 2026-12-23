// node silent.mjs chromium|webkit [words]   The browser leaves one question of the engine's thread without an answer, for ever. On the simulated iPhone it did so at the very first start (51313515923, 51369569937).
// A question that got no answer may never get one, but a new thread that asks again may (awake.mjs). So the engine begins again by itself, and says so meanwhile.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { serve } from './serve.mjs';

const kind = process.argv[2], only = process.argv[3] ?? '', PORT = 8821, server = await serve(PORT), url = `http://localhost:${PORT}/packages/engine/e2e/page.html?patience=${process.env.PATIENCE ?? 1500}`; let failed = 0;
process.stdout.write(`${kind}\n`); const never = 'new Promise(() => {})';
/** What is laid in front of the thread's own code. */
const QUIET = {
  'about its lock': `LockManager.prototype.request = () => ${never}; LockManager.prototype.query = () => ${never};`, 'about its small database': 'IDBFactory.prototype.open = () => ({});', 'about its folder': `StorageManager.prototype.getDirectory = () => ${never};`, 'about its files': `FileSystemFileHandle.prototype.createSyncAccessHandle = () => ${never};`,
};
/** `quiet`: how many threads get no answer. Each has a folder of its own: WebKit keeps nothing without one, and then nothing is asked. */
const open = async (code, quiet) => { const ctx = await playwright[kind].launchPersistentContext(mkdtempSync(join(tmpdir(), 'silent-'))), p = await ctx.newPage(); let n = 0; await p.route(/src\/worker\.ts$/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `${n++ < quiet ? code : ''}\n${await got.text()}` }); }); await p.goto(url); await p.evaluate(() => { window.said = 0; window.engine.status((s) => { if (s.trouble === 'silent') window.said++; }); }); return { p, ctx, threads: () => n }; };
const until = async (p, f, what, ms) => { try { await p.waitForFunction(f, undefined, { timeout: ms }); } catch { throw new Error(`${what}. Status: ${JSON.stringify(await p.evaluate(() => [window.now, window.faults, window.workers]))}`); } };
const test = async (name, f) => { if (!name.includes(only)) return; const at = Date.now(); try { const note = await f(); process.stdout.write(`ok    ${name}${note ? ` · ${note}` : ''} · ${Date.now() - at} ms\n`); } catch (e) { failed++; process.stdout.write(`FAIL  ${name}\n      ${String(e.message).slice(0, 500)}\n`); } };
const kept = async (p) => { assert.equal(await p.evaluate(() => window.said), 0, 'it was said for a moment'); assert.equal((await p.evaluate(() => window.now)).trouble, undefined); assert.equal(await p.evaluate(() => window.rows()), 1); };

await Promise.all(Object.entries(QUIET).map(([what, code]) => test(`the browser says nothing ${what}: the engine begins again, and what was written meanwhile is kept once`, async () => {
  const { p, ctx, threads } = await open(code, 1), wrote = p.evaluate(() => window.write('monsoon')); wrote.catch(() => {}); await until(p, () => window.now?.ready === true, 'never became ready', 25_000); assert.ok((await wrote).ok); await kept(p); assert.equal(threads(), 2); await ctx.close();
})));
await test('it stays silent: the page says so, asks again and again, and each time waits longer', async () => {
  const { p, ctx, threads } = await open(QUIET['about its lock'], 99); await until(p, () => window.now?.trouble === 'silent', 'it says nothing', 15_000); await p.waitForTimeout(9000); const n = threads(); assert.ok(n >= 2 && n <= 4, `${n} threads`); await ctx.close(); return `${n} threads in some ten seconds`;
});
await test('it answers late, but it does: the engine waits long enough at last', async () => {
  const { p, ctx, threads } = await open('const all = LockManager.prototype, { request, query } = all, later = (f) => async function (...a) { await new Promise((r) => { setTimeout(r, 4000); }); return f.apply(navigator.locks, a); }; all.request = later(request); all.query = later(query);', 99); await until(p, () => window.now?.ready === true, 'never became ready', 30_000); assert.equal(await p.evaluate(() => window.rows()), 0); const n = threads(); await ctx.close(); return `${n} threads`;
});
await test('another window holds the records and says nothing: that is no silence of the browser, and nothing begins again', async () => {
  const { p, ctx, threads } = await open('', 0); await until(p, () => window.now?.ready === true, 'never became ready', 15_000); const q = await ctx.newPage(); await p.evaluate(() => { window.engine.end({ ready: false }); });
  let n = 0; await q.route(/src\/worker\.ts$/, async (r) => { n++; await r.continue(); }); await q.addInitScript(() => { window.seen = 'hidden'; Object.defineProperty(document, 'visibilityState', { get: () => window.seen }); }); await q.goto(url); await q.waitForTimeout(7000); assert.equal(n, 1); assert.equal(threads(), 1); assert.notEqual((await q.evaluate(() => window.now))?.trouble, 'silent'); await ctx.close();
});
server.close(); process.exit(failed ? 1 : 0);
