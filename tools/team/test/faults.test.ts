import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { careful } from '../../safe/changed.ts';
import { covers, green, LISTS, touchesApp } from '../faults.ts';
import { RULES } from '../../safe/quick.ts';

const real = path.resolve(import.meta.dirname, '../../..');
test('tests, tools and words are no part of the app, and one file of the app among them is enough', () => {
  assert.ok(!touchesApp(['packages/engine/test/a.test.ts', 'apps/web/e2e/x.spec.ts', 'packages/engine/tools/breaks.mjs', 'workers/count-breaks.mjs', 'apps/android/breaks.mjs', 'tools/team/push.ts', 'docs/testing.md', 'AGENTS.md', '.github/workflows/check.yml', 'evals/hunt/prepare.ts']));
  for (const f of ['packages/engine/src/turns.ts', 'apps/web/src/look/wide.css', 'workers/vault/src/vault.ts', 'apps/android/app/src/main/java/day/vidura/app/Rings.kt', 'package-lock.json']) assert.ok(touchesApp(['docs/testing.md', f]), f);
});
test('only green, only this commit, only against this main or one before it', () => {
  const l = { commit: 'c', base: 'm1', list: 'engine', green: true }, older = (a: string, b: string) => a === b || (a === 'm1' && b === 'm2');
  assert.ok(green([l], 'engine', 'c', 'm1', older)); assert.ok(green([l], 'engine', 'c', 'm2', older)); assert.ok(!green([l], 'engine', 'c', 'm0', older)); assert.ok(!green([l], 'engine', 'd', 'm1', older)); assert.ok(!green([l], 'pages', 'c', 'm1', older)); assert.ok(!green([{ ...l, green: false }], 'engine', 'c', 'm1', older));
});
test('the careful ones alone are not all', () => { const l = { commit: 'c', base: 'm', list: 'engine', green: true, careful: true }, same = (a: string, b: string) => a === b; assert.ok(green([l], 'engine', 'c', 'm', same)); assert.ok(!green([l], 'engine', 'c', 'm', same, true)); });
test('danger, medicines, keys and what leaves the device are careful, and a day, a sum or a page is not', () => {
  for (const f of ['packages/assistant/src/care.ts', 'packages/assistant/src/one-road.ts', 'packages/assistant/src/acting.ts', 'packages/assistant/src/before.ts', 'packages/assistant/src/no-connection.ts', 'packages/engine/src/medicines.ts', 'packages/engine/src/every-turn.ts', 'packages/engine/test/both-said.test.ts', 'packages/engine/test/one-dose.test.ts', 'packages/engine/src/twins.ts', 'packages/engine/test/medicine-card.test.ts', 'packages/assistant/src/mask.ts', 'packages/assistant/src/relay.ts', 'packages/assistant/src/jobs.ts', 'packages/assistant/src/prompts/act.ts', 'packages/crypto/src/rules.ts', 'packages/sync/src/account.ts', 'packages/engine/src/vault.ts', 'apps/web/src/signed-in.ts', 'packages/engine/src/keys.ts', 'workers/vault/src/vault.ts', 'apps/web/src/screens/keys/gate.tsx', 'apps/web/src/google.ts', 'apps/android/app/src/main/java/day/vidura/app/Locks.kt']) assert.ok(careful(f), f);
  for (const f of ['packages/engine/src/answers/day.ts', 'packages/assistant/src/amounts.ts', 'packages/money/src/sums.ts', 'apps/web/src/router.ts', 'apps/web/src/look/wide.css', 'packages/engine/src/agenda.ts', 'apps/web/src/screens/track/track.tsx']) assert.ok(!careful(f), f);
});
test('every list of planted faults is known here', () => {
  const all = RULES.filter((r) => !r.quick && r.run[2] === '--lines').map((r) => r.run[1]);
  assert.ok(all.length >= 7); assert.deepEqual([...new Set(LISTS.map((l) => l.script))].sort(), all.sort()); for (const l of LISTS) if (l.run) assert.ok(existsSync(path.join(real, '.github/workflows', l.run)), l.run);
});
test('every list says how many stand on what has changed', { timeout: 60_000 }, () => {
  for (const l of LISTS) { const r = spawnSync('node', [l.script, ...(l.place ? [l.place] : []), '--since', 'HEAD', '--count'], { cwd: real, encoding: 'utf8' }); assert.match(r.stdout.trim().split('\n').at(-1)!, /^\d+$/, `${l.name}: ${r.stderr.slice(0, 300)}`); }
});

/** A small project with the same lists. Two faults of the engine's list stand on `packages/engine/src/a.ts`; they are caught unless that file says "blind". One more stands on `b.ts`, and is named when that file alone has changed. */
const SCRIPT = `import { execFileSync } from 'node:child_process'; import { readFileSync } from 'node:fs';
const a = process.argv.slice(2), ref = a[a.indexOf('--since') + 1], mine = import.meta.url.includes('packages/engine/'), files = execFileSync('git', ['diff', '--name-only', ref, 'HEAD'], { encoding: 'utf8' }), plain = readFileSync('packages/engine/src/a.ts', 'utf8').includes('plain'), n = mine && files.includes('packages/engine/src/a.ts') && !(plain && a.includes('--careful')) ? 2 : mine && files.includes('packages/engine/src/b.ts') ? 1 : 0;
if (readFileSync('packages/engine/src/a.ts', 'utf8').includes('mute')) process.exit(1);
if (a.includes('--count')) { console.log(n); process.exit(0); }
const s = readFileSync('packages/engine/src/a.ts', 'utf8'); if (s.includes('early')) process.exit(0); if (n === 1) { console.log(readFileSync('packages/engine/src/b.ts', 'utf8').includes('blind') ? 'MISSED  three: its test passes' : 'caught  three'); process.exit(readFileSync('packages/engine/src/b.ts', 'utf8').includes('blind') ? 1 : 0); } console.log('caught  one'); console.log(s.includes('blind') ? 'MISSED  two: its test passes' : 'caught  two'); process.exit(s.includes('blind') ? 1 : 0);\n`;
function place(github = '{"workflow_runs":[]}') {
  const dir = mkdtempSync(path.join(tmpdir(), 'near-')), here = path.join(dir, 'here'), bare = path.join(dir, 'main.git');
  const git = (cwd: string, ...a: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const put = (f: string, s: string, mode = 0o644) => { mkdirSync(path.dirname(path.join(here, f)), { recursive: true }); writeFileSync(path.join(here, f), s); chmodSync(path.join(here, f), mode); git(here, 'add', '-A'); git(here, 'commit', '-qm', f); return git(here, 'rev-parse', 'HEAD'); };
  git(dir, 'init', '-q', '--bare', '-b', 'main', bare); git(dir, 'clone', '-q', bare, here); for (const l of LISTS) { mkdirSync(path.dirname(path.join(here, l.script)), { recursive: true }); writeFileSync(path.join(here, l.script), SCRIPT); }
  const first = put('packages/engine/src/a.ts', 'one'); git(here, 'push', '-q', 'origin', 'HEAD:refs/heads/main'); git(here, 'switch', '-qc', 'mine');
  // The board is empty; what is asked about runs gets the answer of this test, with the commit that was asked for.
  writeFileSync(path.join(dir, 'gh'), `#!/bin/sh\necho "$*" >> '${dir}/asked'\ncase "$2" in *workflows/long.yml*status=success*) cat '${dir}/earlier' 2>/dev/null || echo '{}';; *workflows/long.yml*|*workflows/engine.yml*) sha=$(echo "$2" | sed 's/.*head_sha=\\([0-9a-f]*\\).*/\\1/'); echo '${github}' | sed "s/SHA/$sha/";; *workflows*) echo '{}';; *) echo '[]';; esac\n`); chmodSync(path.join(dir, 'gh'), 0o755);
  const run = (tool: string, ...a: string[]) => { const r = spawnSync(path.join(real, 'tools/team', tool), a, { cwd: here, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.invalid', PATH: `${dir}:${process.env.PATH}`, BOARD: 'owner/repo' } }); return { code: r.status, said: r.stdout }; };
  /** What `tools/team/faults` would still play for this commit, as "engine 2". Throws when a list cannot count. */
  const left = (): string => { const r = spawnSync('node', ['--input-type=module', '-e', `import { missing } from ${JSON.stringify(path.join(real, 'tools/team/faults.ts'))}; console.log(missing('.', 'owner/repo', process.argv[1], process.argv[2]).map((m) => m.list.name + ' ' + m.n + (m.red ? ' red' : '')).join(', '));`, git(here, 'rev-parse', 'HEAD'), git(here, 'rev-parse', 'origin/main')], { cwd: here, encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, BOARD: 'owner/repo' } }); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
  const started = () => (existsSync(path.join(dir, 'asked')) ? readFileSync(path.join(dir, 'asked'), 'utf8') : '').split('\n').filter((l) => l.includes('POST')).map((l) => /workflows\/([\w.]+)\/dispatches -f ref=main$/.exec(l)?.[1] ?? l);
  const earlier = (...shas: string[]) => { writeFileSync(path.join(dir, 'earlier'), JSON.stringify({ workflow_runs: shas.map((head_sha) => ({ head_sha, conclusion: 'success', display_title: 'Long run' })) })); };
  return { dir, head: () => git(here, 'rev-parse', 'HEAD'), put, run, left, started, earlier, first, onMain: () => git(bare, 'rev-parse', 'main'), gone: () => rmSync(dir, { recursive: true, force: true }) };
}
const inside = (f: (p: ReturnType<typeof place>) => void, github?: string) => { const p = place(github); try { f(p); } finally { p.gone(); } };
test('what touches the app is still to be played until its planted faults are green for exactly this commit', () => inside((p) => {
  p.put('packages/engine/src/a.ts', 'two'); assert.equal(p.left(), 'engine 2');
  const played = p.run('faults'); assert.equal(played.code, 0, played.said); assert.match(played.said, /green engine: 2 of 2/);
  const word = p.put('docs/b.md', 'x'); assert.match(p.run('faults').said, /Nothing to play/, `nothing came near since: ${word}`);
  p.put('packages/engine/src/a.ts', 'three'); assert.equal(p.left(), 'engine 2', 'another commit that touches it, another run');
  assert.equal(p.run('faults').code, 0); assert.match(p.run('faults').said, /Nothing to play/); assert.equal(p.left(), '');
}));
test('after a green run only what has come near since is played, and an unnoticed one among it is red', () => inside((p) => {
  const a = p.put('packages/engine/src/a.ts', 'two'); assert.match(p.run('faults').said, /green engine: 2 of 2/);
  p.put('packages/engine/src/b.ts', 'blind'); assert.equal(p.left(), 'engine 1');
  const played = p.run('faults'); assert.equal(played.code, 1, played.said); assert.match(played.said, new RegExp(`engine 1 since ${a.slice(0, 9)}`)); assert.match(played.said, /MISSED {2}three/); assert.equal(p.left(), 'engine 1 red');
  p.put('packages/engine/src/b.ts', 'three'); assert.match(p.run('faults').said, /green engine: 1 of 1/); assert.equal(p.left(), '');
}));
test('a red run is nothing to go on from: all are played again', () => inside((p) => {
  p.put('packages/engine/src/a.ts', 'blind'); assert.equal(p.run('faults').code, 1); p.put('packages/engine/src/b.ts', 'three'); assert.equal(p.left(), 'engine 2');
}));
test('an unnoticed fault is red and named, and holds no push', () => inside((p) => {
  const c = p.put('packages/engine/src/a.ts', 'blind'), played = p.run('faults'); assert.equal(played.code, 1); assert.match(played.said, /RED +engine: 1 of 2/); assert.match(played.said, /MISSED {2}two/); assert.match(played.said, /about the app first/);
  assert.equal(p.left(), 'engine 2 red'); assert.equal(p.run('push').code, 0); assert.equal(p.onMain(), c);
}));
test('a list that ends early without a word is not green, and one that cannot count says so', () => inside((p) => {
  p.put('packages/engine/src/a.ts', 'early'); assert.equal(p.run('faults').code, 1); assert.equal(p.left(), 'engine 2 red');
  p.put('packages/engine/src/a.ts', 'mute'); assert.throws(p.left, /does not say how many/);
}));
test('tests, tools and words alone go through', () => inside((p) => { p.put('docs/a.md', 'word'); const last = p.put('packages/engine/test/a.test.ts', 'test'); const yes = p.run('push'); assert.equal(yes.code, 0, yes.said); assert.equal(p.onMain(), last); }));
const RUN = (o: object) => JSON.stringify({ workflow_runs: [{ head_sha: 'SHA', conclusion: 'success', display_title: 'Long run', ...o }] });
test('a whole green run on GitHub for this commit counts, and a part, a red one or one of another commit does not', () => {
  inside((p) => { p.put('packages/engine/src/a.ts', 'two'); assert.equal(p.left(), ''); }, RUN({}));
  for (const o of [{ conclusion: 'failure' }, { head_sha: 'another' }, { display_title: 'Long run, only world' }, { display_title: 'Long run, only syncing + servers + lives' }]) inside((p) => { p.put('packages/engine/src/a.ts', 'two'); assert.equal(p.left(), 'engine 2', JSON.stringify(o)); }, RUN(o));
});
test('a planted fault about something else is not careful, and is played when somebody asks for all', () => inside((p) => {
  const c = p.put('packages/engine/src/a.ts', 'plain'); assert.match(p.run('faults').said, /no careful planted fault/); assert.match(p.run('faults', '--all').said, /green engine: 2 of 2/); assert.match(p.run('faults', '--all').said, /Nothing to play/);
  const yes = p.run('push'); assert.equal(yes.code, 0, yes.said); assert.equal(p.onMain(), c); assert.deepEqual(p.started(), []);
}));
test('what GitHub passes over because of [skip ci] is started by the push: only what was touched, and not what was green', () => {
  const FLOW = (paths: string) => `name: X\non:\n  push:\n    branches: [main]\n${paths}  workflow_dispatch:\npermissions: { contents: read }\n`, flows = (p: ReturnType<typeof place>) => { p.put('.github/workflows/check.yml', FLOW('')); p.put('.github/workflows/engine.yml', FLOW("    paths: ['packages/**']\n")); p.put('.github/workflows/android.yml', FLOW("    paths: ['apps/**']\n")); p.put('.github/workflows/tidy.yml', FLOW('')); };
  inside((p) => { flows(p); p.put('packages/engine/src/a.ts', 'plain'); p.put('docs/a [skip ci].md', 'x'); const yes = p.run('push'); assert.equal(yes.code, 0, yes.said); assert.deepEqual(p.started(), ['check.yml', 'engine.yml']); assert.match(yes.said, /engine\.yml: started on main/); });
  inside((p) => { flows(p); p.put('packages/engine/src/a.ts', 'plain'); assert.equal(p.run('push').code, 0); assert.deepEqual(p.started(), [], 'GitHub starts them itself'); });
  inside((p) => { flows(p); p.put('packages/engine/src/a.ts', 'plain'); p.put('docs/a [skip ci].md', 'x'); assert.equal(p.run('push').code, 0); assert.deepEqual(p.started(), ['check.yml']); }, RUN({}));
});
test('green at GitHub a few commits ago counts, while nothing has come near a planted fault since', () => inside((p) => {
  const c = p.put('packages/engine/src/a.ts', 'two'); p.earlier('0'.repeat(40)); p.put('docs/a.md', 'x'); assert.equal(p.left(), 'engine 2', 'a commit that is not in this branch says nothing');
  p.earlier('0'.repeat(40), c); p.put('docs/b.md', 'x'); assert.equal(p.left(), '');
  const d = p.put('packages/engine/src/a.ts', 'three'); assert.equal(p.left(), 'engine 2', `touched again since ${c}: ${d}`);
}));
test('one command takes main in and goes on when main moves in between, and a clash changes nothing', () => {
  const ready = (p: ReturnType<typeof place>, lines = 'true', more = {}) => { p.put('package.json', JSON.stringify({ scripts: { types: 'true', lint: 'true', lines, ...more } })); for (const f of ['push', 'join']) p.put(`tools/team/${f}`, `#!/bin/sh\nexec '${path.join(real, 'tools/team', f)}' "$@"\n`, 0o755); };
  /** Somebody else pushes this file to main. */
  const other = (p: ReturnType<typeof place>, f: string, s: string) => { const d = path.join(p.dir, `other-${Math.random()}`), git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=O', '-c', 'user.email=o@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: d, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); execFileSync('git', ['clone', '-q', path.join(p.dir, 'main.git'), d]); mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); writeFileSync(path.join(d, f), s); git('add', '-A'); git('commit', '-qm', f); git('push', '-q', 'origin', 'HEAD:main'); };
  for (const more of [{ lint: 'false' }, { types: 'false' }]) inside((p) => { ready(p, 'true', more); p.put('docs/mine.md', 'x'); const no = p.run('join'); assert.equal(no.code, 5, no.said); assert.doesNotMatch(no.said, /ticket/); assert.equal(p.onMain(), p.first); });
  // Whoever names tests here would take them for played.
  inside((p) => { ready(p); p.put('docs/mine.md', 'x'); const no = p.run('join', 'packages/core/test/time.test.ts'); assert.equal(no.code, 2); assert.match(no.said, /Play your tests before it/); assert.equal(p.onMain(), p.first); });
  inside((p) => { ready(p); p.put('docs/mine.md', 'x'); other(p, 'docs/theirs.md', 'y'); const yes = p.run('join'); assert.equal(yes.code, 0, yes.said); assert.match(yes.said, /main taken in/); assert.equal(p.onMain(), p.head()); assert.ok(existsSync(path.join(p.dir, 'here/docs/theirs.md')));
    // The last lines remind of the ticket, with what is one's own in this join and nothing of the others.
    assert.match(yes.said.trim(), /is on main\.\nLook at your ticket now\. This just came into main: .*docs\/mine\.md.*\nTick what is true .*tickets\.md$/); assert.doesNotMatch(yes.said, /theirs\.md/); });
  // The first look at the lists is slow, and somebody gets in meanwhile.
  inside((p) => { ready(p, `test -e ../once || { touch ../once; cd ../late && git push -q origin HEAD:main; }`); p.put('docs/mine.md', 'x'); const late = path.join(p.dir, 'late'); execFileSync('git', ['clone', '-q', path.join(p.dir, 'main.git'), late]); writeFileSync(path.join(late, 'late.md'), 'z'); for (const a of [['add', '-A'], ['commit', '-qm', 'late']]) execFileSync('git', ['-c', 'user.name=O', '-c', 'user.email=o@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: late });
    const yes = p.run('join'); assert.equal(yes.code, 0, yes.said); assert.match(yes.said, /main has moved on[\s\S]*main taken in/); assert.equal(p.onMain(), p.head()); });
  inside((p) => { ready(p); p.put('docs/same.md', 'mine'); other(p, 'docs/same.md', 'theirs'); const was = p.head(), no = p.run('join'); assert.equal(no.code, 3, no.said); assert.match(no.said, /docs\/same\.md/); assert.equal(p.head(), was); assert.notEqual(p.onMain(), was); });
  inside((p) => { ready(p, 'false'); p.put('docs/mine.md', 'x'); assert.equal(p.run('join').code, 5); assert.equal(p.onMain(), p.first); });
});
test('a run of one list counts for that list and for no other', () => {
  for (const l of LISTS) { assert.ok(covers('Long run', l.name)); assert.ok(covers(`Long run, only ${l.name}`, l.name)); for (const o of LISTS) if (o !== l) assert.ok(!covers(`Long run, only ${o.name}`, l.name), `${o.name} for ${l.name}`); }
  assert.ok(covers('Long run, only syncing + servers + lives', 'servers')); assert.ok(!covers('Long run, only syncing + servers + lives', 'engine')); assert.ok(!covers('Long run, only ', 'engine'));
});
test('the long run plays every list that tools/team/faults sends to it, all shares of it, and can be asked for one', () => {
  const yml = readFileSync(path.join(real, '.github/workflows/long.yml'), 'utf8'), options = /options: \[([^\]]*)\]/.exec(yml)![1].split(', ');
  for (const l of LISTS.filter((x) => x.run === 'long.yml')) { assert.ok(options.includes(l.name), l.name); const job = yml.split(/^(?= {2}[\w-]+:$)/m).filter((j) => j.includes(`inputs.only == '${l.name}'`)); assert.equal(job.length, 1, l.name); assert.ok(job[0].includes(`node ${l.script}${l.place ? ` ${l.place}` : ''}`), l.name); }
  for (const m of yml.matchAll(/share: \[([^\]]*)\]/g)) { const s = m[1].split(', ').map((x) => x.split('/').map(Number)); assert.deepEqual(s, s.map((_, i) => [i, s.length])); }
  assert.match(yml, /- cron|cron: '/); assert.equal([...yml.matchAll(/^ {2}[\w-]+:\n {4}if: /gm)].length, yml.split(/^jobs:$/m)[1].match(/^ {2}[\w-]+:$/gm)!.length, 'a job plays whatever was asked for');
});
