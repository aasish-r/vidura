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
  for (const s of ['otp एकवीस पंचवीस सत्तर', 'otp বাইশ পঁচিশ সত্তর', 'otp એકવીસ પચ્ચીસ', 'pin ਬਾਈ ਬੱਤੀ', 'pin ಇಪ್ಪತ್ತೊಂದು ಮೂವತ್ತೆರಡು', 'pin ഇരുപത്തിരണ്ട് മുപ്പത്തിരണ്ട്', 'otp ekvis panchvis', 'pin ippattondu muvatteradu', 'pin ବାଇଶ ତେଇଶ', 'pin پچیس بتیس']) assert.ok(sealed(s).some((x) => !x.doubt), s);
});
test('what only sounds like one of them is left alone, and half a sum is never the sum', () => {
  for (const s of ['she stays unseen on tuesday', 'the sitter ate pastis and costi', 'डिनर साठी थांबलो', 'my aadhaar card is lost', 'the code is with sitter tetris', 'a star on the coda']) { assert.deepEqual(sealed(s).filter((x) => !x.doubt), [], s); assert.deepEqual(amountsIn(s), [], s); }
  for (const s of ['stays hajar', 'दोन हजार एकवीस पंचवीस', 'पंचवीस एकवीस']) assert.equal(worth(s), null, s);
  // A language of India joins hundreds into one word. "One thousand, two hundred" must never be a certain thousand because the second word is not known here.
  for (const s of ['এক হাজার দুঈশো দিলাম', 'ek hajar tenshe dile', 'एक हजार चरशेे दिले', 'रिक्षा दोन हजार पंचाहत्तर', 'రెండు వేల ఐదోందలు ఇచ్చాను', 'don hajar tenashhe dile']) assert.deepEqual(amountsIn(s).filter((x) => x.sure), [], s);
  assert.deepEqual(amountsIn('পঁচিশ হাজার.').map((x) => [x.minor, x.sure]), [[2_500_000, true]]); assert.equal(amountsIn('tera sau rupaye').some((x) => x.minor === 130_000), false);
});
test('two to nine hundred in one word are read, natively and as they are typed, and also where the thousand before them could be Hindi', () => {
  const all: Record<string, string> = { mr: 'दोनशे तीनशे चारशे पाचशे सहाशे सातशे आठशे नऊशे', gu: 'બસો ત્રણસો ચારસો પાંચસો છસો સાતસો આઠસો નવસો', bn: 'দুশো তিনশো চারশো পাঁচশো ছয়শো সাতশো আটশো নয়শো', kn: 'ಇನ್ನೂರು ಮುನ್ನೂರು ನಾನೂರು ಐನೂರು ಆರುನೂರು ಏಳುನೂರು ಎಂಟುನೂರು ಒಂಬೈನೂರು', te: 'రెండొందలు మూడొందలు నాలుగొందలు ఐదొందలు ఆరొందలు ఏడొందలు ఎనిమిదొందలు తొమ్మిదొందలు', latin: 'donshe teenshe charshe pachshe sahashe satshe aathshe naushe', so: 'doso teenso charso paanso chheso saatso aathso nauso' };
  for (const row of Object.values(all)) row.split(' ').forEach((w, i) => { assert.equal(parseAmount(w)?.minor, (i + 2) * 10_000, w); });
  for (const [s, n] of [['रिक्षाला एक हजार दोनशे दिले', 1200], ['ek hajar donshe dile', 1200], ['ek hajar pachshe dile', 1500], ['ek hazar paanso rupaye diye', 1500], ['do hazar teenso diye', 2300], ['ek hajar panchso aapya', 1500], ['এক হাজার দুশো দিলাম', 1200], ['બે હજાર ત્રણસો આપ્યા', 2300], ['రెండు వేల ఐదొందలు ఇచ్చాను', 2500], ['ek hajar donshe pannas dile', 1250], ['do hazaar kiraya diya', 2000], ['do hazaar teensau kiraya diya', 2300]] as const) assert.deepEqual(amountsIn(s).map((x) => [x.minor, x.sure]), [[n * 100, true]], s);
  for (const s of ['so gaya tha', 'teen so gaye', 'dosa khaya']) assert.ok(!amountsIn(s).some((x) => x.sure || x.minor > 1000), s);
});
