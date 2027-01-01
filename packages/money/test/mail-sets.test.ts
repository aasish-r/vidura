// The invented mails of evals/mail: what becomes of each payment is counted there. Here only what must never happen again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { tally } from '../../../evals/mail/tally.mjs';
import { readMail } from '../src/index.ts';

const root = new URL('../../../evals/mail/', import.meta.url);
/** in: payments that go in, for certain or with a question. sure: those without one. odd: mails made to mislead that go in with a question and should not. Less is a loss, more wrong is a fault. */
const SETS: Record<string, { in: number; sure: number; odd: number }> = { practice: { in: 98, sure: 78, odd: 0 }, unseen: { in: 62, sure: 51, odd: 0 }, unseen2: { in: 20, sure: 8, odd: 2 }, unseen3: { in: 74, sure: 50, odd: 2 }, unseen4: { in: 41, sure: 14, odd: 13 }, unseen5: { in: 55, sure: 37, odd: 5 }, unseen6: { in: 70, sure: 46, odd: 9 }, unseen7: { in: 59, sure: 33, odd: 19 }, real: { in: 78, sure: 63, odd: 0 }, real2: { in: 48, sure: 23, odd: 0 }, real3: { in: 45, sure: 18, odd: 0 }, real4: { in: 68, sure: 19, odd: 0 }, real5: { in: 74, sure: 15, odd: 0 }, real6: { in: 104, sure: 60, odd: 0 } };
type Sample = { id: string; headers: [string, string][]; text?: string; html?: string; forged: boolean };
for (const [set, least] of Object.entries(SETS)) test(`the set ${set}: no payment, sum, sign, currency or day that a mail does not say goes in for certain, and it goes on reading what it read`, () => {
  const r = tally(set); assert.equal(r['sure-wrong'], 0); assert.ok(r['likely-wrong'] <= least.odd, `${r['likely-wrong']} with a question and wrong`); assert.ok(r.sure >= least.sure, `${r.sure} for certain`); assert.ok(r.sure + r.likely >= least.in, `${r.sure + r.likely} in`);
});
test('a forged mail is nothing at all: not read, not counted, not asked about', () => {
  let n = 0; for (const set of Object.keys(SETS)) for (const m of JSON.parse(readFileSync(new URL(`${set}.json`, root), 'utf8')) as Sample[]) if (m.forged) { n++; const f = readMail(m); assert.deepEqual([f.is, 'why' in f && f.why], ['nothing', 'not proven'], m.id); }
  assert.ok(n >= 40, `${n}`);
});
