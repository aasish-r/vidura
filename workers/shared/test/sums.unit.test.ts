import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { TIME_STEPS, group, share, stepOf, stepsFrom, timeStep } from '../src/sums.ts';
import { example } from '../../sums.example.ts';
import { file, middle, type Relay, type Vault } from '../../sums.ts';

test('a small group is never a number, and a larger one hides who came or went', () => {
  for (let n = 0; n < 20; n++) assert.equal(group(n), 'few'); assert.deepEqual([20, 29, 30, 47].map(group), [20, 20, 30, 40]);
});
test('below fifty plain answers, or a hundred with the coin, there is no share, however clear they look', () => {
  for (const [y, n] of [[0, 0], [99, 0], [50, 49]]) assert.equal(share(y, n, 'life'), 'few'); assert.notEqual(share(50, 50, 'life'), 'few'); assert.equal(share(30, 19, 'product'), 'few'); assert.deepEqual(share(30, 20, 'product'), { answers: 50, share: 60, margin: 14 });
});
test('fewer than ten on one side of a plain answer are not a number either', () => { assert.deepEqual([share(9, 91, 'product'), share(191, 9, 'product')], [{ answers: 100, share: 'few yes' }, { answers: 200, share: 'few no' }]); });
test('the margin says how far off a share can be: of many tries, 95 in 100 lie within it', () => {
  let state = 7; const chance = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (const about of ['product', 'life'] as const) for (const [people, truth] of [[100, 0.3], [400, 0.3], [1000, 0.1]]) {
    let within = 0; const tries = 1000;
    for (let t = 0; t < tries; t++) { let yes = 0; for (let i = 0; i < people; i++) { const is = chance() < truth, turned = about === 'life' && chance() < 0.25; if (is !== turned) yes++; } const s = share(yes, people - yes, about); assert.ok(s !== 'few' && 'margin' in s); if (Math.abs(s.share - truth * 100) <= s.margin) within++; }
    assert.ok(within / tries >= 0.93, `${about} ${people}: ${within / tries}`);
  }
});
test('steps begin where they say', () => {
  assert.deepEqual([0, 1, 9, 10, 11].map((w) => stepOf([1, 10], w)), [0, 1, 1, 2, 2]); assert.deepEqual([0, 1, 500].map((w) => stepOf(stepsFrom(undefined).at, w)), [0, 1, 1]);
  for (const bad of ['{}', '{"read":1,"words":1,"paper":1,"at":[2,3]}', '{"read":1,"words":0,"paper":1,"at":[1]}', '{"read":1,"words":1,"paper":1,"at":[1,5,5]}']) assert.throws(() => stepsFrom(bad), /USE_STEPS/); assert.deepEqual([0, 249, 250, 19_999, 20_000].map(timeStep), [0, 0, 1, TIME_STEPS.length - 1, TIME_STEPS.length]);
  assert.deepEqual(middle([0, 0, 3, 1, 0, 0, 0, 0, 0, 0, 0]), [500, 1000]); assert.deepEqual(middle([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]), [20_000, null]); assert.equal(middle(Array(11).fill(0)), null);
});
const none: Relay = { cost: { since: null, sums: [], away: [] }, quarters: [], year: null, stays: [] };
test('a day with no data is not in the file, and nothing in it says zero in its place', () => {
  const out = file(none, { months: [] }, 0); assert.deepEqual([out.calls, out.people, out.answers, out.lastFourQuarters, out.countingSince], [[], [], [], null, null]);
  const day = (at: number) => ({ at, span: 24, job: 'recall', version: 4, model: 'm', how: 'ok', calls: 2, nanos: 8_000_000, input: 1, written: 0, cached: 0, output: 1, slowest: 900, ms: [0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0] });
  const two = file({ ...none, cost: { since: 0, sums: [day(0), day(48)], away: [] } }, { months: [] }, 0); assert.deepEqual(two.calls.map((c) => [c.from.slice(0, 10), c.dollars]), [['1970-01-01', 0.008], ['1970-01-03', 0.008]]);
});
test('more answers than the people of a quarter can have sent are called doubtful', () => {
  const vault = { months: [{ month: '2027-02', people: 10, steps: [], invited: {}, came: {}, left: 0, last: {}, cameInAll: 10, leftInAll: 0 }] } satisfies Vault;
  assert.deepEqual([140, 141].map((all) => file({ ...none, quarters: [{ quarter: '2027-1', all, asked: {}, picked: {} }] }, vault, 0).answers[0].doubtful), [false, true]);
});
test('the example in the repository is what the script writes, from invented numbers', () => {
  assert.deepEqual(JSON.parse(readFileSync(fileURLToPath(new URL('../../sums.example.json', import.meta.url).href), 'utf8')), JSON.parse(JSON.stringify(example())));
});
