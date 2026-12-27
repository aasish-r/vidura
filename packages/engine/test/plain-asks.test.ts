// The weak points of the owner's review (#172): what somebody without the AI service says in the first week, each from an empty app. No model is asked, and nothing goes out.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';

const at = (w: string) => Date.parse(`${w}:00+05:30`), MON = '2027-01-04';
const WEEK = ['Lunch with Kiran on Wednesday at 12:30', 'Dentist on Thursday at 5 pm', 'Call with Asha on Wednesday at 11 am', 'Call with the bank on Friday at 3 pm'];
async function life(told: string[] = [], o: { model?: true; recs?: Rec[] } = {}) {
  let now = at(`${MON}T10:15`); const sent: unknown[] = []; const e = createEngine({ rules: true, clock: () => (now += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async (job: string, input: unknown) => { sent.push([job, input]); return { ok: false, why: 'late' }; }) as never });
  if (o.recs) e.change(() => e.store.commit(e.ctx().w.me, o.recs!)); await e.run({ do: 'connect', source: 'model', on: false }); const say = async (s: string) => { now += 60_000; const t = await e.say(s); await e.idle(); return t; }; for (const s of told) await say(s); if (o.model) await e.run({ do: 'connect', source: 'model', on: true });
  return { e, say, sent, to: (w: string) => { now = at(w); e.tick(); }, week: async () => (await say('What do I have this week?')).line!, press: async (t: { id: string; question?: { options: { key: string; label: string }[] } }, label: RegExp) => { const o = t.question!.options.find((x) => label.test(x.label)); assert.ok(o, `${label} of ${t.question!.options.map((x) => x.label)}`); await e.run({ do: 'choose', turn: t.id, key: o.key }); return e.once('turn', { id: t.id }); }, [Symbol.dispose]: () => { e.stop(); } };
}

test('an appointment is moved: to another day, to another hour, to both, and one Undo puts it back', async () => {
  for (const [s, line, week] of [['Move lunch with Kiran to Friday', /^Lunch with Kiran is now Fri 8\./, /Friday: 12:30, Lunch with Kiran/], ['Move lunch with Kiran to 2 pm', /^Lunch with Kiran is now Wed 6 at 14:00\./, /Wednesday: 11:00, Call with Asha; 14:00, Lunch with Kiran\./], ['Move the dentist to Friday at 3 pm', /^Dentist is now Fri 8 at 15:00\.$/, /Friday: 15:00, Call with the bank; 15:00, Dentist\./], ['Dentist moved to 4 pm', /^Dentist is now Thu 7 at 16:00\.$/, /Thursday: 16:00, Dentist/]] as const) {
    using l = await life(WEEK); const was = await l.week(), t = await l.say(s); assert.match(t.line!, line, s); assert.match(await l.week(), week, s); await l.e.run({ do: 'undo', change: t.change! }); assert.equal(await l.week(), was, s); assert.deepEqual(l.sent, []);
  }
  using l = await life(WEEK); assert.match((await l.say('Reschedule the dentist to next week')).question!.text, /^Which day/);
});
test('an appointment is called off: the answer names it with its day and its hour, and one tap brings it back', async () => {
  for (const s of ['Cancel lunch with Kiran', 'cancel lunch with kiran on wednesday', 'Lunch with Kiran is cancelled', 'lunch with Kiran cancel kar do']) { using l = await life(WEEK); const was = await l.week(), t = await l.say(s); assert.match(t.line!, /^Lunch with Kiran, Wed 6 at 12:30, is off\./, s); assert.doesNotMatch(await l.week(), /Lunch/, s); await l.e.run({ do: 'undo', change: t.change! }); assert.equal(await l.week(), was); }
});
test('two that fit are asked about, and with none nothing is changed and it is said', async () => {
  using l = await life(WEEK); const was = await l.week(), t = await l.say('Cancel the call'); assert.deepEqual(t.question!.options.map((o) => o.label), ['Call with Asha, Wed 6 at 11:00', 'Call with the bank, Fri 8 at 15:00', 'Leave it']); assert.equal(await l.week(), was); await l.press(t, /Asha/); assert.doesNotMatch(await l.week(), /Asha/); assert.match(await l.week(), /Call with the bank/);
  for (const s of ['Move the lunch with Asha to Friday', 'Cancel lunch with Kiran on Friday', 'Cancel Netflix']) { using m = await life(WEEK); const before = await m.week(); assert.match((await m.say(s)).line!, /^Nothing called “.+” is planned, so I changed nothing\./, s); assert.equal(await m.week(), before); }
});
test('what only sounds like it changes nothing, and neither does a word about a medicine', async () => {
  for (const s of ['Should I cancel lunch with Kiran?', 'Do not cancel lunch with Kiran', "Don't move the dentist to Friday", 'Kiran cancelled lunch', 'Move it to Friday', 'Cancel it', 'I might move lunch with Kiran to Friday', 'Cancel Metformin', 'Move Telma to 9 pm']) { using l = await life(WEEK); const was = await l.week(), t = await l.say(s); assert.equal(t.change, undefined, `${s}: ${t.line}`); assert.equal(await l.week(), was, s); }
});
test('what comes again is called off for one day or for good, and that is asked', async () => {
  for (const [press, line] of [[/^Only Sat 9$/, 'one'], [/^For good$/, 'all']] as const) { using l = await life(['Yoga every Saturday at 7 am']); const t = await l.say('Cancel yoga'); assert.equal(t.question!.text, 'Yoga comes again and again. Only Sat 9, or for good?'); await l.press(t, press); assert.doesNotMatch(await l.week(), /Yoga/); l.to('2027-01-11T10:00'); assert.equal(/Yoga/.test(await l.week()), line === 'one'); }
  using l = await life(['Yoga every Saturday at 7 am']); assert.match((await l.say('Cancel yoga on Saturday')).line!, /^Yoga, Sat 9 at 07:00, is off\./);
});
test('an event of the calendar is not ours to move or to call off', async () => {
  const theirs = { id: 'cal:x', act: 'do', by: 'vidura', via: 'read', text: 'School concert', state: 'planned', effects: [], when: { day: '2027-01-06', start: '2027-01-06T18:00', minutes: 60 } } as unknown as Rec;
  for (const s of ['Cancel the school concert', 'Move the school concert to Friday']) { using l = await life([], { recs: [theirs] }); const t = await l.say(s); assert.equal(t.change, undefined, `${s}: ${t.line}`); assert.match(`${t.line}`, /calendar/, s); assert.match(await l.week(), /Wednesday: 18:00, School concert/); }
});
test('the names of appointments go to no model, also for somebody who said yes to one', async () => {
  using l = await life(WEEK, { model: true }); for (const s of ['Move the dentist to Friday', 'Cancel the thing we spoke of', 'What did I spend this week?']) await l.say(s); assert.doesNotMatch(JSON.stringify(l.sent), /lunch|Asha|Kiran/i, 'the last answer goes along as it did before, and no other name');
});
test('a chore of every day that is moved stands once on its new day, said and tapped, and one Undo puts it back', async () => {
  for (const day of ['Friday', 'tomorrow']) { using l = await life(['Water the plants every day at 6 pm']); const t = await l.say(`Move water the plants to ${day}`); assert.match(t.line!, /^Water the plants stands on (?:Fri 8|Tue 5) at 18:00 already, so that one stays\. Today is left out\.$/); assert.equal(await l.week(), 'Tomorrow to Sunday: 18:00, Water the plants.'); await l.e.run({ do: 'undo', change: t.change! }); assert.equal(await l.week(), 'Every day: 18:00, Water the plants.'); }
  using l = await life(['Water the plants every day at 6 pm']); const c = l.e.ctx(), h = c.s.between(c.today, c.today).find((x) => x.slot)!; await l.e.run({ do: 'move', id: h.id, day: '2027-01-08' }); assert.equal(await l.week(), 'Tomorrow to Sunday: 18:00, Water the plants.');
  // One that comes on other days only is moved as before.
  using y = await life(['Yoga every Saturday at 7 am']); assert.equal((await y.say('Move yoga to Sunday')).line, 'Yoga is now Sun 10.'); assert.equal(await y.week(), 'Sunday: 07:00, Yoga. Nothing is fixed on the other days.');
});
test('something for the list is a task, and with a day in it, it has that day', async () => {
  for (const [s, name] of [['Add milk and eggs to my list', 'Milk and eggs'], ['Put a new bulb on the shopping list', 'New bulb'], ['Add to my list: call the plumber', 'Call the plumber'], ['doodh aur ande list mein daal do', 'Doodh aur ande']]) { using l = await life(); const t = await l.say(s); assert.ok(t.change, s); assert.equal((await l.say('What are my tasks?')).line, `${name}: no day yet.`, s); }
  using l = await life(); assert.equal((await l.say('Add call the bank tomorrow to my list')).line, 'Noted. I will keep tomorrow for calling the bank.'); assert.equal((await l.say('What are my tasks?')).line, 'Call the bank: tomorrow.');
});
test('what was spent is told for the time that was asked, and nothing on record is no zero', async () => {
  using l = await life(['Lunch 400', 'Auto 80']); l.to('2027-01-12T10:00'); await l.say('Paid 250 for tea');
  for (const [s, line] of [['What did I spend this week?', 'This week: ₹250, as far as I know.'], ['What did I spend last week?', 'Last week: ₹480 (food ₹400, travel ₹80), as far as I know.'], ['How much have I spent this month?', 'This month: ₹730 (food ₹650, travel ₹80), as far as I know.'], ['how much did i spend', 'This month: ₹730 (food ₹650, travel ₹80), as far as I know.'], ['How much did I spend on lunch last week?', 'Last week, on lunch: ₹400, as far as I know.'], ['is hafte kitna kharch hua', 'Is hafte: ₹250, jitna mujhe pata hai.'], ['What did I spend yesterday?', 'Yesterday: I know of nothing that was spent.'], ['What did I spend last month?', 'Last month: I know of nothing that was spent.']]) assert.equal((await l.say(s)).line, line, s);
  // A trip may have been last spring: without a time that was said, no month is named.
  assert.doesNotMatch((await l.say('What did I pay for the Goa trip?')).line!, /This month/); assert.deepEqual(l.sent, []);
  using m = await life(['Lunch 400'], { model: true }); assert.equal((await m.say('What did I spend this week?')).line, 'This week: ₹400, as far as I know.'); assert.deepEqual(m.sent, [], 'and no model is asked for a sum that stands here');
});
test('the tablets of a week: what is marked, left out and not marked, each with its day, and never "not taken"', async () => {
  using l = await life(['I take the thyroid tablet at 6 am and the BP tablet at 9 am every day']); const day = async (w: string, s: string) => { l.to(w); return l.say(s); };
  await day('2027-01-05T09:10', 'I have taken the BP tablet'); await day('2027-01-05T09:11', 'I have taken the thyroid tablet'); await day('2027-01-06T09:12', 'I have taken the BP tablet'); await day('2027-01-07T09:12', 'Skip the BP tablet today');
  const ask = async (s: string) => (await day('2027-01-09T07:20', s)); const BP = 'BP tablet, marked: Tue 5 Jan, Wed 6 Jan. BP tablet, left out: Thu 7 Jan. BP tablet, not marked: Fri 8 Jan.', END = 'I cannot tell whether you took what is not marked.';
  assert.equal((await ask('Which tablets did I take this week?')).line, `Thyroid tablet, marked: Tue 5 Jan. Thyroid tablet, not marked: Wed 6 Jan, Thu 7 Jan, Fri 8 Jan, Sat 9 Jan. ${BP} ${END}`); assert.equal((await ask('Did I take the BP tablet in the last 7 days?')).line, `${BP} ${END}`);
  assert.match((await ask('Did I take the BP tablet last week?')).line!, /^BP tablet: nothing is on record for these days\. I cannot tell/); assert.match((await ask('Did I take the iron tablet this week?')).line!, /^I know of no iron tablet\./);
  // A day beside the week, or a week that is not known: which day is asked, as before.
  for (const s of ['Did I take the BP tablet this week on Tuesday?', 'Did I take the BP tablet the week before last week?']) assert.equal((await ask(s)).question?.text, 'Which day do you mean?', s);
});
