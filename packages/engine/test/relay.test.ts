// How much may be asked of a model at once. The day's limit is the vault's (workers/vault).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WAITS } from '@vidura/assistant';
import { A_MINUTE, relayOver } from '../src/relay.ts';

const ways = (post: () => Promise<unknown>) => ({ post, tickets: async () => Array.from({ length: 50 }, (_, i) => `t${i}`) });
test('a loop is stopped within a minute, and a minute later it goes on', async () => {
  let now = 1_000_000, asked = 0; const ask = relayOver(ways(async () => { asked++; return { out: {} }; }), () => now);
  const all = await Promise.all(Array.from({ length: 200 }, () => ask('understand', { said: 'hello' }))); assert.equal(asked, A_MINUTE.read);
  assert.deepEqual(all.at(-1), { ok: false, why: 'fast' }); now += 61_000; assert.equal((await ask('understand', {})).ok, true);
  // A clock that was set back does not lock anybody out.
  for (let i = 0; i < 40; i++) await ask('understand', {}); now -= 3_600_000; assert.equal((await ask('understand', {})).ok, true);
});
test('answers in words and papers are asked for one at a time, and one that fails holds up nothing', async () => {
  let at = 0, most = 0, n = 0; const ask = relayOver(ways(async () => { most = Math.max(most, ++at); await new Promise((r) => setTimeout(r, 5)); at--; if (++n === 2) throw new Error('no connection'); return { out: n }; }));
  const all = await Promise.all([ask('weigh', {}), ask('recall', {}), ask('weigh', {}), ask('recall', {})]); assert.equal(most, 1); assert.deepEqual(all.map((x) => x.ok), [true, false, true, true]);
  most = 0; await Promise.all([ask('read_paper', {}), ask('guess', {}), ask('file_entry', {})]); assert.equal(most, 1);
});
test('no wait is longer than sixteen seconds for a sentence and twenty-four for words, and then the answer is "late"', { timeout: 10_000 }, async (t) => {
  assert.ok(WAITS.read <= 16_000 && WAITS.words <= 24_000, JSON.stringify(WAITS)); const asked: number[] = [];
  // The clock is not waited for: the limit is up at once, and what it was is written down.
  t.mock.method(AbortSignal, 'timeout', (ms: number) => { asked.push(ms); const c = new AbortController(); setTimeout(() => c.abort(), 5); return c.signal; });
  const never = relayOver({ ...ways(async () => ({})), post: (_, signal) => new Promise((_yes, no) => { signal.addEventListener('abort', () => no(new Error('stopped'))); }) });
  assert.deepEqual(await never('understand', {}), { ok: false, why: 'late', went: true }); assert.deepEqual(await never('weigh', {}), { ok: false, why: 'late', went: true }); assert.deepEqual(asked, [WAITS.read, WAITS.words]);
});
