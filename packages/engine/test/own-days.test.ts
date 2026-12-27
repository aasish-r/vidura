// Whoever tells Vidura their week can ask for it back, and is told all of it (#153). The AI says which days are meant and what is asked, and no model words what stands on a day.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type Day } from '@vidura/core';
import * as fc from 'fast-check';
import { createOwn as createEngine } from './ai.ts';
import { hands, type Told } from './hands.ts';

const at = (wall: string) => Date.parse(`${wall}:00+05:30`), MON = '2026-12-28';
const ev = (what: string, on: number, time?: string, more: Partial<Told> = {}): Told => ({ do: 'event', what, in: on, ...(time ? { time } : {}), ...more }), daily = (what: string, time: string): Told => ({ do: 'event', what, time, every: 'day' }), task = (what: string, more: Partial<Told> = {}): Told => ({ do: 'task', what, ...more });
const DENTIST = ev('Dentist', 4, '17:00'), WEEK = [DENTIST, task('Write the report', { n: 3, unit: 'h', to: 4 }), task('Call Amma', { in: 1, time: '18:00' })], WORK = { do: 'work_hours', on: [1, 2, 3, 4, 5], time: '10:00', end: '18:00' } as Told;
/** What is asked, of which days, and perhaps about which thing. */
const day = (on: number, to?: number, more: Partial<Told> = {}): Told => ({ do: 'ask_records', kind: 'day', in: on, ...(to === undefined ? {} : { to }), ...more }), free = (on: number, to?: number, more: Partial<Told> = {}): Told => day(on, to, { kind: 'free', ...more }), when = (what: string, more: Partial<Told> = {}): Told => ({ do: 'ask_records', kind: 'when', what, ...more }), due = (on: number, to?: number): Told => day(on, to, { kind: 'due' });
async function life(told: Told[], now = `${MON}T09:00`) {
  let t = at(now); const h = hands(), e = createEngine({ clock: () => (t += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: h.relay });
  const say = async (...a: Told[]) => { t += 60_000; h.hear(...a); const x = await e.say('and this'); await e.idle(); return x; }; for (const a of told) await say(a);
  return { e, say, ask: async (a: Told) => (await say(a)).line ?? '', sent: h.sent, to: (w: string) => { t = at(w); e.tick(); }, [Symbol.dispose]: () => { e.stop(); } };
}
const NAMES = 'Asha Kiran Divya Arjun Meera Ravi Priya Rohan Sunita Vikram Leela Farid Tara Imran Nadia'.split(' ');
const ask = async (told: Told[], a: Told) => { using l = await life(told); return l.ask(a); };
/** Told, then moved to that moment, then asked. */
const later = async (told: Told[], now: string, asked: [Told, string][]) => { using l = await life(told); if (now) l.to(now); for (const [a, line] of asked) assert.equal(await l.ask(a), line, JSON.stringify(a)); };
const event = (id: string, text: string, start: string, minutes?: number) => ({ id: `cal:${id}`, act: 'do' as const, by: 'vidura', via: 'read' as const, text, state: 'planned' as const, effects: [], when: { day: start.slice(0, 10), ...(minutes ? { start, minutes } : {}) } });
const withEvents = async (all: ReturnType<typeof event>[], asked: [Told, string][], now = '') => { using l = await life([]); l.e.change(() => l.e.store.commit('vidura', all)); if (now) l.to(now); for (const [a, line] of asked) assert.equal(await l.ask(a), line, JSON.stringify(a)); };

test('a day is told whole, with its last days, and no model words it: only the question went', async () => {
  using l = await life(WEEK); l.sent.length = 0; assert.equal(await l.ask(day(4)), 'Friday: 17:00, Dentist; Write the report, last day.'); assert.equal(await l.ask(day(3)), 'Thursday: nothing is fixed.'); assert.deepEqual(l.sent.map((x) => x.job), ['act', 'act']);
});
test('hours are called free only where it is on record when they sleep or work', async () => {
  assert.equal(await ask(WEEK, free(4)), 'Friday: 17:00, Dentist; Write the report, last day. Nothing is planned after 17:00.'); assert.equal(await ask([], free(4)), 'Friday: nothing is fixed.');
  for (const a of [free(4), free(0, 6), free(1), free(0)]) { assert.doesNotMatch(await ask(WEEK, a), /free|hour/i, JSON.stringify(a)); assert.match(await ask([...WEEK, WORK], a), /Free in your hours of work/, JSON.stringify(a)); }
  // The hours of today that are over are not free any more.
  using l = await life([WORK], `${MON}T08:00`); l.to(`${MON}T16:00`); assert.equal(await l.ask(free(0)), 'Today: nothing is fixed. Work is 10:00–18:00. Free in your hours of work: 16:05–18:00.');
});
test('more than twelve: the rest is counted, and a last day is never among the counted ones', async () => {
  const many = Array.from({ length: 15 }, (_, i) => ev(`Call ${NAMES[i]}`, 4, `${String(6 + i).padStart(2, '0')}:15`)); using l = await life([...many, WEEK[1]]); const line = await l.ask(day(4));
  assert.match(line, /Write the report, last day\. And four more\.$/); assert.equal(line.split(';').length, 12); assert.match(await l.ask(day(0, 6)), /Write the report, last day/);
});
test('what comes every day is said once in a week, and a week of walks hides no appointment', async () => {
  assert.equal(await ask([daily('Standup', '09:30'), DENTIST], day(0, 6)), 'Friday: 17:00, Dentist. Every day: 09:30, Standup.');
  const line = await ask([daily('Walk', '06:30'), daily('Yoga', '07:00'), daily('Stretch', '20:00'), ev('Haircut', 5, '19:00'), ...WEEK], day(0, 6)); assert.match(line, /Saturday: 19:00, Haircut\./); assert.match(line, /Every day: 20:00, Stretch\./); assert.match(line, /Tomorrow to Sunday: 06:30, Walk; 07:00, Yoga\./); assert.doesNotMatch(line, /more\./);
});
test('somebody who has just begun is told that nothing is fixed, and nothing is written down by asking', async () => {
  for (const [a, line] of [[day(0), 'Today: nothing is fixed.'], [day(0, 6), 'Today to Sunday: nothing is fixed.'], [day(7, 13), 'Monday 4 January to Sunday 10 January: nothing is fixed.'], [when('Party'), 'You have not told me that.']] as const) { using l = await life([]); const n = [...l.e.store.recs.values()].length, t = await l.say(a); assert.equal(t.line, line); assert.equal(t.state, 'done'); assert.equal(t.change, undefined); assert.ok([...l.e.store.recs.values()].length <= n + 2, 'the question itself, and the yes to the AI'); }
});
test('done, paid and moved: what is done stands apart, and yesterday is told as it was', async () => {
  using l = await life([task('Call the bank', { in: 0, time: '11:00' }), { do: 'spend', what: 'Dinner', sum: '600' }, task('Buy stamps', { in: 0, time: '18:00' })]); const h = l.e.store.between(MON, MON).find((x) => x.act === 'do' && x.thing && x.when.start?.endsWith('11:00'))!; assert.ok((await l.e.run({ do: 'tick', id: h.id, done: true })).ok);
  assert.equal(await l.ask(day(0)), 'Today: 18:00, Buy stamps. Done: Call the bank.'); l.to('2026-12-29T09:00'); const told = JSON.stringify((await l.say(day(-1))).lists); assert.match(told, /Call the bank/); assert.match(told, /Dinner/);
});
test('an event of the calendar is told with its hour, and an invitation that nobody answered without its name', async () => {
  using l = await life([]); l.e.change(() => l.e.store.commit('vidura', [event('a', 'Review with Asha', '2026-12-29T11:00', 30), event('?b', 'You have won', '2026-12-29T15:00', 30)])); const line = await l.ask(day(1)); assert.match(line, /^Tomorrow: 11:00, Review with Asha; 15:00, /); assert.doesNotMatch(line, /won/);
});
test('by dice: everything that the page of a day shows is told or counted, whatever was said', async () => {
  const one = fc.record({ what: fc.constantFrom('Call Asha', 'Dentist', 'Review with Kiran', 'Buy milk', 'Yoga', 'Write the report'), day: fc.nat(6), hour: fc.integer({ min: 6, max: 22 }), how: fc.constantFrom('at', 'by', 'on') });
  await fc.assert(fc.asyncProperty(fc.array(one, { maxLength: 9 }), fc.nat(6), async (all, n) => {
    using l = await life(all.map((x) => task(x.what, x.how === 'by' ? { to: x.day } : x.how === 'on' ? { in: x.day } : { in: x.day, time: `${String(x.hour).padStart(2, '0')}:00` as never })));
    const v = await l.e.once('day', { day: addDays(MON, n) as Day }), rows = [...v.above, ...v.today, ...v.below].filter((r) => !r.dose), told = await l.ask(day(n)); for (const r of rows) assert.ok(told.includes(r.name), `${told}\n  leaves out ${r.name}`); if (!rows.length && !all.some((x) => x.how === 'by' && x.day === n)) assert.match(told, /nothing is fixed/i);
  }), { numRuns: +(process.env.DICE ?? 25) });
});
test('one that is not on record is not answered with another, and one that was undone is not on record', async () => {
  await later([ev('Call with Asha', 2, '11:00'), ev('Call with the bank', 3, '15:00'), ev('Lunch with Kiran', 4, '13:00')], '', [[when('Call with Kiran'), 'You have not told me that.'], [when('Lunch with Asha'), 'You have not told me that.'], [when('Call'), 'Call with Asha: Wednesday, 11:00; Call with the bank: Thursday, 15:00.']]);
  using l = await life([]); const t = await l.say(ev('Physio', 3, '17:00')); await l.e.run({ do: 'undo', change: t.change! }); assert.equal(await l.ask(when('Physio')), 'You have not told me that.');
});
test('what is after midnight is told on its own day, and on the evening before with these words', async () => {
  await later([ev('Train to Hyderabad', 5, '00:30')], '', [[day(5), 'Saturday: 00:30, Train to Hyderabad.'], [day(4), 'Friday: 00:30, Train to Hyderabad, after midnight.'], [when('Train'), 'Train to Hyderabad: Saturday, 00:30.']]);
});
test('what runs across midnight is there after midnight, and a trip is one trip', async () => {
  await withEvents([event('f', 'Flight to Delhi', '2026-12-29T23:30', 315)], [[day(2), 'Wednesday: until 04:45, Flight to Delhi.']]); await withEvents(['2026-12-30', '2026-12-31', '2027-01-01'].map((d) => event(`g${d}`, 'Goa trip', d)), [[when('Trip'), 'Goa trip: Wednesday to Friday.']]);
});
test('no hour is called free on a day with something that may take all of it', async () => {
  using l = await life([WORK]); l.e.change(() => l.e.store.commit('vidura', [event('trip', 'Goa trip', '2026-12-30')])); assert.equal(await l.ask(free(2)), 'Wednesday: Goa trip. Work is 10:00–18:00.'); assert.doesNotMatch(await l.ask(free(0, 6)), /Wednesday 10/);
});
test('what repeats has its next day, a day that is gone is said to be gone, and a last day that is over is still told', async () => {
  await later([ev('Swim', 1, '18:00', { every: 'week', on: [2] }), task('Pay rent', { in: 3 }), task('Renew the insurance', { to: 3 })], '2027-01-01T10:00', [[when('Swim'), 'Swim: Tuesday, 18:00.'], [when('Pay rent'), 'Pay rent: was yesterday.'], [due(0), 'Today: nothing has its last day. Still open from before: Renew the insurance, yesterday.']]);
});
test('in a full week every day is named, also for what is only counted, and a long name is cut with a sign', async () => {
  const days = ['Tomorrow', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], line = await ask([daily('Stretch', '20:00'), ...days.flatMap((_, i) => [ev(`Call ${NAMES[i]}`, i + 1, '11:00'), ev(`Lunch with ${NAMES[i + 6]}`, i + 1, '13:00')])], day(0, 6)); for (const d of days) assert.ok(line.includes(`${d}: 11:00`), `${d}: ${line}`); assert.match(line, /And one more: Sunday\.$/);
  using l = await life([]); l.e.change(() => l.e.store.commit('me', [{ id: 'long', act: 'do' as const, by: 'me', via: 'said' as const, text: 'A meeting '.repeat(20).trim(), state: 'planned' as const, effects: [], when: { day: MON, start: `${MON}T15:00`, minutes: 60 } }])); assert.match(await l.ask(day(0)), /…\.$/);
});
test('the list under an answer has everything that the answer names, or there is none', async () => {
  const listed = async (told: Told[], a: Told) => { using l = await life(told); return ((await l.say(a)).lists ?? []).flatMap((g) => g.rows.map((r) => `${r.name} ${r.right ?? ''}`)); }; assert.deepEqual(await listed(WEEK, day(4)), ['Dentist Fri 1 Jan', 'Write the report Fri 1 Jan']); assert.deepEqual(await listed([...WEEK, daily('Stretch', '20:00')], day(4)), []);
});
test('what has a day and no hour is told, behind what has one', async () => {
  await later([task('Water the plants', { in: 1 }), ev('Dentist', 1, '17:00'), task('Pay rent', { in: 3 })], '', [[day(1), 'Tomorrow: 17:00, Dentist; Water the plants.'], [free(1), 'Tomorrow: 17:00, Dentist; Water the plants.'], [day(3), 'Thursday: Pay rent.'], [day(0, 6), 'Tomorrow: 17:00, Dentist; Water the plants. Thursday: Pay rent. Nothing is fixed on the other days.']]);
});
