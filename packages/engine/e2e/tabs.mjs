// node tabs.mjs chromium|webkit|firefox   Real tabs, one origin, real storage. After every step the rows are counted.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { serve } from './serve.mjs';

const kind = process.argv[2], server = await serve(0), url = `http://localhost:${server.address().port}/packages/engine/e2e/page.html`; let failed = 0;
/** Each line as it happens, so a run that hangs still shows how far it came. */
const say = (line) => process.stdout.write(`${line}\n`); say(kind);
const ctx = await playwright[kind].launchPersistentContext(mkdtempSync(join(tmpdir(), 'tabs-')));
const until = async (page, f, what, ms = 20_000) => { try { await page.waitForFunction(f, undefined, { timeout: ms }); } catch { throw new Error(`${what}. Status: ${JSON.stringify(await page.evaluate(() => [window.now, window.faults]))}`); } };
const ready = (p) => until(p, () => window.now?.ready === true, 'never became ready'), open = async () => { const p = await ctx.newPage(); await p.goto(url); await ready(p); return p; };
const rows = (p) => p.evaluate(() => window.rows()), pool = (p, m) => p.evaluate((x) => window.pool(x), m);
const step = async (name, f) => { const at = Date.now(); try { const note = await Promise.race([f(), new Promise((_, no) => setTimeout(no, 60_000, new Error('no end after a minute')))]); say(`ok    ${name}${note ? ` · ${note}` : ''} · ${Date.now() - at} ms`); } catch (e) { failed++; say(`FAIL  ${name}\n      ${String(e.message).slice(0, 700)}`); } };

let a, b;
await step('a first start is empty, says it is first, and keeps what is written', async () => { a = await open(); assert.equal((await a.evaluate(() => window.now)).first, true); assert.equal(await rows(a), 0); for (let i = 0; i < 5; i++) assert.ok((await a.evaluate((n) => window.write(`monsoon notes ${n}`), i)).ok); assert.equal(await rows(a), 5); });
await step('left by a link and opened again, five times', async () => { for (let i = 0; i < 5; i++) { await a.evaluate((u) => { location.href = u; }, `${url}?next=${i}`); await a.waitForURL(`**next=${i}`); await ready(a); assert.equal(await rows(a), 5); } });
await step('come back with the Back button', async () => { await a.evaluate(() => { window.mark = true; }); await a.goto(url.replace('page.html', 'none')); await a.goBack(); await ready(a); assert.equal(await rows(a), 5); return (await a.evaluate(() => window.mark && window.workers === 2)) ? 'the same page, with a new worker' : 'this browser drew the page afresh'; });
await step('ten reloads, and the rows are there each time', async () => { for (let i = 0; i < 10; i++) { await a.reload(); await ready(a); assert.equal(await rows(a), 5); } });
await step('a second tab gets the records, and the first one says they are elsewhere', async () => { b = await open(); assert.equal(await rows(b), 5); await until(a, () => window.now?.trouble === 'elsewhere', 'the first tab does not say so'); assert.ok((await b.evaluate(() => window.write('from b'))).ok); });
await step('back to the first tab: it asks, gets them, and has what the second wrote', async () => { await a.bringToFront(); await a.evaluate(() => window.dispatchEvent(new Event('focus'))); await ready(a); assert.equal(await rows(a), 6); });
await step('two tabs do not fight over the records', async () => { await a.evaluate(() => { window.turns = 0; window.engine.status(() => { window.turns++; }); }); await a.waitForTimeout(3000); assert.ok(await a.evaluate(() => window.turns) <= 2); });
await step('back in the first tab before the second has asked: the one that is looked at has the records, and keeps them (#56)', async () => {
  const look = (p) => p.evaluate(() => { window.dispatchEvent(new Event('focus')); }), c = await ctx.newPage(); let go = () => {}; const held = new Promise((y) => { go = y; });
  await c.route(/worker/, async (r) => { await held; await r.continue(); }); await c.goto(url, { waitUntil: 'commit' }); await c.waitForTimeout(500); await look(a); await a.waitForTimeout(100); go();
  await until(c, () => window.now?.trouble === 'elsewhere', 'the other one does not say where they are'); await a.waitForTimeout(3000); assert.equal((await a.evaluate(() => window.now)).trouble, undefined, 'the tab that is looked at lost them'); assert.equal(await rows(a), 6);
  await look(c); await ready(c); assert.equal(await rows(c), 6); await look(a); await ready(a); await c.close();
});
await step('a tab that is opened behind the others takes nothing from the one that is looked at, and gets the records when it is looked at', async () => {
  const c = await ctx.newPage(); await c.addInitScript(() => { window.seen = 'hidden'; Object.defineProperty(document, 'visibilityState', { get: () => window.seen }); }); await c.goto(url);
  await until(c, () => window.now?.trouble === 'elsewhere', 'the hidden one does not say where they are'); await a.waitForTimeout(2000); assert.equal((await a.evaluate(() => window.now)).trouble, undefined, 'a hidden tab took them');
  await c.evaluate(() => { window.seen = 'visible'; document.dispatchEvent(new Event('visibilitychange')); }); await ready(c); assert.equal(await rows(c), 6); await a.evaluate(() => window.dispatchEvent(new Event('focus'))); await ready(a); await c.close();
});
await step('the tab that holds them is closed, and the other goes on', async () => { await a.close(); await ready(b); assert.equal(await rows(b), 6); });
if (kind !== 'chromium') say('not tested here: a tab that crashes while it writes. Only Chromium can be made to crash.');
else await step('the tab that holds them crashes in the middle of writing, and nothing written is lost', async () => {
  const c = await open(); await c.evaluate(() => { window.done = 0; const on = async () => { if ((await window.write(`crash ${window.done}`)).ok) window.done++; void on(); }; void on(); }); await c.waitForTimeout(500); const wrote = await c.evaluate(() => window.done);
  const cdp = await ctx.newCDPSession(c); cdp.send('Page.crash').catch(() => {}); await b.waitForTimeout(500); await b.evaluate(() => window.dispatchEvent(new Event('focus'))); await ready(b); const n = await rows(b); assert.ok(n >= 6 + wrote, `${n} rows, at least ${6 + wrote} were confirmed`); await c.close().catch(() => {}); return `${wrote} writes confirmed before the crash, ${n - 6} found`; });
await step('the file holds no readable word', async () => { const r = await pool(b, { who: 'raw', cmd: 'raw', name: 'vault', words: ['monsoon', 'from b', 'SQLite format', 'CREATE TABLE'] }); assert.ok(r.ok, r.err); assert.ok(r.ok.bytes > 50_000); assert.deepEqual(r.ok.found, []); return `${r.ok.bytes} bytes looked at`; });
for (const careless of [false, true]) await step(careless ? 'without the option the encrypted build DOES delete the store when a start fails (so the option is needed)' : 'a start that fails leaves the store alone, and the next start finds every row', async () => {
  const name = careless ? 'careless' : 'careful', m = { name, careless }; const say = async (who, cmd) => { const r = await pool(b, { who: `${name}-${who}`, cmd, ...m }); if (r.err) throw new Error(r.err); return r.ok; };
  assert.equal(await say('one', 'open'), 0); await say('one', 'fill'); await say('one', 'pause');
  if (!careless) { await say('other', 'hold'); await assert.rejects(say('two', 'open')); await say('other', 'drop'); assert.equal(await say('two', 'open'), 3); await say('two', 'pause'); }
  await say('four', 'load'); await say('four', 'fail'); await assert.rejects(say('four', 'open')); assert.equal(await say('five', 'open'), careless ? 0 : 3); });
await step('records that were here and are gone: said, and not shown as a new start', async () => {
  await b.goto('about:blank'); const c = await ctx.newPage(); await c.goto(url.replace('page.html', 'none')); await c.evaluate(async () => { const d = await navigator.storage.getDirectory(); for (let i = 0; i < 100; i++) try { await d.removeEntry('.vault', { recursive: true }); return; } catch { await new Promise((r) => setTimeout(r, 50)); } throw new Error('could not remove'); });
  await c.goto(url); await ready(c); const s = await c.evaluate(() => window.now); assert.equal(s.trouble, 'lost'); assert.equal(s.first, false); assert.ok((await c.evaluate(() => window.write('again'))).ok); assert.equal((await c.evaluate(() => window.now)).trouble, undefined); b = c; });
await step('forget everything: empty, first again, and still so after a reload', async () => { await b.evaluate(async () => { await window.engine.run({ do: 'forgetEverything', sure: true }); return window.engine.run({ do: 'forgetEverything', sure: true, again: true }); }); await until(b, () => /^Gone/.test(window.ended ?? ''), 'it does not say that all is gone');
  // The page says the end and nothing else, so its worker makes nothing new behind it: no records, no key, no turn at the lock.
  await b.waitForTimeout(500); assert.deepEqual(await b.evaluate(async () => { const { held, pending } = await navigator.locks.query(); return [...held, ...pending].filter((l) => l.name === 'vidura-db').length; }), 0); assert.equal(await b.evaluate(() => window.rows().then(() => 'answered', () => 'refused')), 'refused');
  await b.reload(); await ready(b); const s = await b.evaluate(() => window.now); assert.equal(s.first, true); assert.equal(s.trouble, undefined); });
await ctx.close();
await step('a worker that does not load is said, and the page does not wait for ever', async () => { const br = await playwright[kind].launch(), p = await (await br.newContext()).newPage(); await p.goto(`${url}?broken`); await until(p, () => window.now?.trouble === 'broken', 'silent'); assert.equal(await p.evaluate(() => window.write('x').then(() => 'kept', (e) => e.message)), 'NotOpen'); await br.close(); });
if (kind !== 'chromium') say('not tested here: a disk that is full. Only Chromium can be told how much there is.');
else await step('a full disk: the line that a file was saved has room of its own, and without room there is no file', async () => {
  const br = await playwright[kind].launch(), c2 = await br.newContext(), p = await c2.newPage(); await p.goto(url); await ready(p); assert.ok((await p.evaluate(() => window.write('x'))).ok); await p.waitForTimeout(1000);
  const cdp = await c2.newCDPSession(p), used = await p.evaluate(async () => (await navigator.storage.estimate()).usage); await cdp.send('Storage.overrideQuotaForOrigin', { origin: new URL(url).origin, quotaSize: used });
  // Filled with words, as somebody would who wants the line to find no place.
  const fill = () => p.evaluate(async () => { let n = 0; for (const long of [20_000, 2000, 200, 20]) { let i = 0; while (i < 400 && (await window.write('y'.repeat(long - (long > 400 ? i : 0)))).ok) { i++; n++; } if (i === 400) return -1; } return n; }), filled = await fill(); assert.notEqual(filled, -1, 'it never got full'); const less = await pool(p, { who: 'less', cmd: 'less', bytes: 1 << 16 }); assert.ok(less.ok > 1 << 18, `there was ${less.ok ?? less.err} kept`); assert.notEqual(await fill(), -1, 'it never got full again');
  const save = () => p.evaluate(async () => { const d = await window.engine.run({ do: 'export', as: 'data' }); return d.file ? JSON.parse(new TextDecoder().decode(d.file.bytes)).records.filter((r) => r.id.startsWith('took:')).length : d.line; });
  // What is kept for the line is enough for some four hundred of them, and that many files take most of a minute. So all but a little of it is taken away, and filled as well. How many fit then
  // is still chance, because the database has room of its own between its rows: it goes on until one is refused.
  const got = [], end = Date.now() + 45_000; while (typeof got.at(-1) !== 'string') { assert.ok(Date.now() < end, `it never got full: ${got.length} files, each with its line`); const x = await save(); got.push(x); if (typeof x !== 'string') { assert.equal(x, got.length, 'a file, and no line about it'); } }
  assert.ok(got.length > 1, 'the first one had no room'); assert.match(got.at(-1), /no room.*made none/); await br.close(); return `${filled} entries filled it, then ${got.length - 1} files, each with its line, and then none`; });
await step('the very first start is cut off while the store lays out its places, after any of them: the next start is a first one, and keeps what is written', async () => {
  // The library lays them out one by one, and only where there is none at all. With a single one the records got it, their journal found no room, and every start after that said that the records could not be opened.
  for (let had = 1; had < 7; had++) {
    const own = await playwright[kind].launchPersistentContext(mkdtempSync(join(tmpdir(), 'cut-'))), p = await own.newPage(); await p.goto(url.replace('page.html', 'none'));
    await p.evaluate(async (n) => { let d = await navigator.storage.getDirectory(); for (const name of ['.vault', '.opaque']) d = await d.getDirectoryHandle(name, { create: true }); for (let i = 0; i < n; i++) await d.getFileHandle(`cut${i}`, { create: true }); }, had);
    await p.goto(url); await until(p, () => window.now?.ready || (window.now?.trouble && window.now.trouble !== 'elsewhere'), `with ${had}: neither ready nor in trouble`); const now = await p.evaluate(() => window.now); assert.deepEqual([now.ready, now.first, now.trouble], [true, true, undefined], `with ${had} there`);
    assert.ok((await p.evaluate(() => window.write('monsoon'))).ok); await p.reload(); await ready(p); assert.equal(await rows(p), 1); await own.close();
  }
});
await step('a private window works', async () => { const br = await playwright[kind].launch(), p = await (await br.newContext()).newPage(); await p.goto(url); await ready(p); assert.ok((await p.evaluate(() => window.write('x'))).ok); assert.equal(await rows(p), 1); const f = await p.evaluate(() => window.now.forgets); await br.close(); return f ? 'no private storage: it says that it keeps nothing' : 'this browser gives it storage and does not tell that it will be wiped'; });
server.close(); process.exit(failed ? 1 : 0);
