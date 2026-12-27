// Code that stands behind `//` and never runs. Our lines are long: when two become one, whatever followed a remark is part of the remark. `node tools/safe/slashes.ts`, in `npm run lines`.
// From 23 to 26 December 2026 a check about tablets stood so, and for a day the rule for "the rest of the week" (proposal 086). No test was red and no type wrong.
// It takes each remark that follows code on its line, and asks whether the remark, or its end from some word on, can be read as code. It does not see
//   - a line that is a remark from its beginning: that was put there on purpose;
//   - code with more words behind it, or a piece that is no whole statement and no whole entry of a list.
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseSync } from 'vite';

/** What makes it code and not a sentence that happens to end in a bracket. */
const LIKELY = /=>|\w\(|\w\.\w+\(|(?:const|let) .+=|\w = |^\[.*,.*\],$/;
const reads = (code: string): boolean => !parseSync('x.ts', code).errors.length;
/** The code in a remark, from the first word on from which it can be read. */
function code(remark: string): string | undefined {
  const t = remark.trim(); if (!/[;,}\])]$/.test(t)) return undefined;
  for (const m of t.matchAll(/(?:^|\s)(?=[\w$[({'"`.])/g)) {
    const tail = t.slice(m.index).trim(); if (!LIKELY.test(tail)) return undefined;
    if (/[;}]$/.test(tail) && reads(`async function* f() { ${tail}\n}`)) return tail;
    if (/^[[{(].*,$/.test(tail) && reads(`[${tail}\n]`)) return tail;
  }
  return undefined;
}
export function slashes(file: string, source: string): { line: number; code: string }[] {
  const { comments, errors } = parseSync(file, source); if (errors.length) throw new Error(`${file} cannot be read: ${errors[0].message}`);
  return comments.flatMap((c) => {
    if (c.type !== 'Line' || !source.slice(source.lastIndexOf('\n', c.start) + 1, c.start).trim()) return [];
    const found = code(c.value); return found ? [{ line: source.slice(0, c.start).split('\n').length, code: found }] : [];
  });
}
if (import.meta.main) {
  const root = path.resolve(import.meta.dirname, '../..'), files = globSync(['packages/*/{src,test,tools}/**/*.{ts,tsx,mjs}', 'apps/*/{src,test,tools,e2e}/**/*.{ts,tsx,mjs}', 'apps/*/*.{ts,mjs}', 'workers/**/*.{ts,mjs}', 'tools/**/*.{ts,mjs}', 'evals/**/*.{ts,mts,mjs}'], { cwd: root }).filter((f) => !/node_modules|(?:^|\/)(?:dist|vendor)\//.test(f)).sort(); let bad = 0;
  if (!files.length) { console.log('Behind two slashes: no file was looked at'); process.exit(1); }
  for (const f of files) for (const x of slashes(f, readFileSync(path.join(root, f), 'utf8'))) { bad++; console.log(`NEVER RUNS: ${f}:${x.line}, behind two slashes: ${x.code.slice(0, 110)}\n  Put it on a line of its own, and see whether it is still right.`); }
  console.log(bad ? `${bad} pieces of code stand behind two slashes` : `Behind two slashes: no code in ${files.length} files`); process.exitCode = bad ? 1 : 0;
}
