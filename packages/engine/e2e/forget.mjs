// node forget.mjs chromium|webkit   "Forget everything" with several windows of one browser. Each case has a browser of its own and ends the same way:
// every window is closed, the browser is opened again, and it starts afresh and keeps what is written.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { serve } from './serve.mjs';

const kind = process.argv[2], only = process.argv[3] ?? '', port = kind === 'webkit' ? 8813 : 8812, server = await serve(port), url = `http://localhost:${port}/packages/engine/e2e/page.html`; let failed = 0;
const say = (line) => process.stdout.write(`${line}\n`); say(kind);
const until = async (page, f, what, ms = 20_000) => { try { await page.waitForFunction(f, undefined, { timeout: ms }); } catch { throw new Error(`${what}. Status: ${JSON.stringify(await page.evaluate(() => [window.now, window.faults, window.ended]))}`); } };
const ready = (p) => until(p, () => window.now?.ready === true, 'never became ready');
const front = async (p) => { await p.bringToFront(); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await ready(p); };
/** Not waited for: what is asked in a page may outlive this line. */
const forget = (p) => p.evaluate(() => { window.answer = undefined; window.engine.run({ do: 'forgetEverything', sure: true }).then((d) => { window.answer = d; }, (e) => { window.answer = { ok: false, line: e.message }; }); });
const answered = (p) => until(p, () => window.answer?.ok === true, 'no "gone"');
const ended = (p, what = 'a window does not say that all is gone') => until(p, () => /^Gone/.test(window.ended ?? ''), what);

async function one(name, f) {
  if (only && !name.includes(only)) return;
  const at = Date.now(), dir = mkdtempSync(join(tmpdir(), 'forget-')); let ctx = await playwright[kind].launchPersistentContext(dir);
  const open = async (wait = true) => { const p = await ctx.newPage(); await p.goto(url); if (wait) await ready(p); return p; };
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
const written = async (p, n = 3) => { for (let i = 0; i < n; i++) assert.ok((await p.evaluate((k) => window.write(`monsoon ${k}`), i)).ok); };

for (const n of [2, 3]) await one(`${n} windows, the others behind it`, async ({ open }) => {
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
for (const ms of [0, 5, 20, 60, 150]) await one(`the window that asked is closed ${ms} ms later`, async ({ open }) => {
  const b = await open(); await written(b); const a = await open();
  await forget(a); await a.waitForTimeout(ms); await a.close(); await ended(b);
});
await one('everything is closed halfway', async ({ open, ctx }) => {
  const b = await open(); await written(b); const a = await open();
  await forget(a); await until(a, () => window.wiping, 'the wiping never began'); await Promise.all(ctx().pages().map((p) => p.close()));
});
server.close(); process.exit(failed ? 1 : 0);
