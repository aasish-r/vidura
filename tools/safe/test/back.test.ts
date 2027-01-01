import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FORMAT as RECORD } from '../../../packages/core/src/schema.ts';
import { VERSION } from '../../../packages/engine/src/saved.ts';
import { FORMAT as SENT } from '../../../packages/sync/src/format.ts';
import { STEPS as TABLES } from '../../../workers/vault/src/tables.ts';
import { MARKS, numbers, verdict } from '../back.ts';

const read = (file: string) => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8'), now = numbers(read);
test('the numbers read from the text are the ones the app runs with', () => { assert.deepEqual(now, [VERSION, SENT, RECORD, 1, TABLES.length]); });
// The two formats are read and not written here by hand: on 1 January 2027 the format of a record was raised, this file still held the old one, and a release stopped on it.
test('each number, raised, is noticed and named', () => {
  const raise: [string, string][] = [["  'CREATE TABLE rec (", "  'SELECT 1',\n], [\n  'CREATE TABLE rec ("], [`FORMAT = ${SENT};`, `FORMAT = ${SENT + 1};`], [`FORMAT = ${RECORD};`, `FORMAT = ${RECORD + 1};`], ['v: one(1)', 'v: one(1, 2)'], ['\n`];', '\n`, `\n  SELECT 1;\n`];']];
  MARKS.forEach((m, i) => {
    const text = read(m.file), more = text.replace(...raise[i]); assert.notEqual(more, text, m.what);
    const { back, line } = verdict(now, numbers((f) => (f === m.file && MARKS.indexOf(m) === i ? more : read(f)))); assert.equal(back, false); assert.ok(line.includes(m.what), line);
    assert.equal(verdict(numbers((f) => (f === m.file ? more : read(f))), now).back, true, 'the other way round is no trouble');
  });
});
test('nothing raised is a way back, and what is not known is none', () => {
  assert.equal(verdict(now, now).back, true);
  assert.equal(verdict(numbers(() => undefined), now).back, false); assert.equal(verdict(now, numbers(() => 'something else')).back, false);
});
