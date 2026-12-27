// A promise about what is sent: no secret goes to the people who make Vidura.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { never } from '../src/telling.ts';

test('to the people who make Vidura goes no secret, and what may be one is one there', () => {
  const set = (f: string) => readFileSync(new URL(`../../../evals/masking/${f}`, import.meta.url), 'utf8').trim().split('\n').map((l) => (JSON.parse(l) as { text: string }).text).filter((t) => /pin|password|otp|पिन|पासवर्ड/i.test(t));
  const said = ['मेरा पिन अड़तालीस उनतीस याद नहीं रखता', 'password is correct horse battery staple and it did not keep it', 'my pin\nblarg zeep is gone', 'the pin before the plumbers arrive', 'my tpin 448213', 'parol krasnaya loshad'];
  for (const t of said) assert.equal(never(t), 'sealed', t); let n = 0; for (const f of ['secrets.jsonl', 'secrets-2.jsonl', 'secrets-3.jsonl', 'secrets-4.jsonl']) for (const t of set(f)) { n++; assert.ok(never(t), t); } assert.ok(n > 40, `${n}`);
});
