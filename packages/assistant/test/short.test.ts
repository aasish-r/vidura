// The short form of the reader's answer (docs/decisions/125): the same request but for what was not said, and the phone never notices which one was asked for.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { VERBS } from '../src/acts.ts';
import { toReading } from '../src/check.ts';
import { understand, understandShort } from '../src/prompts/understand.ts';
import { body, filled, reply } from '../src/relay.ts';

const input = { now: 'Thursday', hours: '', currency: 'INR', people: 'none', said: 'paid 500' };
test('both forms are one request, and only the short one lets a field be left out', () => {
  const whole = body('understand', input, 'whole'), short = body('understand', input, 'short'), items = (b: typeof whole) => (b.output_config.format.schema as { required: string[]; properties: { acts: { items: { required: string[]; properties: object } } } });
  assert.deepEqual({ ...short, system: 0, output_config: 0 }, { ...whole, system: 0, output_config: 0 }); assert.deepEqual(items(short).required, ['acts']); assert.deepEqual(items(short).properties.acts.items.required, ['do']);
  assert.deepEqual(Object.keys(items(short).properties.acts.items.properties), Object.keys(items(whole).properties.acts.items.properties)); assert.equal(items(whole).properties.acts.items.required.length, 9); assert.doesNotMatch(JSON.stringify(items(short)), /empty/i);
  for (const job of ['weigh', 'recall', 'match_thing'] as const) assert.deepEqual(body(job, {}, 'short'), body(job, {}, 'whole'), job);
});
test('the short instructions follow the long ones line by line, show no empty field, and say whose money it was', () => {
  const a = understand.split('\n'), b = understandShort.split('\n'), other = a.flatMap((l, i) => (l === b[i] ? [] : [i])); assert.equal(b.length, a.length + 2); assert.equal(other.filter((i) => !a[i].startsWith('{"acts"')).length, 3);
  assert.doesNotMatch(understandShort, /":""/); assert.match(understandShort, /When somebody else paid it, it is one borrow for their own part and no spend/); assert.equal(understandShort.match(/^\{"acts"/gm)?.length, 6);
  for (const l of understandShort.match(/^\{"acts".*$/gm)!) assert.ok(toReading(filled(JSON.parse(l))), l);
});
test('what was left out is empty again before it reaches the phone, and nothing else is changed', async () => {
  const said = (o: unknown) => reply({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(o) }] }) as { out: unknown };
  assert.deepEqual(said({ acts: [{ do: 'spend', amount: '500' }] }).out, { acts: [{ do: 'spend', what: '', gloss: '', who: '', amount: '500', day: '', time: '', until: '', repeat: '' }], unsure: 'none' });
  const field = fc.record({ what: fc.string(), who: fc.string(), amount: fc.string(), day: fc.string() }, { requiredKeys: [] });
  await fc.assert(fc.property(fc.array(fc.tuple(fc.constantFrom(...VERBS), field), { maxLength: 8 }), (acts) => {
    const short = { acts: acts.map(([v, f]) => ({ do: v, ...f })) }, whole = { acts: short.acts.map((a) => ({ what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...a })), unsure: 'none' };
    assert.deepEqual(toReading(said(short).out), toReading(said(whole).out)); assert.ok(toReading(said(short).out)); assert.deepEqual(said(whole).out, whole);
  }));
  for (const o of [{ line: 'Fine.', quote: '' }, null, [], 'x', { acts: 'no' }, { acts: [null, 3] }]) { const out = said(o).out; assert.equal((out as { line?: string } | null)?.line, (o as { line?: string } | null)?.line); if (!(o as { acts?: unknown } | null)?.acts) assert.deepEqual(out, o); else assert.equal(toReading(out), null); }
});
