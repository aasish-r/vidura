// 10 to 99 in the languages of India, in their own letters and in Latin ones (src/numbers.ts, made by tools/tens.mjs; decision 135).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountsIn } from '../src/amounts.ts';
import { sealed } from '../src/mask.ts';
import { worth } from '../src/numbers.ts';

test('a code said in tens stops the sentence', () => {
  for (const s of ['otp एकवीस पंचवीस सत्तर', 'otp বাইশ পঁচিশ সত্তর', 'otp એકવીસ પચ્ચીસ', 'pin ਬਾਈ ਬੱਤੀ', 'pin ಇಪ್ಪತ್ತೊಂದು ಮೂವತ್ತೆರಡು', 'pin ഇരുപത്തിരണ്ട് മുപ്പത്തിരണ്ട്', 'otp ekvis panchvis', 'pin ippattondu muvatteradu', 'pin ବାଇଶ ତେଇଶ', 'pin پچیس بتیس']) assert.ok(sealed(s).some((x) => !x.doubt), s);
});
test('what only sounds like one of them is left alone, and half a sum is never the sum', () => {
  for (const s of ['she stays unseen on tuesday', 'the sitter ate pastis and costi', 'डिनर साठी थांबलो', 'my aadhaar card is lost', 'the code is with sitter tetris', 'a star on the coda']) { assert.deepEqual(sealed(s).filter((x) => !x.doubt), [], s); assert.deepEqual(amountsIn(s), [], s); }
  for (const s of ['stays hajar', 'दोन हजार एकवीस पंचवीस', 'पंचवीस एकवीस']) assert.equal(worth(s), null, s);
  // A language of India joins hundreds into one word. "One thousand, two hundred" must never be a certain thousand because the second word is not known here.
  for (const s of ['এক হাজার দুঈশো দিলাম', 'ek hajar tenshe dile', 'एक हजार चरशेे दिले', 'रिक्षा दोन हजार पंचाहत्तर', 'రెండు వేల ఐదోందలు ఇచ్చాను', 'don hajar tenashhe dile']) assert.deepEqual(amountsIn(s).filter((x) => x.sure), [], s);
  assert.deepEqual(amountsIn('পঁচিশ হাজার.').map((x) => [x.minor, x.sure]), [[2_500_000, true]]); assert.equal(amountsIn('tera sau rupaye').some((x) => x.minor === 130_000), false);
});
