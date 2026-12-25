import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matters, read, say } from '../stale.ts';

test('what a model is told is looked at, and nothing else', () => {
  assert.ok(matters(['docs/x.md', 'packages/assistant/src/prompts/understand.ts'])); assert.ok(matters(['evals/guard/first.jsonl'])); assert.ok(!matters(['docs/x.md', 'packages/engine/src/host.ts', 'apps/web/src/app.tsx']));
});
test('a set that broke off is not a set without stale answers', () => {
  assert.equal(read('score 47 of 500\n  453 answers are missing or stale. Record again.', ''), 453); assert.equal(read('score 498 of 500', ''), 0);
  assert.equal(read('', 'Error: gone'), undefined); assert.equal(read('half a line', 'TypeError: x is not a function'), undefined);
});
test('only what this branch made stale is named, and who is to be asked', () => {
  const line = say({ understand: 453, guard: 1275, care: 108 }, { understand: 0, guard: 0, care: 108 }); assert.match(line, /1728 more than on main \(understand 453, guard 1275\)/); assert.match(line, /Ask M1/);
  assert.equal(say({ care: 108 }, { care: 108 }), ''); assert.equal(say({ care: 3 }, { care: 5 }), '');
  for (const [mine, before] of [[{ care: undefined }, { care: 0 }], [{ care: 7 }, { care: undefined }]]) assert.match(say(mine, before), /^Saved answers of care could not be counted/);
});
