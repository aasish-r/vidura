// Serves the packages' own TypeScript to a browser, with the types taken out, so that the test runs the code itself and not a bundle of it.
import { appendFileSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import { extname, normalize } from 'node:path';

const root = new URL('../../../', import.meta.url).pathname, kinds = { '.html': 'text/html', '.mjs': 'text/javascript', '.ts': 'text/javascript', '.wasm': 'application/wasm' };
/** What each of our packages calls its files, from its own package.json, so that a new name needs no line here. */
const names = Object.fromEntries(['assistant', 'money', 'core', 'crypto', 'sync', 'engine'].flatMap((p) => Object.entries(JSON.parse(readFileSync(`${root}packages/${p}/package.json`)).exports).map(([k, to]) => [`'@vidura/${p}${k.slice(1)}'`, `'/packages/${p}/${to.replace(/^\.\//, '')}'`])));
/** And what a package calls by a name of its own that a browser reads differently: the table of number words is not there at the start. */
names["'#further'"] = "'/packages/engine/src/further-later.ts'"; names["'#lab-pages'"] = "'/packages/engine/src/answers/lab-later.ts'"; names["'#beside'"] = "'/packages/assistant/src/beside-later.ts'"; names["'#unread'"] = "'/packages/assistant/src/unread-later.ts'"; names["'#india'"] = "'/packages/assistant/src/india-later.ts'";
/** Only for tools/breaks.mjs: one line of one file is handed over broken. It is noted once the file still reads as code, because a fault that does not proves nothing. */
const fault = process.env.BREAK_SERVED ? JSON.parse(process.env.BREAK_SERVED) : undefined;
/** `heard`: what a page says when it posts to /result. `more`: takes a request first, and says whether it did. */
export const serve = (port, heard, more) => new Promise((ok) => { const plain = new Map(), s = http.createServer((q, r) => {
  if (more?.(q, r)) return;
  if (heard && q.url === '/result') { let b = ''; q.on('data', (d) => { b += d; }).on('end', () => { heard(JSON.parse(b)); r.writeHead(204).end(); }); return; }
  const path = normalize(new URL(q.url, 'http://x').pathname); if (!path.startsWith('/packages/') || path.includes('..')) { r.writeHead(404).end(); return; }
  try {
    // Each file is made ready once and not again for every page: a hundred of them, on a machine that has other things to do.
    let body = plain.get(path) ?? readFileSync(root + path); if (path.endsWith('.ts') && !plain.has(path)) { const broken = fault && path === `/${fault.file}`; body = stripTypeScriptTypes(broken ? body.toString().replace(fault.from, () => fault.to) : body.toString()); if (broken) appendFileSync(fault.seen, 'x'); for (const [a, b] of Object.entries(names)) body = body.replaceAll(a, b); plain.set(path, body); }
    r.writeHead(200, { 'content-type': kinds[extname(path)] ?? 'text/plain', 'cache-control': 'no-store', 'content-security-policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'" }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(port, () => ok(s)); });
