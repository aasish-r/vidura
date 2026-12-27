// What somebody says aloud and a phone writes down (evals/heard on build/ear): sums in words, a measure that is said back, one name in two scripts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import type { Id } from '@vidura/core';
import { amountsIn, parseAmount, parseMeasure } from '../src/amounts.ts';
import { DIGITS, HINDI } from '../src/digits.ts';
import { whoIs } from '../src/mask.ts';
import { turn } from '../src/turn.ts';
import { Engine, me, reading } from './phone.ts';

const WORDS = Object.values(DIGITS).flatMap((r) => r.split('|')).flatMap((ws) => ws.split(' ')).filter((w) => w.length > 2);
test('a word for a number that cannot be read, beside one that can, makes the whole sum unknown', async () => {
  await fc.assert(fc.asyncProperty(fc.constantFrom(...WORDS), fc.constantFrom('sau', 'hundred', 'thousand', 'hazaar', 'सौ'), fc.constantFrom('paid', 'auto', 'lunch pe', 'diye'), async (w, unit, before) => {
    const s = `${before} ${w} ${unit}`, all = amountsIn(s).filter((x) => x.sure), whole = parseAmount(`${w} ${unit}`), one = parseAmount(unit)!.minor;
    // Read whole, or not at all. Never the hundred by itself.
    assert.ok(all.every((x) => whole ? x.minor === whole.minor : false), `${s}: ${all.map((x) => x.minor / 100)}`); if (whole) assert.ok(whole.minor >= one || /^(?:zero|null|nil|nought|sh[ou]ny\p{L}*|शून्य)/iu.test(w), s);
    if (whole) return;
    // And a reader that says the hundred all the same is not believed.
    const e = new Engine({ understand: reading(['spend', { what: 'lunch', amount: unit }]) }), a = await turn(s, e.hands('turn-1')); assert.ok(!a.deeds.some((d) => d.money?.minor === one), `${s}: ${JSON.stringify(a.deeds)}`);
  }), { numRuns: 1500 });
});
test('every hundred from one to ninety-nine in Hindi letters is that hundred', () => {
  HINDI.split(' ').forEach((ws, n) => { for (const w of ws.split('/')) if (n) { assert.equal(parseAmount(`${w} सौ`)?.minor, n * 10000, w); assert.deepEqual(amountsIn(`लंच पे ${w} सौ लगे`).filter((x) => x.sure).map((x) => x.minor), [n * 10000], w); } });
  assert.equal(HINDI.split(' ').length, 100);
});
test('three hundred for a plan is filed as three hundred, and what nobody can read is asked for', async () => {
  const plans = [{ id: 'w' as Id, name: 'Website' }];
  for (const [s, amount, want] of [['लंच पे तीन सौ लगे', 'तीन सौ', 30000], ['ऑटो के साढ़े तीन सौ दिए', 'साढ़े तीन सौ', 35000], ['दवाई सात सौ की आई', 'सात सौ', 70000], ['paid thirteen hundred for shoes', 'thirteen hundred', 130000], ['paid six hundred for dinner', 'six hundred', 60000], ['cab was one hundred and eighty', 'one hundred and eighty', 18000], ['paid two thousand three hundred and five', 'two thousand three hundred and five', 230500], ['paid sixteen for the tea', 'sixteen', 1600]] as const) { const a = await turn(s, { ...new Engine({ understand: reading(['spend', { what: 'website', amount }]) }).hands('turn-1'), me: { ...me, plans, here: plans[0] } }); assert.equal(a.deeds[0]?.money?.minor, want, s); assert.equal(a.question, undefined, s); }
  for (const [s, amount] of [['auto ki aaru sau ichanu', 'aaru sau'], ['ఆటో కి ఆరు sau', 'ఆరు sau'], ['taxi do sau aravai', 'do sau aravai'], ['auto do sau panchash', 'do sau panchash'], ['auto do sau sathottar', 'do sau sathottar']] as const) { const a = await turn(s, { ...new Engine({ understand: reading(['spend', { what: 'website', amount }]) }).hands('turn-1'), me: { ...me, plans, here: plans[0] } }); assert.equal(a.state, 'asking', s); assert.deepEqual(a.deeds, [], s); }
  for (const s of ['sau rupaye diye', 'lunch pe sau lage', 'chai ke sau diye']) assert.deepEqual(amountsIn(s).filter((x) => x.sure).map((x) => x.minor), [10000], s);
  for (const [s, n] of [['2 x 350', 700], ['2x350', 700], ['840/2', 420], ['six', 6]] as const) assert.equal(parseAmount(s)?.minor, n * 100, s);
});
test('how much was measured is always said back, a dose first of all', async () => {
  for (const [s, act, shows] of [
    ['insulin fifteen units before dinner', { what: 'insulin', amount: 'fifteen units' }, /15 units/], ['insulin fifteen units before dinner', { what: 'insulin' }, /15 units/], ['insulin 15 units before dinner', { what: 'insulin' }, /15 units/], ['took ibuprofen 400 mg', { what: 'ibuprofen' }, /400 mg/],
    ['इंसुलिन पंद्रह यूनिट ली', { what: 'इंसुलिन' }, /15 यूनिट/], ['weight sixty four point two this morning', { what: 'weight', amount: 'sixty four point two' }, /64\.2/], ['syrup half a cap at night', { what: 'syrup', amount: 'half a cap' }, /half a cap/], ['bp one ten over seventy', { what: 'bp', amount: 'one ten over seventy' }, /one ten over seventy/],
  ] as const) { const a = await turn(s, new Engine({ understand: reading(['log', act]) }).hands('turn-1')); assert.match(`${a.line} ${JSON.stringify(a.deeds)}`, shows, s); assert.match(a.line ?? '', shows, `${s}: ${a.line}`); }
  assert.equal(parseMeasure('one ten over seventy')?.n, undefined);
});
test('the sum of a bill that is still to be paid stands in the line', async () => {
  const a = await turn('the electricity bill is 1814', new Engine({ understand: reading(['task', { what: 'electricity bill', amount: 'NUMBER1' }]) }).hands('turn-1')); assert.match(a.line ?? '', /1814/); assert.deepEqual([a.deeds[0].do, a.deeds[0].what, a.deeds[0].money], ['task', 'electricity bill, 1814', undefined]);
});
test('one name in two scripts is one person, and two who fit are asked about', async () => {
  const kiran = { id: 'p2' as Id, name: 'Kiran' }, other = { id: 'p9' as Id, name: 'किरण' };
  for (const n of ['किरण', 'కిరణ్', 'ಕಿರಣ್', 'Kiran', 'kiran']) assert.deepEqual(whoIs({ people: [kiran], places: [] }, n).map((p) => p.id), ['p2'], n);
  assert.deepEqual(whoIs({ people: [kiran, other], places: [] }, 'కిరణ్').map((p) => p.id), ['p2', 'p9']); assert.deepEqual(whoIs({ people: [kiran], places: [] }, 'करण'), []); assert.deepEqual(whoIs({ people: [kiran, other], places: [] }, 'Kiran').map((p) => p.id), ['p2']);
  const a = await turn('किरण को कल फ़ोन करना है', new Engine({ understand: reading(['task', { what: 'call', who: 'P1', day: 'tomorrow' }]) }).hands('turn-1')); assert.equal(a.deeds[0]?.who?.id, me.people.find((p) => p.name === 'Kiran')!.id);
});
