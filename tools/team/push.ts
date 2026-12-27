// tools/team/push [--for <word of the hold>] [--look]   pushes the commit you stand on to `main`, unless somebody holds `main` on the board.
//
// A hold is a line of its own in a post on issue 1:     HOLD main until 22:42, #151          the hour is UTC, and behind the comma stands who may push meanwhile.
// Whatever follows the first full stop on that line is talk, and gives nobody a right.
// It ends by itself at that hour, at most three hours after the post. Earlier, with a line:   HOLD main over
// The newest of these lines counts. Whom the hold is for pushes with `--for '#151'`. `--look` only says how it stands.
// Whoever writes one looks at once whether it was understood: `tools/team/push --look`. When the board or the newest such line cannot be read, nothing is pushed. It never forces, and it pushes nothing that does not hold the newest `main`.
//
// Before that it asks for the planted faults about danger, medicines, keys and what leaves the device, where the branch has touched them: green for exactly this commit, from `tools/team/faults` or from GitHub. All others play on `main`.
// GitHub starts nothing for a push whose last commit says [skip ci]. Then this starts what the push has touched, so that `main` is never untested without a word.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { type Missing, missing, onGitHub, repoOf } from './faults.ts';

export interface Post { body: string; created_at: string; user: { login: string } }
export interface Hold { until: number; why: string }
const LONGEST = 3 * 3600_000, LINE = /^\s*\**(?:[A-Z][\w ,]{0,30}:)?[\s*]*HOLD main\b(.*)$/, WHAT = /^ until (\d{1,2}):(\d\d)(?: UTC)?\s*,\s*(\S.*)$/;

/** The hold that stands at `now`, or none. A line that nobody can read is a hold without an hour: whoever wrote it believes that main is held. Only posts of the board's owner count: anybody may write on a public issue. */
export function holdAt(posts: Post[], owner: string, now: number): Hold | undefined {
  const lines = posts.filter((p) => p.user.login === owner).sort((a, b) => a.created_at.localeCompare(b.created_at))
    .flatMap((p) => p.body.split('\n').map((l) => LINE.exec(l.replace(/\r$/, ''))).filter((m) => m !== null).map((m) => ({ m, at: Date.parse(p.created_at) })));
  const last = lines.at(-1), said = last?.m[1].split(/\*\*|[.!](?=[\s*]|$)/)[0].trimEnd(); if (!last || said === undefined || said === ' over' || now - last.at > LONGEST) return undefined;
  const [, h, min, why] = WHAT.exec(said) ?? []; if (!why || +h > 23 || +min > 59) return { until: Number.NaN, why: `HOLD main${said}` };
  const day = new Date(last.at); day.setUTCHours(+h, +min, 0, 0); let until = day.getTime(); if (until < last.at - 60_000) until += 24 * 3600_000;       // "until 00:20", written before midnight
  // An hour that lay behind the post already is a hold that is over, and not one until tomorrow evening.
  return until - last.at > LONGEST || until <= now ? undefined : { until, why };
}
/** Is the hold for whoever says this word? A whole word of its reason, so that #15 does not open what is held for #151. */
export const mine = (hold: Hold, word: string | undefined): boolean => !!word?.trim() && !Number.isNaN(hold.until) && hold.why.toLowerCase().split(/[\s,;:()]+/).includes(word.trim().toLowerCase());

/** The workflows that a push to `main` with these files starts, by GitHub's own lists: `paths` in each file, or every push where there is none. Those that a person cannot start by hand are left out. */
export function startsOn(files: string[], workflows: { name: string; text: string }[]): string[] {
  return workflows.filter(({ text }) => {
    const on = text.split(/^permissions:/m)[0], push = /^ {2}push:.*(?:\n {4}.*)*/m.exec(on)?.[0]; if (!push || !/branches: *\[ *main *\]/.test(push) || !/^ {2}workflow_dispatch:/m.test(on)) return false;
    const paths = /paths: *\[([^\]]*)\]/.exec(push)?.[1].split(',').map((p) => p.trim().replace(/^['"]|['"]$/g, '')); return !paths || files.some((f) => paths.some((p) => path.matchesGlob(f, p)));
  }).map((w) => w.name);
}
/** The six kinds that say whether `main` is green. Housekeeping starts itself again. */
const KINDS = ['check.yml', 'web.yml', 'engine.yml', 'android.yml', 'sync.yml', 'evals.yml'];

const stop = (code: number, ...lines: string[]): never => { process.stdout.write(`${lines.join('\n')}\n`); process.exit(code); };
const run = (cmd: string, ...args: string[]) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? r.error?.message ?? '').trim() }; };
const stands = (h: Hold) => (Number.isNaN(h.until) ? `The newest line about a hold cannot be read: "${h.why}". It goes: HOLD main until 22:42, #151   or: HOLD main over` : `main is held until ${clock(h.until)}: ${h.why}`);
const clock = (t: number) => `${new Date(t).toISOString().slice(11, 16)} UTC`;

function board(repo: string, now: number): Post[] {
  const since = new Date(now - LONGEST - 600_000).toISOString(), all: Post[] = [];
  for (let page = 1; ; page++) {
    const r = run('gh', 'api', `repos/${repo}/issues/1/comments?since=${since}&per_page=100&page=${page}`); let got: unknown;
    try { got = r.ok ? JSON.parse(r.out) : undefined; } catch { /* no answer, or half of one */ }
    if (!Array.isArray(got)) return stop(2, 'The board cannot be read, so nobody knows whether main is held. Nothing was pushed.', r.err.split('\n')[0]);
    all.push(...got as Post[]); if (got.length < 100) return all;
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2), at = args.indexOf('--for'), word = at < 0 ? undefined : args.splice(at, 2)[1], look = args.includes('--look'); if (at >= 0 && !word || args.some((a) => a !== '--look')) stop(2, 'tools/team/push [--for <word of the hold>] [--look]');
  const repo = repoOf('.') ?? stop(2, 'Which repository? There is no remote "origin".');
  if (!look) {
    if (!run('git', 'fetch', '--quiet', 'origin', 'main').ok) stop(2, 'main could not be fetched. Nothing was pushed.');
    if (!run('git', 'merge-base', '--is-ancestor', 'FETCH_HEAD', 'HEAD').ok) stop(3, 'main has moved on. Merge origin/main, look at what met, and come back. Nothing was pushed.');
    let open: Missing[]; try { open = missing(run('git', 'rev-parse', '--show-toplevel').out, repo, run('git', 'rev-parse', 'HEAD').out, run('git', 'rev-parse', 'FETCH_HEAD').out); } catch (e) { open = stop(2, `The planted faults could not be counted: ${(e as Error).message}. Nothing was pushed.`); }
    if (open.length) stop(4, 'Planted faults stand on what this branch has touched, and no green run of them is known for this commit:', ...open.map((o) => `  ${o.list.name}: ${o.n}${o.red ? ', RED at the last try' : ''}`), 'Play them: tools/team/faults. An unnoticed one is a question about the app first. Nothing was pushed.');
  }
  const sha = run('git', 'rev-parse', 'HEAD').out, now = Date.now(), hold = holdAt(board(repo, now), repo.split('/')[0], now);      // read last, right before the push
  if (look) stop(hold ? 1 : 0, hold ? stands(hold) : 'main is free');
  if (hold && !mine(hold, word)) stop(1, stands(hold), 'Nothing was pushed. A hold ends by itself. If the hold is for you, say so: tools/team/push --for <a word of it>');
  const top = run('git', 'rev-parse', '--show-toplevel').out, files = run('git', 'diff', '--name-only', 'FETCH_HEAD', sha).out.split('\n').filter(Boolean), said = run('git', 'log', '-1', '--format=%B', sha).out;
  const p = run('git', 'push', 'origin', `${sha}:refs/heads/main`); if (!p.ok) stop(3, 'The push was refused. Somebody was quicker, or it is not allowed here. Nothing was pushed.', p.err);
  if (run('git', 'status', '--porcelain', '--untracked-files=no').out) process.stdout.write('Changes that are in no commit stayed here.\n');
  const place = path.join(top, '.github/workflows'), all = existsSync(place) ? readdirSync(place).filter((f) => KINDS.includes(f)).map((name) => ({ name, text: readFileSync(path.join(place, name), 'utf8') })) : [];
  if (/\[(?:skip ci|ci skip|no ci|skip actions|actions skip)\]/i.test(said)) for (const w of startsOn(files, all)) process.stdout.write(onGitHub(repo, w, sha) ? `${w}: green already for this commit\n` : run('gh', 'api', '-X', 'POST', `repos/${repo}/actions/workflows/${w}/dispatches`, '-f', 'ref=main').ok ? `${w}: started on main\n` : `${w} could NOT be started on main. Start it by hand\n`);
  stop(0, `${sha.slice(0, 9)} is on main.`);
}
