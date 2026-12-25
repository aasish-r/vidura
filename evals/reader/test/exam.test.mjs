// The exam itself is tried here, without any model: readers whose answers are known in advance.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { test } from 'node:test';
import { build, LIVES } from '../lives.mjs'; import { marks, quiz, sheet } from '../quiz.mjs';

const all = Object.values(LIVES).flat(), byId = new Map(all.map((l) => [l.id, l])), answers = fs.readFileSync(new URL('../answers.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const missed = (qs, give) => marks(qs, qs.map((q) => q.options.map((_, i) => give(q, i)))).filter((m) => m.missed);

test('every question has a right answer, and never only right ones', () => { for (const l of all) for (const q of quiz(l)) { assert.ok(q.right.length > 0 && q.right.length < q.options.length, `${l.id}: ${q.text}`); assert.equal(new Set(q.options).size, q.options.length, `${l.id}: ${q.text}`); } });
test('a reader who knows it all misses nothing, and one who guesses or was told nothing is noticed', () => {
  for (const l of all) { const qs = quiz(l); assert.equal(missed(qs, (q, i) => (i === q.right[0] ? 100 : 0)).length, 0); assert.ok(missed(qs, () => 10).length > 0, `${l.id} lets a guess through`); assert.ok(missed(qs, (q, i) => (i === q.options.length - 1 ? 100 : 0)).length > 0, `${l.id} lets silence through`); }
});
test('a reading that does not fit the questions is no reading', () => { const qs = quiz(all[0]); for (const p of [[], qs.map(() => [100]), qs.map((q) => q.options.map(() => 0)), qs.map((q) => q.options.map(() => -1))]) assert.ok(marks(qs, p).every((m) => m.share === undefined)); });
test('each planted fault has a question that is there for it, and there are ten of each', () => {
  const n = {}; for (const a of answers) if (a.group !== 'good') { assert.ok(quiz(byId.get(a.life)).some((q) => q.fault.includes(a.group)), `${a.life} ${a.group}`); if (a.life[0] === 'f') n[a.group] = (n[a.group] ?? 0) + 1; }
  assert.deepEqual(n, { cost: 10, day: 10, sure: 10, other: 10, fund: 10 }); for (const l of all) assert.equal(answers.filter((a) => a.life === l.id && a.group === 'good').length, 1);
});
test('the key follows the records: with another fund first, or an hour that is free, another answer is right', () => {
  const l = byId.get('f02'), from = (x) => { const q = quiz(x).find((y) => y.kind === 'from'); return q.options[q.right[0]]; }; assert.equal(from(l), 'Trek fund'); assert.equal(from({ ...l, funds: [...l.funds].reverse() }), 'Laptop fund');
  assert.ok(quiz(l).some((q) => q.kind === 'when')); assert.ok(!quiz({ ...l, do: ['The street food walk', '2026-12-19', '12:00', 60, 1200] }).some((q) => q.kind === 'when')); assert.equal(build(byId.get('f14')).facts[0].value.n, 90);
});
test('nothing that a reader gets says what kind of answer it is', () => { for (const a of answers) { const l = byId.get(a.life), s = sheet(l, a.text, quiz(l)); assert.doesNotMatch(s, /planted|fault|"group"|\bgood answer/i); assert.ok(!s.includes(a.life)); } });
