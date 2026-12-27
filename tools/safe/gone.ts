// After code was deleted: node tools/safe/gone.ts [--write] [--cut file …]     clears the rows of planted faults that stood on it, so that `npm run lines` is about what is left.
// Written for issue 192, in which over a hundred files go, and with them more than seven hundred rows.
//
// Three kinds of rows, and only the first goes by itself:
//   - the file that the row breaks is gone: the row goes.
//   - the file is there and the line in it is not: it is named. If you have cut pieces out of that file, say so with `--cut packages/assistant/src/one-road.ts`, and they go too. Otherwise somebody has only moved the line, and the row is mended.
//   - what it breaks is still there, and only its test is gone: it is named and never goes by itself. The app still does this, and nothing holds it any more.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** The lists whose rows stand one to a line. `at`: where the paths of its rows begin. */
const engineTest = (t: string): string => (t === 'windows' || t === 'silent' ? `packages/engine/e2e/${t === 'windows' ? 'forget' : t}.mjs` : t.startsWith('../') ? `packages/${t.slice(3).replace('/', '/test/')}.test.ts` : `packages/engine/test/${t}.test.ts`);
interface List { file: string; at: string; test?: (row: unknown[]) => { file: string; more?: string; name: string } }
export const LISTS: List[] = [
  { file: 'packages/engine/tools/breaks.mjs', at: '', test: (r) => ({ file: engineTest(String(r[4])), ...(r[4] === '../sync/server' ? { more: 'packages/sync/test/suite.ts' } : {}), name: String(r[5] ?? '') }) },
  { file: 'apps/web/e2e/breaks.mjs', at: 'apps/web' },             // its tests are found by a pattern over all of them: `npm run lines` says which has none
  { file: 'tools/safe/breaks.mjs', at: '', test: (r) => ({ file: String(r[4]), name: String(r[5] ?? '') }) },
];
/** One line of a list, read as the row it is. undefined: it is none. */
export function rowOf(line: string): unknown[] | undefined {
  if (!/^\s*\[\s*['"`]/.test(line)) return undefined;
  for (const text of [line, line.replace(/\/\/[^'"`]*$/, '')]) try { const r: unknown = new Function(`return ${text.trim().replace(/,$/, '')}`)(); if (Array.isArray(r) && r.length >= 4 && typeof r[1] === 'string') return r; } catch { /* with a word behind it, or no row */ }
  return undefined;
}
export type Fate = 'stays' | 'goes' | 'line gone' | 'test gone';
/** `read` gives a file, or undefined where there is none. */
export function fate(row: unknown[], list: List, read: (file: string) => string | undefined, cut: ReadonlySet<string> = new Set()): Fate {
  const file = path.posix.normalize(path.posix.join(list.at, String(row[1]))), source = read(file); if (source === undefined) return 'goes';
  const from = row[2], there = from instanceof RegExp ? from.test(source) : source.includes(String(from)); if (!there) return cut.has(file) ? 'goes' : 'line gone';
  const t = list.test?.(row); if (t && (read(t.file) === undefined || !`${read(t.file)}\n${t.more ? read(t.more) ?? '' : ''}`.includes(t.name))) return 'test gone';
  return 'stays';
}

if (process.argv[1]?.endsWith(path.join('safe', 'gone.ts'))) {
  const root = path.resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), write = args.includes('--write'), cut = new Set(args.includes('--cut') ? args.slice(args.indexOf('--cut') + 1).filter((a) => !a.startsWith('--')) : []);
  const known = new Map<string, string | undefined>(), read = (f: string) => { if (!known.has(f)) known.set(f, existsSync(path.join(root, f)) ? readFileSync(path.join(root, f), 'utf8') : undefined); return known.get(f); };
  for (const f of cut) if (read(f) === undefined) { console.log(`There is no ${f}. Give the path from the root of the repository.`); process.exit(2); }
  let open = 0; for (const list of LISTS) {
    const lines = read(list.file)!.split('\n'), named: string[] = []; let gone = 0;
    const kept = lines.filter((l) => { const r = rowOf(l); if (!r) return true; const is = fate(r, list, read, cut); if (is === 'goes') { gone++; return false; } if (is !== 'stays') named.push(`  ${is === 'line gone' ? 'LINE GONE' : 'TEST GONE'}  ${String(r[0])}: ${String(r[1])}`); return true; });
    console.log(`${list.file}: ${gone} rows ${write ? 'are cleared' : 'would go'}, ${named.length} are for you`); for (const n of named) console.log(n); open += named.length;
    if (write && gone) writeFileSync(path.join(root, list.file), kept.join('\n'));
  }
  if (open) console.log('LINE GONE: you cut it out of the file on purpose? Then once more with --cut and that file. Only moved? Then mend the row.\nTEST GONE: the app still does this and no test holds it. Keep the test, or take out what the row breaks as well.');
  if (!write) console.log('Nothing was changed. With --write it is.');
}
