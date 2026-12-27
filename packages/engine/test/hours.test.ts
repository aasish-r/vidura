// "BP tablet every day at 2 pm" rang at 02:00 at night (issue 72). The hour in the records is the hour that was said, for a medicine, a reminder, something weekly and an appointment, on the phone alone and with a reader who writes the other half of the day.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error: a plain script, shared with the evaluation
import { records } from '../../../evals/hours/run.mjs';

type Got = { t: { state: string; line?: string }; days: string[]; rules: { at?: string }[] };
const hours = async (text: string, acts?: object[]): Promise<string[]> => [...new Set(((await records(text, acts)) as Got).days.filter((d) => d !== '2026-12-22T09:40').map((d) => d.slice(11)))].sort(), two = (n: number) => String(n).padStart(2, '0');
const SAY = [['medicine', 'BP tablet every day at X'], ['reminder', 'Remind me to call Asha tomorrow at X'], ['weekly', 'Remind me to call Asha every Sunday at X'], ['appointment', 'Dentist on Friday at X']] as const;
test('every hour with am and pm, for a medicine, a reminder, something weekly and an appointment', async () => {
  for (let h = 0; h < 24; h++) for (const [kind, words] of SAY) { const at = `${two(h)}:${h % 2 ? '30' : '00'}`, said = `${h % 12 || 12}${h % 2 ? '.30' : ''} ${h < 12 ? 'am' : 'pm'}`; assert.deepEqual(await hours(words.replace('X', said)), [at], `${kind}: ${words.replace('X', said)}`); }
});
test('a reader who writes the other half of the day, or no hour, does not overrule what was said', async () => {
  for (const [said, at] of [['2 pm', '14:00'], ['12 am', '00:00'], ['12 pm', '12:00'], ['half past two in the afternoon', '14:30'], ['quarter to seven in the morning', '06:45'], ['dopahar do baje', '14:00'], ['raat sadhe dus baje', '22:30'], ['um 2 Uhr nachmittags', '14:00'], ['మధ్యాహ్నం 2 గంటలకు', '14:00']] as const) for (const time of [at, `${two((+at.slice(0, 2) + 12) % 24)}${at.slice(2)}`, '']) {
    assert.deepEqual(await hours(`call Asha tomorrow, ${said}`, [{ what: 'call Asha', day: 'tomorrow', time }]), [at], `${said}, read as ${time || 'none'}`); const dose = await hours(`BP tablet ${said}`, [{ what: 'BP tablet', time, repeat: 'daily' }]); assert.ok(dose.length === 0 || dose.join() === at, `tablet ${said}, read as ${time || 'none'}: ${dose.join()}`);
  }
  assert.deepEqual(await hours('gym at 7 tomorrow, not in the morning', [{ do: 'event', what: 'gym', day: 'tomorrow', time: '19:00' }]), ['19:00'], 'a no turns it round, and that is for the reader');
});
test('two and three hours in one sentence, each written in its own way; where one is open it is asked', async () => {
  for (const [said, at] of [['8 am and 2 pm', '08:00,14:00'], ['8 in the morning, 2 pm and half past nine at night', '08:00,14:00,21:30'], ['9 at night, 7.50 am', '07:50,21:00'], ['noon and 12 am', '00:00,12:00'], ['six and seven in the evening', '18:00,19:00'], ['1.30 pm 9pm', '13:30,21:00']] as const) assert.equal((await hours(`BP tablet every day at ${said}`)).join(), at, said);
  const open = await records('BP tablet every day at 6 in the evening and at 7') as Got; assert.equal(open.t.state, 'asking'); assert.deepEqual(open.rules, []);
});
