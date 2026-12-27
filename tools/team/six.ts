// tools/team/six <commit>     starts all six kinds on GitHub for one commit of `main`: check, web, engine, Android, syncing, evaluation sets.
// On `main` each push starts them too, but whatever joins next pushes the waiting ones out of the queue, and no commit gets all six. For a version the lead names one, and this asks for the whole of it.
// The commit gets a branch of its own, `six/<commit>`: GitHub starts a run on a branch and not on a commit. Its hourly tidying takes the branch away again.
import { spawnSync } from 'node:child_process';
import { repoOf } from './faults.ts';

export const KINDS = ['check.yml', 'web.yml', 'engine.yml', 'android.yml', 'sync.yml', 'evals.yml'];
const stop = (code: number, line: string): never => { process.stdout.write(`${line}\n`); process.exit(code); };
const run = (cmd: string, ...args: string[]) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? r.error?.message ?? '').trim() }; };

if (import.meta.main) {
  const [named, ...more] = process.argv.slice(2); if (!named || more.length || !/^[0-9a-f]{7,40}$/.test(named)) stop(2, 'tools/team/six <commit>: the one that the lead has named, in at least seven letters');
  const repo = repoOf('.') ?? stop(2, 'Which repository? There is no remote "origin".');
  if (!run('git', 'fetch', '--quiet', 'origin', 'main').ok) stop(2, 'main could not be fetched. Nothing was started.');
  const sha = run('git', 'rev-parse', '--verify', '--quiet', `${named}^{commit}`).out; if (!sha || !run('git', 'merge-base', '--is-ancestor', sha, 'FETCH_HEAD').ok) stop(3, `${named} is not on main. Nothing was started.`);
  const branch = `six/${sha.slice(0, 10)}`, p = run('git', 'push', 'origin', `${sha}:refs/heads/${branch}`); if (!p.ok) stop(3, `The branch ${branch} could not be made. Nothing was started.\n${p.err}`);
  const not = KINDS.filter((k) => { const r = run('gh', 'api', '-X', 'POST', `repos/${repo}/actions/workflows/${k}/dispatches`, '-f', `ref=${branch}`); process.stdout.write(r.ok ? `${k}: started\n` : `${k}: could NOT be started. ${r.err.split('\n')[0]}\n`); return !r.ok; });
  stop(not.length ? 4 : 0, `${sha.slice(0, 9)}: ${KINDS.length - not.length} of ${KINDS.length} kinds are started, on ${branch}.`);
}
