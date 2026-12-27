// node tools/start.mjs [folder] [--most n]   What the engine costs before it can look at a single record: the file its thread starts with is loaded and run, alone, at this machine's full speed. A second, and no browser.
// Needs a build (`npx vite build`). Machines differ, so it is judged beside a program that never changes and has nothing of ours in it, in turn with it: `--most n` fails when the engine takes more than n times as long. A machine that is busy for a moment says so by chance: what is over is measured twice more, and the middle of the three counts. A slow phone takes about four times as long. What a person waits for is measured by `npm run speed`.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

/** The same half a megabyte each time: functions to read, words in tables, long expressions. Do not change it: every limit was measured beside it. */
function fixed() {
  let s = 'const all = new Map();\n'; const word = (i) => `w${((i * 7919) % 100_003).toString(36)}`;
  for (let i = 0; i < 1500; i++) s += `export const f${i} = (a, b) => { const x = a.map((y) => y + ${i}), z = { n: x.length, k: '${word(i)}' }; if (b > ${i}) return z.n; for (const y of x) if (y % 7 === ${i % 7}) z.n += y; return z.k + z.n; };\n`;
  for (let i = 0; i < 40; i++) s += `for (const w of '${Array.from({ length: 400 }, (_, k) => word(i * 400 + k)).join(' ')}'.split(' ')) all.set(w.normalize('NFD').toLowerCase(), ${i});\nexport const r${i} = new RegExp('(?<![\\\\p{L}])(?:${Array.from({ length: 120 }, (_, k) => `${word(i * 120 + k)}\\\\p{L}{0,3}`).join('|')})', 'giu');\n`;
  return s;
}
if (process.argv[2] === '--one') {
  Object.assign(globalThis, { self: globalThis, addEventListener: () => {}, postMessage: () => {}, location: { href: 'http://localhost/' } });
  const t = performance.now(); await import(pathToFileURL(process.argv[3]).href); console.log(performance.now() - t); process.exit(0);
}
const args = process.argv.slice(2), at = args.indexOf('--most'), most = at < 0 ? undefined : Number(args.splice(at, 2)[1]), from = path.resolve(args[0] ?? 'dist', 'assets'), dir = mkdtempSync(path.join(tmpdir(), 'start-'));
try {
  cpSync(from, dir, { recursive: true }); writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  const size = (f) => statSync(path.join(dir, f)).size, file = readdirSync(dir).filter((f) => /^worker-.*\.js$/.test(f)).sort((a, b) => size(b) - size(a))[0]; if (!file) throw new Error(`no engine in ${from}`);
  writeFileSync(path.join(dir, 'fixed.js'), fixed()); const time = (f) => Number(execFileSync(process.execPath, [import.meta.filename, '--one', path.join(dir, f)], { encoding: 'utf8' })), up = (a, b) => a - b;
  const measure = () => {
    const pairs = Array.from({ length: 9 }, () => [time(file), time('fixed.js')]), all = pairs.map((p) => p[0]).sort(up), beside = pairs.map((p) => p[1]).sort(up), ratio = all[4] / beside[4];
    console.log(`${file}: ${Math.round(size(file) / 1000)} KB, started in ${Math.round(all[4])} ms, the middle of nine (${Math.round(all[0])} to ${Math.round(all[8])}). A fixed program: ${Math.round(beside[4])} ms, so ${ratio.toFixed(2)} times as long${most ? `, at most ${most}` : ''}`);
    return ratio;
  };
  let ratio = measure(); if (most && ratio > most) { ratio = [ratio, measure(), measure()].sort(up)[1]; console.log(`Over the limit once, so measured three times. The middle is ${ratio.toFixed(2)}`); }
  if (most && ratio > most) { console.log('The engine takes too long before it can look at a record. What only a sentence needs is made when it is first needed (packages/assistant/src/later.ts), or comes after the first day.'); process.exitCode = 1; }
} finally { rmSync(dir, { recursive: true, force: true }); }
