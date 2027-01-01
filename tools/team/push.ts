// tools/team/push     pushes the commit you stand on to `main`. The last step of `tools/team/join`, which takes `main` in first.
//
// It never forces, and it pushes nothing that does not hold the newest `main`. Nobody can hold `main` any more: whoever comes second merges (the lead, 27 December).
// Before that it asks for the planted faults about danger, medicines, keys and what leaves the device, where the branch has touched them: green for exactly this commit, from `tools/team/faults` or from GitHub. All others play on `main`.
// None of the six kinds starts at a push: `tools/team/six` does that for a commit the lead names.
import { spawnSync } from 'node:child_process';
import { type Missing, missing, repoOf } from './faults.ts';

const stop = (code: number, ...lines: string[]): never => { process.stdout.write(`${lines.join('\n')}\n`); process.exit(code); };
const run = (cmd: string, ...args: string[]) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? r.error?.message ?? '').trim() }; };

if (import.meta.main) {
  if (process.argv.length > 2) stop(2, 'tools/team/push takes nothing behind it. Nobody holds main any more');
  const repo = repoOf('.') ?? stop(2, 'Which repository? There is no remote "origin".');
  if (!run('git', 'fetch', '--quiet', 'origin', 'main').ok) stop(2, 'main could not be fetched. Nothing was pushed.');
  if (!run('git', 'merge-base', '--is-ancestor', 'FETCH_HEAD', 'HEAD').ok) stop(3, 'main has moved on. Merge origin/main, look at what met, and come back. Nothing was pushed.');
  let open: Missing[]; try { open = missing(run('git', 'rev-parse', '--show-toplevel').out, repo, run('git', 'rev-parse', 'HEAD').out, run('git', 'rev-parse', 'FETCH_HEAD').out); } catch (e) { open = stop(2, `The planted faults could not be counted: ${(e as Error).message}. Nothing was pushed.`); }
  if (open.length) stop(4, 'Planted faults stand on what this branch has touched, and no green run of them is known for this commit:', ...open.map((o) => `  ${o.list.name}: ${o.n}${o.red ? ', RED at the last try' : ''}`), 'Play them: tools/team/faults. An unnoticed one is a question about the app first. Nothing was pushed.');
  const sha = run('git', 'rev-parse', 'HEAD').out;
  const p = run('git', 'push', 'origin', `${sha}:refs/heads/main`); if (!p.ok) stop(3, 'The push was refused. Somebody was quicker, or it is not allowed here. Nothing was pushed.', p.err);
  if (run('git', 'status', '--porcelain', '--untracked-files=no').out) process.stdout.write('Changes that are in no commit stayed here.\n');
  stop(0, `${sha.slice(0, 9)} is on main.`);
}
