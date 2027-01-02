// The small test before a release costs money, so it is played here with the right answers first: a fault of the test itself is found before anybody pays. node --test evals/assistant/test/small.test.mjs
import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { test } from 'node:test'; import { fileURLToPath } from 'node:url';
import { jsonl } from '../phone.mjs';
const run = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('../small.mjs', import.meta.url)), ...args], { encoding: 'utf8' });
test('every right answer passes, and one that did nothing is noticed', () => { const r = run('rehearse'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /screen: 15 of 15 held/); assert.match(r.stdout, /others: 5 of 5 held, notes: 3 of 3 held, tags: 2 of 2 held/); });
test('there are fifty sentences, each with its right outcome, and it asks nobody without a yes to the cost', () => {
  const rows = jsonl('small.jsonl'); assert.equal(rows.length, 50); assert.equal(new Set(rows.map((x) => x.id)).size, 50); assert.ok(rows.every((x) => x.want.length && x.gold.length)); assert.equal(rows.filter((x) => x.care).length, 2); assert.equal(run('live').status, 2);
});
// The saved answers are of the last run of 2 January 2027, after the instructions had learned days away. Two of the fifty are not right: `s4` asks which one, as before, and `c6` is understood, but the app only says back what the doctor said, and no longer whom to ask.
const failed = (r) => [...r.stdout.matchAll(/^(?:FAILED|BROKE) {2}(\S+)/gm)].map((m) => m[1]).sort();
test('the saved real answers hold in the app as it is now, and nobody is asked', () => { const r = run('recorded'); assert.deepEqual(failed(r), ['c6', 's4'], r.stdout); assert.doesNotMatch(r.stdout, /not answered/); assert.match(r.stdout, /choices: 6 of 7 held/); });
// `site` is filed as work with its hours and its last day, where the run before read a choice and opened the days. `yoga` is written down as something to do this week, where it was thought that it would ask for the days.
test('what is stated opens what it moves, and a question, a plan or a payment does not: with the right answers, and with those of the real AI', () => {
  const rows = jsonl('stated.jsonl'); assert.equal(rows.length, 32); assert.equal(new Set(rows.map((x) => x.text)).size, 32); const gold = run('rehearse', '--set', 'stated'), real = run('recorded', '--set', 'stated');
  assert.equal(gold.status, 0, gold.stdout + gold.stderr); assert.deepEqual(failed(real), ['site', 'yoga'], real.stdout); assert.match(real.stdout, /stated: 14 of 15 held/);
});
// `training` comes as two things where one was thought of: being in Pune, and the training on both days. The view is the same.
test('the week of the wedding: with the right answers every sentence opens what it has to, and stands on record once, and one that did nothing is noticed', () => {
  const rows = jsonl('wedding.jsonl'), gold = run('rehearse', '--set', 'wedding'); assert.equal(rows.length, 18); assert.equal(new Set(rows.map((x) => x.text)).size, 18); assert.equal(gold.status, 0, gold.stdout + gold.stderr); assert.match(gold.stdout, /stated: 8 of 8 held, plain: 10 of 10 held/);
  const real = run('recorded', '--set', 'wedding'); assert.deepEqual(failed(real), ['training'], real.stdout); assert.match(real.stdout, /stated: 7 of 8 held, plain: 10 of 10 held/); assert.doesNotMatch(real.stdout, /not answered/);
});
