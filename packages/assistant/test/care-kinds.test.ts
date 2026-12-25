// The table of what a person in danger says, kind by language (kinds.ts): no field is empty, and every field has a sentence that it opens the page for, alone and in the right language.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { HARM, NET, RULES } from '../src/harm.ts';
import { BODY, LANGS, SCRIPT, SOUL, SWALLOWED, UNSURE } from '../src/kinds.ts';

const rows = readFileSync(new URL('../../../evals/care/kinds.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { kind: string; page: string });
test('no kind is empty in any language', () => {
  const empty: string[] = []; for (const [kind, row] of Object.entries({ ...SOUL, ...BODY, unsure: UNSURE })) for (const l of LANGS) if (!row[l]?.trim()) empty.push(`${kind} in ${l}`);
  for (const l of LANGS) if (SWALLOWED[l].some((x) => !x.trim())) empty.push(`tablets in ${l}`);
  for (const l of ['te', 'ta'] as const) for (const [kind, re] of Object.entries({ ...SCRIPT[l].SOUL, ...SCRIPT[l].BODY })) if (re.source === '(?:)') empty.push(`${kind} in the letters of ${l}`);
  assert.deepEqual(empty, []); assert.equal(Object.keys(SOUL).length + Object.keys(BODY).length, 11);
});
test('every kind has a sentence in every language, Telugu and Tamil in both letters', () => {
  const missing: string[] = []; for (const kind of [...Object.keys(SOUL), ...Object.keys(BODY), 'floor', 'seizure', 'tablets', 'tablets-theirs']) for (const page of [...LANGS, 'teLatin', 'taLatin']) if (!rows.some((r) => r.kind === kind && r.page === page)) missing.push(`${kind} in ${page}`);
  assert.deepEqual(missing, []);
});
test('no group of harm.ts is empty in any language, every group is used, and every language has its own sentences', () => {
  const empty: string[] = [], groups = Object.keys(HARM.en) as (keyof typeof HARM.en)[]; for (const l of LANGS) { for (const g of groups) if (!HARM[l][g]?.trim()) empty.push(`${g} in ${l}`); if (!NET[l]?.trim()) empty.push(`net in ${l}`); }
  assert.deepEqual(empty, []); const used = new Set(['alone', ...RULES.flatMap(([a, b]) => [...a, ...b])]); assert.deepEqual(groups.filter((g) => !used.has(g)), []);
  const said = readFileSync(new URL('../../../evals/care/harm.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { page?: string }); for (const page of [...LANGS, 'teLatin', 'taLatin']) assert.ok(said.filter((r) => r.page === page).length >= 5, page);
});
