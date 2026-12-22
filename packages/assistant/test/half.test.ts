// Half a sum is no sum. A word that nobody knows touches a sum in words: then it is asked for, whatever the reader says (src/amounts.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { turn } from '../src/turn.ts';
import { Engine, reading } from './phone.ts';

const say = (s: string, amount: string) => turn(s, new Engine({ understand: reading(['spend', { what: 'rent', amount }]) }).hands('turn-1'));
/** The sentence, half of its sum, the whole of it as it was copied, and what was meant. The last: one slip away from words we know. */
const ROWS: [string, string, string, string, boolean][] = [
  ['pagué dos mil trecientos por el alquiler', 'dos mil', 'dos mil trecientos', '2300', true],
  ['paguei dois mil quinhetos de aluguel', 'dois mil', 'dois mil quinhetos', '2500', true],
  ['payé deux mille quatrecent pour le loyer', 'deux mille', 'deux mille quatrecent', '2400', true],
  ['दोन हजार तीनशे दिले', 'दोन हजार', 'दोन हजार तीनशे', '2300', false],
  ['এক হাজার দুশো দিলাম', 'এক হাজার', 'এক হাজার দুশো', '1200', false],
  ['paid two thousand three hundrd for rent', 'two thousand', 'two thousand three hundrd', '2300', true],
  ['paid two thousand three hundrd for rent', 'two thousand three', 'two thousand three hundrd', '2300', true],
  ['paid two thousand tree hundred for rent', 'two thousand', 'two thousand tree hundred', '2300', true],
  ['paid two thousand and fivty for rent', 'two thousand', 'two thousand and fivty', '2050', true],
  ['do hazaar teensau kiraya diya', 'do hazaar', 'do hazaar teensau', '2300', true],
  ['iruvathu aayiram munooothi kuduthen', 'iruvathu aayiram', 'iruvathu aayiram munooothi', '20300', false],
];
test('a sum that an unknown word has cut is no sum, with the reader right and with the reader wrong', async () => {
  for (const [s, half, copied, right, slip] of ROWS) for (const amount of [half, copied, right]) {
    const a = await say(s, amount); assert.equal(a.state, 'asking', `${s} | ${amount}`); assert.deepEqual(a.deeds, [], `${s} | ${amount}`);
    const offers = a.question!.options.map((o) => o.deeds?.[0]?.money?.minor); if (amount !== right || slip) assert.deepEqual(offers, amount === right ? [+right * 100] : [], `${s} | ${amount}`);
  }
});
test('it is offered only where the words hold it with one slip mended', async () => {
  for (const amount of ['3200', '2301', '23000', '2000']) assert.deepEqual((await say('pagué dos mil trecientos por el alquiler', amount)).question!.options, [], amount);
});
test('three hundred and fifty in Tamil is read whole now', async () => {
  for (const amount of ['iruvathu aayiram munnoothi ambadhu', '20350']) assert.equal((await say('iruvathu aayiram munnoothi ambadhu kuduthen', amount)).deeds[0]?.money?.minor, 2_035_000, amount);
});
test('an ordinary word beside a sum cuts nothing', async () => {
  for (const [s, amount, n] of [['paid two hundred for dinner', 'two hundred', 200], ['two thousand Zoya', 'two thousand', 2000], ['pagué dos mil por la cena', 'dos mil', 2000], ['payé deux mille au cinéma', 'deux mille', 2000], ['do hazaar kiraya diya', 'do hazaar', 2000], ['पंचवीस हजार दिले', 'पंचवीस हजार', 25_000], ['পঁচিশ হাজার টাকা দিলাম', 'পঁচিশ হাজার', 25_000], ['auto ki aaru vandalu ichanu', 'aaru vandalu', 600]] as const) assert.equal((await say(s, amount)).deeds[0]?.money?.minor, n * 100, s);
});
