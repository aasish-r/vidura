import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listed, mine } from '../pages.ts';
import { middle, read } from '../times.ts';

test('the seconds are read from what a run says', () => {
  const at = '2027-01-01T04:00:00.0000000Z ';
  assert.deepEqual(read('phone', `${at}pass  A notice goes\n${at}time  rings behind: 151 s\n${at}time  keys: 20 s`), { 'rings behind': 151, keys: 20 });
  assert.deepEqual(read('tests', `${at}time  packages/core/test/a.test.ts: 1.5 s\n${at}time  packages/core/test/b.test.ts: 0.0 s`), { 'packages/core/test/a.test.ts': 1.5, 'packages/core/test/b.test.ts': 0.1 });
  const pages = `${at}  ✓  12 [chromium-light] › e2e/say.spec.ts:10:3 › a part › one (1.5s)\n${at}  ✓  13 [chromium-light] › e2e/say.spec.ts:20:3 › two (500ms)\n${at}  ✓  14 [chromium-dark] › e2e/say.spec.ts:20:3 › two (1.0m)`;
  assert.deepEqual(read('pages', pages), { 'chromium-light say.spec.ts': 2, 'chromium-dark say.spec.ts': 60 }); assert.deepEqual(read('world', `${at}  ✓  1 [chromium] › e2e/world/ways.spec.ts:18:3 › g1 leaving: 2 taps (12.0s)`), { 'ways.spec.ts g1 leaving: 2 taps': 12 });
});
test('of three runs the middle one counts', () => assert.deepEqual(middle([{ a: 1, b: 5 }, { a: 9 }, { a: 2 }]), { a: 2, b: 5 }));
const SAID = 'Listing tests:\n  [chromium-light] › a.spec.ts:1:1 › one\n  [chromium-light] › a.spec.ts:2:1 › two\n  [chromium-dark] › a.spec.ts:1:1 › one\n  [chromium-dark] › b.spec.ts:1:1 › three › four\nTotal: 4 tests in 2 files\n';
test('every page test is in exactly one share', () => { const all = listed('pages', SAID); assert.equal(all.length, 4); for (const n of [1, 2, 3, 7]) assert.deepEqual(Array.from({ length: n }, (_, i) => mine('pages', all, `${i + 1}/${n}`)).flat().sort(), all.map((t) => t.line).sort()); });
test('a list that cannot be read whole is an error, and not a shorter list', () => { assert.throws(() => listed('pages', SAID.replace('Total: 4', 'Total: 5')), /names 5 tests, and 4/); assert.throws(() => listed('pages', ''), /no tests/); });
