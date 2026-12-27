import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

/** A main of its own. GitHub knows of no run. */
function place() {
  const dir = mkdtempSync(path.join(tmpdir(), 'push-')), git = (cwd: string, ...a: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), here = path.join(dir, 'here'), main = path.join(dir, 'main.git');
  git(dir, 'init', '-q', '--bare', '-b', 'main', main); git(dir, 'clone', '-q', main, here); const commit = (n: string) => { git(here, 'commit', '-q', '--allow-empty', '-m', n); return git(here, 'rev-parse', 'HEAD'); };
  const first = commit('first'); git(here, 'push', '-q', 'origin', 'HEAD:refs/heads/main'); git(here, 'switch', '-q', '-c', 'mine'); const second = commit('second');
  writeFileSync(path.join(dir, 'gh'), '#!/bin/sh\necho "{}"\n'); chmodSync(path.join(dir, 'gh'), 0o755);
  const push = (...a: string[]) => { const r = spawnSync(path.resolve(import.meta.dirname, '../push'), a, { cwd: here, encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, BOARD: 'owner/repo' } }); return { code: r.status, said: r.stdout }; };
  return { push, first, second, git, here, onMain: () => git(main, 'rev-parse', 'main'), gone: () => rmSync(dir, { recursive: true, force: true }) };
}
test('it is pushed in one step, whatever the board says, and never over what somebody else pushed', () => {
  const p = place(); try {
    assert.equal(p.push().code, 0); assert.equal(p.onMain(), p.second);
    p.git(p.here, 'switch', '-q', '-C', 'old', p.first); p.git(p.here, 'commit', '-q', '--allow-empty', '-m', 'beside'); const r = p.push(); assert.equal(r.code, 3); assert.match(r.said, /moved on/); assert.equal(p.onMain(), p.second);
  } finally { p.gone(); }
});
