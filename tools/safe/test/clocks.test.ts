import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clocks } from '../clocks.ts';
import { each, own } from '../own-time.ts';

const spin = (ms: number) => { const from = process.hrtime.bigint(); while (Number(process.hrtime.bigint() - from) < ms * 1e6); };   // waits: it is the piece of work itself that lasts so long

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
  let calls = 0; const one = each(() => { calls++; spin(1); }, 2); assert.ok(calls > 20, `${calls} calls`); assert.ok(one > 0.2 && one < 3, `${one} ms`);
});
test('the quickest round counts, and what is far too slow is not asked again', () => {
  const one = each((i) => spin(i < 3 ? 30 : 2)); assert.ok(one < 6, `${one} ms`);
  let calls = 0; each(() => { calls++; spin(900); }); assert.equal(calls, 1);
});
test('own time stands still while something only waits', async () => {
  const from = own(); await new Promise((r) => { setTimeout(r, 300); }); assert.ok(own() - from < 200);
});
