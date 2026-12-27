import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fate, LISTS, rowOf } from '../gone.ts';

const root = path.resolve(import.meta.dirname, '../../..'), engine = LISTS[0]!, pages = LISTS[1]!;
const files: Record<string, string> = { 'packages/a/src/here.ts': 'const x = 1;', 'packages/engine/test/holds.test.ts': "test('it is one'", 'apps/web/src/app.tsx': 'go()' }, read = (f: string) => files[f];

test('only the row whose file is gone goes by itself', () => {
  assert.equal(fate(['n', 'packages/a/src/away.ts', 'x', 'y', 'holds', 'it is one'], engine, read), 'goes');
  assert.equal(fate(['n', 'packages/a/src/here.ts', 'x = 1', 'x = 2', 'holds', 'it is one'], engine, read), 'stays');
  assert.equal(fate(['n', 'src/app.tsx', 'go()', '', 'any'], pages, read), 'stays'); assert.equal(fate(['n', '../../packages/a/src/here.ts', 'x = 1', '', 'any'], pages, read), 'stays'); assert.equal(fate(['n', 'src/old.tsx', 'go()', '', 'any'], pages, read), 'goes');
});
test('a line that is not there is named, and goes only where somebody says that the file was cut', () => {
  const row = ['n', 'packages/a/src/here.ts', 'x = 3', 'x = 2', 'holds', 'it is one'];
  assert.equal(fate(row, engine, read), 'line gone'); assert.equal(fate(row, engine, read, new Set(['packages/a/src/here.ts'])), 'goes');
});
test('what the app still does and no test holds is named, also where the file was cut', () => {
  for (const at of [['away', 'it is one'], ['holds', 'it is two']]) assert.equal(fate(['n', 'packages/a/src/here.ts', 'x = 1', 'x = 2', ...at], engine, read, new Set(['packages/a/src/here.ts'])), 'test gone');
});
test('each row of the lists is read, so none is passed over in silence', () => {
  for (const l of LISTS) { const lines = readFileSync(path.join(root, l.file), 'utf8').split('\n').filter((x) => /^ {2}\[\s*['"`]/.test(x)); assert.ok(lines.length > 50, l.file); for (const x of lines) assert.ok(rowOf(x), `${l.file}: ${x.slice(0, 120)}`); }
});
