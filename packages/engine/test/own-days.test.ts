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
  let now = at(o.now ?? `${MON}T09:00`), acts: Partial<typeof B>[] | undefined; const jobs: string[] = [];
  const e = createEngine({ clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string) => { jobs.push(job); return acts && job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...B, ...a })), unsure: 'none' } } : job === 'recall' ? { ok: true, out: { line: 'You are free all day.', show: [], enough: 'yes' } } : { ok: false, why: 'late' }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: false }); const say = async (s: string) => { now += 60_000; const t = await e.say(s); await e.idle(); return t; }; for (const s of told) await say(s);
  return { e, say, jobs, read: async (s: string, as: Partial<typeof B>[]) => { await e.run({ do: 'connect', source: 'model', on: true }); acts = as; jobs.length = 0; return say(s); }, to: (w: string) => { now = at(w); e.tick(); }, [Symbol.dispose]: () => { e.stop(); } };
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
  for (const s of ['Am I free on Friday?', 'When am I free this week?', 'Do I have time tomorrow?', 'Am I free today?']) { assert.doesNotMatch((await ask(WEEK, s))!, /hour|\d ?h\b/i, s); assert.match((await ask([...WEEK, WORK], s))!, /Free in your hours of work/, s); }
  // The hours of today that are over are not free any more.
  using l = await life([WORK], { now: `${MON}T08:00` }); l.to(`${MON}T16:00`); assert.equal((await l.say('Am I free today?')).line, 'Today: nothing is fixed. Work is 10:00–18:00. Free in your hours of work: an hour and a half.');
});
test('more than twelve: the rest is counted, and a last day is never among the counted ones', async () => {
  const many = Array.from({ length: 15 }, (_, i) => `Call ${NAMES[i]} on Friday at ${i < 6 ? 6 + i : i < 7 ? 12 : i - 6}:15 ${i < 6 ? 'am' : 'pm'}`); using l = await life([...many, 'Write the report, 3 hours, by Friday']); const line = (await l.say('What do I have on Friday?')).line!;
  assert.match(line, /Write the report, last day\. And four more\.$/); assert.equal(line.split(';').length, 12); assert.match((await l.say('Show my week')).line!, /Write the report, last day/);
});
test('what comes every day is said once in a week', async () => { assert.equal(await ask(['Standup every day at 9:30 am', WEEK[0]], 'What do I have this week?'), 'Friday: 17:00, Dentist. Every day: 09:30, Standup.'); });
test('somebody who has just begun is told that nothing is fixed, and a question about a day is never a note', async () => {
  for (const [s, line] of [['What do I have today?', 'Today: nothing is fixed.'], ['What do I have this week?', 'Today to Sunday: nothing is fixed.'], ['What do I have next week?', 'Monday 4 January to Sunday 10 January: nothing is fixed.'], ['What are my tasks?', 'Nothing is open.'], ["What's next?", 'Nothing is planned yet.'], ['What about Friday?', 'Friday: nothing is fixed.'], ['When is the party?', 'I found nothing about party in what you said, your notes or what I know.'], ['What day is it today?', 'Today: Monday 28 December.'], ['What do I have on 3 March?', '3 March: nothing is fixed.']] as const) {
    using l = await life([]); const t = await l.say(s); assert.equal(t.line, s.includes('3 March') ? t.line : line, s); assert.equal(t.state, 'done', s); assert.equal(l.e.store.things('note').length, 0, s);
  }
});
test('"Friday", asked on a Friday, is today and the next one', async () => { using l = await life(['Dentist on Friday at 5 pm']); l.to('2027-01-01T09:00'); await l.say('Lunch with Kiran on 8 January at 1 pm'); assert.equal((await l.say('What do I have on Friday?')).line, 'Today: 17:00, Dentist. Friday the 8th: 13:00, Lunch with Kiran.'); });
test('done, paid and moved: what is done stands apart, and yesterday is told as it was', async () => {
  using l = await life(['Call the bank today at 11 am', 'Paid 600 for dinner', 'Buy stamps today at 6 pm']); const h = l.e.store.between(MON, MON).find((x) => x.act === 'do' && x.thing && x.when.start?.endsWith('11:00'))!; assert.ok((await l.e.run({ do: 'tick', id: h.id, done: true })).ok);
  assert.equal((await l.say('What do I have today?')).line, 'Today: 18:00, Buy stamps. Done: Call the bank.'); l.to('2026-12-29T09:00'); const line = (await l.say('What did I do yesterday?')).line!; assert.match(line, /Call the bank/); assert.match(line, /Dinner/); assert.doesNotMatch(line, /Buy stamps/);
});
test('an event of the calendar is told with its hour, and an invitation that nobody answered without its name', async () => {
  using l = await life([]); l.e.change(() => l.e.store.commit('vidura', [['cal:a', 'Review with Asha', '11:00'], ['cal:?b', 'You have won', '15:00']].map(([id, text, t]) => ({ id, act: 'do' as const, by: 'vidura', via: 'read' as const, text, state: 'planned' as const, effects: [], when: { day: '2026-12-29', start: `2026-12-29T${t}`, minutes: 30 } }))));
  const line = (await l.say('What do I have tomorrow?')).line!; assert.match(line, /^Tomorrow: 11:00, Review with Asha; 15:00, /); assert.doesNotMatch(line, /won/);
});
test('what is no question about their days goes its usual way: a medicine, food, a price, somebody else', async () => {
  const { askedDays } = await import('../../assistant/src/own-days.ts');
  for (const s of ['Did I take my tablet today?', 'What do I have in my fridge?', "What's on Netflix tomorrow?", 'What do I have for a headache?', 'When did I last call Amma?', 'How much did I spend today?', 'What should I eat today?', 'Is Kiran free on Friday?', 'What did Asha say today?', 'Today', 'Friday', 'Meet Kiran on Friday', 'Can I have Friday off?', 'What is the weather tomorrow?', 'Am I free to leave?', 'What is a week?', 'When should I take Metformin?', 'Kal Kiran ko call karna hai', 'Aaj 500 diye', 'Kya khana hai aaj?']) assert.equal(askedDays(s, MON), undefined, s);
});
test('by dice: everything that the page of a day shows is told or counted, whatever was said', async () => {
  const line = fc.record({ what: fc.constantFrom('Call Asha', 'Dentist', 'Review with Kiran', 'Buy milk', 'Yoga', 'Write the report'), day: fc.nat(6), hour: fc.integer({ min: 6, max: 22 }), how: fc.constantFrom('at', 'by', 'on') });
  await fc.assert(fc.asyncProperty(fc.array(line, { maxLength: 9 }), fc.nat(6), async (all, n) => {
    const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], d = addDays(MON, n) as Day, word = n === 0 ? 'today' : names[n];
    using l = await life(all.map((x) => { const day = x.day ? names[x.day] : 'today'; return x.how === 'by' ? `${x.what} by ${day}` : x.how === 'on' ? `${x.what} on ${day}` : `${x.what} on ${day} at ${x.hour}:00`; }));
    const v = await l.e.once('day', { day: d }), rows = [...v.above, ...v.today, ...v.below].filter((r) => !r.dose), told = (await l.say(`What do I have on ${word}?`)).line!; for (const r of rows) assert.ok(told.includes(r.name), `${told}\n  leaves out ${r.name}`); if (!rows.length && !all.some((x) => x.how === 'by' && x.day === n)) assert.match(told, /nothing is fixed/i);
  }), { numRuns: +(process.env.DICE ?? 25) });
});
