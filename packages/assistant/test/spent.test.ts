// Money that went, in the everyday words of mixed speech, and the one question where it is not sure. The two sets are in evals/spent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { maybeSpent, spentOn } from '../src/spent.ts';

const said = (s: string) => { const a = spentOn(s); return a && [a.amount, a.what, a.day]; };

test('money that went is read in everyday words', () => {
  assert.deepEqual(said('aaj 340 udaa diye canteen mein'), ['340', 'canteen', 'today']);
  for (const s of ['220 ud gaye auto mein', '150 lag gaye auto me', 'aaj 500 kharch ho gaye', 'kal petrol me 600 gaye', 'auto ki 120 ichanu', 'canteen lo 80 kharchu ayyindi', 'tea ku 40 selavu pannen', 'డిన్నర్ కి 600 ఇచ్చాను', 'ఆటో కి 120 ఇచ్చాను']) assert.ok(said(s), s);
  assert.equal(said('kal petrol me 600 gaye')![2], 'yesterday');
});
test('money that may be owed, came in, or was spent by somebody else is not filed as spent', () => {
  for (const s of ['Arjun ko 800 diye', 'కిరణ్ కి 500 ఇచ్చాను', 'கிரண் க்கு 2000 கடன் குடுத்தேன்', 'papa ne 1000 diye mujhe', 'Arjun ne apne phone pe 2500 kharch kiye', 'appa enakku 300 kuduthar', 'kal 500 dene hain', '500 wapas mil gaye', 'Paid 200 less', 'Paid 1200 for four of us', '300 kharch kiye?']) assert.equal(said(s), null, s);
});
test('one number that could be a sum is asked about, and an hour, a date, a dose, a count and a reading are not', () => {
  assert.deepEqual(maybeSpent('trip pe 340 yaar'), { said: '340', minor: 34000, what: 'trip', yesterday: false });
  for (const s of ['kal 6 baje milna hai', 'meeting 14 tareekh ko', 'BP tablet 5 mg li', 'bukhar 102 tak gaya', 'aaj 40 pushups', 'bus varadhuku 40 nimisham aachu', 'Meera 26 ki ho gayi aaj', 'room 340 mein hoon', 'exam me 88 aaye', 'Petrol is 105 a litre now', 'kaash 5000 ke joote le pata', '340 aur 220', 'otp 4821 aaya', 'salary 40000 aayi']) assert.equal(maybeSpent(s), undefined, s);
});
