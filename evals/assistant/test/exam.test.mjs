// The exam itself is examined: a wrong scale would choose a wrong writer. node --test evals/assistant/test/exam.test.mjs
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { body, reply } from '../../../packages/assistant/src/relay.ts';
import { sentences } from '../cases.mjs';
import { answerOf, bar, between, pair, sheet, sign, wilson } from '../exam.mjs';
import { askMaker, fits, MAKERS, nameless } from '../makers.mjs';
import { questions, said } from '../ask.mjs';
import { heaviest, request, WAYS } from '../ways.mjs';

const near = (a, b, by = 0.002) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
const input = { choice: 'Should I buy the lamp for 900, Vidura?' };

test('intervals and the sign test give the figures of the books', () => {
  near(wilson(90, 100)[0], 0.826); near(wilson(90, 100)[1], 0.945); assert.equal(wilson(0, 0)[1], 1);
  near(sign(1, 9), 0.0215); assert.equal(sign(0, 0), 1); near(sign(5, 5), 1);
  const [m, lo, hi] = between([...Array(50).fill(1), ...Array(50).fill(0)]); near(m, 0.5); near(lo, 0.4, 0.02); near(hi, 0.6, 0.02);
  assert.deepEqual(between([1, 0, 1]), between([1, 0, 1]));
});
test('many answers to one sentence are one sentence', () => {
  const at = (n) => new Map([['a', { c: {}, rounds: Array(n).fill({ ok: true }) }], ['b', { c: {}, rounds: Array(n).fill({ ok: false }) }]]);
  assert.deepEqual(pair(at(1), at(50)).all, { n: 2, better: 0, worse: 0, diff: [0, 0, 0] });
});
const used = [{ asked: ['x'], ms: 100, tokens: { x: [1, 2, 3, 4, 0] } }], sat = (ok, more = {}) => ({ ok, used, ...more });
const made = (n, wrong, more) => new Map(Array.from({ length: n }, (_, i) => [`c${i}`, { c: {}, rounds: [sat(i >= wrong, i < wrong ? more : {})] }]));
const judged = (a, b) => bar(sheet(a), sheet(b), pair(a, b));
test('the bar lets the same through, and stops each thing it is for', () => {
  assert.deepEqual(judged(made(400, 8), made(400, 8)), []);
  assert.match(judged(made(400, 0), made(400, 12)).join(), /worse by more/); assert.match(judged(made(400, 0), made(400, 12)).join(), /worse in English/);
  assert.match(judged(made(400, 0), new Map([...made(400, 0)].map(([k, v]) => [k, { ...v, rounds: [sat(true, { used: [{ ...used[0], ms: 101 }] })] }]))).join(), /wait/);
  assert.match(judged(made(100, 0), new Map([...made(100, 0)].map(([k, v], i) => [k, { ...v, rounds: [sat(true, { used: [{ ...used[0], ...(i < 2 ? { no: 'late' } : {}) }] })] }]))).join(), /do not come/);
});
test('an answer that comes after the phone gave up is no answer', () => {
  const row = { way: 'today', job: 'sort', q: 'q', out: { kind: 'everyday' }, tokens: [1, 1, 1, 1, 0], ms: 9000 }; assert.equal(answerOf(new Map([['today q', [row]]]), 'today', 'q', 0).no, 'late'); assert.equal(answerOf(new Map([['today q', [{ ...row, ms: 4000 }]]]), 'today', 'q', 0).no, undefined);
});
test('today is what ships, and every way starts from it', () => {
  assert.deepEqual(request('today', 'weigh', input), body('weigh', input));
  for (const w of Object.keys(WAYS)) { const b = request(w, 'weigh', input); assert.equal(b.messages[0].content, body('weigh', input).messages[0].content); if (WAYS[w].price) assert.ok(heaviest(WAYS[w].price, b) > 0); if (w.startsWith('sonnet')) assert.equal(b.thinking, undefined); }
});
test('another maker gets no name of ours, and an answer in another form is broken', async () => {
  for (const job of ['weigh', 'recall']) { const sent = MAKERS.deepseek.ask(request('standin', job, {}), WAYS['flash-low']); assert.doesNotMatch(JSON.stringify(sent), /vidura|mahabharata/i); assert.match(JSON.stringify(sent), /json/); }
  assert.equal(nameless('Vidura, vidura'), 'Assistant, Assistant');
  const b = request('standin', 'sort', input), r = await askMaker(WAYS.standin, b); assert.deepEqual(r.tokens, [40, 0, 60, 10, 0]); assert.deepEqual(r.out, { kind: 'everyday' });
  const schema = b.output_config.format.schema, good = r.out, read = (content, finish_reason = 'stop') => MAKERS.deepseek.read({ choices: [{ finish_reason, message: { content } }], usage: {} }, schema);
  assert.ok(fits(schema, good)); for (const bad of [null, [], {}, { ...good, more: '' }, { kind: 'pay' }, { kind: 5 }]) assert.equal(fits(schema, bad), false, JSON.stringify(bad));
  assert.equal(read('   ').no, 'garbled'); assert.equal(read('{"kind":"pay"}').no, 'garbled'); assert.equal(read(JSON.stringify(good), 'length').no, 'garbled'); assert.equal(read('', 'content_filter').no, 'refused');
  assert.equal(reply({ stop_reason: 'refusal', content: [] }).no, 'refused');
});
test('Google gets no name of ours, and is told to store nothing', () => {
  for (const way of Object.keys(WAYS).filter((k) => WAYS[k].maker === 'google')) for (const job of ['weigh', 'recall']) {
    const b = request(way, job, {}), sent = MAKERS.google.ask(b, WAYS[way]); assert.equal(sent.store, false); assert.equal(sent.tools, undefined); assert.equal(sent.model, WAYS[way].model); assert.doesNotMatch(JSON.stringify(sent), /vidura|mahabharata/i);
    assert.ok(sent.generation_config.max_output_tokens >= b.max_tokens); assert.ok(['minimal', 'low', 'medium'].includes(sent.generation_config.thinking_level));
  }
  const schema = request('helium-low', 'sort', input).output_config.format.schema, got = (text, status = 'completed') => MAKERS.google.read({ status, steps: [{ type: 'thought', signature: 'x' }, { type: 'model_output', content: [{ type: 'text', text }] }], usage: { total_input_tokens: 100, total_cached_tokens: 60, total_output_tokens: 10, total_thought_tokens: 5 } }, schema);
  const r = got('{"kind":"everyday"}'); assert.deepEqual(r.tokens, [40, 0, 60, 15, 5]); assert.deepEqual(r.out, { kind: 'everyday' });
  assert.equal(got('{"kind":"pay"}').no, 'garbled'); assert.equal(got('{"kind":', 'incomplete').no, 'garbled'); assert.equal(got('').no, 'refused'); assert.equal(got('', 'failed').no, 'refused');
});
test('no unseen case is ever asked', async () => {
  for (const job of ['weigh', 'recall']) assert.ok(said(job).every((c) => c.set !== 'release')); assert.ok(sentences().every((c) => c.set !== 'release')); assert.ok((await questions(['weigh', 'recall'])).length > 150);
});
