// tools/team/push     pushes the commit you stand on to `main`. The last step of `tools/team/join`, which takes `main` in first.
//
// It never forces, and it pushes nothing that does not hold the newest `main`. Nobody can hold `main` any more: whoever comes second merges (the lead, 27 December).
// It asks for no planted faults any more (docs/decisions/285-short-rules.md). `tools/team/faults` plays them for whoever wants to know.
// None of the six kinds starts at a push: `tools/team/six` does that for a commit the lead names. Should one start at a push again, this starts it where the last commit says [skip ci] and GitHub does not.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { onGitHub, repoOf } from './faults.ts';
import { KINDS } from './six.ts';

/** The workflows that a push to `main` with these files starts, by GitHub's own lists: `paths` in each file, or every push where there is none. Those that a person cannot start by hand are left out. */
export function startsOn(files: string[], workflows: { name: string; text: string }[]): string[] {
  return workflows.filter(({ text }) => {
    const on = text.split(/^permissions:/m)[0], push = /^ {2}push:.*(?:\n {4}.*)*/m.exec(on)?.[0]; if (!push || !/branches: *\[ *main *\]/.test(push) || !/^ {2}workflow_dispatch:/m.test(on)) return false;
    const paths = /paths: *\[([^\]]*)\]/.exec(push)?.[1].split(',').map((p) => p.trim().replace(/^['"]|['"]$/g, '')); return !paths || files.some((f) => paths.some((p) => path.matchesGlob(f, p)));
  }).map((w) => w.name);
}

const stop = (code: number, ...lines: string[]): never => { process.stdout.write(`${lines.join('\n')}\n`); process.exit(code); };
const run = (cmd: string, ...args: string[]) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? r.error?.message ?? '').trim() }; };

if (import.meta.main) {
  if (process.argv.length > 2) stop(2, 'tools/team/push takes nothing behind it. Nobody holds main any more');
  const repo = repoOf('.') ?? stop(2, 'Which repository? There is no remote "origin".');
  if (!run('git', 'fetch', '--quiet', 'origin', 'main').ok) stop(2, 'main could not be fetched. Nothing was pushed.');
  if (!run('git', 'merge-base', '--is-ancestor', 'FETCH_HEAD', 'HEAD').ok) stop(3, 'main has moved on. Merge origin/main, look at what met, and come back. Nothing was pushed.');
  const sha = run('git', 'rev-parse', 'HEAD').out, top = run('git', 'rev-parse', '--show-toplevel').out, files = run('git', 'diff', '--name-only', 'FETCH_HEAD', sha).out.split('\n').filter(Boolean), said = run('git', 'log', '-1', '--format=%B', sha).out;
  const p = run('git', 'push', 'origin', `${sha}:refs/heads/main`); if (!p.ok) stop(3, 'The push was refused. Somebody was quicker, or it is not allowed here. Nothing was pushed.', p.err);
  if (run('git', 'status', '--porcelain', '--untracked-files=no').out) process.stdout.write('Changes that are in no commit stayed here.\n');
  const place = path.join(top, '.github/workflows'), all = existsSync(place) ? readdirSync(place).filter((f) => KINDS.includes(f)).map((name) => ({ name, text: readFileSync(path.join(place, name), 'utf8') })) : [];
  if (/\[(?:skip ci|ci skip|no ci|skip actions|actions skip)\]/i.test(said)) for (const w of startsOn(files, all)) process.stdout.write(onGitHub(repo, { name: '', run: w }, sha) ? `${w}: green already for this commit\n` : run('gh', 'api', '-X', 'POST', `repos/${repo}/actions/workflows/${w}/dispatches`, '-f', 'ref=main').ok ? `${w}: started on main\n` : `${w} could NOT be started on main. Start it by hand\n`);
  stop(0, `${sha.slice(0, 9)} is on main.`);
}
