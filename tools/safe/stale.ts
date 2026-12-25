// Saved answers of a model that no longer fit, because a branch changed what the model is told. `node tools/safe/stale.ts`, in `npm run quick` and `npm run check`.
// Stale answers are a line and no red: whoever joins may not start a paid run. But when they could not be counted it is red, because then nothing was judged. It calls no model and spends nothing.
// On 25 December 1,836 of them came to `main` with a join, and nobody had seen it before the push.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { changed } from './changed.ts';

/** The files that decide what is sent and what is asked, as in .github/workflows/evals.yml. */
const SENDS = /^(evals|packages\/(assistant|core))\/|^package-lock\.json$/;
const SETS: Record<string, string[]> = { understand: ['evals/assistant/run.mjs', 'recorded', '--set', 'all'], guard: ['evals/guard/score.mjs', 'recorded'], spoken: ['evals/assistant/spoken.mjs', 'recorded'], small: ['evals/assistant/small.mjs', 'recorded'], care: ['evals/care/score.mjs'] };
export type Counts = Record<string, number | undefined>;

export const matters = (files: string[]): boolean => files.some((f) => SENDS.test(f));
/** What a set says about itself: none, so many, or undefined when it broke off and nothing is known. */
export const read = (out: string, err: string): number | undefined => { const n = /(\d+) answers are missing or stale/.exec(out); return n ? +n[1] : !out.trim() || /^\w*Error\b/m.test(err) ? undefined : 0; };
/** One line for whoever is about to push, or none. */
export function say(mine: Counts, before: Counts): string {
  const more = Object.keys(mine).map((k) => [k, (mine[k] ?? 0) - (before[k] ?? 0)] as const).filter(([k, n]) => mine[k] !== undefined && before[k] !== undefined && n > 0), dark = Object.keys(mine).filter((k) => mine[k] === undefined || before[k] === undefined);
  return [more.length ? `STALE ANSWERS: ${more.reduce((s, [, n]) => s + n, 0)} more than on main (${more.map(([k, n]) => `${k} ${n}`).join(', ')}), because this branch changes what a model is told. The evaluation sets will be red on main. Ask M1 on the board before you push; do not start a paid run yourself.` : '', dark.length ? `Saved answers of ${dark.join(', ')} could not be counted, so nothing is known about them.` : ''].filter(Boolean).join('\n');
}

const count = async (at: string): Promise<Counts> => Object.fromEntries(await Promise.all(Object.entries(SETS).map(([k, a]) => new Promise<[string, number | undefined]>((done) => { execFile('node', a, { cwd: at, encoding: 'utf8', maxBuffer: 1 << 28 }, (_, out, err) => done([k, read(out, err)])); }))));
async function main(root: string, ref = 'origin/main'): Promise<void> {
  const c = changed(root, ref); if (!c) { console.log(`Saved answers: not looked at, because ${ref} is not known here: git fetch origin main`); process.exitCode = 1; return; }
  if (!matters(c.files)) { console.log('Saved answers: nothing they hang on has changed'); return; }
  const mine = await count(root); if (Object.values(mine).every((n) => n === 0)) { console.log('Saved answers: all of them still fit'); return; }
  // Some may have been stale on main already. The commit this branch left main at is asked the same, in a copy of its own.
  const home = mkdtempSync(path.join(tmpdir(), 'stale-')), at = path.join(home, 'main'); let before: Counts;
  try {
    execFileSync('git', ['worktree', 'add', '--quiet', '--detach', at, c.base], { cwd: root, stdio: 'pipe' });
    const from = path.join(root, 'node_modules'); try { execFileSync('cp', ['-al', from, at], { stdio: 'pipe' }); } catch { rmSync(path.join(at, 'node_modules'), { recursive: true, force: true }); execFileSync('cp', ['-a', from, at]); }
    before = await count(at);
  } finally { if (existsSync(at)) execFileSync('git', ['worktree', 'remove', '--force', at], { cwd: root, stdio: 'pipe' }); rmSync(home, { recursive: true, force: true }); }
  console.log(say(mine, before) || 'Saved answers: no more are stale than on main'); if ([...Object.values(mine), ...Object.values(before)].includes(undefined)) process.exitCode = 1;
}
if (import.meta.main) await main(path.resolve(import.meta.dirname, '../..'), process.argv[2]);
