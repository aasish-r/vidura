// The invented mails of evals/mail: how many are read is counted there. Here only what must never happen again.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readMail } from '../src/index.ts';

const root = new URL('../../../evals/mail/', import.meta.url), LEAST: Record<string, number> = { practice: 170, unseen: 105, unseen2: 45 };
type Sample = { id: string; headers: [string, string][]; text?: string; html?: string; forged: boolean };
for (const [set, least] of Object.entries(LEAST)) test(`the set ${set}: no payment, sum, sign, currency or day that a mail does not say, and it goes on reading what it read`, () => {
  const out = execFileSync(process.execPath, [new URL('count.mjs', root).pathname, set], { encoding: 'utf8' }), [, right, wrong] = /right (\d+), unread \d+, wrong (\d+)/.exec(out)!; assert.equal(wrong, '0', out); assert.ok(Number(right) >= least, out);
});
test('a forged mail is nothing at all: not read, not counted, not asked about', () => {
  let n = 0; for (const set of Object.keys(LEAST)) for (const m of JSON.parse(readFileSync(new URL(`${set}.json`, root), 'utf8')) as Sample[]) if (m.forged) { n++; const f = readMail(m); assert.deepEqual([f.is, 'why' in f && f.why], ['nothing', 'not proven'], m.id); }
  assert.ok(n >= 40, `${n}`);
});
