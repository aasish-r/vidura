import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { besides, fitting, guardsOf, pagesBeside } from '../touched.ts';

const TEXT: Record<string, string> = { 'packages/core/test/a.test.ts': "import { x } from '../src/a.ts';", 'packages/core/test/other.test.ts': "import { y } from '../src/b.ts';\nconst z = await import('./help.ts');", 'packages/core/test/none.test.ts': "import '@vidura/core';" };
const beside = (...f: string[]) => besides(Object.keys(TEXT), f, (n) => TEXT[n]).map((x) => path.basename(x));
test('a test is played when it was changed, is named like a changed file, or reads it', () => {
  assert.deepEqual(beside('packages/core/src/a.ts'), ['a.test.ts']); assert.deepEqual(beside('packages/core/src/b.ts'), ['other.test.ts']); assert.deepEqual(beside('packages/core/test/help.ts'), ['other.test.ts']); assert.deepEqual(beside('packages/core/test/none.test.ts'), ['none.test.ts']); assert.deepEqual(beside('docs/a.md', 'packages/core/src/zzz.ts'), []);
});
const ALL = ['light', 'dark'].flatMap((l) => [['bell.spec.ts', 'the bell rings'], ['day.spec.ts', 'what was ticked stands']].map(([f, n]) => ({ line: `[chromium-${l}] › ${f}:1:1 › ${n}`, piece: `chromium-${l} ${f}` })));
test('a changed page brings the tests named like it, and those that must notice a fault in it, in one look; a changed test comes in each look', () => {
  const of = (files: string[], guards = new Map<string, string[]>()) => pagesBeside(ALL, files, guards).map((t) => t.piece);
  assert.deepEqual(of(['apps/web/src/screens/bell/row.tsx']), ['chromium-light bell.spec.ts']); assert.deepEqual(of(['apps/web/src/x.ts'], new Map([['apps/web/src/x.ts', ['was ticked']]])), ['chromium-light day.spec.ts']); assert.deepEqual(of(['apps/web/e2e/day.spec.ts']), ['chromium-light day.spec.ts', 'chromium-dark day.spec.ts']); assert.deepEqual(of(['docs/bell.md', 'apps/web/src/look/parts.css']), []);
});
test('what does not fit is left out and named, and one is always played', () => { const t = (n: number) => n; assert.deepEqual(fitting([5, 1, 3], t, 4), { play: [1, 3], left: [5] }); assert.deepEqual(fitting([50], t, 4), { play: [50], left: [] }); assert.deepEqual(fitting([], t, 4), { play: [], left: [] }); });
test('the real list of planted faults says which test guards which file', () => { const g = guardsOf(readFileSync(path.join(import.meta.dirname, '../../../apps/web/e2e/breaks.mjs'), 'utf8')); assert.ok(g.size > 50, `${g.size} files`); assert.ok(g.get('apps/web/src/screens/keys/asked.tsx')?.includes('whose records come a moment later')); });
