import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { borrowed } from '../borrowed.ts';

test('a folder with borrowed packages is told from one with its own', () => {
  const at = mkdtempSync(path.join(tmpdir(), 'borrowed-')), [mine, theirs, bare] = ['mine', 'theirs', 'bare'].map((n) => { mkdirSync(path.join(at, n, 'packages/core'), { recursive: true }); return path.join(at, n); });
  try {
    mkdirSync(path.join(theirs, 'node_modules/@vidura'), { recursive: true }); symlinkSync('../../packages/core', path.join(theirs, 'node_modules/@vidura/core')); symlinkSync(path.join(theirs, 'node_modules'), path.join(mine, 'node_modules'));
    assert.equal(borrowed(theirs), undefined); assert.equal(borrowed(mine), path.join(realpathSync(theirs), 'packages/core')); assert.equal(borrowed(bare), 'nowhere');
    symlinkSync(theirs, path.join(at, 'link')); assert.equal(borrowed(path.join(at, 'link')), undefined, 'a link to the whole folder is that folder');
  } finally { rmSync(at, { recursive: true, force: true }); }
});
