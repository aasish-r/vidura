// node run.mjs chromium firefox webkit safari ios   (names of what to drive; playwright must be importable for the first three)
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const lib = 'node_modules/@sqlite.org/sqlite-wasm/dist/', types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm' };
const waiting = new Map(), out = [];
const serve = isolated => http.createServer((q, s) => {
  if (q.url === '/result') { let b = ''; q.on('data', d => (b += d)).on('end', () => { const r = JSON.parse(b); out.push(r); console.log(JSON.stringify(r)); waiting.get(r.label + r.mode + r.phase)?.(); s.end(); }); return; }
  const p = new URL(q.url, 'http://x').pathname, f = p === '/' ? 'page.html' : p === '/leave' ? 'leave.html' : p === '/worker.js' ? 'worker.js' : p.startsWith('/lib/') ? lib + path.basename(p) : null;
  if (!f || !fs.existsSync(f)) { s.writeHead(404).end(); return; }
  s.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'text/plain', ...(isolated && { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }) }); s.end(fs.readFileSync(f));
});
serve(true).listen(8801); serve(false).listen(8802);
const url = (label, mode) => `http://localhost:${mode === 'isolated' ? 8801 : 8802}/${mode === 'leave' ? 'leave' : ''}?label=${label}&mode=${mode}`;
const done = (label, mode, ms = 240000) => Promise.race([new Promise(r => waiting.set(label + mode + '2', () => r(true))), new Promise(r => setTimeout(r, ms, false))]).then(ok => ok || console.log(`NO ANSWER ${label} ${mode}`));
const names = process.argv.slice(2);
for (const mode of (process.env.MODES ?? 'plain,isolated,leave').split(',')) for (const n of names) {
  try {
    if (n === 'safari') { const w = done(`Safari on macOS`, mode); execFileSync('open', ['-a', 'Safari', url('Safari on macOS', mode).replaceAll(' ', '%20')]); await w; continue; }
    if (n === 'ios') { const w = done('Safari in the iOS simulator', mode, 400000); execFileSync('xcrun', ['simctl', 'openurl', 'booted', url('Safari in the iOS simulator', mode).replaceAll(' ', '%20')]); await w; continue; }
    const pw = (await import('playwright'))[n];
    for (const kind of ['normal', 'private']) {
      const label = `${n}-${os.platform()}-${kind}`, w = done(label, mode);
      const b = kind === 'private' ? await pw.launch() : null;
      const ctx = b ? await b.newContext() : await pw.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'p-')));
      const page = await ctx.newPage(); page.on('pageerror', e => console.log(label, 'page error', e.message));
      await page.goto(url(label, mode)); await w; await ctx.close(); await b?.close();
    }
  } catch (e) { console.log('FAILED', n, mode, e.message.slice(0, 400)); }
}
fs.writeFileSync('results.json', JSON.stringify(out, null, 1)); process.exit(0);
