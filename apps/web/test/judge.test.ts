// How a figure of speed is judged on a machine that is slower than the one the limits were made for (decision 073).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAIR, type Figure, judge, middle, ofThree } from '../e2e/speed/judge.ts';

const ms = (slowest: number, most = 1000) => ({ what: `took ${slowest}`, unit: 'ms', slowest, most }), mb = (slowest: number) => ({ what: `held ${slowest}`, unit: 'MB', slowest, most: 250 });
const says = (figures: Figure[], fixed: number) => judge(figures, fixed).verdict;

test('on a fair or a fast machine the plain limits hold', () => { for (const f of [300, FAIR]) assert.deepEqual([says([ms(1000)], f), says([ms(1001)], f)], ['green', 'red']); });
test('a limit grows by as much as the machine is slower, and no further', () => {
  assert.equal(says([ms(1200)], FAIR * 1.2), 'green'); assert.equal(says([ms(1201)], FAIR * 1.2), 'red');
  // The two machines of 22 December: one figure too slow on the first, none on the second.
  assert.deepEqual(judge([ms(1025), ms(1265), ms(1106)], 873).wrong, ['took 1265']); assert.equal(says([ms(1060), ms(1084), ms(3062, 3000)], 882), 'green');
});
test('a machine more than a quarter slower judges nothing: inside every plain limit is green, over one is not measured, and never green', () => { assert.equal(says([ms(999)], FAIR * 2), 'green'); assert.equal(says([ms(1001)], FAIR * 1.26), 'not measured'); assert.equal(says([ms(1249)], FAIR * 1.25), 'green'); });
test('megabytes do not grow with a slow machine', () => { assert.equal(says([mb(251)], FAIR * 1.2), 'red'); assert.equal(says([mb(251)], FAIR * 2), 'red'); });
test('without the fixed work nothing is judged', () => { for (const f of [0, Number.NaN]) assert.throws(() => judge([ms(1)], f)); });
test('before going online a fast machine is no proof: the limit shrinks with it, and on a slow one it is as for a join', () => {
  const main = (figures: Figure[], fixed: number) => judge(figures, fixed, true).verdict;
  // The run on 5e3240f, 22 December: green on a machine that did the fixed work in 614 ms, and 1,076 on a fair one.
  assert.deepEqual([says([ms(918)], 614), main([ms(918)], 614), main([ms(850)], 614)], ['green', 'red', 'green']);
  assert.deepEqual([main([ms(1000)], FAIR), main([ms(1001)], FAIR), main([ms(1200)], FAIR * 1.2), main([ms(1201)], FAIR * 1.2), main([ms(1001)], FAIR * 1.26), main([ms(999)], FAIR * 2)], ['green', 'red', 'green', 'red', 'not measured', 'green']);
  assert.deepEqual([main([mb(250)], 400), main([mb(251)], 400)], ['green', 'red'], 'megabytes are the same on every machine');
});
test('the middle one of five, in whatever order they came', () => { assert.equal(middle([900, 2000, 700, 1100, 800]), 900); });
test('before going online the middle of three machines counts: one odd one makes nothing red, and nothing green', () => {
  const on = (slowest: number, fixed: number, held = 113) => ({ fixed, figures: [{ what: 'as the day appears', unit: 'ms', slowest, most: 3000 }, { what: 'the engine', unit: 'MB', slowest: held, most: 250 }, { what: 'its whole process', unit: 'MB', slowest: 376 }] as Figure[] });
  // Three runs of 25 December, the last two with the same app: 2,975, 2,484 and 3,286 on a fair machine. Alone the last one was red.
  const day = ofThree([on(2409, 583), on(1711, 496), on(2615, 573)]); assert.deepEqual(day.map((r) => [r.what, Math.round(r.middle), r.over]), [['as the day appears', 2975, false], ['the engine', 113, false]]);
  assert.equal(ofThree([on(2615, 573), on(1711, 496), on(2615, 573)])[0].over, true, 'two that say so are no chance'); assert.equal(ofThree([on(1000, FAIR, 251), on(1000, FAIR, 113), on(1000, FAIR, 251)])[1].over, true, 'megabytes are the same on every machine');
  assert.throws(() => ofThree([on(1, FAIR), on(1, FAIR)]), /three machines/); assert.throws(() => ofThree([on(1, FAIR), on(1, 0), on(1, FAIR)]), /fixed work/); assert.throws(() => ofThree([on(1, FAIR), { fixed: FAIR, figures: [] }, on(1, FAIR)]), /not measured on every machine/);
});
