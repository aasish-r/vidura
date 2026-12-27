import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { changed, close, touching } from '../changed.ts';

/** A small project: `src/a.ts` with thirty lines, `src/b.ts` and a test. */
function place() {
  const dir = mkdtempSync(path.join(tmpdir(), 'close-')), git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const lines = Array.from({ length: 30 }, (_, i) => `const line${i + 1} = ${i + 1};`), put = (f: string, s: string) => { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), s); };
  git('init', '-q', '-b', 'main'); put('src/a.ts', lines.join('\n')); put('src/b.ts', 'const other = 1;\n'); put('test/a.test.ts', 'x\n'); git('add', '-A'); git('commit', '-qm', 'first');
  return { dir, git, put, lines, gone: () => rmSync(dir, { recursive: true, force: true }) };
}
const inside = (f: (p: ReturnType<typeof place>) => void) => { const p = place(); try { f(p); } finally { p.gone(); } };
test('a planted fault is close when its line was changed, or one beside it, and not for something else in the same file', () => inside((p) => {
  const l = [...p.lines]; l[14] = 'const line15 = 0;'; p.put('src/a.ts', l.join('\n')); const at = touching(p.dir, 'HEAD');
  for (const n of [13, 14, 16, 17]) assert.ok(at('src/a.ts', `const line${n} = ${n};`), String(n)); assert.ok(at('src/a.ts', 'line15 = 0')); assert.ok(at('src/a.ts', /line1[56] = \d+/));
  for (const n of [3, 12, 18, 30]) assert.ok(!at('src/a.ts', `const line${n} = ${n};`), String(n)); assert.ok(at('src/a.ts', 'const line12 = 12;\nconst line13 = 13;'), 'a text over several lines reaches as far as its last one');
}));
test('where lines were only taken out, the ones beside the gap are close', () => inside((p) => {
  p.put('src/a.ts', p.lines.filter((_, i) => i !== 9).join('\n')); const at = touching(p.dir, 'HEAD'); assert.ok(at('src/a.ts', 'line9 =')); assert.ok(at('src/a.ts', 'line11 =')); assert.ok(!at('src/a.ts', 'line20 ='));
}));
test('what cannot be told counts as touched: a text that is not there, a file that is gone, a new one', () => inside((p) => {
  p.put('src/a.ts', p.lines.slice(1).join('\n')); p.put('src/new.ts', 'const fresh = 1;\n'); const at = touching(p.dir, 'HEAD');
  assert.ok(at('src/a.ts', 'line1 = 1;\nnothing like it')); assert.ok(at('src/none.ts', 'x')); assert.ok(at('src/new.ts', 'fresh'));
}));
test('a changed test brings all its faults, wherever they stand, and a file nobody touched brings none', () => inside((p) => {
  type F = [string, string, string]; const places = (b: F) => [b[0], b[2]], breaks = (b: F) => b[1], far: F = ['src/a.ts', 'line30 =', 'test/a.test.ts'], other: F = ['src/b.ts', 'other', 'test/b.test.ts'];
  p.put('src/a.ts', p.lines.join('\n').replace('line2 = 2', 'line2 = 0')); let is = close(changed(p.dir, 'HEAD')!, p.dir, places, breaks); assert.ok(!is(far)); assert.ok(!is(other)); assert.ok(is(['src/a.ts', 'line2 =', 'test/c.test.ts']));
  p.put('test/a.test.ts', 'y\n'); is = close(changed(p.dir, 'HEAD')!, p.dir, places, breaks); assert.ok(is(far)); assert.ok(!is(other));
}));
