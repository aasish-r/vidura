import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { changed, near } from '../changed.ts';

test('what a branch has changed, and not what main did meanwhile', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'changed-')), git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=Asha', '-c', 'user.email=asha@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: root, stdio: 'pipe' }), put = (f: string) => writeFileSync(path.join(root, f), `${f}, new`), save = () => { git('add', '.'); git('commit', '-qm', 'x'); };
  try {
    git('init', '-qb', 'main'); writeFileSync(path.join(root, 'open.ts'), 'old'); save(); git('checkout', '-qb', 'mine'); put('committed.ts'); save();
    git('checkout', '-q', 'main'); put('theirs.ts'); save(); git('checkout', '-q', 'mine'); put('open.ts'); put('new.ts');
    assert.deepEqual(changed(root, 'main')!.files.sort(), ['committed.ts', 'new.ts', 'open.ts']);
    assert.equal(changed(root, 'no-such-branch'), undefined, 'not known is not the same as nothing changed');
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('a planted fault is near when its file or its test has changed', () => {
  const faults = [['a', 'src/a.ts', 'test/a.test.ts'], ['b', 'src/b.ts', 'test/b.test.ts'], ['c', 'src/c.ts', 'test/c.test.ts']], of = (...files: string[]) => near(faults, files, (b) => [b[1], b[2]]).map((b) => b[0]);
  assert.deepEqual(of('src/a.ts', 'test/b.test.ts'), ['a', 'b']); assert.deepEqual(of(), []);
});
