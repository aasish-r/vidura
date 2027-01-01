// The evaluation sets, before the push and not after it. `node tools/safe/sets.ts`, in `npm run check`.
// It plays what .github/workflows/evals.yml plays, read from there so that there is one list, when a file that they hang on has changed. No model is called and nothing is spent.
// Red: a set that is red here and was not where this branch left main. A line and no red: one that was red there too, or one with stale answers only (whoever joins may not start a paid run).
// On 25 December the sets were red on main from 11:00 to 16:38 and once more at 17:05, and each red was seen only after the push.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { changed } from './changed.ts';
import { matters, read } from './stale.ts';

/** Half a minute each. They begin first, so that none of them is left alone at the end. */
const SLOW = /evals\/assistant\/spoken\.mjs/;
/** Every set of the workflow as the arguments for node, and what is left to GitHub. */
export function listed(yml: string): { sets: string[][]; left: string[] } {
  const all = yml.split('\n').filter((l) => /^\s*(- )?run: .*evals\//.test(l)).map((l) => l.replace(/^\s*(- )?run: /, '').replace(/\s+#.*$/, '').trim());
  const plain = all.filter((l) => /^node [\w./=, -]+$/.test(l));
  return { sets: [...plain.filter((l) => SLOW.test(l)), ...plain.filter((l) => !SLOW.test(l))].map((l) => l.split(/\s+/).slice(1)), left: all.filter((l) => !plain.includes(l)).map((l) => /evals\/[\w/]+\.mjs/.exec(l)?.[0] ?? l) };
}
export type Played = { ok: boolean; stale: number; out: string };
/** So many answers are stale that nothing was judged. With a few of them the set says how many it judged all the same, and its red is a red. */
const dark = (x: Played): boolean => x.stale > 0 && !/and \d+ are judged/.test(x.out);
/** What is said of one set that is red here, and whether it stops the push. `before` is the same set on main, or undefined when it is new. */
export function judge(name: string, mine: Played, before: Played | undefined): { stop: boolean; line: string } {
  if (dark(mine)) { const more = mine.stale - (before?.stale ?? 0); return { stop: false, line: more > 0 ? `STALE ANSWERS: ${name}: ${more} more than on main, so this set judges nothing. It will be red on main. Ask M1 on the board before you push; do not start a paid run yourself.` : `${name}: ${mine.stale} answers are stale, as on main, so this set judges nothing.` }; }
  if (before && !before.ok && !dark(before)) return { stop: false, line: `${name}: red, as on main. Not from this branch.` };
  return { stop: true, line: `RED: ${name}: ${before && dark(before) ? 'on main its answers were stale, so nobody had judged it' : before ? 'green on main' : 'new here'}\n${news(mine.out, before?.out ?? '')}` };
}
/** What a set says here and did not say on main: with `--show` that is each sentence that went wrong. The last lines, when it says nothing new. */
const news = (mine: string, before: string): string => { const lines = mine.split('\n').filter((l) => l.trim()), old = new Set(before.split('\n')), more = lines.filter((l) => !old.has(l)); return (more.length ? more.slice(0, 25) : lines.slice(-12)).join('\n'); };
const play = (at: string, a: string[]) => new Promise<Played>((done) => { execFile('node', a, { cwd: at, encoding: 'utf8', maxBuffer: 1 << 28 }, (e, out, err) => done({ ok: !e, stale: read(out, err) ?? 0, out: `${out}\n${err}` })); });
async function all(at: string, sets: string[][]): Promise<Played[]> {
  const out: Played[] = [], next = sets.entries();
  await Promise.all(Array.from({ length: availableParallelism() }, async () => { for (const [i, a] of next) out[i] = await play(at, a); })); return out;
}
async function main(root: string, ref = 'origin/main'): Promise<void> {
  const c = changed(root, ref), { sets, left } = listed(readFileSync(path.join(root, '.github/workflows/evals.yml'), 'utf8'));
  if (!c || !sets.length) { console.log(`Evaluation sets: not played, because ${c ? 'the workflow names none' : `${ref} is not known here: git fetch origin main`}`); process.exitCode = 1; return; }
  if (!matters(c.files)) { console.log('Evaluation sets: nothing they hang on has changed'); return; }
  const mine = await all(root, sets), red = sets.map((a, i) => ({ a, mine: mine[i]! })).filter((x) => !x.mine.ok), tail = `${sets.length} played.${left.length ? ` Left to GitHub: ${[...new Set(left)].join(', ')}` : ''}`;
  if (!red.length) { console.log(`Evaluation sets: all green, ${tail}`); return; }
  // Some may have been red on main already. The commit this branch left main at is asked the same, in a copy of its own.
  const home = mkdtempSync(path.join(tmpdir(), 'sets-')), at = path.join(home, 'main');
  try {
    execFileSync('git', ['worktree', 'add', '--quiet', '--detach', at, c.base], { cwd: root, stdio: 'pipe' });
    const from = path.join(root, 'node_modules'); try { execFileSync('cp', ['-al', from, at], { stdio: 'pipe' }); } catch { rmSync(path.join(at, 'node_modules'), { recursive: true, force: true }); execFileSync('cp', ['-a', from, at]); }
    const old = red.filter((x) => existsSync(path.join(at, x.a.find((s) => s.startsWith('evals/'))!))), before = await all(at, old.map((x) => x.a));
    for (const x of red) { const i = old.indexOf(x), j = judge(`node ${x.a.join(' ')}`, x.mine, i < 0 ? undefined : before[i]); console.log(j.line); if (j.stop) process.exitCode = 1; }
  } finally { if (existsSync(at)) execFileSync('git', ['worktree', 'remove', '--force', at], { cwd: root, stdio: 'pipe' }); rmSync(home, { recursive: true, force: true }); }
  console.log(`Evaluation sets: ${red.length} not green, ${tail}`);
}
if (import.meta.main) await main(path.resolve(import.meta.dirname, '../..'), process.argv[2]);
