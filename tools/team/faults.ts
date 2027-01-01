// tools/team/faults [--all]      plays the planted faults, one's own and everybody's, that stand on what this branch has changed and are about danger, medicines, keys or what leaves the device (`careful` in tools/safe/changed.ts), and writes down for this commit what was green. `--all`: the others too.
//
// `tools/team/push` asks for the careful ones before it pushes. All others play on `main`, and whoever touched the file mends a red (the lead, 27 December: they held `main` for ten minutes to half an hour each time). On the night of 26 December two real faults of the app stood behind planted faults that nobody noticed any more, and nobody had looked:
// their own faults were all caught, and the blind ones stood in the lists of others. So an unnoticed one is a question about the app first, and about the test second.
// It plays in a copy of the commit, so nothing here is changed. What is green already for exactly this commit is not played again; a run of the whole list on GitHub for this commit counts as well.
// A branch that changes only tests, tools or words has nothing to show.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { changed } from '../safe/changed.ts';

export interface List { name: string; script: string; place?: string; run: string; here: boolean; parts?: number }
/** Every list there is: which script plays it, and which workflow plays all of it. A new list is written in here, and a test says so when it is not. */
export const LISTS: List[] = [
  { name: 'engine', script: 'packages/engine/tools/breaks.mjs', run: 'engine.yml', here: true },
  { name: 'syncing', script: 'packages/sync/tools/mutate.ts', run: 'sync.yml', here: true, parts: 4 },       // plays one after the other by itself: 143 took over half an hour
  { name: 'servers', script: 'workers/breaks.mjs', run: 'sync.yml', here: true },
  { name: 'counting', script: 'workers/count-breaks.mjs', run: 'sync.yml', here: true },
  { name: 'gates', script: 'tools/safe/breaks.mjs', run: 'check.yml', here: true },
  { name: 'pages', script: 'apps/web/e2e/breaks.mjs', run: 'web.yml', here: true },
  { name: 'world', script: 'apps/web/e2e/breaks.mjs', place: 'world', run: 'web.yml', here: true },
  { name: 'Android app', script: 'apps/android/breaks.mjs', run: 'android.yml', here: !!process.env.ANDROID_HOME },       // needs Gradle and the Android tools. Where a machine has them they are played there, and otherwise only at GitHub
];
export interface Line { commit: string; base: string; list: string; green: boolean; careful?: boolean }

/** Tests, tools and words: they are no part of what a person gets. */
const BESIDE = /(^|\/)(tests?|e2e|tools)\/|(^|\/)(count-)?breaks\.mjs$|\.(md|webp|png)$|^(evals|docs|\.claude|\.github)\//;
export const touchesApp = (files: string[]): boolean => files.some((f) => !BESIDE.test(f));
/** Is this list green for exactly this commit? Where all are asked for, the careful ones alone are not enough. What was played against an older `main` counts, because then it was more; `older` says whether one commit lies in the other. */
export const green = (lines: Line[], list: string, commit: string, main: string, older: (a: string, b: string) => boolean, all = false): boolean => lines.some((l) => l.green && !(all && l.careful) && l.list === list && l.commit === commit && older(l.base, main));

const out = (cwd: string, cmd: string, ...a: string[]): string | undefined => { const r = spawnSync(cmd, a, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout.trim() : undefined; };
const book = (root: string): string => path.resolve(root, out(root, 'git', 'rev-parse', '--git-common-dir') ?? '.git', 'vidura-faults.json');
export function read(root: string): Line[] { try { const all: unknown = JSON.parse(readFileSync(book(root), 'utf8')); return Array.isArray(all) ? all as Line[] : []; } catch { return []; } }
const write = (root: string, l: Line): void => { writeFileSync(book(root), JSON.stringify([...read(root).slice(-400), l], null, 1)); };

/** How many of a list stand on what has changed since `from`. A list that cannot say is an error, and not none. */
function count(root: string, list: List, from: string, all: boolean): number {
  const said = out(root, 'node', list.script, ...(list.place ? [list.place] : []), '--since', from, ...(all ? [] : ['--careful']), '--count')?.split('\n').at(-1) ?? ''; if (!/^\d+$/.test(said)) throw new Error(`${list.script} does not say how many planted faults stand on what has changed`); return +said;
}
function near(root: string, main: string, all: boolean): { list: List; n: number }[] {
  return LISTS.map((list) => ({ list, n: count(root, list, main, all) })).filter((x) => x.n > 0);
}
/** The commits on which GitHub played the whole list lately, green, the newest first. No answer is none. */
function greenRuns(repo: string, file: string, ask: string): string[] {
  if (!file) return []; const said = out('.', 'gh', 'api', `repos/${repo}/actions/workflows/${file}/runs?${ask}`);
  try { return ((JSON.parse(said ?? '{}') as { workflow_runs?: { head_sha: string; conclusion: string; display_title: string }[] }).workflow_runs ?? []).filter((r) => r.conclusion === 'success' && !/, only /.test(r.display_title)).map((r) => r.head_sha); } catch { return []; }
}
/** Did GitHub play the whole list on this commit, and was it green? */
export const onGitHub = (repo: string, file: string, commit: string): boolean => greenRuns(repo, file, `head_sha=${commit}&per_page=30`).includes(commit);
/** `since`: the commit of this branch on which the list was green last. Only what has come near a planted fault after it is still to be played. */
export interface Missing { list: List; n: number; red: boolean; since?: string }
/** What has still to be shown for this commit before it may go into `main`. */
export function missing(root: string, repo: string, commit: string, main: string, all = false): Missing[] {
  const c = changed(root, main); if (!c) throw new Error('It is not known what this branch has changed'); if (!touchesApp(c.files)) return [];
  const lines = read(root), older = (a: string, b: string) => spawnSync('git', ['merge-base', '--is-ancestor', a, b], { cwd: root }).status === 0;
  // Green a few commits ago is green still when nothing has come near a planted fault of that list since (PL1, 27 December: `main` moved every few minutes, and the same 308 were played again and again).
  // And each planted fault by itself, not only all of them together: what `main` brought touched 6 of 723, and all 723 began again while `main` moved on (W1, 27 December). What differs from `main` here came before that commit, and was played there, or after it, and is played now.
  const before = (list: List): { from: string; n: number } | undefined => lines.filter((l) => l.green && l.list === list.name && !(all && l.careful) && l.commit !== commit && older(l.commit, commit) && older(l.base, main)).map((l) => ({ from: l.commit, n: count(root, list, l.commit, all) })).sort((a, b) => a.n - b.n)[0];
  const still = (list: List): boolean => before(list)?.n === 0
    // The list of the Android app is played at GitHub only, and takes half an hour: `main` has moved on by then (PL1). GitHub plays all of a list, so it does not matter which `main` that was.
    || [...new Set(greenRuns(repo, list.run, 'status=success&per_page=60'))].filter((c) => c !== commit && older(c, commit)).slice(0, 5).some((c) => count(root, list, c, all) === 0);
  return near(root, main, all).filter(({ list }) => !green(lines, list.name, commit, main, older, all) && !still(list) && !onGitHub(repo, list.run, commit)).map((x) => { const b = before(x.list); return b && b.n < x.n ? { ...x, n: b.n, since: b.from } : x; }).map((x) => ({ ...x, red: lines.some((l) => !l.green && l.commit === commit && l.list === x.list.name) }));
}
export const repoOf = (root: string): string | undefined => process.env.BOARD ?? /[:/]([^/:]+\/[^/]+?)(?:\.git)?$/.exec(out(root, 'git', 'remote', 'get-url', 'origin') ?? '')?.[1];

/** Are the packages here exactly those that `lock` names? npm writes down what it has put there. One that is optional may be missing: it is for another machine. */
export function fits(lock: string, there: string): boolean {
  interface Lock { packages: Record<string, { version?: string; integrity?: string; optional?: true }> }
  try {
    const want = (JSON.parse(lock) as Lock).packages, has = (JSON.parse(there) as Lock).packages, names = Object.keys(want).filter((k) => k.startsWith('node_modules/'));
    return names.every((k) => (has[k] ? has[k].version === want[k].version && has[k].integrity === want[k].integrity : !!want[k].optional)) && Object.keys(has).every((k) => want[k]);
  } catch { return false; }
}
/** The packages for the copy: links to the ones here when they are the right ones, which takes a second, and otherwise a fetch. Nothing that plays writes into a package. */
function packages(root: string, at: string): boolean {
  const lock = path.join(at, 'package-lock.json'), here = path.join(root, 'node_modules'), mine = path.join(here, '.package-lock.json'); if (!existsSync(lock)) return true;
  if (existsSync(mine) && fits(readFileSync(lock, 'utf8'), readFileSync(mine, 'utf8')) && out(at, 'cp', '-al', here, at) !== undefined) return true;
  rmSync(path.join(at, 'node_modules'), { recursive: true, force: true }); return out(at, 'npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--silent') !== undefined;
}

async function main(root: string, all: boolean): Promise<number> {
  const say = (s: string) => process.stdout.write(`${s}\n`);
  if (out(root, 'git', 'status', '--porcelain') !== '') { say('Commit first: what is written down speaks about a commit, and here is something that is in none.'); return 2; }
  if (out(root, 'git', 'fetch', '--quiet', 'origin', 'main') === undefined) { say('main could not be fetched, so it is not known what has changed.'); return 2; }
  const commit = out(root, 'git', 'rev-parse', 'HEAD')!, base = out(root, 'git', 'rev-parse', 'origin/main')!, todo = missing(root, repoOf(root) ?? '', commit, base, all);
  if (!todo.length) { say(`Nothing to play for ${commit.slice(0, 9)}: no ${all ? '' : 'careful '}planted fault stands on what has changed, or all are green.`); return 0; }
  say(`For ${commit.slice(0, 9)}: ${todo.map((t) => `${t.list.name} ${t.n}${t.since ? ` since ${t.since.slice(0, 9)}, where it was green` : ''}`).join(', ')}`);
  const home = mkdtempSync(path.join(tmpdir(), 'faults-')), at = path.join(home, 'tree'), browsers = path.join(homedir(), '.cache/vidura-browsers'), env = { ...process.env, ...(!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(browsers) ? { PLAYWRIGHT_BROWSERS_PATH: browsers } : {}) };
  const children = new Set<ReturnType<typeof spawn>>(), tidy = () => { for (const c of children) if (c.pid) try { process.kill(-c.pid, 'SIGTERM'); } catch { /* it has ended */ } out(root, 'git', 'worktree', 'remove', '--force', at); rmSync(home, { recursive: true, force: true }); };
  process.on('exit', tidy); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(s, () => process.exit(1));
  if (out(root, 'git', 'worktree', 'add', '--detach', '--quiet', at, commit) === undefined || !packages(root, at)) { say('A copy of the commit could not be made ready. Nothing was played.'); return 2; }
  const logs = path.join(tmpdir(), `faults-${commit.slice(0, 9)}`); mkdirSync(logs, { recursive: true }); let bad = 0;
  for (const { list, n, since } of todo) {
    if (!list.here) { say(`${list.name}: ${n}, only on GitHub: gh workflow run ${list.run} --ref <your branch>, and push when that run is green`); bad++; continue; }
    const began = Date.now(), log = path.join(logs, `${list.name.replaceAll(' ', '-')}.txt`); let text = '';
    // Never more parts than faults: a part with nothing in it says that nothing is proven.
    const of = Math.min(list.parts ?? 1, availableParallelism(), n), codes = await Promise.all(Array.from({ length: of }, (_, i) => new Promise<number | null>((done) => {
      const p = spawn('node', [list.script, ...(list.place ? [list.place] : []), '--since', since ?? base, ...(all ? [] : ['--careful'])], { cwd: at, env: of > 1 ? { ...env, SHARE: `${i}/${of}` } : env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); children.add(p); let mine = '';
      for (const s of [p.stdout, p.stderr]) s?.on('data', (x) => { mine += x; }); p.on('error', () => { children.delete(p); done(1); }); p.on('close', (c) => { children.delete(p); text += mine; done(c); });
    }))), code = codes.every((c) => c === 0) ? 0 : 1;
    writeFileSync(log, text); const played = [...text.matchAll(/^\s*(caught|noticed)\b/gm)].length;
    // Green is only what was played to the end, and not a script that ended early without a word.
    const ok = code === 0 && played >= n; write(root, { commit, base, list: list.name, green: ok, ...(all ? {} : { careful: true }) }); if (!ok) bad++;
    say(`${ok ? 'green' : 'RED  '} ${list.name}: ${played} of ${n} noticed, ${((Date.now() - began) / 60_000).toFixed(1)} min${ok ? '' : `, all of it in ${log}`}`);
    if (!ok) for (const l of text.split('\n').filter((x) => /^\s*(MISSED|STALE|CRASHED|UNKNOWN|\?)/.test(x)).slice(0, 20)) say(`      ${l.trim().slice(0, 220)}`);
  }
  if (bad) say('An unnoticed fault is a question about the app first: is the rule still kept, or did something get lost? Only then about the test.');
  return bad ? 1 : 0;
}
if (import.meta.main) process.exit(await main(out('.', 'git', 'rev-parse', '--show-toplevel') ?? '.', process.argv.includes('--all')));
