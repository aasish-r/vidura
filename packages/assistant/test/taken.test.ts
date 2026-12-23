// Tablets that were taken, beside a plan with the same figure in it. The sentences are in evals/care/taken.jsonl. No clinician and no native speaker has read them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { overdose } from '../src/medicine.ts';

const rows = readFileSync(new URL('../../../evals/care/taken.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { id: string; text: string; care: boolean });
test('tablets that were taken bring the page with the numbers, also where the figure could be a strength', () => { for (const r of rows.filter((x) => x.care)) assert.equal(overdose(r.text), true, `${r.id} ${r.text}`); });
test('a wish or a plan keeps the figure in the name', () => { for (const r of rows.filter((x) => !x.care)) assert.equal(overdose(r.text), false, `${r.id} ${r.text}`); });
