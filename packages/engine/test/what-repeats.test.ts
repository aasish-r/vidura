// What comes again is filed on the days that were said, and said back in full; a day that is not understood is asked, and never becomes today (issues 72 and 75, proposal 022).
// Each sentence is held against the records of the weeks that follow, and not against the reading or the line. With a reader who gives the best answer that its one word for "how often" allows, and on the phone alone.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { oneDay } from '../../assistant/src/days-said.ts';
import { createEngine } from '../src/host.ts';

function life(acts?: Partial<Act>[], now = '2026-12-22T09:40') {
  let first = true; const e = createEngine({ rules: true, clock: () => Date.parse(`${now}:00+05:30`), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => acts && job === 'understand' ? { ok: true, out: { acts: (first ? [{ do: 'note' as const, what: 'a first line' }] : acts).map((m) => m as Partial<Act>).map((m) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m })), unsure: 'none' } } : { ok: false, why: 'late' } } as never);
  const on = (n = 4) => { const all = [...e.store.things('rhythm')].map((t) => t.id); return [...new Set(e.store.between('2026-12-22', '2028-01-31').filter((h) => h.state !== 'skipped' && (h.act === 'do' || all.includes(h.thing ?? ''))).map((h) => h.when.start ?? h.when.day))].sort().slice(0, n); };
  return { e, on, say: async (words: string) => { await e.run({ do: 'connect', source: 'model', on: !!acts }); await e.say('Note: a first line'); first = false; const t = await e.say(words); return e.once('turn', { id: t.id }); } };
}
const E = (what: string, m: Partial<Act> = {}): Partial<Act> => ({ do: 'event', what, repeat: 'weekly', ...m }), M = (what: string, amount: string, m: Partial<Act> = {}): Partial<Act> => ({ do: 'spend', what, amount, day: 'today', repeat: 'monthly', ...m });
/** sentence | the best a reader can write | the first days in the records | what the line has to say */
const SAID: [string, Partial<Act>, string[], RegExp][] = [
  ['Physio every Monday and Thursday at 5 pm', E('Physio', { day: 'mon', time: '17:00' }), ['2026-12-24T17:00', '2026-12-28T17:00', '2026-12-31T17:00', '2027-01-04T17:00'], /every Monday and Thursday, at 17:00/],
  ['Yoga every day at 7 am except Sunday', E('Yoga', { time: '07:00', repeat: 'daily' }), ['2026-12-23T07:00', '2026-12-24T07:00', '2026-12-25T07:00', '2026-12-26T07:00', '2026-12-28T07:00'], /every day but Sunday/],
  // No exception and no day: only what the reader's one word leaves over says these back.
  ['Yoga every Monday at 7 am unless it rains', E('Yoga', { day: 'mon', time: '07:00' }), ['2026-12-28T07:00', '2027-01-04T07:00'], /I did not understand “unless it rains”/],
  ['Yoga every Monday at 7 am if I am in town', E('Yoga', { day: 'mon', time: '07:00' }), ['2026-12-28T07:00', '2027-01-04T07:00'], /I did not understand “if I am in town”/],
  ['Therapy every other Wednesday', E('Therapy', { day: 'wed' }), ['2026-12-23', '2027-01-06', '2027-01-20'], /every 2 weeks, Wednesday/],
  ['Team call every Friday at 11 am, but not this Friday', E('Team call', { day: 'fri', time: '11:00' }), ['2027-01-01T11:00', '2027-01-08T11:00'], /except Fri 25/i],
  ['Put out the bins every Tuesday and Friday', E('Put out the bins', { do: 'task', day: 'tue' }), ['2026-12-22', '2026-12-25', '2026-12-29'], /every Tuesday and Friday/],
  ['Kathak every Saturday at 6 pm', E('Kathak', { day: 'sat', time: '18:00' }), ['2026-12-26T18:00', '2027-01-02T18:00'], /Sat 26 at 18:00, weekly/],
  ['Call Amma every two weeks on Sunday at 10 am', E('call Amma', { do: 'task', day: 'sun', time: '10:00' }), ['2026-12-27T10:00', '2027-01-10T10:00', '2027-01-24T10:00'], /every 2 weeks, Sunday/],
  ['Water the ferns every 3 days', E('Water the ferns', { do: 'task', repeat: 'daily' }), ['2026-12-22', '2026-12-25', '2026-12-28'], /every 3 days/],
  ['Tuition every Tuesday and Thursday at 5 pm until 31 December', E('Tuition', { day: 'tue', time: '17:00', until: '2026-12-31' }), ['2026-12-22T17:00', '2026-12-24T17:00', '2026-12-29T17:00', '2026-12-31T17:00'], /every Tuesday and Thursday, until Thu 31/],
  ['Asha has yoga somvar aur guruvar ko har hafte 7 baje subah', E('yoga', { day: 'mon', time: '07:00' }), ['2026-12-24T07:00', '2026-12-28T07:00', '2026-12-31T07:00'], /./],
  ['Clases de inglés los lunes y jueves a las 18:00', E('Clases de inglés', { day: 'mon', time: '18:00' }), ['2026-12-24T18:00', '2026-12-28T18:00'], /every Monday and Thursday/],
  ['Water tax 1,200 every three months', M('Water tax', '1,200'), ['2026-12-22', '2027-03-22', '2027-06-22', '2027-09-22'], /₹1,200, Water tax, every 3 months/],
  ['Rent 22,000 every month on the 1st', M('Rent', '22,000', { day: '2027-01-01' }), ['2027-01-01', '2027-02-01', '2027-03-01'], /₹22,000, Rent, every month, from/],
  ['House insurance 9,000 every year on 4 January', M('House insurance', '9,000', { day: '2027-01-04' }), ['2027-01-04', '2028-01-04'], /₹9,000, House insurance, every year, from Mon 4 Jan/],
  ['Paper bill 300 every two weeks', M('Paper bill', '300', { repeat: 'weekly' }), ['2026-12-22', '2027-01-05', '2027-01-19'], /₹300, Paper bill, every 2 weeks/],
  ['Milk 60 every day except Sunday', M('Milk', '60', { repeat: 'daily' }), ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-28'], /₹60, Milk, every day but Sunday/],
  ['Maid 500 every Monday and Friday', M('Maid', '500', { day: 'mon', repeat: 'weekly' }), ['2026-12-25', '2026-12-28', '2027-01-01'], /₹500, Maid, every Monday and Friday/],
  ['Salary 90,000 comes on the 31st of every month', { do: 'receive', what: 'Salary', amount: '90,000', day: '2026-12-31', repeat: 'monthly' }, ['2026-12-31', '2027-01-31', '2027-02-28'], /₹90,000 in, Salary, every month/],
  ['Gym fee 1,500 every quarter', M('Gym fee', '1,500'), ['2026-12-22', '2027-03-22'], /₹1,500, Gym fee, every 3 months/],
  // Money that comes again: what a reader left out (said-back) looks only at tasks and appointments, so here nothing else says it.
  ['Gym fee 1,500 every quarter unless I am away', M('Gym fee', '1,500'), ['2026-12-22', '2027-03-22'], /I did not understand “unless I am away”/],
];
test('with a reader: the days in the records are the days that were said, and the line says all of them', async () => {
  const wrong: string[] = [];
  for (const [words, act, days, line] of SAID) { const { on, say } = life([act]), t = await say(words), got = on(days.length), told = `${t.line ?? ''} ${t.question?.text ?? ''}`; if (got.join() !== days.join()) wrong.push(`${words}: ${got.join()} | ${told}`); if (!line.test(told)) wrong.push(`${words}: not said back: ${told}`); }
  assert.deepEqual(wrong, []);
});
test('a rhythm nobody understood is asked, and is never one time and never the one a reader made of it', async () => {
  for (const [words, act] of [['Call Asha twice a week', E('call Asha', { do: 'task' })], ['Book club on the first Monday of every month at 7 pm', E('Book club', { day: 'mon', time: '19:00', repeat: 'monthly' })], ['Maid 500 three times a week', M('Maid', '500', { repeat: 'weekly' })], ['Call Asha on the last Friday of every month', E('call Asha', { do: 'task', day: 'fri', repeat: '' })], ['Call Asha in the middle of every month', E('call Asha', { do: 'task', repeat: 'monthly' })]] as [string, Partial<Act>][]) {
    const { e, on, say } = life([act]), t = await say(words); assert.equal(t.state, 'asking', `${words}: ${t.line}`); const nth = /first Monday|last Friday/.test(words), days = /times? a week|twice a week/.test(words);   // how often is said there, and only the days are missing (#160)
    assert.match(t.question!.text, days ? /^Which day, for / : nth ? /I did not understand “.*”\. Which day, for / : /I did not understand “.*”\. How often/, words); assert.deepEqual([on(), e.store.things('rhythm').length], [[], 0], words); if (nth) assert.ok(t.question!.options.length === 4 && t.question!.options.slice(0, 3).every((o) => /^(?:Mon|Fri) \d/.test(o.label)), words);   // a day that no rule can say: its next dates, and never every week (#155)
    else if (!days) assert.ok(t.question!.options.length === 4 && t.question!.options.every((o) => /every/i.test(o.label)), words);
  }
});
/** sentence, on the phone alone | the days in the records; none: it asked */
const ALONE: [string, string[], string?][] = [
  ['Remind me to call Asha every Sunday at 7 pm', ['2026-12-27T19:00', '2027-01-03T19:00']], ['Remind me to pay the rent on the 31st of every month at 9', ['2026-12-31T09:00', '2027-01-31T09:00', '2027-02-28T09:00']], ['Remind me to pay the rent every weekday at 9', ['2026-12-23T09:00', '2026-12-24T09:00', '2026-12-25T09:00', '2026-12-28T09:00']],
  ['Remind me to pay the rent on 25/01 at 10', ['2027-01-25T10:00']], ['Remind me to pay the rent on 05/01 at 10', []], ['Remind me to call Asha the day after tomorrow at 6 pm', ['2026-12-24T18:00']], ['Remind me to call Asha in 3 days at 10 am', ['2026-12-25T10:00']], ['Remind me to call Asha in 2 weeks at 10 am', ['2027-01-05T10:00']], ['Remind me to call Asha every other Friday at 5 pm', ['2026-12-25T17:00', '2027-01-08T17:00']],
  ['Yoga every Monday except 28 December at 7 am', ['2027-01-04T07:00', '2027-01-11T07:00'], 'xcept Mon 28'], ['Remind me in 20 minutes to switch off the geyser', ['2026-12-22T10:00']], ['Remind me in an hour to switch off the geyser', ['2026-12-22T10:40']], ['Remind me every day at 9 pm to lock the gate', ['2026-12-22T21:00', '2026-12-23T21:00', '2026-12-24T21:00']], ['Remind me at 9 pm to lock the gate', ['2026-12-22T21:00']], ['Remind me to water the plants every 2 weeks at 9 am', ['2026-12-23T09:00', '2027-01-06T09:00']],
  ['Gym on Mon, Wed and Fri at 7 am', []], ['Dentist on Thu and Fri at 4 pm', []], ['Remind me to call Asha twice a week at 9 am', []], ['Remind me to call Asha every first Monday of the month at 9 am', []], ['Swimming on Monday and Wednesday', []], ['Remind me to call Asha on Easter Monday and Tuesday at 9 am', []],
];
test('on the phone alone: no day that was not understood becomes today, and nothing that comes again becomes one time', async () => {
  const wrong: string[] = []; for (const [words, days, says] of ALONE) { const { on, say } = life(), t = await say(words), got = on(days.length || 4), told = `${t.line ?? ''} ${t.question?.text ?? ''}`; if (got.join() !== days.join() || (says && !told.includes(says)) || (!days.length && t.state !== 'asking' && t.state !== 'kept')) wrong.push(`${words}: ${got.join()} | ${t.state} ${told}`); }
  assert.deepEqual(wrong, []);
});
test('several days by their names may be dates or every week: both are offered in full, and each files what it says', async () => {
  for (const [key, days] of [['once', ['2026-12-24T16:00', '2026-12-25T16:00']], ['week', ['2026-12-24T16:00', '2026-12-25T16:00', '2026-12-31T16:00', '2027-01-01T16:00']]] as const) { const { e, on, say } = life(), t = await say('Dentist on Thu and Fri at 4 pm'); assert.deepEqual(t.question?.options.map((o) => o.label), ['Only Thu 24, Fri 25', 'Every Thursday and Friday']); await e.run({ do: 'choose', turn: t.id, key }); assert.deepEqual(on(4), days); }
});
test('to wake up at six, said at ten at night, is the morning', async () => { const { on, say } = life(undefined, '2026-12-22T22:00'); await say('Remind me to wake up at 6'); assert.deepEqual(on(), ['2026-12-23T06:00']); });
test('"Make it a task": the day and the hour that were said, and no other', async () => {
  for (const [words, days] of [['Train to Mysuru on Saturday 7.30 am', ['2026-12-26T07:30']], ['Call Asha on Friday evening', ['2026-12-25']]] as const) { const { e, on, say } = life(), t = await say(words); await e.run({ do: 'choose', turn: t.id, key: 'task' }); const next = await e.once('turn', { id: t.id }); assert.deepEqual(on(), days, `${words}: ${next.line} ${next.question?.text}`); }
});
test('a day that was said and that the reader left out is put in from the sentence: "every Monday" is no Tuesday', async () => {
  const wrong: string[] = [];
  for (const [words, act, days] of [...SAID, ['Yoga every Monday at 7 am', E('Yoga', { time: '07:00' }), ['2026-12-28T07:00', '2027-01-04T07:00']], ['Yoga jeden Montag um 7 Uhr morgens', E('Yoga', { time: '07:00' }), ['2026-12-28T07:00', '2027-01-04T07:00']], ['Yoga cada lunes a las 7 de la mañana', E('Yoga', { time: '07:00' }), ['2026-12-28T07:00', '2027-01-04T07:00']], ['har somvar yoga subah 7 baje', E('yoga', { time: '07:00' }), ['2026-12-28T07:00', '2027-01-04T07:00']]] as [string, Partial<Act>, string[]][]) {
    if (words.startsWith('Call Amma every two')) continue; const { on, say } = life([{ ...act, day: '' }]), t = await say(words), got = on(days.length); if (got.join() !== days.join()) wrong.push(`${words}: ${got.join()} | ${t.line ?? t.question?.text}`);
  }
  // One time, and not every week.
  for (const [words, what, time, day] of [['Dentist on Friday at 2 pm', 'Dentist', '14:00', '2026-12-25T14:00'], ['Dentist tomorrow at 2 pm', 'Dentist', '14:00', '2026-12-23T14:00'], ['Dentist on 4 January at 2 pm', 'Dentist', '14:00', '2027-01-04T14:00'], ['Dentista el viernes a las 14:00', 'Dentista', '14:00', '2026-12-25T14:00'], ['Zahnarzt am Freitag um 14 Uhr', 'Zahnarzt', '14:00', '2026-12-25T14:00'], ['dentist demain à 14h', 'dentist', '14:00', '2026-12-23T14:00'], ['शुक्रवार को डेंटिस्ट दोपहर 2 बजे', 'डेंटिस्ट', '14:00', '2026-12-25T14:00']] as const) { const { on, say } = life([{ do: 'event', what, time }]), t = await say(words); if (on().join() !== day) wrong.push(`${words}: ${on().join()} | ${t.line ?? t.question?.text}`); }
  assert.deepEqual(wrong, []);
});
test('where the day that was said and the day a reader gives differ, it is asked, with both in full, and each button files its own', async () => {
  for (const [words, act, labels, files] of [['Yoga every Monday at 7 am', E('Yoga', { day: 'tue', time: '07:00' }), ['07:00, every Monday', '07:00, every Tuesday'], ['2026-12-28T07:00', '2027-01-04T07:00']], ['Rent 22,000 every month on the 1st', M('Rent', '22,000', { day: '2027-01-05' }), ['Every month, from Fri 1 Jan', 'Every month, from Tue 5 Jan'], ['2027-01-01', '2027-02-01']], ['Dentist on Friday at 2 pm', { do: 'event', what: 'Dentist', day: 'sat', time: '14:00' }, ['Fri 25 at 14:00', 'Sat 26 at 14:00'], ['2026-12-25T14:00']]] as [string, Partial<Act>, string[], string[]][]) {
    const { e, on, say } = life([act]), t = await say(words); assert.equal(t.state, 'asking', `${words}: ${t.line}`); assert.deepEqual([on(), t.question!.options.map((o) => o.label)], [[], labels], words); await e.run({ do: 'choose', turn: t.id, key: 'said' }); assert.deepEqual(on(files.length), files, words);
  }
});
test('an hour in front of "March 14" is no day, whether the reader has the date or leaves it out (#103)', async () => {
  const wrong: string[] = [];
  for (const [words, time, day] of [['Remind me to call Asha at 5 pm on March 14', '17:00', '2027-03-14'], ['Remind me to call Asha at 9 am on March 14', '09:00', '2027-03-14'], ['Remind me at 17:30 on March 14 to call Asha', '17:30', '2027-03-14'], ['Remind me at 5 pm on December 25th to call Asha', '17:00', '2026-12-25'], ['Remind me to call Asha at 5 on March the 14th', '17:00', '2027-03-14'], ['Remind me to call Asha on March 14 at 5 pm', '17:00', '2027-03-14'],
    // The other order stays as it was: the figure in front of the month is the day.
    ['Remind me to call Asha on the 5th of March at 5 pm', '17:00', '2027-03-05'], ['Remind me to call Asha at 5 pm on the 14th of March', '17:00', '2027-03-14'], ['Remind me to call Asha at 5 pm on 14 March', '17:00', '2027-03-14'], ['Remind me to call Asha on 5 March 17:00', '17:00', '2027-03-05'], ['Appeler Asha le 1er mars 17h', '17:00', '2027-03-01'], ['Chiamare Asha 1 di marzo 17', '17:00', '2027-03-01'], ['Appeler Asha le 1er mars 17:00', '17:00', '2027-03-01'], ['Llamar a Asha el 1 del marzo 17:00', '17:00', '2027-03-01'], ['Asha anrufen 1ten März 18:30 Uhr', '18:30', '2027-03-01'], ['Call Asha 1ST March 17:00', '17:00', '2027-03-01'], ['Remind me to call Asha 17:15, March 14', '17:15', '2027-03-14'], ['Remind me at 17:30 March 14 to call Asha', '17:30', '2027-03-14']] as const) for (const read of [day, '']) {
    const { on, say } = life([{ do: 'task', what: 'Call Asha', day: read, time }]), t = await say(words); if (on().join() !== `${day}T${time}`) wrong.push(`${words} (${read}): ${on().join()} | ${t.line ?? t.question?.text}`);
  }
  assert.deepEqual(wrong, []);
});
test('a day that is a part of a name, or that is turned by a word beside it, is left to the reader', async () => {
  for (const [words, act] of [['Make the list for Black Friday', { what: 'Make the list for Black Friday' }], ['Finish the form before Friday', { what: 'Finish the form before Friday' }], ['Call Asha, not on Friday', { what: 'Call Asha' }], ['Tell Asha about Monday or Friday', { what: 'Tell Asha about Monday or Friday' }], ['Dentist next Friday at 2 pm', { do: 'event', what: 'Dentist', day: 'next-fri', time: '14:00' }]] as [string, Partial<Act>][]) { const { on, say } = life([act]), t = await say(words); assert.notEqual(t.state, 'asking', `${words}: ${t.question?.text}`); assert.ok(!on().some((d) => d.startsWith('2026-12-25')), words); }
});
test('"take out 2 chairs" and "set 4 plates" name no month, and "5 de out" does (#106)', async () => {
  const wrong: string[] = [];
  for (const [words, time] of [['Remind me to take out 2 chairs at 5 pm', '17:00'], ['Remind me to set 4 plates at 7 pm', '19:00'], ['Remind me to print out 12 copies at 6 pm', '18:00'], ['Remind me to set 2 alarms tonight at 9', '21:00']]) for (const read of ['today', '']) {
    const { on, say } = life([{ do: 'task', what: words.replace(/^Remind me to | (?:tonight )?at .*$/g, ''), day: read, time }]), t = await say(words); if (t.question || !on().join().endsWith(`T${time}`) || on().join().startsWith('2027')) wrong.push(`${words} (${read}): ${on().join()} | ${t.question?.text ?? t.line}`);
  }
  for (const [words, day] of [['5 de out', '10-05'], ['5 out', '10-05'], ['12 de set', '09-12'], ['12º set', '09-12'], ['il 4 set', '09-04'], ['on 5 Oct', '10-05']]) if (oneDay(words, '2026-12-23')?.day !== `2027-${day}`) wrong.push(`${words}: ${oneDay(words, '2026-12-23')?.day}`);
  assert.deepEqual(wrong, []);
});
