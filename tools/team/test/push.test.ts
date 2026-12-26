import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { holdAt, mine, type Post } from '../push.ts';

const post = (at: string, body: string, login = 'owner'): Post => ({ created_at: `2026-12-25T${at}:00Z`, body, user: { login } }), at = (x: string) => Date.parse(`2026-12-25T${x}:00Z`), held = (now: string, ...posts: Post[]) => holdAt(posts, 'owner', at(now))?.why;
test('a hold stands until its hour and not a minute longer', () => {
  const p = post('22:20', 'LEAD: thank you.\nHOLD main until 22:42, #151\nMore below.'); assert.equal(held('22:21', p), '#151'); assert.equal(held('22:41', p), '#151'); assert.equal(held('22:42', p), undefined);
  assert.equal(held('22:30', post('22:20', '**HOLD main until 22:42 UTC, #151 (22:05 round).**')), '#151 (22:05 round)'); assert.equal(held('22:30', post('22:20', 'UNBLOCK, the keeper: HOLD main until 22:42, #151\r')), '#151');
});
test('the newest line counts, in whatever order the posts come, and a hold can be ended early', () => {
  const a = post('22:00', 'HOLD main until 23:00, #1'), b = post('22:10', 'HOLD main until 22:30, #2'), c = post('22:15', 'HOLD main over'); assert.equal(held('22:20', b, a), '#2'); assert.equal(held('22:40', a, b), undefined); assert.equal(held('22:20', c, a, b), undefined);
});
test('a stranger holds nothing, and neither does a sentence that only speaks of a hold', () => {
  assert.equal(held('22:21', post('22:20', 'HOLD main until 23:00, me', 'stranger')), undefined);
  for (const s of ['It reads one line, "HOLD main until 23:00, #151", and refuses.', '> HOLD main until 23:00, #151', 'Please HOLD main until 23:00, #151']) assert.equal(held('22:21', post('22:20', s)), undefined, s);
});
test('what is written behind the hold on the same line lets nobody through, and whom it is for gets through', () => {        // the first hold there ever was, word for word
  const h = holdAt([post('22:20', '**HOLD main until 22:50, K1.** K1 has made way five times since yesterday evening. Nobody pushes anything before K1 is in. After you: L1, C4.')], 'owner', at('22:21'))!;
  assert.equal(h.why, 'K1'); assert.ok(mine(h, 'K1')); assert.ok(!mine(h, 'L1')); assert.ok(!mine(h, 'C4')); assert.equal(held('22:23', post('22:20', 'HOLD main until 22:50, K1'), post('22:22', '**HOLD main over.** Thank you, K1.')), undefined);
});
test('a hold that nobody can read holds, says so, and is put right by the next line', () => {
  for (const s of ['HOLD main until 23:00', 'HOLD main until 29:00, #1', 'HOLD main till 23:00, #1', 'HOLD main']) { const h = holdAt([post('22:20', s)], 'owner', at('22:21')); assert.ok(h && Number.isNaN(h.until), s); assert.ok(!mine(h, '#1'), s); assert.equal(held('22:23', post('22:20', s), post('22:22', 'HOLD main over')), undefined, s); }
  assert.equal(held('23:59', post('20:20', 'HOLD main')), undefined, 'and not for ever');
});
test('over midnight it goes on, and an hour that had passed already holds nobody until tomorrow', () => {
  const p = post('23:50', 'HOLD main until 00:20, #7'), t = (x: string) => holdAt([p], 'owner', Date.parse(x))?.why; assert.equal(t('2026-12-26T00:10:00Z'), '#7'); assert.equal(t('2026-12-26T00:20:00Z'), undefined);
  assert.equal(held('22:51', post('22:50', 'HOLD main until 22:42, #7')), undefined); assert.equal(held('12:01', post('12:00', 'HOLD main until 15:01, #7')), undefined, 'longer than three hours');
});
test('whom it is for says a whole word of it', () => { const h = { until: 0, why: '#151, V1 (medicines)' }; for (const w of ['#151', 'v1', 'medicines']) assert.ok(mine(h, w), w); for (const w of ['#15', '151', '', ' ', undefined]) assert.ok(!mine(h, w), String(w)); });

/** A main of its own, and a board that says what it is told. */
function place(board: string) {
  const dir = mkdtempSync(path.join(tmpdir(), 'push-')), git = (cwd: string, ...a: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), here = path.join(dir, 'here'), main = path.join(dir, 'main.git');
  git(dir, 'init', '-q', '--bare', '-b', 'main', main); git(dir, 'clone', '-q', main, here); const commit = (n: string) => { git(here, 'commit', '-q', '--allow-empty', '-m', n); return git(here, 'rev-parse', 'HEAD'); };
  const first = commit('first'); git(here, 'push', '-q', 'origin', 'HEAD:refs/heads/main'); git(here, 'switch', '-q', '-c', 'mine'); const second = commit('second');
  writeFileSync(path.join(dir, 'gh'), `#!/bin/sh\n${board}\n`); chmodSync(path.join(dir, 'gh'), 0o755);
  const push = (...a: string[]) => { const r = spawnSync(path.resolve(import.meta.dirname, '../push'), a, { cwd: here, encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, BOARD: 'owner/repo' } }); return { code: r.status, said: r.stdout }; };
  return { push, first, second, git, here, onMain: () => git(main, 'rev-parse', 'main'), gone: () => rmSync(dir, { recursive: true, force: true }) };
}
const says = (body: string) => `cat <<'X'\n${JSON.stringify([{ body, created_at: new Date(Date.now() - 60_000).toISOString(), user: { login: 'owner' } }])}\nX`, soon = () => new Date(Date.now() + 20 * 60_000).toISOString().slice(11, 16);
test('while main is held nothing is pushed, and whom it is held for may', () => {
  const p = place(says(`HOLD main until ${soon()}, #151`)); try {
    const no = p.push(); assert.equal(no.code, 1); assert.match(no.said, /held until .*#151/); assert.equal(p.onMain(), p.first); assert.equal(p.push('--for', '#15').code, 1); assert.equal(p.push('--look').code, 1); assert.equal(p.onMain(), p.first);
    assert.equal(p.push('--for', '#151').code, 0); assert.equal(p.onMain(), p.second);
  } finally { p.gone(); }
});
test('when it is free it is pushed in the same step, and never over what somebody else pushed', () => {
  const p = place('echo "[]"'); try {
    assert.equal(p.push().code, 0); assert.equal(p.onMain(), p.second);
    p.git(p.here, 'switch', '-q', '-C', 'old', p.first); p.git(p.here, 'commit', '-q', '--allow-empty', '-m', 'beside'); const r = p.push(); assert.equal(r.code, 3); assert.match(r.said, /moved on/); assert.equal(p.onMain(), p.second);
  } finally { p.gone(); }
});
test('when the board cannot be read, nothing is pushed', () => { for (const board of ['exit 1', 'echo "<html>"', 'echo "{}"']) { const p = place(board); try { assert.equal(p.push().code, 2, board); assert.equal(p.onMain(), p.first); } finally { p.gone(); } } });
