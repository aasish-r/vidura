// The card of a medicine is asked before anything rings (#192). What becomes of it when nobody answers, when the answer comes late, and when it is a no: it is never silent, and no dose is filed of a day that is over.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life as begin } from './acted.ts';
import { isDose } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { agenda } from './medicines.ts';
import { hearing, type Said } from './read-as.ts';

const ms = (day: string, at: string) => Date.parse(`2026-12-${day}T${at}:00+05:30`), ist = (at: number) => new Date(at + 19_800_000).toISOString().slice(8, 16), RIGHT = [{ key: 'm1' }];
/** A Tuesday, ten in the morning. */
async function life() {
  const t = { now: ms('22', '10:00') }, h = hearing(), e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const asks = async () => (await agenda(e)).entries.filter((x) => x.about?.startsWith('hour@')), rings = async () => (await agenda(e)).entries.filter((x) => x.about?.startsWith('dose@') && x.id.endsWith('/0') && !x.after).map((x) => ist(x.at)), doses = () => e.store.between('2026-12-20', '2026-12-31').filter((x) => x.act === 'do' && isDose(e.store, x)).map((x) => `${x.when.start!.slice(8)} ${x.state}`);
  return { e, h, asks, rings, doses, to: (day: string, at: string) => { t.now = ms(day, at); }, say: (...acts: Said[]) => h.say(e, 'said', ...acts), right: (turn: string) => e.run({ do: 'medicines', turn, rows: RIGHT }) };
}
const pill = (name: string, time: string | undefined, more: Partial<Said> = {}): Said => ({ do: 'med_set', name, every: 'day', ...(time ? { times: [time as `${number}:${number}`] } : {}), ...more }), FIVE = pill('Azithral', '14:00', { day: '2026-12-22', until: '2026-12-26' }), WEEKS = pill('Methotrexate', '09:00', { every: 'week', each: 2, on: [3], day: '2026-12-23' });

test('a card that nobody answers is brought up once, no later than the first dose, and names nothing on a locked screen', async () => {
  for (const [act, at] of [[FIVE, '22T14:00'], [pill('Azithral', '21:00'), '22T18:00'], [WEEKS, '22T18:00'], [pill('Korvanil', undefined), '22T18:00']] as const) {
    const l = await life(), t = await l.say(act); assert.equal(t.state, 'asking'); const all = await l.asks(); if (at !== '22T18:00') assert.deepEqual(all.map((x) => ist(x.at)), [at], act.name); assert.equal(all.length, 1, act.name); assert.ok(ist(all[0].at) <= '23T09:00', act.name); assert.doesNotMatch(`${all[0].title} ${all[0].locked}`, /azithral|methotrexate|korvanil/i); assert.match(all[0].locked, /I have a question about it/); assert.deepEqual([l.doses(), await l.rings()], [[], []], 'and nothing rings as if it had been said to be right');
  }
  const evening = await life(); evening.to('22', '22:00'); await evening.say(WEEKS); assert.equal(ist((await evening.asks())[0].at), '23T09:00', 'and not at ten, after it');
});
test('"Right" and "Leave it" take it off the screen, and what is right rings as the card said', async () => {
  for (const right of [true, false]) { const l = await life(), t = await l.say(FIVE), [x] = await l.asks(); assert.ok((right ? await l.right(t.id) : await l.e.run({ do: 'choose', turn: t.id, key: 'leave' })).ok); const a = await agenda(l.e); assert.deepEqual(await l.asks(), []); assert.ok(a.over.includes(x.about!)); assert.deepEqual(await l.rings(), right ? ['22', '23', '24', '25', '26'].map((d) => `${d}T14:00`) : []); }
  const gone = await life(), t = await gone.say(FIVE); await gone.e.run({ do: 'forget', id: t.id }); assert.deepEqual(await gone.asks(), [], 'forgotten, nothing is brought up');
});
test('a "Right" that comes late: days that are over are not filed, and the weeks are counted as they were said', async () => {
  const late = async (act: Said, day: string, at: string) => { const l = await life(), t = await l.say(act); l.to(day, at); return { l, done: await l.right(t.id) }; }, days = (...d: string[]) => d.map((x) => `${x}T14:00 planned`);
  assert.deepEqual((await late(FIVE, '24', '10:00')).l.doses(), days('24', '25', '26'));
  const over = await late(FIVE, '28', '10:00'); assert.equal(over.done.ok, false); assert.deepEqual(over.l.doses(), []); assert.equal((await (await late(WEEKS, '29', '10:00')).l.rings())[0], '06T09:00', 'the 23rd and then the 6th was what the card said');
});
test('"Right" some minutes after the first hour: five doses are five, and the first of them is due today', async () => {
  const l = await life(), t = await l.say(FIVE); l.to('22', '14:05'); assert.ok((await l.right(t.id)).ok); assert.deepEqual(l.doses(), ['22', '23', '24', '25', '26'].map((d) => `${d}T14:00 planned`)); assert.deepEqual(await l.rings(), ['23', '24', '25', '26'].map((d) => `${d}T14:00`), 'and what rings next is tomorrow\'s');
  // It is one like any other: it can be marked, and taken back with the card.
  const first = l.e.store.between('2026-12-22', '2026-12-22').find((x) => x.act === 'do' && isDose(l.e.store, x))!; assert.ok((await l.e.run({ do: 'tick', id: first.id, done: true })).ok); assert.equal(l.doses()[0].slice(-4), 'done');
});
test('a "Right" that comes late takes only the hours that were still to come when it was said', async () => {
  const after = async (act: Said, day: string, at: string, rows?: object[]) => { const l = await life(), t = await l.say(act); l.to(day, at); assert.ok((await (rows ? l.e.run({ do: 'medicines', turn: t.id, rows: rows as never }) : l.right(t.id))).ok); return l.doses().filter((x) => x.endsWith(' planned')).slice(0, 3).map((x) => x.slice(0, 8)); }, two = (more: Partial<Said>): Said => ({ do: 'med_set', name: 'Metformin', every: 'day', times: ['14:00', '20:00'], ...more });
  assert.deepEqual(await after(two({}), '22', '14:05'), ['22T14:00', '22T20:00', '23T14:00'], 'the evening one is not left out for it');
  assert.deepEqual(await after(pill('Azithral', '09:00'), '22', '10:05'), ['23T09:00', '24T09:00', '25T09:00'], 'nine was over when it was said at ten');
  assert.deepEqual(await after(pill('Azithral', '09:00'), '23', '09:10'), ['23T09:00', '24T09:00', '25T09:00'], 'and the next morning it was still to come');
  assert.deepEqual(await after(pill('Azithral', '14:00', { each: 2 }), '22', '14:05'), ['22T14:00', '24T14:00', '26T14:00'], 'every second day is counted as the card said');
  assert.deepEqual(await after(pill('Azithral', '14:00', { day: '2026-12-22', until: '2026-12-22' }), '22', '14:05'), ['22T14:00'], 'one single dose');
  assert.deepEqual(await after(pill('Azithral', '14:00', { every: 'week', on: [3] }), '22', '14:05'), ['23T14:00', '30T14:00'], 'a Tuesday is no Wednesday');
  assert.deepEqual(await after(pill('Azithral', '14:00', { day: '2026-12-24' }), '22', '14:05'), ['24T14:00', '25T14:00', '26T14:00'], 'a first day that was said stands');
  assert.deepEqual(await after(pill('Azithral', '18:00'), '22', '14:05', [{ key: 'm1', times: ['13:00'] }]), ['23T13:00', '24T13:00', '25T13:00'], 'an hour that was put in now, and is over, begins tomorrow');
});
test('two hours of one medicine fall on the same days, and an hour of today that has passed takes tonight\'s with it only where it is not every day\'s', async () => {
  const two = (more: Partial<Said>): Said => ({ do: 'med_set', name: 'Metformin', times: ['08:00', '20:00'], ...more }), got = async (more: Partial<Said>) => { const l = await life(), t = await l.say(two(more)); assert.ok((await l.right(t.id)).ok); return l.rings(); };
  for (const [more, days] of [[{ every: 'day', each: 2, day: '2026-12-23' }, ['23', '23', '25', '25']], [{ every: 'week', each: 2, on: [3], day: '2026-12-23' }, ['23', '23', '06', '06']], [{ every: 'week', on: [1] }, ['28', '28', '04', '04']]] as [Partial<Said>, string[]][]) assert.deepEqual((await got(more)).slice(0, 4), days.map((d, i) => `${d}T${i % 2 ? '20' : '08'}:00`), JSON.stringify(more));
  assert.equal((await got({ every: 'day' }))[0], '22T20:00', 'tonight is not left out because this morning has passed');
});
test('a question of the AI about something that they asked to be reminded of is brought up as well, once, and is over with its answer', async () => {
  const l = await life(); l.h.next(); l.h.more({ sure: false, ask: 'This Thursday, or the next?', options: ['This one', 'The next'] }); const t = await l.e.say('Remind me on Thursday at 5 pm to call Kiran'); assert.equal(t.state, 'asking'); const all = await l.asks(); assert.deepEqual(all.map((x) => ist(x.at)), ['22T18:00']); assert.doesNotMatch(all[0].locked, /Kiran/);
  l.h.next({ do: 'task', what: 'Call Kiran', day: '2026-12-24', time: '17:00' }); await l.e.run({ do: 'choose', turn: t.id, key: 's1' }); assert.deepEqual(await l.asks(), []); assert.ok((await agenda(l.e)).entries.some((x) => ist(x.at) === '24T17:00'));
  // Nobody asked to be reminded: it stands on the day, and nothing rings.
  const m = await life(); m.h.next(); m.h.more({ sure: false, ask: 'Who paid?', options: ['I did', 'Kiran'] }); assert.equal((await m.e.say('Dinner with Kiran, 900')).state, 'asking'); assert.deepEqual(await m.asks(), []);
});
test('the notice about a card without an hour does not name the medicine, and none of its words, locked or open', async () => {
  const l = await begin('2026-12-17T10:00'); await l.asks('Zorv in the evening', [{ do: 'med_set', name: 'Zorv', what: 'in the evening' }], { sure: false }); const all = (await l.agenda()).entries.map((x) => `${x.title} ${x.locked}`); assert.ok(all.length); for (const x of all) assert.match(x, /^One thing needs an answer /);
});
