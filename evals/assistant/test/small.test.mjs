// The small test before a release costs money, so it is played here with the right answers first: a fault of the test itself is found before anybody pays. node --test evals/assistant/test/small.test.mjs
import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { test } from 'node:test'; import { fileURLToPath } from 'node:url';
import { jsonl } from '../phone.mjs';
const run = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('../small.mjs', import.meta.url)), ...args], { encoding: 'utf8' });
test('every right answer passes, and one that did nothing is noticed', () => { const r = run('rehearse'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /screen: 15 of 15 held/); assert.match(r.stdout, /others: 5 of 5 held, notes: 3 of 3 held, tags: 2 of 2 held/); });
test('there are fifty sentences, each with its right outcome, and it asks nobody without a yes to the cost', () => {
  const rows = jsonl('small.jsonl'); assert.equal(rows.length, 50); assert.equal(new Set(rows.map((x) => x.id)).size, 50); assert.ok(rows.every((x) => x.want.length && x.gold.length)); assert.equal(rows.filter((x) => x.care).length, 2); assert.equal(run('live').status, 2);
});
// The saved answers are of the run of 2 January 2027. `e7` was read as a diary line, and the instructions were mended after that: it holds only once the real AI is asked again. `g1` and `g2` came after that run, and nobody has asked them yet.
test('the saved real answers hold in the app as it is now, and nobody is asked', () => { const r = run('recorded'); assert.deepEqual([...r.stdout.matchAll(/^FAILED {2}(\w+)/gm)].map((m) => m[1]).filter((id) => id !== 'e7'), [], r.stdout); assert.deepEqual([...r.stdout.matchAll(/^not answered .*?\)  (\w+)/gm)].map((m) => m[1]).sort(), ['g1', 'g2'], r.stdout); assert.match(r.stdout, /choices: 7 of 7 held/); });
