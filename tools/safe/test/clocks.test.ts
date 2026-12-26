import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clocks } from '../clocks.ts';
import { each, own } from '../own-time.ts';

/** So many pieces of real work, each under a millisecond or so. Work that ended by the clock on the wall would do less on a busy machine: this file was red for that at its first try beside others. */
let kept = 0; const work = (pieces: number) => { for (let i = 0; i < pieces * 300_000; i++) kept = (Math.imul(kept, 48271) + i) | 0; };

test('a clock without a reason is named, with its line', () => {
  // The line that turned `leans.test.ts` red, and the one that was to mend it.
  const wall = "const t = performance.now(); s.commit('me', []); best = Math.min(best, performance.now() - t);", coarse = "const t = process.threadCpuUsage(); s.commit('me', []);";
  assert.deepEqual(clocks(`const a = 1;\n${wall}\n${coarse}`).map((c) => c.line), [2, 3]); assert.equal(clocks('const [s, n] = process.hrtime();').length, 1);
  assert.deepEqual(clocks('  // performance.now() counts others too\nconst t = own();\nconst day = Date.now() - 30 * DAY;'), []);
});
test('a clock with a reason is left alone, and the reason counts for one line only', () => {
  const at = 'const t = performance.now();';
  assert.deepEqual(clocks(`${at}   // waits: for the server`), []); assert.deepEqual(clocks(`// waits: for the server\n${at}`), []);
  assert.deepEqual(clocks(`// waits: for the server\n${at}\n${at}`).map((c) => c.line), [3]); assert.equal(clocks(`// waits:\n${at}`).length, 1, 'and it has to say for what');
});
test('what is shorter than a step of the clock is measured all the same', () => {
  let calls = 0; const one = each(() => { calls++; work(1); }, 2); assert.ok(calls > 10, `${calls} calls`); assert.ok(one > 0, `${one} ms`);
});
test('the quickest round counts, and what is far too slow is not asked again', () => {
  const plain = each(() => work(1)), one = each((i) => work(i < 3 ? 100 : 1)); assert.ok(one < 3 * plain, `${one} ms and ${plain} ms`);
  let calls = 0; each(() => { calls++; const from = own(); while (own() - from < 900) work(1); }); assert.equal(calls, 1);
});
test('own time stands still while something only waits', async () => {
  const from = own(); await new Promise((r) => { setTimeout(r, 300); }); assert.ok(own() - from < 200);
});
