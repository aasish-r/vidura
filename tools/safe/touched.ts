// The tests beside what a branch has touched, for an answer within five minutes of a push (.github/workflows/branch.yml).
//   node tools/safe/touched.ts tests           the files of `npm test` beside it: changed themselves, reading a changed file directly, or named like one
//   node tools/safe/touched.ts pages 1/2       the page tests beside it: changed themselves, named like a changed page, or the ones that must notice a planted fault in a changed file
// It is a first answer and not the whole: what no name and no import leads to is not seen here. What would take too long is left out, the longest first, and named.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { changed } from './changed.ts';
import { deal, type Times, times } from './deal.ts';
import { KINDS, type Listed, listed } from './pages.ts';
import { files } from './tests.ts';

const root = path.resolve(import.meta.dirname, '../..');
const stem = (f: string) => path.posix.basename(f).replace(/\.(?:unit\.test|workerd\.test|test|spec)?\.?[a-z]+$/, '');
/** The files of `npm test` that lie beside these. `read` gives the text of one. */
export function besides(all: string[], touched: string[], read: (f: string) => string): string[] {
  const set = new Set(touched), names = new Set(touched.filter((f) => /\.(?:tsx?|mjs)$/.test(f) && !/\.(?:test|spec)\.ts$/.test(f)).map(stem));
  return all.filter((f) => { if (set.has(f) || names.has(stem(f))) return true; const dir = path.posix.dirname(f); return [...read(f).matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)].some((m) => set.has(path.posix.normalize(path.posix.join(dir, m[1])))); });
}
/** The page tests beside these. `guards`: for a file of the app the names of the tests that must notice a planted fault in it. */
export function pagesBeside(all: Listed[], touched: string[], guards: Map<string, string[]>): Listed[] {
  const specs = new Set(touched.filter((f) => /^apps\/web\/e2e\/[^/]+\.spec\.ts$/.test(f)).map((f) => path.posix.basename(f))), src = touched.filter((f) => /^(?:apps\/web|apps\/extension|packages\/\w+)\/src\//.test(f)), names = new Set(src.flatMap((f) => [stem(f), path.posix.basename(path.posix.dirname(f))]).filter((n) => !['src', 'screens', 'parts', 'look'].includes(n)));
  const must = src.flatMap((f) => guards.get(f) ?? []).map((g) => new RegExp(g, 'i'));
  // Six looks at every page are for the whole run. Here it is the phone in the light, and each look where the test itself was changed.
  return all.filter((t) => { const [look, file] = t.piece.split(' '); return specs.has(file) || (look === 'chromium-light' && (names.has(file.replace('.spec.ts', '')) || must.some((r) => r.test(t.line)))); });
}
/** As many as fit into these seconds, the short ones first, and what was left out. */
export function fitting<T>(all: T[], took: (x: T) => number, seconds: number): { play: T[]; left: T[] } { let sum = 0; const play = new Set<T>(); for (const x of [...all].sort((a, b) => took(a) - took(b))) { sum += took(x); if (sum > seconds && play.size) break; play.add(x); } return { play: all.filter((x) => play.has(x)), left: all.filter((x) => !play.has(x)) }; }
/** From the list of planted faults itself, as it says it: what, file, from, to, guard. */
export function guardsOf(list: string): Map<string, string[]> { const out = new Map<string, string[]>(); for (const l of list.split('\n')) { const s = [...l.matchAll(/(["'`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]); if (!/^\s*\[/.test(l) || s.length < 5) continue; const f = path.posix.normalize(path.posix.join('apps/web', s[1])); out.set(f, [...out.get(f) ?? [], s[4]]); } return out; }

const middle = (t: Times) => { const s = Object.values(t).sort((a, b) => a - b); return s[s.length >> 1] ?? 1; };
if (import.meta.main) {
  const [kind, part = '1/1'] = process.argv.slice(2), c = changed(root); if (!c || !['tests', 'pages'].includes(kind)) { console.error(c ? 'node tools/safe/touched.ts tests | pages 1/2' : 'origin/main is not known here: git fetch origin main'); process.exit(2); }
  const say = (n: number, left: string[]) => { console.log(`${c.files.length} files differ from main. ${n} to play here.`); if (left.length) console.log(`::warning title=Not played here, it would take too long::${left.length}: ${left.slice(0, 12).join(', ')}${left.length > 12 ? ' and more' : ''}. Ask for the whole: gh workflow run ${kind === 'tests' ? 'check.yml' : 'web.yml'}`); };
  if (kind === 'tests') {
    const took = times('tests'), all = besides(files(), c.files, (f) => readFileSync(path.join(root, f), 'utf8')), { play, left } = fitting(all, (f) => took[f] ?? middle(took), 400); say(play.length, left); if (!play.length) process.exit(0);
    process.exit(spawnSync('node', ['--test', ...play], { cwd: root, stdio: 'inherit' }).status ?? 1);
  }
  const web = path.join(root, 'apps/web'), [n, of] = part.split('/').map(Number), run = (...a: string[]) => execFileSync('npx', ['playwright', 'test', '-c', KINDS.pages.config, ...a, '--list'], { cwd: web, encoding: 'utf8', maxBuffer: 1 << 28 });
  const took = times('pages'), all = listed('pages', run(...KINDS.pages.more)), each = new Map<string, number>(); for (const t of all) each.set(t.piece, (each.get(t.piece) ?? 0) + 1); const cost = (t: Listed) => (took[t.piece] ?? 30) / each.get(t.piece)!;
  const { play, left } = fitting(pagesBeside(all, c.files, guardsOf(readFileSync(path.join(web, 'e2e/breaks.mjs'), 'utf8'))), cost, 250 * of), mine = new Set(deal(play.map((t) => t.line), Object.fromEntries(play.map((t) => [t.line, cost(t)])), of)[n - 1]); say(mine.size, n === 1 ? left.map((t) => t.line) : []); if (!mine.size) process.exit(0);
  const list = path.join(mkdtempSync(path.join(tmpdir(), 'touched-')), 'list.txt'); writeFileSync(list, `${[...mine].join('\n')}\n`); if (!existsSync(path.join(web, 'dist')) && !process.argv.includes('--list')) { const b = spawnSync('npx', ['vite', 'build', '--mode', 'pictures'], { cwd: web, stdio: 'inherit' }); if (b.status) process.exit(1); }
  process.exit(spawnSync('npx', ['playwright', 'test', '-c', KINDS.pages.config, '--test-list', list, ...process.argv.slice(4)], { cwd: web, stdio: 'inherit' }).status ?? 1);
}
