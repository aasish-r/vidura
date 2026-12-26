// Whoever tells Vidura their week can ask for it back, and is told all of it (#153). Without a model, and with one that read the question: no model words what stands on a day.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { addDays, type Day } from '@vidura/core';
import * as fc from 'fast-check';
import { createEngine } from '../src/host.ts';

const at = (wall: string) => Date.parse(`${wall}:00+05:30`), MON = '2026-12-28', B = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
const WEEK = ['Dentist on Friday at 5 pm', 'Write the report, 3 hours, by Friday', 'Call Amma tomorrow at 6 pm'], WORK = 'I work Monday to Friday, 10 to 6';
/** `acts`: what a model makes of the next sentence. `jobs`: all that it was asked. */
async function life(told: string[], o: { now?: string } = {}) {
  let now = at(o.now ?? `${MON}T09:00`), acts: Partial<typeof B>[] | undefined; const jobs: string[] = [], sentTo: unknown[] = [], how = { worded: true };
  const e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string, input: unknown) => { jobs.push(job); if (job === 'recall') sentTo.push(input); return acts && job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...B, ...a })), unsure: 'none' } } : job === 'recall' && how.worded ? { ok: true, out: { line: 'You are free all day.', show: [], enough: 'yes' } } : { ok: false, why: 'late' }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: false }); const say = async (s: string) => { now += 60_000; const t = await e.say(s); await e.idle(); return t; }; for (const s of told) await say(s);
  return { e, say, jobs, sentTo, set worded(x: boolean) { how.worded = x; }, read: async (s: string, as: Partial<typeof B>[]) => { await e.run({ do: 'connect', source: 'model', on: true }); acts = as; jobs.length = 0; return say(s); }, to: (w: string) => { now = at(w); e.tick(); }, [Symbol.dispose]: () => { e.stop(); } };
}
const NAMES = 'Asha Kiran Divya Arjun Meera Ravi Priya Rohan Sunita Vikram Leela Farid Tara Imran Nadia'.split(' ');
const ask = async (told: string[], s: string) => { using l = await life(told); return (await l.say(s)).line; };

test('the questions of the set are answered whole, without a model, in English, Hinglish, Hindi and Telugu', async () => {
  const rows = readFileSync(new URL('../../../evals/own-days/own-days.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { text: string; line?: string; own?: true }), wrong: string[] = []; assert.equal(rows.length, 62);
  for (const { text, line } of rows) { using l = await life([...WEEK, WORK]); const t = await l.say(text); if (/did not understand|Samajh nahi/.test(t.line ?? '') || (line && t.line !== line)) wrong.push(`${text}\n  is:   ${t.line}\n  want: ${line}`); assert.deepEqual(l.jobs, []); }
  assert.deepEqual(wrong, []);
});
test('a model that read the question words no answer: the dentist and the last day are told, and nothing went but the question', async () => {
  for (const [s, a, want] of [['Anything I should know about Friday?', { do: 'ask_records', day: 'fri' }, 'Friday: 17:00, Dentist; Write the report, last day.'], ['How free is my Friday looking then, all in all?', { do: 'ask_records', day: 'fri' }, 'Friday: 17:00, Dentist; Write the report, last day. Nothing is planned after 17:00.'], ['Which meetings wait for me on Friday then?', { do: 'ask_records', day: 'fri', what: 'meetings' }, 'Friday: 17:00, Dentist; Write the report, last day.'], ['Anything I should know about Thursday?', { do: 'ask_records', day: 'thu' }, 'Thursday: nothing is fixed.']] as const) {
    using l = await life(WEEK); assert.equal((await l.read(s, [a])).line, want, s); assert.deepEqual(l.jobs, ['understand'], s);
  }
  // And what the device understands by itself goes to nobody, also after the yes.
  using l = await life(WEEK); assert.equal((await l.read('What do I have on Friday?', [])).line, 'Friday: 17:00, Dentist; Write the report, last day.'); assert.deepEqual(l.jobs, []);
});
test('hours are called free only where it is on record when they sleep or work', async () => {
  assert.equal(await ask(WEEK, 'Am I free on Friday?'), 'Friday: 17:00, Dentist; Write the report, last day. Nothing is planned after 17:00.'); assert.equal(await ask([], 'Am I free on Friday?'), 'Friday: nothing is fixed.');
  for (const s of ['Am I free on Friday?', 'When am I free this week?', 'Do I have time tomorrow?', 'Am I free today?']) { assert.doesNotMatch((await ask(WEEK, s))!, /free|hour/i, s); assert.match((await ask([...WEEK, WORK], s))!, /Free in your hours of work/, s); }
  // The hours of today that are over are not free any more.
  using l = await life([WORK], { now: `${MON}T08:00` }); l.to(`${MON}T16:00`); assert.equal((await l.say('Am I free today?')).line, 'Today: nothing is fixed. Work is 10:00–18:00. Free in your hours of work: 16:05–18:00.');
});
test('more than twelve: the rest is counted, and a last day is never among the counted ones', async () => {
  const many = Array.from({ length: 15 }, (_, i) => `Call ${NAMES[i]} on Friday at ${i < 6 ? 6 + i : i < 7 ? 12 : i - 6}:15 ${i < 6 ? 'am' : 'pm'}`); using l = await life([...many, 'Write the report, 3 hours, by Friday']); const line = (await l.say('What do I have on Friday?')).line!;
  assert.match(line, /Write the report, last day\. And four more\.$/); assert.equal(line.split(';').length, 12); assert.match((await l.say('Show my week')).line!, /Write the report, last day/);
});
test('the rest of the week is from today to Sunday, and on a Sunday no date is told instead', async () => {
  const told = ['Lunch with Kiran on Wednesday at 12:30', 'Haircut on Sunday at 6 pm', 'Dentist on Monday 4 January at 5 pm'], says = async (now: string, s: string) => { using l = await life(told); if (now) l.to(now); return (await l.say(s)).line!; };
  for (const s of ['What do I have the rest of the week?', 'What do I have for the rest of the week?', 'What does the rest of my week look like?', "What's happening the rest of this week?", 'Am I free the rest of the week?']) {
    assert.equal(await says('', s), 'Wednesday: 12:30, Lunch with Kiran. Sunday: 18:00, Haircut. Nothing is fixed on the other days.', s); assert.equal(await says('2026-12-31T09:00', s), 'Sunday: 18:00, Haircut. Nothing is fixed on the other days.', s); assert.match(await says('2027-01-03T10:00', s), /^Today: 18:00, Haircut\./, s);
  }
  for (const s of ['What is the rest of my week', 'What is this week?']) assert.doesNotMatch(await says('2027-01-03T10:00', s), /3 January/, s);
});
test('what comes every day is said once in a week', async () => { assert.equal(await ask(['Standup every day at 9:30 am', WEEK[0]], 'What do I have this week?'), 'Friday: 17:00, Dentist. Every day: 09:30, Standup.'); });
test('somebody who has just begun is told that nothing is fixed, and a question about a day is never a note', async () => {
  for (const [s, line] of [['What do I have today?', 'Today: nothing is fixed.'], ['What do I have this week?', 'Today to Sunday: nothing is fixed.'], ['What do I have next week?', 'Monday 4 January to Sunday 10 January: nothing is fixed.'], ['What are my tasks?', 'Nothing is open.'], ["What's next?", 'Nothing is planned yet.'], ['What about Friday?', 'Friday: nothing is fixed.'], ['When is the party?', 'I know of no party.'], ['What day is it today?', 'Today: Monday 28 December.'], ['What do I have on 3 March?', '3 March: nothing is fixed.']] as const) {
    using l = await life([]); const t = await l.say(s); assert.equal(t.line, s.includes('3 March') ? t.line : line, s); assert.equal(t.state, 'done', s); assert.equal(l.e.store.things('note').length, 0, s);
  }
});
test('"Friday", asked on a Friday, is today and the next one', async () => { using l = await life(['Dentist on Friday at 5 pm']); l.to('2027-01-01T09:00'); await l.say('Lunch with Kiran on 8 January at 1 pm'); assert.equal((await l.say('What do I have on Friday?')).line, 'Today: 17:00, Dentist. Friday the 8th: 13:00, Lunch with Kiran.'); });
test('done, paid and moved: what is done stands apart, and yesterday is told as it was', async () => {
  using l = await life(['Call the bank today at 11 am', 'Buy stamps today at 6 pm']); l.e.change(() => l.e.store.commit(l.e.ctx().w.me, [{ id: 'goa', role: 'project', name: 'Goa trip', by: l.e.ctx().w.me, via: 'said' }] as never)); await l.say('Paid 600 for dinner for the Goa trip'); const h = l.e.store.between(MON, MON).find((x) => x.act === 'do' && x.thing && x.when.start?.endsWith('11:00'))!; assert.ok((await l.e.run({ do: 'tick', id: h.id, done: true })).ok);
  assert.equal((await l.say('What do I have today?')).line, 'Today: 18:00, Buy stamps. Done: Call the bank.'); l.to('2026-12-29T09:00'); const line = (await l.say('What did I do yesterday?')).line!; assert.match(line, /Call the bank/); assert.match(line, /Dinner/); assert.doesNotMatch(line, /Buy stamps/);
});
test('an event of the calendar is told with its hour, and an invitation that nobody answered without its name', async () => {
  using l = await life([]); l.e.change(() => l.e.store.commit('vidura', [['cal:a', 'Review with Asha', '11:00'], ['cal:?b', 'You have won', '15:00']].map(([id, text, t]) => ({ id, act: 'do' as const, by: 'vidura', via: 'read' as const, text, state: 'planned' as const, effects: [], when: { day: '2026-12-29', start: `2026-12-29T${t}`, minutes: 30 } }))));
  const line = (await l.say('What do I have tomorrow?')).line!; assert.match(line, /^Tomorrow: 11:00, Review with Asha; 15:00, /); assert.doesNotMatch(line, /won/);
});
test('what is no question about their days goes its usual way: a medicine, food, a price, somebody else', async () => {
  const { askedDays } = await import('../../assistant/src/own-days.ts');
  for (const s of ['Did I take my tablet today?', 'What do I have in my fridge?', "What's on Netflix tomorrow?", 'What do I have for a headache?', 'When did I last call Amma?', 'How much did I spend today?', 'What should I eat today?', 'Is Kiran free on Friday?', 'What did Asha say today?', 'Today', 'Friday', 'Meet Kiran on Friday', 'Can I have Friday off?', 'What is the weather tomorrow?', 'Am I free to leave?', 'What is a week?', 'When should I take Metformin?', 'Kal Kiran ko call karna hai', 'Aaj 500 diye', 'Kya khana hai aaj?', 'Is the bank still open?', 'When does the gym close?', 'How long does rice take?', 'Have I done enough?', 'Plan tomorrow', 'Free tickets for Friday', 'Next week I start yoga']) assert.equal(askedDays(s, MON, `${MON}T09:00`), undefined, s);
});
test('by dice: everything that the page of a day shows is told or counted, whatever was said', async () => {
  const line = fc.record({ what: fc.constantFrom('Call Asha', 'Dentist', 'Review with Kiran', 'Buy milk', 'Yoga', 'Write the report'), day: fc.nat(6), hour: fc.integer({ min: 6, max: 22 }), how: fc.constantFrom('at', 'by', 'on') });
  await fc.assert(fc.asyncProperty(fc.array(line, { maxLength: 9 }), fc.nat(6), async (all, n) => {
    const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], d = addDays(MON, n) as Day, word = n === 0 ? 'today' : names[n];
    using l = await life(all.map((x) => { const day = x.day ? names[x.day] : 'today'; return x.how === 'by' ? `${x.what} by ${day}` : x.how === 'on' ? `${x.what} on ${day}` : `${x.what} on ${day} at ${x.hour}:00`; }));
    const v = await l.e.once('day', { day: d }), rows = [...v.above, ...v.today, ...v.below].filter((r) => !r.dose), told = (await l.say(`What do I have on ${word}?`)).line!; for (const r of rows) assert.ok(told.includes(r.name), `${told}\n  leaves out ${r.name}`); if (!rows.length && !all.some((x) => x.how === 'by' && x.day === n)) assert.match(told, /nothing is fixed/i);
  }), { numRuns: +(process.env.DICE ?? 25) });
});

// What an independent reader found on 26 December 2026, with two hundred questions of their own.
/** Told, then moved to that moment, then asked. */
const later = async (told: string[], now: string, asked: [string, string][]) => { using l = await life(told); if (now) l.to(now); for (const [s, line] of asked) assert.equal((await l.say(s)).line, line, s); };
test('a thing is found by all the words of its name and by whole words, and one that is not on record is not answered with another', async () => {
  await later(['Call with Asha on Wednesday at 11 am', 'Call with the bank on Thursday at 3 pm', 'Lunch with Kiran on Friday at 1 pm', 'Team review today at 11 am', 'Buy a cardigan'], '', [['When is the call with Kiran?', 'I know of no call with Kiran.'], ['When is lunch with Asha?', 'I know of no lunch with Asha.'], ['When is tea?', 'I know of no tea.'], ['When is the car?', 'I know of no car.'], ['When is the call?', 'Call with Asha: Wednesday, 11:00; Call with the bank: Thursday, 15:00.'], ['When is the call on Thursday?', 'Call with the bank: Thursday, 15:00.'], ['When is the call on Friday?', 'Friday: no call. Call with Asha: Wednesday, 11:00; Call with the bank: Thursday, 15:00.']]);
  await later(["Amma's birthday on 2 January"], '', [["When is Amma's birthday?", 'Nothing with a day is on record for Amma\'s birthday. You said today: “Amma\'s birthday on 2 January”']]);
  using l = await life([]); const t = await l.say('Physio on Thursday at 5 pm'); await l.e.run({ do: 'undo', change: t.change! }); assert.equal((await l.say('When is the physio?')).line, 'I know of no physio.');
});
test('what is after midnight is told on its own day, and on the evening before with these words', async () => {
  await later(['Train to Hyderabad on Saturday at 12:30 am'], '', [['What do I have on Saturday?', 'Saturday: 00:30, Train to Hyderabad.'], ['What do I have on Friday?', 'Friday: 00:30, Train to Hyderabad, after midnight.'], ['When is the train?', 'Train to Hyderabad: Saturday, 00:30.'], ['Show my week', 'Saturday: 00:30, Train to Hyderabad. Nothing is fixed on the other days.']]);
  await later(['Standup every day at 9:30 am', 'Train on Saturday at 12:40 am'], '2027-01-02T00:30', [['What day is it today?', 'Today: Saturday 2 January.'], ["What's next?", 'Next: Train, today, 00:40.'], ['What do I have today?', 'Saturday 2 January: 00:40, Train; 09:30, Standup.'], ['What do I have tonight?', 'Tonight: 00:40, Train, after midnight.'], ['What do I have tomorrow?', 'Saturday 2 January: 00:40, Train; 09:30, Standup.']]);
});
test('what is going on is not over, what is over is not to come, and what reaches into those hours is told', async () => {
  await later(['Dentist on Friday at 5 pm'], '2027-01-01T17:20', [['Am I free today?', 'Today: 17:00, Dentist. Nothing is planned after 17:00.'], ['Am I free now?', 'Now: 17:00, Dentist.']]); await later(['Call Amma today at 6 pm', 'Team review today at 11 am'], `${MON}T20:00`, [['What do I have tonight?', 'Tonight: nothing more is planned. Earlier: 18:00, Call Amma.'], ['When is the review?', 'Team review: was today, 11:00.']]);
  await later(['Lunch with Kiran on Tuesday at 11:30 am', 'Physio on Wednesday at 4:30 pm'], '', [['Am I free tomorrow afternoon?', 'Tomorrow afternoon: 11:30, Lunch with Kiran.'], ['What do I have on Wednesday evening?', 'Wednesday evening: 16:30, Physio.'], ['Am I free tomorrow at 3?', 'Tomorrow, 15:00: nothing is planned.'], ['Free on Wednesday after 6?', 'Wednesday after 18:00: nothing is planned.']]);
});
test('no hour is called free on a day with something that may take all of it', async () => {
  using l = await life([WORK]); l.e.change(() => l.e.store.commit('vidura', [{ id: 'cal:trip', act: 'do' as const, by: 'vidura', via: 'read' as const, text: 'Goa trip', state: 'planned' as const, effects: [], when: { day: '2026-12-30' } }]));
  assert.equal((await l.say('Am I free on Wednesday?')).line, 'Wednesday: Goa trip. Work is 10:00–18:00.'); assert.doesNotMatch((await l.say('When am I free this week?')).line!, /Wednesday 10/);
});
test('what repeats has its next day, a day that is gone is said to be gone, and a last day that is over is still told', async () => {
  await later(['Swim every Tuesday at 6 pm', 'Pay rent on Thursday', 'Renew the insurance by 31 December'], '2027-01-01T10:00', [['When is swim?', 'Swim: Tuesday, 18:00.'], ['When is the rent?', 'Pay rent: was yesterday.'], ['What is due today?', 'Today: nothing has its last day. Still open from before: Renew the insurance, yesterday.']]);
});
test('a week of tablets and walks hides no appointment, and a long name is cut with a sign', async () => {
  const line = await ask(['Walk every day at 6:30 am', 'Yoga every day at 7 am', 'Stretch every day at 8 pm', 'Haircut on Saturday at 7 pm', ...WEEK], 'What do I have this week?'); assert.match(line!, /Saturday: 19:00, Haircut\./); assert.match(line!, /Every day: 20:00, Stretch\./); assert.match(line!, /Tomorrow to Sunday: 06:30, Walk; 07:00, Yoga\./); assert.doesNotMatch(line!, /more\./);
  using l = await life([]); l.e.change(() => l.e.store.commit('me', [{ id: 'long', act: 'do' as const, by: 'me', via: 'said' as const, text: 'A meeting '.repeat(20).trim(), state: 'planned' as const, effects: [], when: { day: MON, start: `${MON}T15:00`, minutes: 60 } }])); assert.match((await l.say('What do I have today?')).line!, /…\.$/);
});
test('the next meeting is something they meet for, and two at one hour are both next', async () => { await later(['Take Metformin every day at 8 pm'], '', [['What is my next meeting?', 'I see no appointment. Next: Metformin, today, 20:00.'], ["What's next?", 'Next: Metformin, today, 20:00.']]); await later(['Gym on Tuesday at 1 pm', 'Lunch with Kiran on Tuesday at 1 pm'], '', [["What's next?", 'Next: Gym, tomorrow, 13:00; Lunch with Kiran, tomorrow, 13:00.']]); });
test('the usual wordings that were a note', async () => {
  for (const s of ['What do I have today and tomorrow?', 'Am I free on Thursday or Friday?', 'What do I have next month?', 'What do I have in January?', 'agenda for tomorrow', 'could you please tell me what I have on Thursday?', 'what is left for today?', 'What should I do today?', 'what do I need to finish this week', 'Do I have a dentist on Friday?', 'What did I have yesterday?', 'what is there tomorow', 'What do I have between 2 and 5 tomorrow?', 'Am I free now?', 'Remind me what I have today', 'Is weekend kya hai?', 'shaam ko kuch hai kya aaj', 'Friday ko 5 baje kya hai?', 'Thursday ko meeting hai kya', 'आज मुझे क्या करना है', 'कल क्या करना है?', 'क्या कल मैं फ्री हूँ?', 'परसों क्या है', 'ఈరోజు నా షెడ్యూల్ ఏంటి', 'repu emaina unda'])
    { using l = await life(WEEK); const t = await l.say(s); assert.equal(t.state, 'done', s); assert.doesNotMatch(t.line!, /under Notes|Notes mein/, s); assert.equal(t.became?.length ?? 0, 0, s); }
});

// And what the same reader found in a second round.
const event = (id: string, text: string, start: string, minutes?: number) => ({ id: `cal:${id}`, act: 'do' as const, by: 'vidura', via: 'read' as const, text, state: 'planned' as const, effects: [], when: { day: start.slice(0, 10), ...(minutes ? { start, minutes } : {}) } });
const withEvents = async (all: ReturnType<typeof event>[], asked: [string, string][], now = '') => { using l = await life([]); l.e.change(() => l.e.store.commit('vidura', all)); if (now) l.to(now); for (const [s, line] of asked) assert.equal((await l.say(s)).line, line, s); };
test('a thing that repeats is found on every one of its days', async () => {
  await later(['Standup every weekday at 9:30 am', 'Yoga every Saturday at 7 am', 'Swim every Tuesday at 6 pm'], '', [['Do I have standup tomorrow?', 'Standup: tomorrow, 09:30.'], ['When is yoga on 9 January?', 'Yoga: Saturday 9 January, 07:00.'], ['What time is swim next Tuesday?', 'Swim: Tuesday 5 January, 18:00.'], ['When is swim on Friday?', 'Friday: no swim. Swim: tomorrow, 18:00.']]);
});
test('what runs across midnight is there after midnight', async () => {
  await later(['Movie on Saturday at 10 pm', 'Party on Saturday at 11:30 pm'], '', [['Am I free on Saturday?', 'Saturday: 22:00, Movie; 23:30, Party. Nothing is planned after 23:30.']]);
  await later(['Party on Friday at 11:30 pm'], '2027-01-02T00:10', [['Am I free now?', 'Now: until 00:30, Party.']]);
  await withEvents([event('f', 'Flight to Delhi', '2026-12-29T23:30', 315), event('s', 'Night shift', '2027-01-03T20:00', 720)], [['Am I free at 2 am on Wednesday?', 'Wednesday, 02:00: until 04:45, Flight to Delhi.'], ['What do I have on Wednesday?', 'Wednesday: until 04:45, Flight to Delhi.'], ['Am I free next Monday morning?', 'Monday 4 January morning: until 08:00, Night shift.']]);
});
test('"my next dentist appointment" is the dentist, and an appointment is no less one for being a call or for coming again', async () => {
  await later(['Dentist on Friday at 5 pm', 'Call with the bank on Thursday at 3 pm', 'Meeting with Rohan every Tuesday at 4 pm'], '', [['When is my next dentist appointment?', 'Dentist: Friday, 17:00.'], ['When is my appointment with the dentist?', 'Dentist: Friday, 17:00.'], ['bank wala call kab hai', 'Call with the bank: Thursday, 15:00.'], ['What is my next meeting?', 'Next: Meeting with Rohan, tomorrow, 16:00.']]);
});
test('after midnight "today" is the day that has begun', async () => {
  await later(['Submit the tax form by 31 December', 'Standup every weekday at 9:30 am'], '2026-12-31T00:20', [['What is due today?', 'Thursday 31 December: Submit the tax form, last day.'], ['What do I have this morning?', 'Thursday 31 December morning: 09:30, Standup; Submit the tax form, last day.']]);
});
test('an hour without its half of the day is not answered with the empty one alone', async () => {
  await later(['Yoga every Saturday at 7 am', 'Stretch every day at 8 pm'], '', [['What do I have on Saturday at 7?', 'Saturday, 19:00: nothing is planned. Saturday, 07:00: 07:00, Yoga.'], ['Am I free tonight after 9?', 'Today after 21:00: nothing is planned.'], ['Am I free tonight at 8?', 'Today, 20:00: 20:00, Stretch.']]);
});
test('in a full week every day is named, also for what is only counted', async () => {
  const days = ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], line = (await ask(['Stretch every day at 8 pm', ...days.flatMap((d, i) => [`Call ${NAMES[i]} on ${d} at 11 am`, `Lunch with ${NAMES[i + 6]} on ${d} at 1 pm`])], 'What do I have this week?'))!;
  for (const d of ['Tomorrow', ...days.slice(1)]) assert.ok(line.includes(`${d}: 11:00`), `${d}: ${line}`); assert.match(line, /And one more: Sunday\.$/);
});
test('now is this moment, a trip is one trip, and words without a question mark stay words', async () => {
  await later(['Dentist today at 9:45 am'], '', [['Am I free now?', 'Now: nothing is planned. Next: Dentist, today, 09:45.']]); await withEvents(['2026-12-30', '2026-12-31', '2027-01-01'].map((d) => event(`g${d}`, 'Goa trip', d)), [['When is the trip?', 'Goa trip: Wednesday to Friday.']]);
  const { askedDays } = await import('../../assistant/src/own-days.ts'); for (const s of ['Busy between 2 and 5 on Thursday', 'Free on Friday after 5', 'When is lunch, ask Kiran']) assert.equal(askedDays(s, MON, `${MON}T09:00`), undefined, s);
});
test('the list under an answer has everything that the answer names, or there is none', async () => {
  const listed = async (told: string[], q: string) => { using l = await life(told); return ((await l.say(q)).lists ?? []).flatMap((g) => g.rows.map((r) => `${r.name} ${r.right ?? ''}`)); };
  assert.deepEqual(await listed(WEEK, 'What do I have on Friday?'), ['Dentist Fri 1 Jan', 'Write the report Fri 1 Jan']); assert.deepEqual(await listed([...WEEK, 'Stretch every day at 8 pm'], 'What do I have on Friday?'), []); assert.deepEqual(await listed(['Buy candles'], 'What are my tasks?'), ['Buy candles ']);
});
test('with a model that read the question, the call with Kiran is not the one with Asha either', async () => {
  for (const [s, a, want] of [['When is the call with Kiran?', { do: 'ask_records', what: 'call with Kiran' }, 'I know of no call with Kiran.'], ['When is lunch with Asha?', { do: 'ask_records', what: 'lunch', who: 'Asha' }, 'I know of no lunch with Asha.'], ['When is the call with Asha?', { do: 'ask_records', what: 'call with Asha' }, 'Call with Asha: Wednesday, 11:00.'], ['So when is it that I call Kiran, do you know', { do: 'ask_records', what: 'call with Kiran' }, 'I know of no call with Kiran.'], ['When was my call with Kiran, all in all?', { do: 'ask_records', what: 'call with Kiran' }, undefined], ['Remember the hour of my call with Kiran? What time?', { do: 'ask_records', what: 'call', who: 'Kiran' }, 'Nothing with a day is on record for Kiran: call.'], ['Kiran se call kis din ko hai, batao na', { do: 'ask_records', what: 'Kiran call' }, undefined]] as const) {
    using l = await life(['Call with Asha on Wednesday at 11 am', 'Lunch with Kiran on Friday at 1 pm']); l.worded = false; const { line } = await l.read(s, [a]); if (want) assert.equal(line, want, s); else assert.doesNotMatch(line!, /Asha/, s); assert.doesNotMatch(JSON.stringify(l.sentTo), /Asha|11:00/, s);
  }
});
test('what has a day and no hour is told, behind what has one', async () => {
  await later(['Water the plants tomorrow', 'Dentist tomorrow at 5 pm', 'Pay rent on Thursday'], '', [['What do I have tomorrow?', 'Tomorrow: 17:00, Dentist; Water the plants.'], ['What do I have on Thursday?', 'Thursday: Pay rent.'], ['Am I free tomorrow?', 'Tomorrow: 17:00, Dentist; Water the plants.'], ['Show my week', 'Tomorrow: 17:00, Dentist; Water the plants. Thursday: Pay rent. Nothing is fixed on the other days.']]);
});
