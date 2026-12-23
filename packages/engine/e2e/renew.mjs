// node renew.mjs chromium|webkit|firefox [records]   The file of the records is written anew, as at the daily tidying. How long it takes, and that a stop in the middle of it loses nothing.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as playwright from 'playwright';
import { serve } from './serve.mjs';

const kind = process.argv[2], records = Number(process.argv[3] ?? 3000), server = await serve(8814), url = 'http://localhost:8814/packages/engine/e2e/renew.html', say = (line) => process.stdout.write(`${line}\n`);
const ctx = await playwright[kind].launchPersistentContext(mkdtempSync(join(tmpdir(), 'renew-')));
const open = async () => { const p = await ctx.newPage(); await p.goto(url); await p.waitForFunction(() => !!window.ask); return p; }, ask = async (p, m) => { const r = await p.evaluate((x) => window.ask(x), m); if (r.err) throw new Error(r.err); return r.ok; };
let p = await open(); await ask(p, { cmd: 'open' }); const had = await ask(p, { cmd: 'fill', records }); assert.equal(had.sound, 'ok'); assert.ok(had.forgotten > 0);
const took = await ask(p, { cmd: 'renew' }); say(`ok    ${kind}: ${had.rows} records, ${(had.bytes / 1e6).toFixed(1)} MB, written anew in ${took} ms`);
if (kind !== 'chromium') say('not tested here: a stop in the middle of it. Only Chromium can be made to crash.');
else {
  let cut = 0; for (let i = 0; i < 8; i++) {
    let done = false; const cdp = await ctx.newCDPSession(p); void ask(p, { cmd: 'renew' }).then(() => { done = true; }, () => {}); await new Promise((r) => { setTimeout(r, (took * (i + 1)) / 9); });
    cdp.send('Page.crash').catch(() => {}); if (!done) cut++; p = await open(); const now = await ask(p, { cmd: 'open' }); assert.deepEqual([now.rows, now.forgotten, now.sound], [had.rows, had.forgotten, 'ok'], `stopped after ${i + 1} ninths of it`);
  }
  assert.ok(cut >= 4, `only ${cut} of 8 were stopped before the end`); say(`ok    stopped in the middle of it ${cut} times: every record is there, and the file is sound`);
}
await ctx.close(); server.close(); process.exit(0);
