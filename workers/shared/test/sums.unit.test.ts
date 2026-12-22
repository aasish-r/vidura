import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { COST_STEPS, TIME_STEPS, group, share, stepOf, timeStep } from '../src/sums.ts';
import { example } from '../../sums.example.ts';
import { file, middle, type Relay, type Vault } from '../../sums.ts';

test('a small group is never a number, and a larger one hides who came or went', () => {
  for (let n = 0; n < 20; n++) assert.equal(group(n), 'few'); assert.deepEqual([20, 29, 30, 47].map(group), [20, 20, 30, 40]);
});
test('below a hundred answers there is no share, however clear they look', () => { for (const [y, n] of [[0, 0], [99, 0], [50, 49]]) assert.equal(share(y, n), 'few'); assert.notEqual(share(100, 0), 'few'); });
test('the margin says how far off a share can be: of many tries with the coin, 95 in 100 lie within it', () => {
  let state = 7; const chance = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (const [people, truth] of [[100, 0.3], [400, 0.3], [1000, 0.1]]) {
    let within = 0; const tries = 1000;
    for (let t = 0; t < tries; t++) { let yes = 0; for (let i = 0; i < people; i++) { const is = chance() < truth, turned = chance() < 0.25; if (is !== turned) yes++; } const s = share(yes, people - yes); assert.ok(s !== 'few'); if (Math.abs(s.share - truth * 100) <= s.margin) within++; }
    assert.ok(within / tries >= 0.94, `${people}: ${within / tries}`);
  }
});
test('steps begin where they say', () => {
  assert.deepEqual([0, 2499, 2500, 79_999, 80_000].map(stepOf), [0, 0, 1, COST_STEPS.length - 1, COST_STEPS.length]); assert.deepEqual([0, 249, 250, 19_999, 20_000].map(timeStep), [0, 0, 1, TIME_STEPS.length - 1, TIME_STEPS.length]);
  assert.deepEqual(middle([0, 0, 3, 1, 0, 0, 0, 0, 0, 0, 0]), [500, 1000]); assert.deepEqual(middle([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]), [20_000, null]); assert.equal(middle(Array(11).fill(0)), null);
});
const none: Relay = { cost: { since: null, sums: [], away: [] }, months: [], year: null, stays: [] };
test('a day with no data is not in the file, and nothing in it says zero in its place', () => {
  const out = file(none, { months: [] }, 0); assert.deepEqual([out.calls, out.people, out.answers, out.lastTwelveMonths, out.countingSince], [[], [], [], null, null]);
  const day = (at: number) => ({ at, span: 24, job: 'recall', version: 4, model: 'm', how: 'ok', calls: 2, nanos: 8_000_000, input: 1, written: 0, cached: 0, output: 1, slowest: 900, ms: [0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0] });
  const two = file({ ...none, cost: { since: 0, sums: [day(0), day(48)], away: [] } }, { months: [] }, 0); assert.deepEqual(two.calls.map((c) => [c.from.slice(0, 10), c.dollars]), [['1970-01-01', 0.008], ['1970-01-03', 0.008]]);
});
test('more answers than the people of a month can have sent are called doubtful', () => {
  const month = (all: number) => ({ month: '2027-01', yes: 'few' as const, all, asked: {} }), vault: Vault = { months: [{ month: '2027-01', people: 10, steps: [], invited: {}, came: {}, left: 0 }] };
  assert.deepEqual([50, 51].map((n) => file({ ...none, months: [month(n)] }, vault, 0).answers[0].doubtful), [false, true]);
});
test('the example in the repository is what the script writes, from invented numbers', () => {
  assert.deepEqual(JSON.parse(readFileSync(fileURLToPath(new URL('../../sums.example.json', import.meta.url).href), 'utf8')), JSON.parse(JSON.stringify(example())));
});
