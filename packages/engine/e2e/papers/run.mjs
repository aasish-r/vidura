// The whole way in a real browser: a built page under the site's rules, the engine in its worker, a third thread for the paper, and the records after a reload. In CI only.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { build } from 'vite';
import { accountPdf, month } from '@vidura/money/fixtures';
import { writePdf } from '../../../money/test/make/pdf-writer.ts';
import { HEADERS } from '../../../../apps/front/policy.ts';

const say = (s) => process.stdout.write(`${s}\n`), here = import.meta.dirname, out = join(here, 'dist');
await build({ root: here, base: './', logLevel: 'warn', worker: { format: 'es' }, build: { outDir: out, emptyOutDir: true, target: ['chrome144', 'safari18'] } });
mkdirSync(out, { recursive: true }); const m = month(), flip = (b) => { b[Buffer.from(b).lastIndexOf('\nendstream') - 1] ^= 1; return b; };
writeFileSync(join(out, 'good.pdf'), accountPdf(m.account)); writeFileSync(join(out, 'damaged.pdf'), flip(accountPdf(m.account)));
// One that takes its time.
writeFileSync(join(out, 'slow.pdf'), writePdf({ pages: [{ words: [], raw: `BT /F1 9 Tf 1 0 0 1 9 700 Tm (${'A'.repeat(60_000_000)}) Tj ET` }] }));

const kinds = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.pdf': 'application/pdf', '.wasm': 'application/wasm' }, { 'Strict-Transport-Security': _, ...headers } = HEADERS;
const server = http.createServer((q, r) => { const path = normalize(new URL(q.url, 'http://x').pathname), file = path === '/' ? 'index.html' : path; try { const body = readFileSync(join(out, file)); r.writeHead(200, { ...headers, 'content-type': kinds[extname(file)] ?? 'text/plain' }).end(body); } catch { r.writeHead(404, headers).end(); } });
await new Promise((ok) => server.listen(0, ok)); const base = `http://localhost:${server.address().port}`;
if (process.argv[2]) {
  // A profile on disk: Playwright's plain windows are private ones, and in WebKit those keep nothing.
  const { [process.argv[2]]: engine } = await import('playwright'), browser = await engine.launchPersistentContext(mkdtempSync(join(tmpdir(), 'papers-'))), said = [], outside = []; let page = await browser.newPage();
  const hears = () => { page.on('crash', () => said.push('the page is gone')); page.on('console', (c) => said.push(c.text())); page.on('pageerror', (x) => said.push(String(x))); page.on('request', (r) => { if (![base, 'data:', 'blob:'].some((x) => r.url().startsWith(x))) outside.push(r.url()); }); page.setDefaultTimeout(60_000); }; hears();
  const open = async () => { await page.goto(`${base}/`); await page.waitForFunction(() => window.now?.ready); };
  try {
    await open(); assert.equal(await page.evaluate(() => window.now.forgets), undefined); const d = await page.evaluate(() => window.hand('good.pdf')); say(JSON.stringify(d)); assert.ok(d.ok && d.change, 'it was not filed'); assert.equal(d.line, `${m.account.txs.length} entries. All are new.`);
    const have = await page.evaluate(() => window.money()); assert.match(JSON.stringify(have), /₹48,200/);
    await open(); assert.deepEqual(await page.evaluate(() => window.money()), have, 'after a reload'); assert.equal((await page.evaluate(() => window.hand('good.pdf'))).line, 'I have this paper already.');
    const q = await page.evaluate(async () => { const a = await window.hand('damaged.pdf'); return { a, left: await window.pick(a, 'leave') }; }); assert.match(q.a.asks.text, /damaged/); assert.equal(q.left.change, undefined); assert.deepEqual(await page.evaluate(() => window.money()), have);
    // The page ends while it reads one. The next start does not read it again, and says so.
    await page.evaluate(() => window.share('slow.pdf')); await page.waitForTimeout(700); await page.close({ runBeforeUnload: false }); page = await browser.newPage(); hears(); await open();
    // What asks about a paper is fetched after the start, so it may come a moment later.
    let asks = []; for (let i = 0; i < 100 && !asks.length; i++) { asks = await page.evaluate(() => window.asks()); if (!asks.length) await page.waitForTimeout(100); }
    assert.deepEqual(asks, ['slow.pdf: I could not read this paper. It is kept as a file.']); assert.deepEqual(await page.evaluate(() => window.money()), have);
    assert.deepEqual(outside, []); say('all as it should be');
  } catch (x) { say(JSON.stringify(said)); throw x; } finally { await browser.close(); }
}
server.close();
