// Papers in a real browser, built as the app is built and served under the site's own rules. `node packages/money/e2e/run.mjs chromium` (webkit, firefox). In CI only.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { HEADERS } from '../../../apps/front/policy.ts';
import { accountPdf, cardPdf } from '../test/make/banks.ts';
import { month } from '../test/make/month.ts';
import { writePdf } from '../test/make/pdf-writer.ts';

const say = (s) => process.stdout.write(`${s}\n`), here = import.meta.dirname, out = join(here, 'dist');
await build({ root: here, base: './', logLevel: 'warn', worker: { format: 'es' }, build: { outDir: out, emptyOutDir: true, target: ['chrome144', 'safari18'] } });
mkdirSync(out, { recursive: true });
const m = month(), account = { ...m.account, txs: m.account.txs.map((t, i) => (i ? t : { ...t, words: 'UPI-राम किशन स्टोर-600000000105' })) }, lock = (how, password = 'MEER0703') => accountPdf(account, 'lined', { lock: { with: how, password } });
const flip = (b) => { b[Buffer.from(b).lastIndexOf('\nendstream') - 1] ^= 1; return b; };        // the last byte of a page's checksum
const files = { plain: accountPdf(account), damaged: flip(accountPdf(account)), rc4: lock('rc4-128'), aes128: lock('aes-128'), aes256: lock('aes-256'), locked: lock('aes-256', 'nobody knows'), card: cardPdf(m.card), bomb: writePdf({ pages: [{ words: [], raw: `BT /F1 9 Tf 1 0 0 1 9 700 Tm (${'A'.repeat(60_000_000)}) Tj ET` }] }) };
for (const [name, bytes] of Object.entries(files)) writeFileSync(join(out, `${name}.pdf`), bytes);
for (const f of readdirSync(join(out, 'assets'))) say(`${f} ${statSync(join(out, 'assets', f)).size} bytes, ${gzipSync(readFileSync(join(out, 'assets', f))).length} compressed`);

const kinds = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.pdf': 'application/pdf' }, { 'Strict-Transport-Security': _, ...headers } = HEADERS, asked = [];
const server = http.createServer((q, r) => { const path = normalize(new URL(q.url, 'http://x').pathname); asked.push(path); const file = path === '/' ? 'index.html' : path; try { const body = readFileSync(join(out, file)); r.writeHead(200, { ...headers, 'Content-Type': kinds[extname(file)] ?? 'text/plain' }).end(body); } catch { r.writeHead(404).end(); } });
await new Promise((ok) => server.listen(4179, ok));
if (process.argv[2]) {
  const { [process.argv[2]]: engine } = await import('playwright'), browser = await engine.launch(), page = await browser.newPage(), outside = [], said = [];
  page.on('request', (r) => { if (!/^(http:\/\/localhost:4179|data:|blob:)/.test(r.url())) outside.push(r.url()); }); page.on('console', (c) => said.push(c.text())); page.on('pageerror', (e) => said.push(String(e)));
  await page.goto('http://localhost:4179/'); await page.waitForFunction(() => window.told, null, { timeout: 60_000 }).catch(() => {}); const told = await page.evaluate(() => window.told); say(JSON.stringify({ told, said, asked: [...new Set(asked)] }, null, 1)); await browser.close();
  assert.ok(told && !told.fault, told?.fault ?? 'no answer'); assert.deepEqual(outside, []);
  for (const name of ['plain', 'damaged', 'rc4', 'aes128', 'aes256']) { assert.equal(told[name].damaged, name === 'damaged', `${name}: damaged`); assert.equal(told[name].ok, true, name); assert.equal(told[name].lines, account.txs.length); assert.equal(told[name].closing, 4_820_000); assert.ok(told[name].payees.includes('राम किशन स्टोर')); }
  assert.deepEqual([told.locked.ok, told.locked.why], [false, 'locked']); assert.equal(told.card.ok, true); assert.equal(told.bomb.ok, false); assert.ok(told.bomb.ms < 5000, `${told.bomb.ms} ms`);
  say('all as it should be');
}
server.close();
