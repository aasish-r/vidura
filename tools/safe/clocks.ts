// A test that judges how long something took by the clock on the wall is red whenever the machine has something else to do. `node tools/safe/clocks.ts`, in `npm run lines`.
// On 25 and 26 December 2026 at least eight teams met such a red, most of them in two files, and each had to look whether it was theirs. The rule stood in docs/testing.md by then.
// Work is measured with `own` or `each` (own-time.ts). Where a test really WAITS, for a phone, a server or an end after so many seconds, the wall is right: then the same line, or the one above it, says `// waits:` and for what.
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';

const CLOCK = /\bperformance\.(?:now|mark|measure)\b|\b(?:cpuUsage|threadCpuUsage|hrtime|resourceUsage)\b/, REASON = /\/\/.*\bwaits: \S/;
/** Each line of a test that reads a clock by itself and gives no reason. */
export function clocks(source: string): { line: number; text: string }[] {
  const all = source.split('\n');
  return all.flatMap((text, i) => (CLOCK.test(text.replace(/^\s*(?:\/\/|\/?\*).*/, '')) && !REASON.test(text) && !REASON.test(all[i - 1] ?? '') ? [{ line: i + 1, text: text.trim() }] : []));
}
if (import.meta.main) {
  const root = path.resolve(import.meta.dirname, '../..'), files = globSync(['packages/*/test/**/*.test.ts', 'workers/*/test/**/*.test.ts', 'apps/*/test/**/*.test.ts', 'tools/*/test/**/*.test.ts'], { cwd: root }).filter((f) => !f.includes('node_modules') && f !== 'tools/safe/test/clocks.test.ts').sort(); let bad = 0;
  if (!files.length) { console.log('Clocks: no test was looked at'); process.exit(1); }
  for (const f of files) for (const c of clocks(readFileSync(path.join(root, f), 'utf8'))) { bad++; console.log(`A CLOCK OF ITS OWN: ${f}:${c.line}. Measure work with own() or each() from tools/safe/own-time.ts. Does it wait for something, write "// waits: for what" above it.`); }
  console.log(bad ? `${bad} lines of tests go by a clock that also counts the machine's other work` : `Clocks: ${files.length} files of tests, none goes by the clock on the wall without a reason`); process.exitCode = bad ? 1 : 0;
}
