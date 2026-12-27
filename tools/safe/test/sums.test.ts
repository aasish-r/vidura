import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { sums } from '../sums.ts';

const root = path.resolve(import.meta.dirname, '../../..');
test('no file says what a sentence, a person, a month or a run costs us', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--', '*.md', '*.txt', '*.yml', '*.ts', '*.tsx', '*.mjs', ':!docs/design', ':!docs/personas', ':!tools/safe'], { cwd: root, encoding: 'utf8' }).split('\0').filter((f) => f && existsSync(path.join(root, f)));
  assert.ok(files.length > 200, 'the files are looked at');
  // The place only, never the sum: this goes into a public log.
  assert.deepEqual(files.flatMap((f) => sums(readFileSync(path.join(root, f), 'utf8'), /(^|\/)(?:test|e2e)\//.test(f)).map((n) => `${f}:${n}`)), [], 'Take the sum out and tell the lead');
});
test('it knows such a line, and leaves prices, limits and invented people alone', () => {
  // Invented figures, all of them.
  for (const s of ['This round cost 77 dollars, by the ledger.', 'A normal day costs about 77 US cents per person.', '| Reading | 9 of 9 | 1 s | $0.77 a sentence |', 'About $77 a month for ten testers.', 'All of it: $77 for 30 days.', 'The whole run was 77 cents.']) assert.deepEqual(sums(s), [1], s);
  for (const s of ['| Worker requests | 100,000 a day | 10 M a month, then $0.77 per M |', 'The Start tier allows $77 a month.', 'It stops by itself at 77 dollars whatever a run asks for.', '| 73 | a trip | *Those boots would take $77 from the money for the month.* |', "They think of a R$ 7,700 fridge, a month's pay.", '`DAY_DOLLARS` | 7 | for one day', 'const k = `$1 a day`.replace(/x/, "$2");']) assert.deepEqual(sums(s), [], s);
});
test('in a test an invented person may speak of money, and a remark or a word about us is found there too', () => {
  for (const s of ["await l.say('Spent $77 on lunch');", "assert.equal(await spent(), '$77');", "for (const [a, b] of [['Spent $77 on lunch', '$77']]) {}"]) { assert.deepEqual(sums(s, true), [], s); }
  for (const s of ["await l.say('Lunch'); // a sentence costs us $77", "say('One sentence costs $77');", "// This round cost $77.", "const all = ['$77 per person'];"]) assert.deepEqual(sums(s, true), [1], s);
  assert.deepEqual(sums("say('Spent $77 on a round');"), [1], 'and in the app everything is looked at');
});
