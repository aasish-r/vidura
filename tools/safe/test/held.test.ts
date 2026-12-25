import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { every, faults, twice } from '../held.ts';

const SOURCE = "test('a tablet rings once', async () => { ring('twice'); });\nfor (const x of ALL) test(`the hour of ${x} is asked for`, () => {});\n// test('an old one', () => {});\ntest.skip('a sleeping one', () => {});";
const of = (text: string, file = 'docs/decisions/150-x.md') => faults(file, text, (f) => (f === 'a.test.ts' ? SOURCE : undefined));
test('a new decision names a test that is there and runs', () => {
  assert.deepEqual(of('Held by: `a.test.ts` "rings once"; `a.test.ts` "is asked for"'), []); assert.deepEqual(of('Held by: no test, because it is about how teams work.'), []);
  for (const [text, why] of [['Nothing.', 'no line'], ['Held by: hope', 'names no test'], ['Held by: `b.test.ts` "rings once"', 'is not there'], ['Held by: `a.test.ts`', 'which test'], ['Held by: `a.test.ts` "rings twice"', 'no test "rings twice"'], ['Held by: `a.test.ts` "twice"', 'no test'], ['Held by: `a.test.ts` "an old one"', 'no test'], ['Held by: `a.test.ts` "a sleeping one"', 'no test'], ['Held by: `a.test.ts` "rings once"; `a.test.ts` "gone"', 'no test "gone"']]) { const got = of(text); assert.equal(got.length, 1, text); assert.ok(got[0].includes(why), got[0]); }
});
test('one number, one decision', () => { assert.deepEqual(twice(['docs/decisions/149-a.md', 'docs/decisions/150-b.md', 'docs/design/149-c.md']), []); assert.match(twice(['docs/decisions/149-a.md', 'docs/decisions/149-b.md'])[0], /149 is there 2 times/);
  const root = mkdtempSync(path.join(tmpdir(), 'held-')); for (const d of ['decisions', 'design']) mkdirSync(path.join(root, 'docs', d), { recursive: true }); for (const f of ['149-a', '149-b']) writeFileSync(path.join(root, `docs/decisions/${f}.md`), 'Held by: no test, because it is made up here.'); assert.equal(every(root).bad.length, 1, 'where the check looks'); });
test('an old decision need not name one, but the one it names is there', () => { const old = 'docs/decisions/064-x.md'; assert.deepEqual(of('Nothing.', old), []); assert.equal(of('Held by: `b.test.ts` "x"', old).length, 1); });
test('every test that is named in the decisions is there', () => { const { n, bad } = every(path.resolve(import.meta.dirname, '../../..')); assert.deepEqual(bad, []); assert.ok(n >= 12, String(n)); });
