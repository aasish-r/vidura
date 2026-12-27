// What comes again is filed on the days that were said, and said back in full (issues 72 and 75, proposal 022). Each is held against the records of the weeks that follow, and not against the line. Tuesday 22 December 2026, 09:40.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';

function life() {
  const h = hands(), e = createEngine({ clock: () => Date.parse('2026-12-22T09:40:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay });
  const on = (n = 4) => [...new Set(e.store.between('2026-12-22', '2028-01-31').filter((x) => x.state !== 'skipped' && x.act === 'do').map((x) => x.when.start ?? x.when.day))].sort().slice(0, n);
  return { e, on, say: async (...a: Told[]) => { h.hear(...a); return e.say('that, please'); } };
}
const E = (what: string, m: Partial<Told> = {}): Told => ({ do: 'event', what, every: 'week', ...m }), T = (what: string, m: Partial<Told> = {}): Told => ({ do: 'task', what, every: 'week', ...m }), M = (what: string, sum: string, m: Partial<Told> = {}): Told => ({ do: 'spend', what, sum, every: 'month', ...m });
/** How it was said, for whoever reads this | the act | the first days in the records | what the line has to say */
const SAID: [string, Told, string[], RegExp][] = [
  ['Physio every Monday and Thursday at 5 pm', E('Physio', { on: [1, 4], time: '17:00' }), ['2026-12-24T17:00', '2026-12-28T17:00', '2026-12-31T17:00', '2027-01-04T17:00'], /Mon, Thu, weekly at 17:00/],
  ['Yoga every day at 7 am except Sunday', E('Yoga', { on: [1, 2, 3, 4, 5, 6], time: '07:00' }), ['2026-12-23T07:00', '2026-12-24T07:00', '2026-12-25T07:00', '2026-12-26T07:00', '2026-12-28T07:00'], /every day but Sunday/],
  ['Therapy every other Wednesday', E('Therapy', { on: [3], each: 2 }), ['2026-12-23', '2027-01-06', '2027-01-20'], /Wed, every 2 weeks/],
  ['Team call every Friday at 11 am, but not this Friday', E('Team call', { on: [5], day: '2027-01-01', time: '11:00' }), ['2027-01-01T11:00', '2027-01-08T11:00'], /every Friday at 11:00/],
  ['Put out the bins every Tuesday and Friday', T('Put out the bins', { on: [2, 5] }), ['2026-12-22', '2026-12-25', '2026-12-29'], /Tue, Fri, weekly/],
  ['Kathak every Saturday at 6 pm', E('Kathak', { on: [6], time: '18:00' }), ['2026-12-26T18:00', '2027-01-02T18:00'], /Saturday|Sat 26/],
  ['Call Amma every two weeks on Sunday at 10 am', T('Call Amma', { on: [0], each: 2, time: '10:00' }), ['2026-12-27T10:00', '2027-01-10T10:00', '2027-01-24T10:00'], /Sun, every 2 weeks at 10:00/],
  ['Water the ferns every 3 days', T('Water the ferns', { every: 'day', each: 3 }), ['2026-12-22', '2026-12-25', '2026-12-28'], /every 3 days/],
  ['Tuition every Tuesday and Thursday at 5 pm until 31 December', E('Tuition', { on: [2, 4], time: '17:00', until: '2026-12-31' }), ['2026-12-22T17:00', '2026-12-24T17:00', '2026-12-29T17:00', '2026-12-31T17:00'], /every Tuesday and Thursday, until Thu 31/],
  ['Water tax 1,200 every three months', M('Water tax', '1200', { each: 3 }), ['2026-12-22', '2027-03-22', '2027-06-22', '2027-09-22'], /₹1,200, Water tax, every 3 months/],
  ['Rent 22,000 every month on the 1st', M('Rent', '22000', { on: [1] }), ['2027-01-01', '2027-02-01', '2027-03-01'], /₹22,000, Rent, every month/],
  ['House insurance 9,000 every year on 4 January', M('House insurance', '9000', { every: 'year', day: '2027-01-04' }), ['2027-01-04', '2028-01-04'], /₹9,000, House insurance, every year, from Mon 4 Jan/],
  ['Paper bill 300 every two weeks', M('Paper bill', '300', { every: 'week', each: 2 }), ['2026-12-22', '2027-01-05', '2027-01-19'], /₹300, Paper bill, every 2 weeks/],
  ['Milk 60 every day except Sunday', M('Milk', '60', { every: 'week', on: [1, 2, 3, 4, 5, 6] }), ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-28'], /₹60, Milk, every day but Sunday/],
  ['Maid 500 every Monday and Friday', M('Maid', '500', { every: 'week', on: [1, 5] }), ['2026-12-25', '2026-12-28', '2027-01-01'], /₹500, Maid, every Monday and Friday/],
  ['Salary 90,000 comes on the 31st of every month', { do: 'receive', what: 'Salary', sum: '90000', every: 'month', on: [31] }, ['2026-12-31', '2027-01-31', '2027-02-28'], /₹90,000 in, Salary, every month/],
];
test('the days in the records are the days that were said, the line says all of them, and one Undo takes all of it back', async () => {
  const wrong: string[] = [];
  for (const [words, act, days, line] of SAID) { const { e, on, say } = life(), t = await say(act), got = on(days.length); if (got.join() !== days.join()) wrong.push(`${words}: ${got.join()} | ${t.line}`); if (!line.test(t.line ?? '')) wrong.push(`${words}: not said back: ${t.line}`); await e.run({ do: 'undo', change: t.change! }); if (on().length || e.store.things('rhythm').length) wrong.push(`${words}: something is left after the Undo`); }
  assert.deepEqual(wrong, []);
});
test('only one time is one time, and a last day ends what comes again on that day', async () => {
  const one = life(); await one.say({ do: 'event', what: 'Dentist', day: '2026-12-25', time: '14:00' }); assert.deepEqual([one.on(), one.e.store.things('rhythm').length], [['2026-12-25T14:00'], 0]); const { on, say } = life(); await say(E('Tuition', { on: [2, 4], time: '17:00', until: '2026-12-31' })); assert.equal(on(99).at(-1), '2026-12-31T17:00');
});
