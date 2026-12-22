// Serves the packages' own TypeScript to a browser, with the types taken out, so that the test runs the code itself and not a bundle of it.
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import { extname, normalize } from 'node:path';

const root = new URL('../../../', import.meta.url).pathname, kinds = { '.html': 'text/html', '.mjs': 'text/javascript', '.ts': 'text/javascript', '.wasm': 'application/wasm' };
const names = { "'@vidura/assistant'": "'/packages/assistant/src/index.ts'", "'@vidura/money'": "'/packages/money/src/index.ts'", "'@vidura/core/demo'": "'/packages/core/src/meera.ts'", "'@vidura/core'": "'/packages/core/src/index.ts'" };
/** `heard`: what a page says when it posts to /result. `more`: takes a request first, and says whether it did. */
export const serve = (port, heard, more) => new Promise((ok) => { const s = http.createServer((q, r) => {
  if (more?.(q, r)) return;
  if (heard && q.url === '/result') { let b = ''; q.on('data', (d) => { b += d; }).on('end', () => { heard(JSON.parse(b)); r.writeHead(204).end(); }); return; }
  const path = normalize(new URL(q.url, 'http://x').pathname); if (!path.startsWith('/packages/') || path.includes('..')) { r.writeHead(404).end(); return; }
  try {
    let body = readFileSync(root + path); if (path.endsWith('.ts')) { body = stripTypeScriptTypes(body.toString()); for (const [a, b] of Object.entries(names)) body = body.replaceAll(a, b); }
    r.writeHead(200, { 'content-type': kinds[extname(path)] ?? 'text/plain', 'cache-control': 'no-store', 'content-security-policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'" }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(port, () => ok(s)); });
