import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { deal, dealt, times } from '../deal.ts';
import { files } from '../tests.ts';

const names = Array.from({ length: 97 }, (_, i) => `test ${i}`), took = Object.fromEntries(names.slice(0, 80).map((n, i) => [n, (i * 37) % 101 + 0.5]));
test('each piece is with exactly one machine, whatever the times say', () => {
  for (const t of [took, {}, { 'test 1': -5, 'test 2': Number.NaN, 'test 3': 1e9, gone: 7 }]) for (const n of [1, 2, 5, 8, 100]) { const d = deal(names, t, n); assert.equal(d.length, n); assert.deepEqual(d.flat().sort(), [...names].sort()); }
});
test('every machine counts the same shares, in whatever order the names come', () => { const a = deal(names, took, 5), b = deal([...names].reverse(), took, 5); assert.deepEqual(a.map((s) => [...s].sort()), b.map((s) => [...s].sort())); });
test('the shares take about the same time', () => { const sums = deal(names.slice(0, 80), took, 5).map((s) => s.reduce((n, x) => n + took[x], 0)); assert.ok(Math.max(...sums) - Math.min(...sums) < 10, sums.join()); });
test('a name that stands twice is an error, and so is a share that is none', () => { assert.throws(() => deal(['a', 'a'], {}, 2), /twice/); for (const bad of ['', '0/2', '3/2', '2', '1/0', '-1/2', '1/2/3']) assert.throws(() => dealt('tests', ['a'], bad), /is no share/, bad); });
test('npm test plays every test file, in shares and as a whole', () => { const all = files(); assert.ok(all.length > 100 && all.includes('tools/safe/test/deal.test.ts')); assert.deepEqual([1, 2, 3, 4, 5].flatMap((n) => dealt('tests', all, `${n}/5`)).sort(), all); });
test('the file of times holds seconds and nothing else', () => { const t = JSON.parse(readFileSync(path.join(import.meta.dirname, '../times.json'), 'utf8')) as Record<string, Record<string, number>>; for (const kind of ['phone', 'tests']) assert.ok(Object.keys(times(kind)).length, kind); for (const [kind, of] of Object.entries(t)) for (const [n, s] of Object.entries(of)) assert.ok(Number.isFinite(s) && s > 0 && s < 3600, `${kind} ${n} ${s}`); });
