// The invented mails of evals/mail: how many are read is counted there. Here only what must never happen again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { count } from '../../../evals/mail/count.mjs';
import { readMail } from '../src/index.ts';

const root = new URL('../../../evals/mail/', import.meta.url), LEAST: Record<string, number> = { practice: 120, unseen: 82, unseen2: 38, unseen3: 70, unseen4: 18, unseen5: 38, unseen6: 45, unseen7: 6 };
type Sample = { id: string; headers: [string, string][]; text?: string; html?: string; forged: boolean };
for (const [set, least] of Object.entries(LEAST)) test(`the set ${set}: no payment, sum, sign, currency or day that a mail does not say, and it goes on reading what it read`, () => {
  const { right, wrong } = count(set); assert.equal(wrong, 0); assert.ok(right >= least, `${right}`);
});
test('a forged mail is nothing at all: not read, not counted, not asked about', () => {
  let n = 0; for (const set of Object.keys(LEAST)) for (const m of JSON.parse(readFileSync(new URL(`${set}.json`, root), 'utf8')) as Sample[]) if (m.forged) { n++; const f = readMail(m); assert.deepEqual([f.is, 'why' in f && f.why], ['nothing', 'not proven'], m.id); }
  assert.ok(n >= 40, `${n}`);
});
