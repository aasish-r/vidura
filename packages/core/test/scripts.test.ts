// One word in two scripts. What was said in Telugu letters has to be found when it is typed in Latin ones, and the other way round.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fold, match } from '../src/search.ts';
import { SQL } from './search-data.ts';

const SAME: Record<string, string[]> = {
  Amma: ['అమ్మ', 'அம்மா', 'ಅಮ್ಮ', 'അമ്മ', 'अम्मा'], Kiran: ['కిరణ్', 'கிரண்', 'ಕಿರಣ್', 'കിരൺ', 'किरण', 'কিরণ', 'કિરણ', 'ਕਿਰਨ'], Asha: ['ఆశ', 'ஆஷா', 'ಆಶಾ', 'ആശ', 'आशा', 'আশা', 'આશા'],
  Divya: ['దివ్య', 'ದಿವ್ಯ', 'ദിവ്യ', 'दिव्या', 'દિવ્યા'], Meera: ['మీరా', 'மீரா', 'ಮೀರಾ', 'മീര', 'मीरा', 'মীরা', 'મીરા', 'ਮੀਰਾ'], Arjun: ['అర్జున్', 'அர்ஜுன்', 'ಅರ್ಜುನ್', 'അർജുൻ', 'अर्जुन'], paalu: ['పాలు'], dentist: ['డెంటిస్ట్', 'ಡೆಂಟಿಸ್ಟ್', 'डेंटिस्ट', 'ডেন্টিস্ট', 'ડેન્ટિસ્ટ'],
};
test('a name is one name in every script of India', () => { for (const [latin, all] of Object.entries(SAME)) for (const w of all) assert.equal(fold(w), fold(latin), `${latin} ${w}`); });
test('Hindi and English fold as they did', () => { assert.deepEqual(['kharcha', 'खर्चा', 'Dentist', 'दवाई'].map(fold), ['karca', 'karca', 'dentist', 'dave']); });
test('said in one script, found in the other, both ways', () => {
  const db = new DatabaseSync(':memory:'); db.exec(SQL.make); const put = db.prepare('INSERT INTO words VALUES (?,?,?,?,?)');
  for (const [i, t] of ['రేపు కిరణ్ కి కాల్ చేయాలి', 'Call Kiran about the cake', 'நாளைக்கு டாக்டர்', 'Lunch with Asha'].entries()) put.run(t, fold(t), String(i), '2026-12-17', 'said');
  const find = (q: string) => db.prepare('SELECT id FROM words WHERE words MATCH ? ORDER BY id').all(match(q).fts!).map((r) => (r as { id: string }).id);
  assert.deepEqual(find('Kiran'), ['0', '1']); assert.deepEqual(find('కిరణ్'), ['0', '1']); assert.deepEqual(find('ಕಿರಣ್'), ['0', '1']); assert.deepEqual(find('ఆశ'), ['3']);
});
