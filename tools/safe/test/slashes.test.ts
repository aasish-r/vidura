import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slashes } from '../slashes.ts';

const lines = (s: string) => slashes('x.ts', s).map((x) => x.line);
test('code behind a remark is found: the two that stood so for days', () => {
  assert.deepEqual(lines(`const rules = [\n  ['today', () => on(0)],   // after midnight, the day that has begun ['(?:the )?rest of (?:the|this|my) week', () => ({ ...on(0, sunday), week: true })],\n];`), [2]);
  assert.deepEqual(lines(`f();   // "Leni hai" may be asked when it shall ring assert.deepEqual((await rings(l.e)).map((x) => x.id), was.map((x) => x.id), words);`), [1]);
  assert.deepEqual(lines('f(); // the first of them const a = first(all);\ng();'), [1]); assert.deepEqual(lines('f(); // g(1);'), [1]);
});
test('a remark in words is left alone, also with a bracket or a name of ours in it', () => {
  for (const s of ['the day that has begun (after midnight)', 'see `standsAs`;', 'only what it names itself (named, below);', 'as in own-time.ts;', '["a", "b"]', 'a chain costs its square;', 'x = the first of two', '{ k: 1 }']) assert.deepEqual(lines(`f(); // ${s}`), [], s);
  assert.deepEqual(lines("const s = 'https://a.example/ f(1);';\n// const old = f(1);\nf();"), [], 'a text is no remark, and a whole line was put there on purpose');
});
