// The exam itself is examined: a wrong scale would choose a wrong reader. node --test evals/assistant/test/exam.test.mjs
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { body, reply } from '../../../packages/assistant/src/relay.ts';
import { toReading } from '../../../packages/assistant/src/read-rules.ts';
import { sentences } from '../cases.mjs';
import { answerOf, bar, between, pair, sheet, sign, wilson } from '../exam.mjs';
import { askMaker, fits, MAKERS, nameless } from '../makers.mjs';
import { questions, spread } from '../ask.mjs';
import { bodyOf, rowOf } from '../cloudflare.mjs';
import { json } from '../phone.mjs';
import { heaviest, request, WAYS, widened } from '../ways.mjs';

const near = (a, b, by = 0.002) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
const input = { now: 'Thursday 17 December 2026 at 16:40', hours: '', currency: 'INR', people: '', said: 'Lunch 400, Vidura' };

test('intervals and the sign test give the figures of the books', () => {
  near(wilson(90, 100)[0], 0.826); near(wilson(90, 100)[1], 0.945); assert.equal(wilson(0, 0)[1], 1);
  near(sign(1, 9), 0.0215); assert.equal(sign(0, 0), 1); near(sign(5, 5), 1);
  const [m, lo, hi] = between([...Array(50).fill(1), ...Array(50).fill(0)]); near(m, 0.5); near(lo, 0.4, 0.02); near(hi, 0.6, 0.02);
  assert.deepEqual(between([1, 0, 1]), between([1, 0, 1]));
});
test('many answers to one sentence are one sentence', () => {
  const at = (n) => new Map([['a', { c: { lang: 'en' }, rounds: Array(n).fill({ ok: true }) }], ['b', { c: { lang: 'en' }, rounds: Array(n).fill({ ok: false }) }]]);
  assert.deepEqual(pair(at(1), at(50)).all, { n: 2, better: 0, worse: 0, diff: [0, 0, 0] });
});
const used = [{ asked: ['x'], ms: 100, tokens: { x: [1, 2, 3, 4, 0] } }], sat = (ok, more = {}) => ({ ok, strict: false, sums: [], used, ...more });
const made = (n, wrong, more) => new Map(Array.from({ length: n }, (_, i) => [`c${i}`, { c: { lang: 'en' }, rounds: [sat(i >= wrong, i < wrong ? more : {})] }]));
const judged = (a, b) => bar('understand', sheet(a), sheet(b), pair(a, b));
test('the bar lets the same through, and stops each thing it is for', () => {
  assert.deepEqual(judged(made(400, 8), made(400, 8)), []);
  assert.match(judged(made(400, 0), made(400, 12)).join(), /worse by more/); assert.match(judged(made(400, 0), made(400, 12)).join(), /worse in English/);
  assert.match(judged(made(400, 0), made(400, 1, { strict: true })).join(), /strict/); assert.match(judged(made(400, 0), made(400, 1, { sums: ['x'] })).join(), /wrong sums/);
  assert.match(judged(made(400, 0), new Map([...made(400, 0)].map(([k, v]) => [k, { ...v, rounds: [sat(true, { used: [{ ...used[0], ms: 101 }] })] }]))).join(), /wait/);
  assert.match(judged(made(100, 0), new Map([...made(100, 0)].map(([k, v], i) => [k, { ...v, rounds: [sat(true, { used: [{ ...used[0], ...(i < 2 ? { no: 'late' } : {}) }] })] }]))).join(), /do not come/);
});
test('an answer that comes after the phone gave up is no answer', () => {
  const row = { way: 'today', job: 'understand', q: 'q', out: { acts: [], unsure: 'none' }, tokens: [1, 1, 1, 1, 0], ms: 9000 }; assert.equal(answerOf(new Map([['today q', [row]]]), 'today', 'q', 0).no, 'late'); assert.equal(answerOf(new Map([['today q', [{ ...row, ms: 7000 }]]]), 'today', 'q', 0).no, undefined);
});
test('a chain asks the second only where there is a doubt, and counts both', () => {
  const row = (way, unsure, ms) => ({ way, job: 'understand', q: 'q', out: { acts: [], unsure }, tokens: [1, 0, 0, 5, 0], ms }), by = (unsure) => new Map([['haiku-low q', [row('haiku-low', unsure, 500)]], ['today q', [row('today', 'none', 1500)]]]);
  const sure = answerOf(by('none'), 'haiku-low~unsure>today', 'q', 0), not = answerOf(by('what'), 'haiku-low~unsure>today', 'q', 0);
  assert.deepEqual([sure.ms, sure.asked], [500, ['haiku-low']]); assert.deepEqual([not.ms, not.asked, Object.keys(not.tokens)], [2000, ['haiku-low', 'today'], ['haiku-low', 'today']]);
});
test('two that do not agree are not believed, and both are paid for', () => {
  const a = { do: 'spend', what: 'lunch', gloss: '', who: '', amount: '400', day: 'today', time: '', until: '', repeat: '' }, row = (way, act, ms) => ({ way, job: 'understand', q: 'q', out: { acts: [act], unsure: 'none' }, tokens: [1, 0, 0, 5, 0], ms });
  const ask = (second) => answerOf(new Map([['haiku-low q', [row('haiku-low', a, 500), row('haiku-low', second, 700)]], ['today q', [row('today', a, 1500)]]]), 'haiku-low~twice>today', 'q', 0, { c: { text: 'lunch 400' } });
  assert.deepEqual([ask({ ...a, what: 'the lunch', amount: '₹400' }).asked, ask({ ...a, what: 'the lunch' }).ms, ask(a).tokens], [['haiku-low'], 700, { 'haiku-low': [2, 0, 0, 10, 0] }]);
  for (const other of [{ ...a, amount: '4000' }, { ...a, do: 'receive' }, { ...a, day: 'yesterday' }, { ...a, who: 'P1' }]) assert.deepEqual(ask(other).asked, ['haiku-low', 'today']);
});
test('today is what ships, and every way starts from it', () => {
  assert.deepEqual(request('today', 'understand', input), body('understand', input));
  for (const w of Object.keys(WAYS).filter((k) => WAYS[k].maker !== 'cloudflare')) { const b = request(w, 'understand', input); assert.equal(b.messages[0].content, body('understand', input).messages[0].content); if (WAYS[w].price) assert.ok(heaviest(WAYS[w].price, b) > 0); if (w.startsWith('sonnet')) assert.equal(b.thinking, undefined); }
});
test('the short form says the same, and comes back as the agreed one', () => {
  for (const way of ['sonnet-low-short', 'sonnet-low-lean']) {
  const b = request(way, 'understand', input), was = body('understand', input, 'whole'), lines = (t) => t.system[0].text.split('\n').filter((l) => l.startsWith('{"acts"')).map((l) => JSON.parse(l));
  assert.deepEqual(lines(b).map(widened), lines(was)); assert.ok(b.system[0].text.length < was.system[0].text.length); for (const l of lines(b)) assert.ok(toReading(widened(l)));
  assert.deepEqual(was, body('understand', input, 'whole'));
  for (const l of lines(b)) for (const a of l.acts) assert.ok(b.output_config.format.schema.properties.acts.items.required.every((k) => k in a));
  }
});
test('another maker gets no name of ours, and an answer in another form is broken', async () => {
  const b = request('standin', 'understand', input), sent = MAKERS.deepseek.ask(b, WAYS['flash-low']); assert.doesNotMatch(JSON.stringify(sent), /vidura|mahabharata/i); assert.match(JSON.stringify(sent), /json/);
  for (const job of ['weigh', 'recall']) assert.doesNotMatch(JSON.stringify(MAKERS.deepseek.ask(request('standin', job, {}), WAYS['flash-low'])), /vidura|mahabharata/i);
  assert.equal(nameless('Vidura, vidura'), 'Assistant, Assistant');
  const r = await askMaker(WAYS.standin, b); assert.deepEqual(r.tokens, [40, 0, 60, 10, 0]); assert.ok(toReading(r.out));
  const schema = b.output_config.format.schema, good = r.out, act = good.acts[0], read = (content, finish_reason = 'stop') => MAKERS.deepseek.read({ choices: [{ finish_reason, message: { content } }], usage: {} }, schema);
  assert.ok(fits(schema, good)); for (const bad of [null, [], {}, { ...good, more: '' }, { acts: [{ ...act, do: 'pay' }], unsure: 'none' }, { acts: [{ do: 'words' }], unsure: 'none' }, { acts: [{ ...act, amount: 5 }], unsure: 'none' }]) assert.equal(fits(schema, bad), false, JSON.stringify(bad));
  assert.equal(read('   ').no, 'garbled'); assert.equal(read('{"acts":[]}').no, 'garbled'); assert.equal(read(JSON.stringify(good), 'length').no, 'garbled'); assert.equal(read('', 'content_filter').no, 'refused');
  assert.equal(reply({ stop_reason: 'refusal', content: [] }).no, 'refused');
});
test('Google gets the short form, no name of ours, and is told to store nothing', () => {
  for (const way of Object.keys(WAYS).filter((k) => WAYS[k].maker === 'google')) for (const job of ['understand', 'weigh']) {
    const b = request(way, job, job === 'understand' ? input : {}), sent = MAKERS.google.ask(b, WAYS[way]); assert.equal(sent.store, false); assert.equal(sent.tools, undefined); assert.equal(sent.model, WAYS[way].model); assert.doesNotMatch(JSON.stringify(sent), /vidura|mahabharata/i);
    assert.ok(sent.generation_config.max_output_tokens >= b.max_tokens); assert.ok(['minimal', 'low', 'medium'].includes(sent.generation_config.thinking_level));
  }
  const once = request('helium-low', 'understand', input), twice = request('helium-low-long', 'understand', input); assert.ok(twice.system[0].text.startsWith(once.system[0].text)); assert.ok(twice.system[0].text.length > 1.8 * once.system[0].text.length); assert.deepEqual(twice.messages, once.messages);
  const b = request('helium-low', 'understand', input), schema = b.output_config.format.schema, got = (text, status = 'completed') => MAKERS.google.read({ status, steps: [{ type: 'thought', signature: 'x' }, { type: 'model_output', content: [{ type: 'text', text }] }], usage: { total_input_tokens: 100, total_cached_tokens: 60, total_output_tokens: 10, total_thought_tokens: 5 } }, schema);
  assert.deepEqual(schema.required, ['acts']); const r = got('{"acts":[{"do":"words","what":"a word"}]}'); assert.deepEqual(r.tokens, [40, 0, 60, 15, 5]); assert.ok(toReading(r.out)); assert.equal(r.out.unsure, 'none');
  assert.equal(got('{"acts":[{"do":"pay"}]}').no, 'garbled'); assert.equal(got('{"acts":[', 'incomplete').no, 'garbled'); assert.equal(got('').no, 'refused'); assert.equal(got('', 'failed').no, 'refused');
});
test('no unseen case is ever asked', async () => {
  assert.ok(sentences().every((c) => c.set !== 'release')); assert.ok((await questions(['understand', 'weigh', 'recall'])).length > 600);
  const some = spread(sentences(), 40); assert.deepEqual(some, spread(sentences(), 40)); assert.ok(new Set(some.map((c) => c.lang)).size > 15);
});
test('the file for Cloudflare holds used sentences with the instructions in the whole form, and any of its ways to answer is read', () => {
  const f = json('cloudflare.json'), sets = new Map(sentences().map((c) => [c.id, c.set])), b = body('understand', {}, 'whole'); assert.equal(f.questions.length, 60); assert.ok(f.questions.every((q) => /^used/.test(sets.get(q.id)))); assert.equal(f.instructions, nameless(b.system[0].text)); assert.deepEqual(f.schema, b.output_config.format.schema); assert.doesNotMatch(JSON.stringify(f), /vidura/i);
  const q = f.questions[0], good = { acts: [], unsure: 'none' }, read = (got) => rowOf('gemma-off', q, got, 1, f.form, f.schema), text = JSON.stringify(good); assert.equal(bodyOf(f, q.said).messages[1].content, q.said);
  for (const got of [{ result: { response: good } }, { result: { response: text } }, { response: good }, { result: { choices: [{ finish_reason: 'stop', message: { content: text } }], usage: { prompt_tokens: 5, completion_tokens: 2 } } }]) assert.deepEqual(read(got).out, good);
  for (const got of [null, {}, { result: { response: 'Sure!' } }, { result: { response: { acts: [] } } }]) assert.equal(read(got).no, 'garbled');
});
