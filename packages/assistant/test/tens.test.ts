// 10 to 99 in the languages of India, in their own letters and in Latin ones (src/numbers.ts, made by tools/tens.mjs; decision 135).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountsIn, parseAmount } from '../src/amounts.ts';
import { sealed } from '../src/mask.ts';
import { worth } from '../src/numbers.ts';

test('a sum with one of them is worked out, whichever letters it comes in', () => {
  for (const [said, n] of [
    ['एकवीस हजार', 21_000], ['पंचवीस हजार', 25_000], ['ekvis hajar', 21_000], ['panchvis hajar', 25_000], ['panchavees hajar', 25_000], ['ikkis hazaar', 21_000], ['paintalis sau', 4_500],
    ['পঁচিশ হাজার', 25_000], ['বাইশ হাজার', 22_000], ['પચ્ચીસ હજાર', 25_000], ['એકવીસ હજાર', 21_000], ['ਬਾਈ ਹਜ਼ਾਰ', 22_000], ['پچیس ہزار', 25_000], ['ବାଇଶ ହଜାର', 22_000],
    ['ಇಪ್ಪತ್ತೈದು ಸಾವಿರ', 25_000], ['ippattaidu savira', 25_000], ['ഇരുപത്തിരണ്ട്', 22], ['ఇరవై ఐదు వేలు', 25_000], ['இருபத்து ஐந்து ஆயிரம்', 25_000],
  ] as const) assert.equal(parseAmount(said)?.minor, n * 100, said);
});
test('a code said in tens stops the sentence', () => {
  for (const s of ['otp एकवीस पंचवीस सत्तर', 'otp বাইশ পঁচিশ সত্তর', 'otp એકવીસ પચ્ચીસ', 'pin ਬਾਈ ਬੱਤੀ', 'pin ಇಪ್ಪತ್ತೊಂದು ಮೂವತ್ತೆರಡು', 'pin ഇരുപത്തിരണ്ട് മുപ്പത്തിരണ്ട്', 'otp ekvis panchvis', 'pin ippattondu muvatteradu', 'pin ବାଇଶ ତେଇଶ', 'pin پچیس بتیس']) assert.ok(sealed(s).length, s);
});
test('what only sounds like one of them is left alone, and half a sum is never the sum', () => {
  for (const s of ['she stays unseen on tuesday', 'the sitter ate pastis and costi', 'डिनर साठी थांबलो', 'my aadhaar card is lost', 'the code is with sitter tetris', 'a star on the coda']) { assert.deepEqual(sealed(s), [], s); assert.deepEqual(amountsIn(s), [], s); }
  for (const s of ['stays hajar', 'दोन हजार एकवीस पंचवीस', 'पंचवीस एकवीस']) assert.equal(worth(s), null, s);
  // A language of India joins hundreds into one word. "One thousand, two hundred" must never be a certain thousand because the second word is not known here.
  for (const s of ['এক হাজার দুশো দিলাম', 'ಎರಡು ಸಾವಿರದ ಮುನ್ನೂರ ಕೊಟ್ಟೆ', 'दोन हजार तीनशे दिले', 'બે હજાર ત્રણસો આપ્યા', 'रिक्षा दोन हजार पंचाहत्तर', 'రెండు వేల ఐదొందలు ఇచ్చాను', 'don hajar teenshe dile']) assert.deepEqual(amountsIn(s).filter((x) => x.sure), [], s);
  assert.deepEqual(amountsIn('পঁচিশ হাজার.').map((x) => [x.minor, x.sure]), [[2_500_000, true]]); assert.equal(amountsIn('tera sau rupaye').some((x) => x.minor === 130_000), false);
});
