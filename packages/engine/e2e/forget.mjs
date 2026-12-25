// node forget.mjs chromium|webkit   "Forget everything" with several windows of one browser. Each case has a browser of its own and ends the same way:
// every window is closed, the browser is opened again, and it starts afresh and keeps what is written.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { serve } from './serve.mjs';

const kind = process.argv[2], only = process.argv[3] ?? '', server = await serve(0), url = `http://localhost:${server.address().port}/packages/engine/e2e/page.html`; let failed = 0, ran = 0;
const say = (line) => process.stdout.write(`${line}\n`); say(kind);
const until = async (page, f, what, ms = 20_000) => { try { await page.waitForFunction(f, undefined, { timeout: ms }); } catch { throw new Error(`${what}. Status: ${JSON.stringify(await page.evaluate(() => [window.now, window.faults, window.ended]))}`); } };
const ready = (p) => until(p, () => window.now?.ready === true, 'never became ready');
const front = async (p) => { await p.bringToFront(); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await ready(p); };
/** Not waited for: what is asked in a page may outlive this line. */
const forget = (p) => p.evaluate(() => { window.answer = undefined; window.engine.run({ do: 'forgetEverything', sure: true }).then(() => window.engine.run({ do: 'forgetEverything', sure: true, again: true })).then((d) => { window.answer = d; }, (e) => { window.answer = { ok: false, line: e.message }; }); });
const answered = (p) => until(p, () => window.answer?.ok === true, 'no "gone"');
const ended = (p, what = 'a window does not say that all is gone') => until(p, () => /^Gone/.test(window.ended ?? ''), what);

async function one(name, f) {
  if (only && !name.includes(only)) return; ran++;
  const at = Date.now(), dir = mkdtempSync(join(tmpdir(), 'forget-')); let ctx = await playwright[kind].launchPersistentContext(dir);
  const open = async (wait = true, before) => { const p = await ctx.newPage(); if (before) await p.addInitScript(before); await p.goto(url); if (wait) await ready(p); return p; };
  const again = async () => {
    for (const p of ctx.pages()) await p.close().catch(() => {}); await ctx.close(); ctx = await playwright[kind].launchPersistentContext(dir);
    const p = await open(false); await until(p, () => window.now?.ready || (window.now?.trouble && !['forgetting', 'elsewhere'].includes(window.now.trouble)) || window.ended, 'nothing after opening again');
    if (await p.evaluate(() => !!window.ended)) { await p.reload(); await ready(p); }
    const s = await p.evaluate(() => window.now); assert.equal(s.trouble, undefined, `opened again it says "${s.trouble}"`); assert.equal(s.first, true, 'it is not a new beginning');
    assert.equal(await p.evaluate(() => window.rows()), 0); assert.ok((await p.evaluate(() => window.write('afterwards'))).ok); await p.reload(); await ready(p); assert.equal(await p.evaluate(() => window.rows()), 1, 'what was written afterwards is kept');
  };
  try {
    await Promise.race([(async () => { await f({ open, ctx: () => ctx }); await again(); })(), new Promise((_, no) => { setTimeout(no, 90_000, new Error('no end')); })]);
    say(`ok    ${name} · ${Date.now() - at} ms`);
  } catch (e) { failed++; say(`FAIL  ${name}\n      ${String(e.message).slice(0, 600)}`); }
  await ctx.close().catch(() => {});
}
/** As in src/saved.ts: from here on the days around today are shown before the rest is read. */
const MANY = 3000;
const rows = (p) => p.evaluate(() => window.rows());
/** A page of the same place without an engine, to do what a browser or an older day may have done. */
const bare = async (ctx) => { const p = await ctx().newPage(); await p.goto(url.replace('page.html', 'none')); return p; };
const beside = (p, work, arg) => p.evaluate(([w, a]) => new Promise((ok, no) => { const o = indexedDB.open('vidura'); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('beside', 'readwrite'), s = t.objectStore('beside'); let out; const g = s.get(a ?? 'key'); g.onsuccess = () => { out = !!g.result; if (w === 'lose the key') { window.lost = g.result; s.delete('key'); s.delete('life'); } if (w === 'asked') { s.clear(); s.put('Gone from this device now.', 'forgetting'); } if (w === 'bring the key back') s.put(window.lost, 'key'); }; t.oncomplete = () => { o.result.close(); ok(out); }; }; }), [work, arg]);
/** All that lies in this browser for Vidura: what stands beside the records, and the bytes of every file of the store. */
const lies = (p) => p.evaluate(async () => {
  const names = await new Promise((ok, no) => { const o = indexedDB.open('vidura'); o.onerror = () => no(o.error); o.onsuccess = () => { const g = o.result.transaction('beside').objectStore('beside').getAllKeys(); g.onsuccess = () => { o.result.close(); ok(g.result); }; }; });
  let files = 0; const walk = async (d) => { for await (const h of d.values()) if (h.kind === 'directory') await walk(h); else { const f = await h.getFile(), b = new Uint8Array(await f.arrayBuffer()); files += b.subarray(4096).some((x) => x) ? 1 : 0; } }; await walk(await navigator.storage.getDirectory());
  return { names, files };
});
const written = async (p, n = 3) => { for (let i = 0; i < n; i++) assert.ok((await p.evaluate((k) => window.write(`monsoon ${k}`), i)).ok); };

for (const n of [2, 3]) await one(n === 2 ? '2 windows, the other behind it' : '3 windows, the others behind it', async ({ open }) => {
  const others = []; for (let i = 1; i < n; i++) { const p = await open(); await written(p); others.push(p); }
  const a = await open(); await forget(a); await answered(a); for (const p of [a, ...others]) await ended(p);
});
await one('the other window is in the middle of writing', async ({ open }) => {
  const b = await open(); await written(b); const a = await open();
  await b.evaluate(() => { const on = () => { for (let i = 0; i < 20; i++) window.write(`more ${i}`).catch(() => {}); setTimeout(on, 5); }; on(); });
  await forget(a); await answered(a); await ended(a); await ended(b);
});
await one('a window is opened while the wiping runs', async ({ open }) => {
  const b = await open(); await written(b); const a = await open();
  await forget(a); const c = await open(false); await answered(a); await ended(a); await ended(b);
  await until(c, () => window.ended || window.now?.ready, 'the new window neither ends nor begins'); assert.notEqual(await c.evaluate(() => window.now?.trouble), 'unreadable');
});
await one('a window that waits its turn while the wiping runs begins afresh, and the one that asked for it takes nothing back', async ({ open, ctx }) => {
  // The wiping is held open until the new window stands in the queue for the records. By itself that takes some forty milliseconds, and was met once in hundreds of runs.
  const b = await open(); await written(b); const c = await bare(ctx); await c.evaluate(() => new Promise((ok) => { void navigator.locks.request('vidura-windows', { mode: 'shared' }, () => { ok(); return new Promise(() => {}); }); }));
  const a = await open(); await forget(a); await until(b, () => window.wiping, 'the wiping never began'); await c.evaluate((name) => { window.asks = 0; new BroadcastChannel(name).onmessage = (e) => { if (e.data === 'please') window.asks++; }; }, 'vidura-db'); const n = await open(false);
  for (let left = 100; !await c.evaluate(async () => window.asks > 0 && (await navigator.locks.query()).pending.some((l) => l.name === 'vidura-db')); left--) { assert.ok(left, 'the new window does not wait for the records'); await c.waitForTimeout(50); } await c.close();
  await answered(a); await ended(a); await ended(b); await until(n, () => window.now?.ready, 'the new window never begins');
  await n.waitForTimeout(1500); assert.deepEqual(await n.evaluate(() => [window.now.ready, window.now.trouble]), [true, undefined], 'the records were taken from it again'); assert.equal(await rows(n), 0);
  // Somebody looks at the window that has ended. It holds nothing and wants nothing.
  // The new one gets them back within a moment, so every state it passes through is noted, and not only the last.
  await n.evaluate((name) => { window.asks = 0; new BroadcastChannel(name).onmessage = (e) => { if (e.data === 'please') window.asks++; }; }, 'vidura-db'); await n.evaluate(() => { window.lost = []; window.engine.status((s) => { if (s.trouble) window.lost.push(s.trouble); }); });
  await a.bringToFront(); await a.evaluate(() => window.dispatchEvent(new Event('focus'))); await n.waitForTimeout(500); assert.deepEqual(await n.evaluate(() => window.lost), [], 'the new window was without its records for a moment'); assert.equal(await n.evaluate(() => window.asks), 0, 'a window that has ended asks for the records'); assert.deepEqual(await n.evaluate(async () => (await navigator.locks.query()).pending.map((l) => l.name)), [], 'it waits for another turn'); assert.equal(await n.evaluate(() => window.now.ready), true, 'a window that has ended took the records');
  assert.equal(await a.evaluate(() => Promise.race([window.rows().then(() => 'answered', () => 'refused'), new Promise((r) => { setTimeout(r, 3000, 'left waiting'); })])), 'refused');
});
for (const ms of [0, 5, 20, 60, 150]) await one(`the window that asked is closed ${ms} ms later`, async ({ open }) => {
  const b = await open(); await written(b); const a = await open();
  await forget(a); await a.waitForTimeout(ms); await a.close();
  // Closed before its request left it, nothing was forgotten. All or nothing, and never something between.
  await until(b, () => window.ended || (window.now?.ready && !window.wiping), 'neither the end nor the records'); if (await b.evaluate(() => !!window.ended)) return;
  assert.equal(await rows(b), 3, 'nothing was forgotten, so all is there'); await forget(b); await answered(b); await ended(b);
});
await one('everything is closed halfway', async ({ open, ctx }) => {
  const b = await open(); await written(b); const a = await open();
  await forget(a); await until(a, () => window.wiping, 'the wiping never began'); await Promise.all(ctx().pages().map((p) => p.close()));
});
await one('a window that cannot let go is waited for, and that is said', async ({ open, ctx }) => {
  const b = await open(); await written(b); const c = await bare(ctx); await c.evaluate(() => new Promise((ok) => { void navigator.locks.request('vidura-windows', { mode: 'shared' }, () => { ok(); return new Promise(() => {}); }); }));
  const a = await open(); await forget(a); for (const p of [a, b]) await until(p, () => window.now?.trouble === 'held', 'it is not said that one window holds on');
  assert.equal(await a.evaluate(() => window.answer ?? window.ended), undefined, '"gone" was said too early'); assert.equal(await b.evaluate(() => window.ended), undefined);
  await c.close(); await answered(a); await ended(a); await ended(b);
});
await one('after the end nothing lies in this browser, and no window that was there brings anything back', async ({ open, ctx }) => {
  const b = await open(); await written(b); const a = await open(), p = await bare(ctx); const before = await lies(p); assert.ok(before.names.includes('key') && before.files > 0, JSON.stringify(before));
  await forget(a); await answered(a); await ended(a); await ended(b);
  // Long enough for a window to begin again unseen, and both are looked at once more.
  for (const x of [a, b]) { await x.bringToFront(); await x.evaluate(() => window.dispatchEvent(new Event('focus'))); await x.waitForTimeout(700); }
  assert.deepEqual(await lies(p), { names: [], files: 0 });
});
/** The engine of this window is slow: the first look is there with today, and "ready" does not come. Only then does a page still hold the day that came along. */
const slowly = () => { const real = Worker.prototype.addEventListener; Worker.prototype.addEventListener = function (type, f, ...more) { return real.call(this, type, type !== 'message' ? f : (e) => { if (e.data?.k === 'ahead') window.came = e.data.day; if (e.data?.k !== 'draw' || !(window.came || e.data.out?.ready) || e.data.out?.ready === false) f(e); }, ...more); }; };
await one('everything is forgotten in one window, and today is opened in another in the same second: it draws nothing', async ({ open }) => {
  // Only where there are thousands of records does a day come along before the rest is read. Notes will do, all of them at once.
  const a = await open(); assert.ok(await a.evaluate(async (n) => { let ok = true; for (let i = 0; i < n; i += 100) for (const d of await Promise.all(Array.from({ length: 100 }, (_, k) => window.write(`monsoon ${i + k}`)))) ok &&= d.ok; return ok; }, MANY)); const b = await open(false, slowly); await until(b, () => window.came, 'today never came along with the first look');
  const today = (p) => p.evaluate(() => { window.drew = 0; window.engine.watch('day', { day: window.came }, () => { window.drew++; }); return new Promise((r) => { setTimeout(() => r(window.drew), 300); }); });
  assert.equal(await today(b), 1, 'before that it is drawn at once');
  await a.evaluate(() => window.dispatchEvent(new Event('focus'))); await forget(a); await until(b, () => ['forgetting', 'held'].includes(window.now?.trouble) || window.ended, 'it does not hear of it');
  assert.equal(await today(b), 0, 'the day of before is drawn again'); await answered(a); await ended(a); await ended(b); assert.equal(await today(b), 0, 'also after the end');
});
await one('a window reads the key anew at each of its turns', async ({ open, ctx }) => {
  // b has had a turn, and waits for the next one while a has the records. Nobody tells it that everything beside them went meanwhile: only reading shows it.
  const b = await open(); await written(b); const p = await bare(ctx), a = await open(); await until(b, () => window.now?.trouble === 'elsewhere', 'it did not let go of the records'); assert.equal(await rows(a), 3);
  assert.ok(await beside(p, 'asked')); assert.equal(await b.evaluate(() => window.ended), undefined); await a.close();
  await until(b, () => window.ended || window.now?.ready, 'it never had its turn'); assert.match(await b.evaluate(() => window.ended ?? 'it goes on with the key it had'), /^Gone/);
});
await one('a window that slept finds out when it wakes', async ({ open }) => {
  // A page that sleeps hears nothing of what the others say.
  const b = await open(true, () => { const Real = BroadcastChannel; window.BroadcastChannel = class extends Real { set onmessage(f) { this.addEventListener('message', (e) => { if (!window.asleep) f(e); }); } }; });
  await written(b); await b.evaluate(() => { window.asleep = true; window.dispatchEvent(new Event('pagehide')); });
  const a = await open(); assert.equal(await rows(a), 3); await forget(a); await answered(a); await ended(a);
  assert.equal(await b.evaluate(() => window.ended), undefined); await b.evaluate(() => { window.asleep = false; window.dispatchEvent(new Event('pageshow')); }); await ended(b, 'the one that slept goes on with what is gone');
});
await one('a store that no key opens, after a wiping that was asked for, is removed', async ({ open, ctx }) => {
  const a = await open(); await written(a); await a.close(); const p = await bare(ctx); assert.ok(await beside(p, 'asked')); await p.close();
  const b = await open(false); await ended(b); await b.reload(); await ready(b); assert.equal(await rows(b), 0);
});
await one('a store that no key opens, and nobody asked to forget, is left as it is', async ({ open, ctx }) => {
  const a = await open(); await written(a); await a.close(); const p = await bare(ctx); assert.ok(await beside(p, 'lose the key'));
  let b; for (let i = 0; i < 2; i++) { b = await open(); const s = await b.evaluate(() => window.now); assert.equal(s.trouble, 'unreadable'); assert.equal(s.first, false); await b.close(); }
  await beside(p, 'bring the key back'); b = await open(); assert.equal(await rows(b), 3, 'nothing of it was touched'); assert.equal(await b.evaluate(() => window.now.trouble), undefined); await b.close();
  await beside(p, 'lose the key'); await p.close(); b = await open();
  // What comes back meanwhile stands beside it, and is there the next time.
  assert.ok((await b.evaluate(() => window.write('back again'))).ok); await b.reload(); await ready(b); assert.equal(await rows(b), 1); assert.equal(await b.evaluate(() => window.now.trouble), undefined);
  await forget(b); await answered(b); await ended(b);
});
await one('the files are taken away from an open page: what was not written is not shown, the page says so, and it goes on by itself when they are back', async ({ open }) => {
  const p = await open(true, () => { window.takeable = true; }); assert.ok((await p.evaluate(() => window.write('monsoon'))).ok);
  const drawn = await p.evaluate(() => { window.drawn = []; window.engine.watch('notes', {}, (v) => { window.drawn.push(JSON.stringify(v)); }); return new Promise((r) => { setTimeout(() => r(window.drawn.at(-1)), 300); }); }), last = () => p.evaluate(() => window.drawn.at(-1)); assert.match(drawn, /monsoon/);
  await p.evaluate(() => window.away(true)); const said = await p.evaluate(() => window.write('never kept')); assert.deepEqual([said.ok, said.line], [false, 'I could not write that down. Nothing was changed.']); assert.equal(await last(), drawn, 'it was shown');
  // Whatever is asked now waits, and the page says what is so.
  await p.evaluate(() => { window.later = window.write('asked meanwhile'); }); await until(p, () => window.now?.trouble === 'broken', 'it does not say that the records are not to be had', 5000); assert.equal(await last(), drawn);
  await p.evaluate(() => window.away(false)); await ready(p); assert.ok((await p.evaluate(() => window.later)).ok, 'what was asked meanwhile is done once they are back'); assert.equal(await rows(p), 2); assert.equal(await p.evaluate(() => window.workers), 1);
  await p.reload(); await ready(p); assert.equal(await rows(p), 2); await forget(p); await answered(p); await ended(p);
});
if (!ran) { say(`There is no case with "${only}"`); failed++; }
server.close(); process.exit(failed ? 1 : 0);
