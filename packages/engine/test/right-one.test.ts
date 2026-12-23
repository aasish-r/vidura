// "Cancel lunch with Divya" never cancels Asha's, "No yoga next week" never ends yoga, and a yoga that is moved is the one that was named. What the answer says is what stands afterwards (#75, 11 to 13).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';

type Said = [string, Record<string, string>];
/** Monday 28 December 2026, noon in India. The reading of each sentence is given by hand, as a model would give it. */
async function person() {
  let acts: object[] = []; const blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
  const e = createEngine({ clock: () => Date.parse('2026-12-28T12:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: (async (job: string) => job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }) as never }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async ([words, act]: Said) => { acts = [{ ...blank, ...act }]; return e.say(words); }, days = (name = 'Yoga') => e.ctx().s.between('2026-12-28', '2027-02-10').filter((h) => h.act === 'do' && h.state === 'planned' && (h.text ?? e.store.find(h.thing)?.name) === name).map((h) => h.when.day.slice(5));
  return { e, say, days };
}
const YOGA: Said = ['Yoga every Wednesday at 7', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly' }], ALL = ['12-30', '01-06', '01-13', '01-20', '01-27', '02-03', '02-10'];
const no = (words: string, more: Record<string, string>): Said => [words, { do: 'drop', what: 'yoga', ...more }], move = (words: string, more: Record<string, string>): Said => [words, { do: 'move', what: 'yoga', ...more }];

test('"no yoga" with a time of its own takes off those days and leaves the rest', async () => {
  for (const [s, left, line] of [
    [no('No yoga next week', { day: 'next-week' }), ALL.filter((d) => d !== '01-06'), 'Yoga is off next week.'], [no('No yoga in January', { day: '2027-01' }), ['12-30', '02-03', '02-10'], 'Yoga is off January 2027.'],
    [no('No yoga until 10 January', { until: '2027-01-10' }), ALL.slice(2), 'Yoga is off until Sun 10 Jan.'], [no('No yoga on Wednesday', { day: 'wed' }), ALL.slice(1), 'Yoga is off Wed 30.'],
    [no('No yoga from January', { day: '2027-01' }), ['12-30'], 'Yoga is off from January 2027 on.'], [no('Stop yoga', {}), [], 'Yoga is off.'],
  ] as const) { const { say, days, e } = await person(); await say(YOGA); const t = await say(s as Said); assert.deepEqual(days(), left, s[0]); assert.equal(t.line, line, s[0]); await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(days(), ALL, `${s[0]}, and back`); e.stop(); }
});
test('no yoga on a day that has none: nothing changes, and the line says so', async () => {
  const { say, days } = await person(); await say(YOGA); const t = await say(no('No yoga tomorrow', { day: 'tomorrow' })); assert.equal(t.line, 'Yoga is not in your day Tue 29. I changed nothing.'); assert.equal(t.change, undefined); assert.deepEqual(days(), ALL);
  await say(['Dentist on 20 January at 4', { do: 'event', what: 'dentist', day: '2027-01-20', time: '16:00' }]); assert.match((await say(['No dentist next week', { do: 'drop', what: 'dentist', day: 'next-week' }])).line!, /not in your day next week/); assert.deepEqual(days('Dentist'), ['01-20']);
});
test('the yoga that was named is moved, and no other one', async () => {
  const one = await person(); await one.say(YOGA); await one.say(move('Move yoga on 6 January to Thursday 7 January', { day: '2027-01-07' })); assert.deepEqual(one.days(), ['12-30', '01-07', ...ALL.slice(2)]);
  const two = await person(); await two.say(YOGA); await two.say(move('Move yoga on 6 January to 8 pm', { day: '2027-01-06', time: '20:00' })); assert.deepEqual(two.days(), ALL); assert.equal(two.e.ctx().s.between('2027-01-06', '2027-01-06').find((h) => h.act === 'do')!.when.start, '2027-01-06T20:00');
  const next = await person(); await next.say(YOGA); await next.say(move('Move yoga to Thursday', { day: 'thu' })); assert.deepEqual(next.days(), ['12-31', ...ALL.slice(1)]);
  const none = await person(); await none.say(YOGA); const t = await none.say(move('Move yoga on 5 January to 7 January', { day: '2027-01-07' })); assert.match(t.line!, /not in your day Tue 5 Jan\. I changed nothing/); assert.deepEqual(none.days(), ALL);
});
test('which yoga goes to a day two weeks from now is asked, and the answer moves that one', async () => {
  for (const [key, left] of [['o1', ['01-06', '01-07', ...ALL.slice(2)]], ['o2', ['12-30', '01-07', ...ALL.slice(2)]]] as const) {
    const { e, say, days } = await person(); await say(YOGA); const t = await say(move('Move yoga to 7 January', { day: '2027-01-07' })); assert.deepEqual(t.question?.options.map((o) => o.label), ['Yoga, Wed 30', 'Yoga, Wed 6 Jan']); assert.deepEqual(days(), ALL); await e.run({ do: 'choose', turn: t.id, key }); assert.deepEqual(days(), left);
  }
});
const LUNCH: Said = ['Lunch with Asha on Friday at 1', { do: 'event', what: 'lunch with Asha', who: 'Asha', day: 'fri', time: '13:00' }], CALL: Said = ['Call Kiran Rao tomorrow at 6 pm', { do: 'task', what: 'call Kiran Rao', who: 'Kiran Rao', day: 'tomorrow', time: '18:00' }];
test('somebody else was named: what was found is offered, and nothing is cancelled, ticked or moved', async () => {
  for (const [first, then, name] of [[LUNCH, ['Cancel lunch with Divya', { do: 'drop', what: 'lunch with Divya', who: 'Divya' }], 'Lunch with Asha'], [LUNCH, ['cancel lunch with divya', { do: 'drop', what: 'lunch with divya' }], 'Lunch with Asha'], [LUNCH, ['Move lunch with Divya to Saturday', { do: 'move', what: 'lunch', who: 'Divya', day: 'sat' }], 'Lunch with Asha'],
    [CALL, ['Called Kiran Shah', { do: 'done', what: 'call Kiran Shah', who: 'Kiran Shah' }], 'Call Kiran Rao']] as [Said, Said, string][]) {
    const { e, say, days } = await person(); await say(first); const was = days(name); assert.equal(was.length, 1); const t = await say(then); assert.ok(t.question, then[0]); assert.deepEqual(days(name), was, then[0]); const o = t.question!.options.find((x) => x.label.startsWith(name)); assert.ok(o, then[0]); await e.run({ do: 'choose', turn: t.id, key: o!.key }); assert.notDeepEqual(days(name), was, 'and a tap on it does it'); e.stop();
  }
});
test('the one that was meant is still found by half a name, by another ending, or by nobody\'s name', async () => {
  for (const [first, then, name] of [[LUNCH, ['Cancel lunch with Asha', { do: 'drop', what: 'lunch with Asha', who: 'Asha' }], 'Lunch with Asha'], [LUNCH, ["Cancel Asha's lunch", { do: 'drop', what: "Asha's lunch", who: 'Asha' }], 'Lunch with Asha'], [LUNCH, ['Cancel lunch', { do: 'drop', what: 'lunch' }], 'Lunch with Asha'], [CALL, ['Called Kiran', { do: 'done', what: 'call Kiran', who: 'Kiran' }], 'Call Kiran Rao'],
    [['Dinner with Asha on Friday at 8', { do: 'event', what: 'dinner', who: 'Asha', day: 'fri', time: '20:00' }], ['Cancel dinner with Asha', { do: 'drop', what: 'dinner', who: 'Asha' }], 'Dinner']] as [Said, Said, string][]) {
    const { e, say } = await person(); await say(first); const t = await say(then); assert.equal(t.question, undefined, `${then[0]}: ${t.question?.text}`); assert.ok(t.change, `${then[0]}: ${t.line}`); const left = e.ctx().s.between('2026-12-28', '2027-01-10').filter((h) => h.act === 'do' && h.state === 'planned' && (h.text ?? e.store.find(h.thing)?.name)?.startsWith(name)); assert.equal(left.length, 0, then[0]); e.stop();
  }
});
