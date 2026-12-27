// Half a sum is no sum. A word that nobody knows touches a sum in words: then it is asked for, whatever the reader says (src/amounts.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { turn } from '../src/turn.ts';
import { Engine, me, reading } from './phone.ts';

/** Said for a plan of theirs, which stands on the screen: only then does a sum become an entry (#142). */
const flat = { id: 'flat', name: 'New flat' };
const say = (s: string, amount: string) => turn(s, { ...new Engine({ understand: reading(['spend', { what: 'rent', amount }]) }).hands('turn-1'), me: { ...me, plans: [flat], here: flat } });
/** The sentence, half of its sum, the whole of it as it was copied, and what was meant. The last: one slip away from words we know. */
const ROWS: [string, string, string, string, boolean][] = [
  ['pagué dos mil trecientos por el alquiler', 'dos mil', 'dos mil trecientos', '2300', true],
  ['paguei dois mil quinhetos de aluguel', 'dois mil', 'dois mil quinhetos', '2500', true],
  ['payé deux mille quatrecent pour le loyer', 'deux mille', 'deux mille quatrecent', '2400', true],
  // V4's two are read whole now (tens.test.ts). These hold one with a slip in it.
  ['दोन हजार तेनशे दिले', 'दोन हजार', 'दोन हजार तेनशे', '2300', true],
  ['এক হাজার দুঈশো দিলাম', 'এক হাজার', 'এক হাজার দুঈশো', '1200', true],
  ['paid two thousand three hundrd for rent', 'two thousand', 'two thousand three hundrd', '2300', true],
  ['paid two thousand three hundrd for rent', 'two thousand three', 'two thousand three hundrd', '2300', true],
  ['paid two thousand tree hundred for rent', 'two thousand', 'two thousand tree hundred', '2300', true],
  ['paid two thousand and fivty for rent', 'two thousand', 'two thousand and fivty', '2050', true],
  ['do hazaar teensuu kiraya diya', 'do hazaar', 'do hazaar teensuu', '2300', true],
  ['iruvathu aayiram munooothi kuduthen', 'iruvathu aayiram', 'iruvathu aayiram munooothi', '20300', false],
];
test('a sum that an unknown word has cut is no sum, with the reader right and with the reader wrong', async () => {
  for (const [s, half, copied, right, slip] of ROWS) for (const amount of [half, copied, right]) {
    const a = await say(s, amount); assert.equal(a.state, 'asking', `${s} | ${amount}`); assert.deepEqual(a.deeds, [], `${s} | ${amount}`);
    const offers = a.question!.options.map((o) => o.deeds?.[0]?.money?.minor); assert.deepEqual(offers, slip ? [+right * 100] : [], `${s} | ${amount}`);
  }
});
test('what is offered is what the words can mean with one slip mended, whatever the reader says, and in the money they name', async () => {
  const offers = async (s: string, amount: string) => (await say(s, amount)).question!.options.map((o) => o.deeds![0].money);
  for (const amount of ['3200', '2301', '23000', '2000']) assert.deepEqual(await offers('pagué dos mil trecientos por el alquiler', amount), [{ minor: 230_000, currency: 'INR' }], amount);
  assert.deepEqual(await offers('paid two thousand three hundrd euros for rent', '2300'), [{ minor: 230_000, currency: 'EUR' }]); assert.deepEqual(await offers('paid two thousand three hundrd yen for rent', 'two thousand'), [{ minor: 2300, currency: 'JPY' }]);
  assert.deepEqual(await offers('paid two thousand three hundrd dirhams for rent', '2300'), [], 'nobody knows whose dirhams');
});
test('a word between two numbers cuts, however short and usual, a word with a hyphen is looked at in its pieces, and so are the first and the last', async () => {
  for (const [s, n] of [['pagué tres mi trescientos cuarenta y cinco por el alquiler', 3345], ['payé quatre mille sixante-quatorze pour le loyer', 4074], ['payé vint-deux mille pour le loyer', 22_000], ['paid thirty two thousand five hundred and forty fiv for rent', 32_545], ['paid tw thousand for rent', 2000], ['paid six hundred an fifty for rent', 650], ['paguei tres mil e quinhetos de aluguel', 3500]] as const) {
    const a = await say(s, String(n + 7)); assert.equal(a.state, 'asking', s); assert.deepEqual(a.question!.options.map((o) => o.deeds![0].money!.minor), [n * 100], s); }
});
test('a sum in words never overrules a reader who gives another figure: both are offered. Figures do', async () => {
  const a = await say('paid paune do sau for rent', '225'); assert.equal(a.state, 'asking'); assert.deepEqual(a.question!.options.map((o) => o.label), ['₹225', '₹175']); assert.equal((await say('paid 175 for rent', '225')).deeds[0]?.money?.minor, 17_500); assert.equal((await say('paid paune do sau for rent', 'paune do sau')).deeds[0]?.money?.minor, 17_500);
});
test('long sums are read whole', async () => {
  for (const [s, n] of [['fifty six thousand nine hundred and ninety nine', 56_999], ['quatre-vingt-dix-neuf mille neuf cent quatre-vingt-dix-neuf', 99_999], ['noventa y nueve mil novecientos noventa y nueve', 99_999]] as const) assert.equal((await say(`${s} for rent`, s)).deeds[0]?.money?.minor, n * 100, s);
});
test('three hundred and fifty in Tamil is read whole now', async () => {
  for (const amount of ['iruvathu aayiram munnoothi ambadhu', '20350']) assert.equal((await say('iruvathu aayiram munnoothi ambadhu kuduthen', amount)).deeds[0]?.money?.minor, 2_035_000, amount);
});
test('an ordinary word beside a sum cuts nothing', async () => {
  for (const [s, amount, n] of [['paid two hundred for dinner', 'two hundred', 200], ['two thousand Zoya', 'two thousand', 2000], ['pagué dos mil por la cena', 'dos mil', 2000], ['payé deux mille au cinéma', 'deux mille', 2000], ['do hazaar kiraya diya', 'do hazaar', 2000], ['पंचवीस हजार दिले', 'पंचवीस हजार', 25_000], ['পঁচিশ হাজার টাকা দিলাম', 'পঁচিশ হাজার', 25_000], ['auto ki aaru vandalu ichanu', 'aaru vandalu', 600]] as const) assert.equal((await say(s, amount)).deeds[0]?.money?.minor, n * 100, s);
});
