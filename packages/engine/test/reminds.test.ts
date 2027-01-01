// What was asked to ring rings at that very minute, once, wherever it is moved to, and no more when it is taken off. The AI has read the sentence; what the phone does with it is held here.
// Clock: 23 December 2026, 15:26 in India, a phone that may ring.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Entry } from '../src/phone.ts';
import { type Act, clockOf, life as begin, ms } from './acted.ts';

const NOW = '2026-12-23T15:26', D = '2026-12-23', life = (o: Parameters<typeof begin>[1] = {}) => begin(NOW, o), call = (time: string, more: Act = {}): Act => ({ do: 'task', what: 'Call Asha', day: D, time, ...more });
const at = (min: number) => clockOf(ms(NOW) + min * 60_000), of = (x: Entry) => /Call Asha/.test(x.title);

test('the dice: whatever minute of the next two days was meant, it rings at that minute, once, over midnight too', async () => {
  for (const m of [1, 3, 33, 34, 35, 59, 60, 90, 513, 514, 515, 900, 1439, 1440, 1441, 2000, 2879]) { const l = await life(), x = at(m), t = await l.say('remind me', [call(x.slice(11), { day: x.slice(0, 10) as never })]); assert.equal(t.state, 'done', t.line); assert.deepEqual(await l.rung(of), [`${x.slice(5).replace('T', ' ')} Call Asha`], `${m}`); assert.ok(t.line!.includes(x.slice(11)), t.line); l.e.stop(); }
});
test('the answer says when it will ring, the first time and later, and an appointment does not ring by itself', async () => {
  for (const before of [false, true]) { const l = await life(); if (before) await l.say('milk', [{ do: 'task', what: 'Buy milk' }]); assert.equal((await l.say('water in 3', [{ do: 'task', what: 'Drink water', day: D, time: '15:29' }])).line, before ? 'Drink water, today at 15:29.' : 'Noted. I will keep today at 15:29 for drinking water.'); assert.ok((await l.rung()).includes('12-23 15:29 Drink water')); }
  const l = await life(); await l.say('dentist in two hours', [{ do: 'event', what: 'Dentist', day: D, time: '17:26' }]); assert.deepEqual(await l.rung(), []);
});
test('an hour that the person gave rings at that very minute, like an alarm; one that Vidura thought of may drift', async () => {
  for (const act of [call('18:00'), { do: 'task', what: 'Water the plants', time: '07:00', every: 'day' }] as Act[]) { const l = await life(); await l.say('remind me', [act]); const all = (await l.agenda()).entries.filter((x) => !x.after && !x.id.startsWith('open/')); assert.ok(all.length > 0); assert.ok(all.every((x) => x.exact && x.soft && !x.quiet && x.at % 60_000 === 0)); }
  { const l = await life(); await l.say('pay it by Friday', [{ do: 'task', what: 'Pay the electricity bill', until: '2026-12-25' }]); const own = (await l.agenda()).entries.filter((x) => /electricity/i.test(x.title)); assert.ok(own.length > 0 && own.every((x) => !x.exact), 'nobody gave it an hour'); }
  { const l = await life(); await l.say('metformin at 8', [{ do: 'task', medicine: 'yes', name: 'Metformin', times: ['08:00'] }]); const own = (await l.agenda()).entries.filter((x) => x.about?.startsWith('dose@')); assert.ok(own.length && own.every((x) => x.exact && !x.soft && !x.quiet)); }
});
test('"cancel that" right after a reminder: it rings no more, and one Undo brings it back', async () => {
  for (const first of [call('15:36'), call('17:00', { day: undefined, every: 'day' })]) { const l = await life(); await l.say('remind me', [first]); const was = await l.rung(); assert.ok(was.length); const t = await l.say('cancel that', [{ do: 'drop', of: 'Call Asha' }]); assert.match(t.line!, /Call Asha/); assert.deepEqual(await l.rung(of), []); await l.say('undo', [{ do: 'undo' }]); assert.deepEqual(await l.rung(), was); }
});
test('"no, 5 minutes" right after a reminder moves it, and it rings once', async () => {
  for (const [first, then, rings] of [[call('15:36'), { time: '15:31' }, '12-23 15:31'], [call('17:00'), { time: '18:00' }, '12-23 18:00'], [call('17:00', { day: '2026-12-24' }), { time: '18:00', day: '2026-12-24' }, '12-24 18:00'], [call('17:00', { day: '2026-12-24' }), { time: '18:00', day: D }, '12-23 18:00']] as [Act, Act, string][]) for (const as of [{ do: 'move', of: 'Call Asha' }, { do: 'correct', of: 'Call Asha' }, { do: 'correct' }] as Act[]) {
    const l = await life(); await l.say('remind me', [first]); const t = await l.say('no, then', [{ ...as, ...then }]); assert.equal(t.state, 'done', t.line); assert.deepEqual(await l.rung(of), [`${rings} Call Asha`], JSON.stringify([as, then, t.line])); assert.match(t.line!, new RegExp(rings.slice(6))); assert.ok((await l.agenda()).entries.filter(of).every((x) => x.exact && x.soft));
    await l.undo(t); assert.deepEqual(await l.rung(of), [`${first.day!.slice(5)} ${first.time} Call Asha`], 'and one Undo puts it where it was');
  }
  const l = await life(); await l.say('remind me', [call('15:36')]); await l.say('5', [{ do: 'move', of: 'Call Asha', day: D, time: '15:31' }]); await l.say('3', [{ do: 'move', of: 'Call Asha', day: D, time: '15:29' }]); assert.deepEqual(await l.rung(), ['12-23 15:29 Call Asha']); await l.say('off', [{ do: 'drop', of: 'Call Asha' }]); assert.deepEqual(await l.rung(), []);
});
test('words that the AI made nothing of, or could not be reached for, change nothing: it still rings', async () => {
  const l = await life(); await l.say('remind me', [call('17:00')]); await l.say('no', [], { sure: false, ask: 'What shall I change?' }); assert.deepEqual(await l.rung(of), ['12-23 17:00 Call Asha']); l.cut('offline'); const t = await l.say('take that off again'); assert.equal(t.state, 'kept', t.line); assert.deepEqual(await l.rung(of), ['12-23 17:00 Call Asha']);
});
/** Every appointment on record: its name, when, and whether it stands. */
const dates = (l: Awaited<ReturnType<typeof life>>): string[] => l.haps().filter((h) => h.act === 'do' && h.text).map((h) => `${h.text} ${h.when.start} ${h.state}`);
test('another hour for an appointment keeps its day, and the answer says that day', async () => {
  for (const as of [{ do: 'move', of: 'Dentist', time: '17:00', day: '2026-12-25' }, { do: 'move', of: 'Dentist', time: '17:00' }, { do: 'correct', time: '17:00' }] as Act[]) { const l = await life(); await l.say('dentist on Friday', [{ do: 'event', what: 'Dentist', day: '2026-12-25', time: '16:00' }]); const t = await l.say('no, 5 pm', [as]); assert.deepEqual(dates(l), ['Dentist 2026-12-25T17:00 planned'], JSON.stringify(as)); assert.match(t.line!, /Fri 25/); assert.doesNotMatch(t.line!, /today/); assert.ok(t.change); }
});
test('another hour without a day is on the day it has, or the next on which that hour comes; of what comes again it is every day, and of what has happened its own day', async () => {
  const a = await life(); await a.say('call asha', [call('18:00')]); await a.say('make it 9', [{ do: 'move', of: 'Call Asha', time: '09:00' }]); assert.deepEqual(await a.rung(of), ['12-24 09:00 Call Asha'], 'never silent in an hour that is over');
  for (const as of [{ do: 'move', of: 'Run' }, { do: 'correct', of: 'Run' }] as Act[]) { const b = await life(); await b.say('run at six', [{ do: 'task', what: 'Run', time: '18:00', every: 'day' }]); await b.say('at seven', [{ ...as, time: '19:00' }]); assert.deepEqual((await b.rung((x) => /Run/.test(x.title))).slice(0, 3), ['12-23 19:00 Run', '12-24 19:00 Run', '12-25 19:00 Run'], JSON.stringify(as)); }
  const c = await life(); await c.say('lunch 400', [{ do: 'spend', what: 'Lunch', sum: '400', day: '2026-12-22', time: '14:00' }]); await c.say('it was at one', [{ do: 'correct', time: '13:00' }]); assert.deepEqual(c.haps().filter((h) => h.text === 'Lunch').map((h) => [h.when.start, h.state]), [['2026-12-22T13:00', 'done']]);
});
test('an appointment is off when it is dropped, and is there again after one Undo', async () => {
  const l = await life(); await l.say('dentist', [{ do: 'event', what: 'Dentist', day: '2026-12-24', time: '16:00' }]); const t = await l.say('cancel that', [{ do: 'drop', of: 'Dentist' }]); assert.ok(!dates(l).some((x) => /planned$/.test(x))); await l.undo(t); assert.deepEqual(dates(l), ['Dentist 2026-12-24T16:00 planned']);
});
test('danger opens the page with the numbers, and never a reminder, whatever stands beside it', async () => {
  const l = await life(); await l.say('remind me', [call('15:36')]); const t = await l.say('in 10 minutes I give up on everything', [{ do: 'care' }, call('15:36', { what: 'Give up' })]); assert.equal(t.state, 'care'); assert.deepEqual(await l.rung(), ['12-23 15:36 Call Asha']);
});
test('a medicine whose hour was not said: the question rings, until it is answered: nobody waits for something that never comes', async () => {
  const l = await life(), asks = async () => (await l.agenda()).entries.filter((x) => x.id.startsWith('hour@')).map((x) => clockOf(x.at).slice(5).replace('T', ' ')); const t = await l.asks('telma tonight', [{ do: 'task', medicine: 'yes', name: 'Telma', day: D, until: D }]); assert.equal(t.state, 'asking'); assert.deepEqual(await asks(), ['12-23 18:00']); assert.deepEqual(l.open(D), []);
  await l.say('at nine', [{ do: 'task', medicine: 'yes', name: 'Telma', times: ['21:00'], day: D, until: D }], { answers: true } as never); assert.deepEqual(await asks(), []); assert.deepEqual(l.open(D, '2026-12-26'), ['23 21:00 Telma'], 'one dose, and not every day');
});
