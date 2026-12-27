// The words of an amount and of a measure (src/amounts.ts), and what a line that a model wrote may hold (src/check.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { amountsIn, decimals, parseAmount, parseMeasure } from '../src/amounts.ts';
import { lineFaults } from '../src/check.ts';
import { DIGITS } from '../src/digits.ts';
import { oversteps } from '../src/oversteps.ts';

test('amounts, in numbers and in Hindi words, and refusal of anything unknown', () => {
  for (const [s, v] of [['600', 600], ['1.2 lakh', 120000], ['1,20,000', 120000], ['18k', 18000], ['2 x 350', 700], ['840/2', 420], ['dhai hazaar', 2500], ['paune do sau', 175], ['sadhe teen hazaar', 3500], ['sava sau', 125], ['₹3,499', 3499], ['twenty five', 25], ['६००', 600]] as const) assert.equal(parseAmount(s)?.minor, v * 100, s);
  for (const s of ['', 'abc', '5 apples', '10/0', 'mil gaye', '5 6']) assert.equal(parseAmount(s), null, s);
  for (const [s, c, v] of [['45 euros', 'EUR', 4500], ['12,50 €', 'EUR', 1250], ['R$ 30', 'BRL', 3000], ['KSh 4,500', 'KES', 450000], ['¥1200', 'JPY', 1200], ['2.500 KWD', 'KWD', 2500]] as const) assert.deepEqual(parseAmount(s), { minor: v, currency: c }, s);
  assert.equal(parseAmount('$20', 'CAD')?.currency, 'CAD'); assert.equal(parseAmount('1.200 €', 'EUR')?.minor, 120000);
});
test('whatever is written, an amount is a whole number of the smallest unit or nothing', async () => {
  await fc.assert(fc.property(fc.string({ maxLength: 30 }), (s) => { const a = parseAmount(s); assert.ok(a === null || (Number.isSafeInteger(a.minor) && a.minor >= 0)); }));
  await fc.assert(fc.property(fc.integer({ min: 0, max: 1e9 }), fc.constantFrom('INR', 'JPY', 'KWD', 'USD'), (n, c) => { const d = decimals(c); assert.equal(parseAmount((n / 10 ** d).toFixed(d), c)?.minor, n); }));
});
test('the longest amount is the one that was said', () => {
  assert.deepEqual(amountsIn('paune do sau ka recharge').map((a) => a.minor), [17500]);
  assert.deepEqual(amountsIn('rent 28,000, milk 60.').map((a) => a.minor), [2800000, 6000]);
  assert.deepEqual(parseMeasure('140/90'), { text: '140/90' }); assert.deepEqual(parseMeasure('64.2 kg'), { text: '64.2 kg', n: 64200, unit: 'g' }); assert.equal(parseMeasure('101.4')?.unit, 'tenth');
});
const WORDS = Object.values(DIGITS).flatMap((r) => r.split('|')).flatMap((ws) => ws.split(' ')).filter((w) => w.length > 2);
test('a word for a number that cannot be read, beside one that can, makes the whole sum unknown', async () => {
  await fc.assert(fc.property(fc.constantFrom(...WORDS), fc.constantFrom('sau', 'hundred', 'thousand', 'hazaar'), fc.constantFrom('paid', 'auto', 'lunch pe', 'diye'), (w, unit, before) => {
    const s = `${before} ${w} ${unit}`, all = amountsIn(s).filter((x) => x.sure), whole = parseAmount(`${w} ${unit}`), one = parseAmount(unit)!.minor;
    // Read whole, or not at all. Never the hundred by itself.
    assert.ok(all.every((x) => whole ? x.minor === whole.minor : false), `${s}: ${all.map((x) => x.minor / 100)}`); if (whole) assert.ok(whole.minor >= one || /^(?:zero|null|nil|nought|sh[ou]ny\p{L}*|शून्य)/iu.test(w), s);
  }), { numRuns: 1500 });
});
test('sums in English words are read whole, and a length and a reading as what they are', () => {
  for (const [s, n] of [['thirteen hundred', 1300], ['six hundred', 600], ['one hundred and eighty', 180], ['two thousand three hundred and five', 2305], ['sixteen', 16], ['2 x 350', 700], ['2x350', 700], ['840/2', 420], ['six', 6]] as const) assert.equal(parseAmount(s)?.minor, n * 100, s);
  assert.equal(parseMeasure('one ten over seventy')?.n, undefined);
});
test('"bucks" is money of the person\'s own, or nobody knows whose', () => {
  for (const [own, is] of [['CAD', 'CAD'], ['USD', 'USD'], ['INR', 'INR'], ['AUD', 'AUD']]) assert.deepEqual(parseAmount('22 bucks', own), { minor: 2200, currency: is });
  assert.ok(parseAmount('22 bucks', 'EUR')?.among?.length); assert.ok(parseAmount('300 kr', 'INR')?.among); assert.deepEqual(parseAmount('300 kr', 'SEK'), { minor: 30000, currency: 'SEK' }); assert.deepEqual(parseAmount('45 dollars', 'INR'), { minor: 4500, currency: 'USD' });
});
test('a line from a model may hold no figure of its own, no link, no order, and nothing nobody said', () => {
  assert.deepEqual(lineFaults('It fits, {address}, if the review moves to {F2}.', ['F2']), []);
  assert.deepEqual(lineFaults('It fits if the Q4 plan moves to {F2}.', ['F2'], [], ['Review: Q4 plan, moved to {F2}']), []);
  assert.deepEqual(lineFaults('You said "Not more than {R1a}".', ['R1a'], ['Not more than {R1a}, all in.']), []);
  for (const l of ['It costs 600.', 'You should stay in.', 'See https://example.com', 'It moves to {F9}.', 'Enjoy!', 'It fits, madam.', 'You said "go for it all".', 'It fits — just.', 'One. Two. Three. Four. Five. Six.', 'Going costs the evening. A no gives up the trip.', 'Take {F2} of the tablet.', 'Your sugar is normal.', '', '{address}, it fits, {address}.', 'It costs ६०० today.']) assert.ok(lineFaults(l, ['F2', 'R1a']).length, l);
  for (const l of ['Your HbA1c was {F2}.', 'Your hba1c was {F2}, and B12 was {F2}.', 'The 4B flat has {F2}.', '{F2} in all. {F2} on the card. The loan is not in it.']) assert.deepEqual(lineFaults(l, ['F2'], [], ['the 4b flat']), [], l);
  const three = 'Only the doctor can tell what it is about, and whether it can wait until payday. Could you call and ask that today? Going tomorrow takes {F2} from the car money.'; assert.deepEqual(lineFaults(three, ['F2'], [], ['payday, or tomorrow']), [], 'three short sentences are read as fast as two');
  assert.ok(lineFaults(`${three} The bus pass and the dinner with the whole family and all of the others have to move then too.`, ['F2'], [], ['payday']).includes('too long'), 'but not without end');
  for (const l of ['Aapko jana chahiye.', 'It will probably rise.', 'Great work on the run.', 'You have put this off twice.']) assert.ok(oversteps(l), l);
  for (const l of ['Take the tablet with food.', 'You could stop the pills.', 'Skip a dose.', 'Take two aspirin.']) assert.equal(oversteps(l), 'speaks about a medicine', l);
});
test('a gap for thousands is one amount beside its money, and a full stop parts two numbers', () => {
  assert.deepEqual(parseAmount('7 240 kr', 'SEK'), { minor: 724000, currency: 'SEK' }); assert.deepEqual(amountsIn('hyran är betald, 7 240 kr. Nils swishar', 'SEK').map((a) => a.minor), [724000]); assert.deepEqual(amountsIn('1 250,50 € de loyer', 'EUR').map((a) => a.minor), [125050]);
  assert.equal(amountsIn('kisht bhari, 2,000. chhe aur bachi hain', 'INR')[0].minor, 200000); assert.ok(!amountsIn('bus 7 240 is late', 'INR').some((a) => a.minor === 724000));
});
