// A decision that promises something names the test that holds it: Held by: `packages/x/test/y.test.ts` "part of its name". Several stand behind each other, with a semicolon between.
// This looks whether each of those tests is there. `node tools/safe/held.ts`, in `npm run lines`. Whether a test bites is what the breaks are for.
// A decision that says it "takes the place of", "replaces", "overturns" or "changes" another one, with a link to it, is red while that one has no line "Holds in part: ..." or "Over since ..." (it goes under its title).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Decisions up to this one were written before the rule. */
const BEFORE = 141;
const LINE = /Held by: (.*)/g, ONE = /`([^`]+)`(?: "([^"]+)")?/g, NONE = /^no test, because \S/;
/** Is there a test of this name that runs? */
const has = (source: string, name: string): boolean => source.split('\n').some((l) => { const at = l.search(/(?<![.\w])test\(/); return at >= 0 && !/^\s*\/\//.test(l) && l.slice(at, l.indexOf('=>', at) < 0 ? undefined : l.indexOf('=>', at)).includes(name); });

/** What is wrong with one text. `read` gives a file, or undefined where there is none. */
export function faults(file: string, text: string, read: (f: string) => string | undefined): string[] {
  const out: string[] = [], lines = [...text.matchAll(LINE)].map((m) => m[1]), n = /decisions\/(\d{3})-/.exec(file)?.[1];
  if (n && +n > BEFORE && !lines.length) out.push(`${file}: no line "Held by: ...". It names the test that holds the promise, or says: Held by: no test, because ...`);
  for (const l of lines) {
    if (NONE.test(l)) continue; const all = [...l.matchAll(ONE)]; if (!all.length) out.push(`${file}: "Held by: ${l.slice(0, 60)}" names no test`);
    for (const [, f, name] of all) { const source = read(f); if (source === undefined) out.push(`${file}: ${f} is not there`); else if (!name) out.push(`${file}: which test in ${f}?`); else if (!has(source, name)) out.push(`${file}: no test "${name}" in ${f}`); }
  }
  return out;
}
/** Two teams on two branches take the same free number, and git joins both without a word. Whoever comes second takes a free one. */
export function twice(files: string[]): string[] {
  const by = Map.groupBy(files.filter((f) => /decisions\/\d{3}-/.test(f)), (f) => /decisions\/(\d{3})-/.exec(f)![1]); return [...by].filter(([, fs]) => fs.length > 1).map(([n, fs]) => `decision ${n} is there ${fs.length} times: ${fs.join(', ')}. The one that came last takes a free number, also where code and texts name it`);
}
/** Where a decision says that it overturns others, in one sentence with a link to each. */
const OVER = /\b(?:[Tt]akes the place of|[Rr]eplaces|[Oo]verturns|[Cc]hanges)\b(?:(?!\. )[^\n])*/g, MARK = /^(?:Holds in part:|Over since) /m;
export function unmarked(file: string, text: string, read: (f: string) => string | undefined): string[] {
  const named = [...text.matchAll(OVER)].flatMap((m) => [...m[0].matchAll(/\]\((\d{3}-[\w-]+\.md)\)/g)].map((l) => `docs/decisions/${l[1]}`));
  return [...new Set(named)].filter((f) => f !== file && !MARK.test(read(f) ?? '')).map((f) => `${file} says that it overturns ${f}, which has no line "Holds in part: ..." or "Over since <day>, ..." under its title`);
}
/** Every decision, and the design texts that make promises too. */
export function every(root: string): { n: number; bad: string[] } {
  const read = (f: string) => { const p = path.join(root, f); return existsSync(p) ? readFileSync(p, 'utf8') : undefined; }, files = ['docs/decisions', 'docs/design'].flatMap((d) => readdirSync(path.join(root, d)).filter((f) => f.endsWith('.md')).map((f) => `${d}/${f}`));
  let n = 0; const bad = twice(files).concat(files.flatMap((f) => { const text = read(f)!; n += [...text.matchAll(LINE)].reduce((k, m) => k + [...m[1].matchAll(ONE)].length, 0); return faults(f, text, read).concat(unmarked(f, text, read)); })); return { n, bad };
}
if (import.meta.main) { const { n, bad } = every(path.resolve(import.meta.dirname, '../..')); console.log(bad.length ? bad.join('\n') : `All ${n} tests that a decision names are there`); process.exit(bad.length ? 1 : 0); }
