// Whose money it was, and a sum that was only half said.
import assert from 'node:assert/strict'; import { test } from 'node:test'; import * as fc from 'fast-check';
import { act, type Act, type Reading } from '../src/acts.ts';
import { amountsIn, parseAmount } from '../src/amounts.ts';
import { shares } from '../src/shares.ts';

const read = (...acts: Act[]): Reading => ({ acts, unsure: 'none' }), sums = (r: Reading) => r.acts.map((a) => `${a.do} ${a.amount}`.trim());
const paid = (said: string, who: string, whole: string, share: string, usual = 'INR') => sums(shares(read(act('spend', { what: 'wifi', amount: whole, day: 'today' }), act('borrow', { what: 'wifi', who, amount: share })), said, usual));

test('what somebody else paid and shares is a debt of the share, and nothing this person spent', () => {
  for (const [said, who, whole, share] of [
    ['omkar paid the wifi 799, split 3 ways', 'Omkar', '799', '799/3'], ['Dinner was 900, Kiran paid, I owe him 300', 'Kiran', '900', '300'], ['kiran ne cab ke 600 diye, aadha mera', 'Kiran', '600', '600/2'],
    ['asha ne bijli ka bill 1,240 bhara, teen mein baanta', 'Asha', '1,240', '1,240/3'], ['Paula pagó la luz, 90 euros, a medias', 'Paula', '90 euros', '90/2 euros'], ['Breno pagou o jantar, 120, dividimos por 3', 'Breno', '120', '120/3'],
    ['Tuan a payé internet, 45, on partage', 'Tuan', '45', '45/2'], ['Nils hat die Miete bezahlt, 890, wir teilen', 'Nils', '890', '890/2'], ['किरण ने टैक्सी के 600 दिए, आधा मेरा', 'किरण', '600', '300'], ['Tuan ha pagato la cena, 80, la mia parte 40', 'Tuan', '80', '40'], ['Joris heeft de boodschappen betaald, 60, we delen', 'Joris', '60', '30'], ['amma covered the gas 1100, my part is 550', 'Amma', '1100', '550'],
  ]) assert.deepEqual(paid(said, who, whole, share), [`borrow ${share}`], said);
});
test('what this person paid stays spent, and so does what nobody shares', () => {
  for (const [said, who, whole, share] of [
    ['I paid 900 for dinner and still owe Kiran 300', 'Kiran', '900', '300'], ['maine 600 diye cab ke, kiran ka 200 baaki', 'Kiran', '600', '200'], ['Spent 900 on shoes. I owe Kiran 300', 'Kiran', '900', '300'],
    ['j\'ai payé 45, je dois 10 à Tuan', 'Tuan', '45', '10'], ['shoes 300, and Kiran paid the cab, I owe him 900', 'Kiran', '300', '900'],
    ['otieno delivered 12 bales, paid him 14k, bal 6500 on fri', 'Otieno', '14k', '6500'], ['Kiran ko 600 diye, 200 baaki hai uska', 'Kiran', '600', '200'], ['किरण को 600 दिए, 200 बाकी', 'किरण', '600', '200'], ['paid Kiran 600, still owe him half as much', 'Kiran', '600', '600/2'],
    ['Nils 600 bezahlt, 200 noch offen', 'Nils', '600', '200'], ['Paula came, pagué 90, le debo 30', 'Paula', '90', '30'], ['Kiran fixed the tap, 900, I owe him 300 more', 'Kiran', '900', '300'],
  ]) assert.deepEqual(paid(said, who, whole, share), [`spend ${whole}`, `borrow ${share}`], said);
  const lent = read(act('spend', { what: 'cab', amount: '840' }), act('lend', { who: 'Kiran', amount: '840/2' })); assert.equal(shares(lent, 'Split the cab with Kiran, 840 total, he owes me half', 'INR'), lent);
});

const two = (said: string, first: string, second: string, verb: Act['do'] = 'lend') => sums(shares(read(act('receive', { what: 'advance', amount: first }), act(verb, { what: 'the rest', amount: second })), said, 'INR'));
test('a bare number that carries on a sum in thousands is asked about, and never filed as it stands', () => {
  for (const [said, first, second] of [
    ['took 8k advance from the ludhiana party, 22 more after the function', '8k', '22'], ['got 2 lakh for the flat, the other 3 in march', '2 lakh', '3'], ['5 hazaar mil gaye, baaki 15 agle hafte', '5 hazaar', '15'], ['8k advance liya, aur 22 function ke baad', '8k', '22'],
    ['me dieron 3 mil, 7 más en enero', '3 mil', '7'], ['recebi 2 mil, mais 4 depois', '2 mil', '4'], ['8k bekommen, noch 22 nach dem Fest', '8k', '22'], ['reçu 8k, encore 22 après la fête', '8k', '22'], ['presi 8k, altri 22 dopo la festa', '8k', '22'], ['8k now and the remaining 12.5 on delivery', '8k', '12.5'],
  ]) for (const verb of ['lend', 'receive', 'spend', 'task'] as const) assert.deepEqual(two(said, first, second, verb), [`receive ${first}`, verb], said);
});
test('a sum that says what it is stays', () => {
  for (const [said, first, second] of [
    ['took 8k advance, 22k more after the function', '8k', '22k'], ['took 8k advance, 22,000 more later', '8k', '22,000'], ['8k for the shoes and 80 for the auto', '8k', '80'], ['took 8k, ₹22 more for the bus', '8k', '₹22'], ['took 8k, 22 rupees more for the bus', '8k', '22'],
    ['took 800 advance, 22 more after', '800', '22'], ['lunch 80, 2k more for the dinner', '2k', '80'],
  ]) assert.deepEqual(two(said, first, second), [`receive ${first}`, `lend ${second}`], said);
});
test('a comma before a figure parts two sums', () => {
  const all = (s: string) => amountsIn(s).map((x) => x.minor / 100); assert.deepEqual(all('me dieron 3 mil, 7 más en enero'), [3000, 7]); assert.deepEqual(all('5 hazaar, 200 auto ka'), [5000, 200]); assert.deepEqual(all('one thousand, two hundred for the coat'), [1200]);
});
test('a doubt about the sum is not asked twice', () => { assert.equal(shares({ acts: [act('receive', { amount: '8k' }), act('lend', { amount: '22' })], unsure: 'amount' }, '8k now, 22 more later', 'INR').unsure, 'none'); });
test('whatever is said, nothing is added, no sum is changed into another, and a second look changes nothing', async () => {
  const amount = fc.constantFrom('', '22', '799', '799/3', '8k', '2 lakh', '₹40', '1,240'), one = fc.record({ do: fc.constantFrom('spend', 'borrow', 'lend', 'receive', 'log', 'task'), who: fc.constantFrom('', 'Omkar'), amount }).map((x) => act(x.do as Act['do'], x));
  await fc.assert(fc.property(fc.array(one, { maxLength: 4 }), fc.array(fc.constantFrom('omkar', 'paid', 'i', 'more', '22', '799', '8k', '2 lakh', 'baaki', ',', '.', 'split', '₹40', '(', '3'), { maxLength: 14 }).map((w) => w.join(' ')), (acts, said) => {
    const r = shares(read(...acts), said, 'INR'); assert.ok(r.acts.length <= acts.length); for (const a of r.acts) assert.ok(acts.some((b) => b.do === a.do && b.who === a.who && (a.amount === b.amount || (a.amount === '' && parseAmount(b.amount, 'INR'))))); assert.deepEqual(shares(r, said, 'INR'), r);
  }), { numRuns: 2000 });
});
