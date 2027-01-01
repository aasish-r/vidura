import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { judge, listed } from '../sets.ts';

const green = { ok: true, stale: 0, out: 'fired on w1' }, red = { ok: false, stale: 0, out: 'fired on w1\nfired on w100\nWORSE than before' }, old = { ok: false, stale: 453, out: 'fired on w1' };
test('the sets are those of the workflow, and what is left out is named', () => {
  const { sets, left } = listed(readFileSync(new URL('../../../.github/workflows/evals.yml', import.meta.url), 'utf8')), said = sets.map((a) => a.join(' '));
  for (const s of ['evals/assistant/spoken.mjs recorded --show --min 0.89', 'evals/assistant/spoken.mjs gold --show', 'evals/assistant/small.mjs recorded', 'evals/masking/score.mjs --show']) assert.ok(said.includes(s), s);
  assert.deepEqual(left, []); assert.deepEqual(listed('  - run: for n in 1 2; do node evals/road/x.mjs --part=$n; done').left, ['evals/road/x.mjs']); assert.ok(said.every((s) => !/live|spend|\$/.test(s)));
});
test('a set that this branch turned red stops the push', () => {
  assert.ok(judge('road', red, green).stop); assert.match(judge('road', red, green).line, /^RED: road: green on main\nfired on w100\nWORSE/, 'only what is new is shown');
  assert.ok(judge('new', red, undefined).stop); assert.ok(judge('road', red, old).stop, 'nobody had judged it on main');
});
test('with one stale answer the others are judged, and a red of theirs stops the push', () => {
  const one = { ok: false, stale: 1, out: 'w7 went wrong\n  1 answers are missing or stale, and 167 are judged. Record again.' };
  assert.ok(judge('spoken', one, green).stop); assert.ok(judge('spoken', one, { ...one, ok: true }).stop); assert.ok(!judge('spoken', one, one).stop);
});
test('what was red on main already, and what is only stale, is said and stops nothing', () => {
  assert.deepEqual(judge('road', red, red), { stop: false, line: 'road: red, as on main. Not from this branch.' });
  const more = judge('road', old, green); assert.ok(!more.stop); assert.match(more.line, /453 more than on main.*Ask M1/); assert.match(judge('road', old, old).line, /as on main, so this set judges nothing/);
});
