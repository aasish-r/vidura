import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { judge, listed } from '../sets.ts';

const green = { ok: true, stale: 0, out: 'fired on w1' }, red = { ok: false, stale: 0, out: 'fired on w1\nfired on w100\nWORSE than floor.json allows' }, old = { ok: false, stale: 453, out: 'fired on w1' };
test('the sets are those of the workflow, and what is left out is named', () => {
  const { sets, left } = listed(readFileSync(new URL('../../../.github/workflows/evals.yml', import.meta.url), 'utf8')), said = sets.map((a) => a.join(' '));
  for (const s of ['evals/guard/score.mjs recorded --show --by --floor', 'evals/assistant/spoken.mjs gold --show', 'evals/assistant/small.mjs recorded', 'evals/care/score.mjs --show']) assert.ok(said.includes(s), s);
  assert.ok(left.some((s) => s.includes('hours/run'))); assert.ok(left.some((s) => s.includes('unread/parted'))); assert.ok(said.every((s) => !/live|spend|\$/.test(s)));
});
test('a set that this branch turned red stops the push', () => {
  assert.ok(judge('guard', red, green).stop); assert.match(judge('guard', red, green).line, /^RED: guard: green on main\nfired on w100\nWORSE/, 'only what is new is shown');
  assert.ok(judge('new', red, undefined).stop); assert.ok(judge('guard', red, old).stop, 'nobody had judged it on main');
});
test('what was red on main already, and what is only stale, is said and stops nothing', () => {
  assert.deepEqual(judge('guard', red, red), { stop: false, line: 'guard: red, as on main. Not from this branch.' });
  const more = judge('guard', old, green); assert.ok(!more.stop); assert.match(more.line, /453 more than on main.*Ask M1/); assert.match(judge('guard', old, old).line, /as on main, so this set judges nothing/);
});
