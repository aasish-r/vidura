import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { carried } from '../kept.ts';

test('work that was taken out is seen on its way to main, also when only a part of it is there', () => {
  const at = mkdtempSync(path.join(tmpdir(), 'kept-')), git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: at, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const one = (say: string) => { git('commit', '-q', '--allow-empty', '-m', say); return git('rev-parse', 'HEAD'); }, look = () => carried(at, 'main', 'refs/heads/kept/unfinished-*');
  try {
    git('init', '-q', '-b', 'main'); one('start'); assert.equal(look()!.looked, 0);
    git('checkout', '-q', '-b', 'kept/unfinished-x'); const part = one('first half'); one('second half');
    git('checkout', '-q', 'main'); one('main goes on'); git('checkout', '-q', '-b', 'clean'); one('mine'); assert.deepEqual(look(), { looked: 1, found: [] });
    git('merge', '-q', '-m', 'join', part); assert.deepEqual(look()!.found, [{ branch: 'kept/unfinished-x', commit: part, many: 1 }]);
    git('branch', '-f', 'main', 'clean'); assert.deepEqual(look()!.found, [], 'what is on main already is no longer this branch\'s doing');
    assert.equal(carried(at, 'nowhere'), undefined);
    // The branch itself is gone, and its last commit stands in the list of the packed one.
    const last = git('rev-parse', 'kept/unfinished-x'); git('checkout', '-q', '-b', 'mine', 'main'); git('merge', '-q', '-m', 'join again', last);
    git('checkout', '-q', '-b', 'kept/for-later', 'main'); writeFileSync(path.join(at, 'branches.tsv'), `kind\tbranch\tcommit\nkept\tkept/unfinished-x\t${last}\nlater\tbuild/other\t${last}\n`); git('add', '.'); one('packed'); git('branch', '-D', 'kept/unfinished-x'); git('checkout', '-q', 'mine');
    assert.deepEqual(carried(at, 'main', 'refs/heads/kept/unfinished-*', 'kept/for-later'), { looked: 1, found: [{ branch: 'kept/unfinished-x', commit: last, many: 1 }] });
  } finally { rmSync(at, { recursive: true, force: true }); }
});
