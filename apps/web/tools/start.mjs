// node tools/start.mjs [folder]   What the engine costs before it can look at a single record: the file its thread starts with is loaded and run, alone, at this machine's full speed. A second, and no browser.
// Needs a build (`npx vite build`). It judges nothing, because machines differ: put two builds side by side, in turn. A slow phone takes about four times as long. What a person waits for is measured by `npm run speed`.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

if (process.argv[2] === '--one') {
  Object.assign(globalThis, { self: globalThis, addEventListener: () => {}, postMessage: () => {}, location: { href: 'http://localhost/' } });
  const t = performance.now(); await import(pathToFileURL(process.argv[3]).href); console.log(performance.now() - t); process.exit(0);
}
const from = path.resolve(process.argv[2] ?? 'dist', 'assets'), dir = mkdtempSync(path.join(tmpdir(), 'start-'));
try {
  cpSync(from, dir, { recursive: true }); writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  const size = (f) => statSync(path.join(dir, f)).size, file = readdirSync(dir).filter((f) => /^worker-.*\.js$/.test(f)).sort((a, b) => size(b) - size(a))[0]; if (!file) throw new Error(`no engine in ${from}`);
  const all = Array.from({ length: 9 }, () => Number(execFileSync(process.execPath, [import.meta.filename, '--one', path.join(dir, file)], { encoding: 'utf8' }))).sort((a, b) => a - b);
  console.log(`${file}: ${Math.round(size(file) / 1000)} KB, started in ${Math.round(all[4])} ms, the middle of nine (${Math.round(all[0])} to ${Math.round(all[8])})`);
} finally { rmSync(dir, { recursive: true, force: true }); }
