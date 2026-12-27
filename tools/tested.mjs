// Everything a team's machine can test, and one line in a commit that says so: `npm run tested`, or `npm run tested -- check world` for a part.
// The line names only what ran and was green on exactly this tree (docs/testing.md). It commits and never pushes.
import { spawn, execFileSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism, homedir, tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const web = 'apps/web', node = (...a) => ['node', a], npm = (...a) => ['npm', ['run', ...a]], playwright = (...a) => ['npx', ['playwright', 'test', ...a, '--trace', 'off']];
const times = (n, one) => Array.from({ length: n }, (_, i) => one(i));

/** We build for Android and Chrome (27 December). SAFARI=1 plays Safari's engine as well. */
const BROWSERS = process.env.SAFARI === '1' ? ['chromium', 'webkit'] : ['chromium'], only = (project) => (BROWSERS.length > 1 ? [] : ['--project', project]);
/** A lane has a copy of the tree to itself, because breaks write into the files they break. What stands in one lane runs one after the other: it shares a port, or a build. */
const LANES = [
  { pictures: [{ in: web, run: ['npx', ['vite', 'build', '--mode', 'pictures']] }, { in: web, run: playwright('-c', 'e2e/playwright.config.ts', ...only('chromium-*')) }],
    breaks: [{ in: web, run: node('e2e/breaks.mjs') }] },
  { world: [{ in: web, run: ['npx', ['vite', 'build']] }, { in: web, run: playwright('-c', 'e2e/world/world.config.ts', ...only('chromium')) }, { in: web, run: node('e2e/breaks.mjs', 'world') }, { run: node('evals/personas/rehearse.mjs') }, { run: node('evals/personas/rehearse-second.mjs') },
    // Nothing from outside runs or is reached, on the page as Pages serves it.
    { run: npm('build', '-w', '@vidura/web') }, { run: npm('build', '-w', '@vidura/front') }, { run: node('apps/front/test/outside.mjs', ...BROWSERS) }],
    engine: [...BROWSERS.flatMap((b) => [{ run: node('packages/engine/e2e/tabs.mjs', b) }, { run: node('packages/engine/e2e/left.mjs', b) }, { run: node('packages/engine/e2e/forget.mjs', b) }, { run: node('packages/engine/e2e/silent.mjs', b) }, { run: node('packages/engine/e2e/renew.mjs', b) }, { run: node('packages/engine/e2e/papers/run.mjs', b) }]), { run: node('packages/engine/tools/breaks.mjs') }, { run: node('workers/count-breaks.mjs') }] },
  { check: [{ run: npm('check') }, { run: node('tools/safe/breaks.mjs') }],
    evals: [['run.mjs', 'gold', '--by'], ['run.mjs', 'reader', '--show', '--min', '1'], ['run.mjs', 'recorded', '--set', 'all', '--show', '--by', '--min', '0.92'], ['spoken.mjs', 'recorded', '--show', '--min', '0.9'], ['small.mjs', 'recorded']]
      .map(([file, ...a]) => ({ run: node(`evals/assistant/${file}`, ...a) })).concat([
        // One to a line, so that two teams can each add their own.
        // The written answers of every used set, as the workflow scores them. One was red for hours, because only GitHub asked.
        ...['used', 'used3', 'used4'].flatMap((set) => [{ run: node('evals/assistant/run.mjs', 'gold', '--set', set) }, { run: node('evals/assistant/spoken.mjs', 'gold', '--set', set, '--show') }]), { run: node('evals/assistant/spoken.mjs', 'gold', '--show') },
        { run: node('evals/care/score.mjs', '--show') },
        { run: node('evals/masking/score.mjs', '--show') },
        { run: node('evals/masking/caught.mjs', '--show') },
        { run: node('evals/unread/holes.mjs') },
        { run: node('evals/unread/asked.mjs') },
        ...[1, 2, 3].map((n) => ({ run: node('evals/unread/parted.mjs', `--part=${n}/3`) })),
        { run: node('evals/assistant/perfect.mjs', '--min', '0.99', '--lost', '0') },
        { run: node('evals/heard/run.mjs', '--show', '--check') },
        { run: node('evals/spent/run.mjs', '--show', '--check') },
        ...['1/3', '2/3', '3/3'].map((part) => ({ run: node('evals/hours/run.mjs', 'all', part) })),
        ...['en,es', 'pt,fr,te'].map((x) => ({ run: node('evals/heard/slips.mjs', `--only=${x}`) })),
        { run: node('evals/guard/score.mjs', '--floor') },
        { run: node('evals/guard/score.mjs', 'recorded', '--floor') },
        { run: node('--test', 'evals/assistant/test/*.test.mjs') },
      ]), },
];
/** Alone on the machine, after the lanes, because it takes every processor: as on GitHub, five times 4,000 histories, each with dice of its own, every rule broken once, boxes that do not open, the server's promises, and a life of 50,000 records. A list in the list runs together. */
const LAST = { sync: [times(5, () => ({ run: node('--test', 'packages/sync/test/sync.test.ts'), env: { RUNS: '4000' } })), times(4, (i) => ({ run: node('packages/sync/tools/mutate.ts'), env: { SHARE: `${i}/4` } })), [{ run: node('--test', '--test-name-pattern', 'whatever box', 'packages/sync/test/going-on.test.ts'), env: { RUNS: '1500' } }, { run: node('--test', '--test-name-pattern', 'random damage', 'packages/sync/test/strict.test.ts'), env: { RUNS: '600' } }, { run: node('workers/breaks.mjs') }], { run: node('packages/sync/tools/bench.ts', '50000') }] };
const ALL = [...LANES, LAST].flatMap((l) => Object.keys(l)), wanted = process.argv.slice(2), unknown = wanted.filter((w) => !ALL.includes(w));
if (unknown.length) { console.log(`There is no ${unknown.join(', ')}. There are: ${ALL.join(' ')}`); process.exit(1); }
const clean = () => git('status', '--porcelain') === '';
if (!clean()) { console.log('Commit first: the line speaks about a commit, and here is something that is in none.'); process.exit(1); }
const head = git('rev-parse', 'HEAD'), tree = git('rev-parse', 'HEAD^{tree}'), home = mkdtempSync(path.join(tmpdir(), 'tested-'));
const browsers = path.join(homedir(), '.cache/vidura-browsers'), env = { ...process.env, ...(!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(browsers) ? { PLAYWRIGHT_BROWSERS_PATH: browsers } : {}) };

const running = new Set(), since = Date.now(), minutes = (from) => `${((Date.now() - from) / 60_000).toFixed(1)} min`;
const step = (s, cwd, log) => new Promise((done) => {
  const out = createWriteStream(log, { flags: 'a' }), p = spawn(s.run[0], s.run[1], { cwd: path.join(cwd, s.in ?? ''), env: { ...env, ...s.env }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  running.add(p); p.stdout.pipe(out, { end: false }); p.stderr.pipe(out, { end: false });
  p.on('error', () => done(false)); p.on('close', (code) => { running.delete(p); out.end(); done(code === 0); });
});
const tidy = () => {
  for (const p of running) try { process.kill(-p.pid, 'SIGKILL'); } catch { /* gone already */ }
  for (const i of [...LANES, LAST].keys()) if (existsSync(path.join(home, `lane${i}`))) git('worktree', 'remove', '--force', path.join(home, `lane${i}`));
};
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { tidy(); process.exit(1); });

const green = [], red = [];
async function lane(jobs, i) {
  const mine = Object.entries(jobs).filter(([name]) => !wanted.length || wanted.includes(name)); if (!mine.length) return;
  const at = path.join(home, `lane${i}`); git('worktree', 'add', '--quiet', '--detach', at, head);
  // Links and not copies where the disk allows it: nothing here writes into a package that is there.
  try { execFileSync('cp', ['-al', path.join(root, 'node_modules'), at], { stdio: 'pipe' }); } catch { rmSync(path.join(at, 'node_modules'), { recursive: true, force: true }); execFileSync('cp', ['-a', path.join(root, 'node_modules'), at]); }
  for (const [name, steps] of mine) {
    const from = Date.now(), log = path.join(home, `${name}.log`); let ok = true;
    for (const s of steps) if ((await Promise.all([s].flat().map((one) => step(one, at, log)))).includes(false)) { ok = false; break; }
    (ok ? green : red).push(name); console.log(`${ok ? 'green' : 'RED  '} ${name.padEnd(9)} ${minutes(from)}   ${log}`);
    if (!ok) console.log(readFileSync(log, 'utf8').slice(-2500));
  }
}
console.log(`${wanted.length ? wanted.join(' ') : ALL.join(' ')} on ${head.slice(0, 7)}, ${availableParallelism()} processors`);
// With four processors or fewer one lane runs after the other: beside each other they take each other's time, and a test that waits too long fails for that alone. SIDE_BY_SIDE=1 asks for the old way.
const crowded = availableParallelism() <= 4 && process.env.SIDE_BY_SIDE !== '1';
try { if (crowded) for (const [i, l] of LANES.entries()) await lane(l, i); else await Promise.all(LANES.map(lane)); await lane(LAST, LANES.length); } finally { tidy(); }
console.log(`${minutes(since)} in all`);
if (red.length) { console.log(`Red: ${red.join(', ')}. No line is written.`); process.exit(1); }
if (git('rev-parse', 'HEAD') !== head || !clean()) { console.log('Green, but the tree has changed meanwhile, so no line is written.'); process.exit(1); }
const line = `Tested-tree: ${tree} ${ALL.filter((n) => green.includes(n)).join(' ')}`;
git('commit', '--allow-empty', '--quiet', '-m', `Tested on a team's machine [skip ci]\n\n${line}`);
console.log(`${line}\nIt stands in a commit of its own now. Push it.`);
try { const n = git('rev-list', '--count', 'HEAD..origin/main'); if (n !== '0') console.log(`main is ${n} commits ahead of this branch, as far as was last fetched: merge it and test once more before you close.`); } catch { /* not fetched here */ }
