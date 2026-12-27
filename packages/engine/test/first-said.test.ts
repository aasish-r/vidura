// First sentences of the six who were played (#178), without the AI service: what is to be counted, several things in one breath, and money that nobody can place. No model is asked, and nothing goes out.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isThing } from '@vidura/core';
import { createEngine } from '../src/host.ts';

const at = (w: string) => Date.parse(`${w}:00+05:30`);
/** Wednesday 6 January, so that yesterday belongs to the same week. */
async function life(told: string[] = [], o: { model?: true } = {}) {
  let now = at('2027-01-06T10:15'); const sent: unknown[] = [], e = createEngine({ rules: true, clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string, input: unknown) => { sent.push([job, input]); return { ok: false, why: 'late' }; }) as never });
  await e.run({ do: 'connect', source: 'model', on: false }); const say = async (s: string) => { now += 60_000; const t = await e.say(s); await e.idle(); return t; }; for (const s of told) await say(s); if (o.model) await e.run({ do: 'connect', source: 'model', on: true });
  return { e, say, sent, notes: () => [...e.ctx().s.things()].filter((t) => isThing(t) && t.role === 'note' && t.state !== 'dropped').map((t) => t.text), counts: () => [...e.ctx().s.things()].filter((t) => t.line?.unit === 'count' && t.state !== 'dropped').map((t) => t.name), [Symbol.dispose]: () => e.stop() };
}
const KEPT = /^I wrote that down under Notes\. I did not understand it/;

test('two things to count in one sentence are two counts, in the words they were said', async () => {
  for (const [s, names] of [['Count the nights I am up, and any blood', ['Nights I am up', 'Blood']], ['Count my cigarettes and my coffees', ['Cigarettes', 'Coffees']], ['please keep track of my headaches, dizzy spells and bad dreams', ['Headaches', 'Dizzy spells', 'Bad dreams']], ["I want to count the nights I'm up and any blood, nothing else.", ["Nights I'm up", 'Blood']]] as const) { using l = await life(); const t = await l.say(s); assert.ok(t.change, `${s}: ${t.line}`); assert.deepEqual(l.counts(), names, s); assert.deepEqual(l.sent, []); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(l.counts(), [], s); }
  using l = await life(); assert.match((await l.say('I have UC. I want to count the nights I am up and any blood, nothing else.')).line!, /^I will count from today: nights I am up, blood\. Say it when it happens\. I did not understand “I have UC”\./);
  using m = await life(['Count the nights I am up']); await m.say('And any blood'); assert.deepEqual(m.counts(), ['Nights I am up', 'Blood']); assert.match((await m.say('Count the nights I am up')).line!, /^I am counting that already: Nights I am up\.$/); assert.equal(m.counts().length, 2);
});
test('what is measured, is a medicine or somebody else’s, or is no count at all, is not begun', async () => {
  for (const s of ['Count the money and call Asha', 'Count my steps and my sleep', 'Count the days to the wedding', 'Count the nights Kiran is out', 'Count on me', 'Count my tablets and my coffees', 'Should I count my coffees and my cigarettes?', 'Count my coffees and remind me at 9', 'And any blood']) { using l = await life(); await l.say(s); assert.deepEqual(l.counts(), [], s); }
});
test('what was mentioned is counted, on its day and as often as it was said', async () => {
  using l = await life(['Count my coffees', 'Count my migraines']); for (const s of ['2 coffees', 'one more coffee', 'had three coffees yesterday', 'migraine', 'I had a migraine yesterday', 'aaj 2 coffee pi']) assert.ok((await l.say(s)).change, s);
  for (const [s, line] of [['How many coffees today?', 'Coffees, today: 5, counted from what you told me.'], ['How many coffees did I have yesterday?', 'Coffees, yesterday: 3, counted from what you told me.'], ['How many coffees this week?', 'Coffees, this week: 8, counted from what you told me.'], ['How often did I have migraines this week?', 'Migraines, this week: 2, counted from what you told me.'], ['How many migraines last week?', 'Migraines, last week: you have told me of none.']]) assert.equal((await l.say(s)).line, line, s);
  assert.deepEqual(l.sent, []);
});
test('a night is one night, however often it is told', async () => {
  using l = await life(['Count the nights I am up, and any blood']); await l.say('I was up last night'); assert.match((await l.say('up again last night')).line!, /^Nights I am up: .+ is counted already\.$/); await l.say('blood today');
  assert.equal((await l.say('How many nights was I up this week?')).line, 'Nights I am up, this week: 1, counted from what you told me.'); assert.equal((await l.say('How many nights this week?')).line, 'Nights I am up, this week: 1, counted from what you told me.'); assert.equal((await l.say('How often was there blood this week?')).line, 'Blood, this week: 1, counted from what you told me.');
});
test('what only has the word in it is not counted', async () => {
  for (const s of ['no coffee today', 'coffee with Kiran tomorrow at 4 pm', 'buy coffee', 'coffee 80', 'coffee tomorrow', 'I want a coffee', 'Kiran had two coffees', 'fewer coffees', 'coffee?', 'I should have a coffee']) { using l = await life(['Count my coffees']); await l.say(s); assert.equal((await l.say('How many coffees this week?')).line, 'Coffees, this week: you have told me of none.', s); }
});
test('what is counted goes to no model, also for somebody who said yes to one', async () => {
  using l = await life(['Count the nights I am up, and any blood'], { model: true }); await l.say('I was up last night'); await l.say('How many nights this week?'); assert.deepEqual(l.sent, []); await l.say('Where was that thing with the boat again'); assert.doesNotMatch(JSON.stringify(l.sent), /Nights I am up|Blood/i);
});
test('a day with money that nobody can place: the day stands, and the money is a note and is counted nowhere', async () => {
  using l = await life(['Lunch 400']); const t = await l.say('Kamau wedding 9 Jan, 60k, half paid'); assert.match(t.line!, /“Kamau wedding: 60k, half paid” is a note\. I counted no money\.$/); assert.deepEqual(l.notes(), ['Kamau wedding: 60k, half paid']);
  assert.equal((await l.say('What do I have on 9 January?')).line, 'Saturday: Kamau wedding.'); assert.equal((await l.say('What did I spend this month?')).line, 'This month: ₹400, as far as I know.'); await l.e.run({ do: 'undo', change: t.change! }); assert.deepEqual(l.notes(), []); assert.match((await l.say('What do I have on 9 January?')).line!, /nothing is fixed/);
});
test('several things in one breath: what is read is filed, and what is not is named', async () => {
  using l = await life(['Lunch 400']); const t = await l.say('dentist friday, text landlord abt the heat, bapuji wants the pink one'); assert.match(t.line!, /Nothing has been sent\. I did not understand “bapuji wants the pink one”\. It is a note\.$/); assert.deepEqual(l.notes(), ['Bapuji wants the pink one']);
  assert.match((await l.say('What do I have this week?')).line!, /^Friday: Dentist\./); assert.match((await l.say('What are my tasks?')).line!, /^Text landlord abt the heat: no day yet\./);
  for (const s of ['Call Asha, but not today', 'Call Asha, no wait', 'Buy milk, call Asha, or Kiran', 'Dentist on Friday at 4 pm, it is about the crown', 'Dentist on Friday at 4 pm, unless Asha calls', 'Metformin at 8 pm, marco has my saturday', 'Dentist on Friday at 4 pm, 2', 'savitri ke liye 850 ki saree dekhi, li nahi', 'harpal se 5 hazaar liye the chaare ke liye, do hazaar abhi baaki hai', 'Water the plants on Mondays and Thursdays at 6 pm, Kiran is away']) { using m = await life(['Lunch 400']); const a = await m.say(s); assert.equal(a.change && !a.question, undefined, `${s}: ${a.line}`); }
});
test('a shift that somebody else has is remembered, alone and beside other things', async () => {
  for (const s of ['marco has my saturday', 'dentist friday, marco has my saturday']) { using l = await life(['Lunch 400']); assert.ok((await l.say(s)).change, s); assert.deepEqual([...l.e.ctx().s.things()].filter((t) => t.role === 'known').map((t) => t.name), ['Marco has my saturday'], s); assert.doesNotMatch((await l.say('What do I have on Saturday?')).line!, /marco/i); }
});
test('an errand that Vidura cannot run is one to remember, and the answer says that nothing went out', async () => {
  for (const [s, none] of [['Text the landlord about the heat', 'Nothing has been sent.'], ['Book the dentist tomorrow', 'Nothing has been booked.'], ['Order pizza', 'Nothing has been ordered.']] as const) { using l = await life(['Lunch 400']); const t = await l.say(s); assert.ok(t.line!.endsWith(none), `${s}: ${t.line}`); assert.ok(t.change); }
  for (const s of ['Text me', 'Text from Kiran', 'Book club was fun', 'order cancel kiya to 640 refund aa gaya', 'order id 563139 refund pending', 'Text für die Karte schreiben', 'Email the team on Mondays and Thursdays at 8 pm', 'Order groceries on the 5th of every month at 8 pm', 'Email the team every weekday at 8 pm']) { using l = await life(['Lunch 400']); assert.equal((await l.say(s)).change, undefined, s); }
});
test('something that is only told is written down, and not called misunderstood', async () => {
  for (const s of ['I planted twelve tulip bulbs by the cabin wall in October.', 'I saw Kiran yesterday']) { using l = await life(); assert.equal((await l.say(s)).line, 'I wrote that down under Notes.', s); }
  for (const s of ['I met Kiran and he owes me 500', 'I need the plumber', 'I saw Kiran, call Amma']) { using l = await life(); assert.match((await l.say(s)).line!, KEPT, s); }
});
