// The calendar turns at midnight and a day as lived at four. Every line that names a day is read at the four clocks where the two come apart or meet
// again, so that it never depends on the hour at which somebody runs the tests (issue 54).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFormat, spoken, spokenAt } from '../src/format.ts';
import { createOwn as createEngine } from './ai.ts';
import { ALL } from './every-view.ts';
import { mind, type Says } from './hears.ts';
import { isMemory, memories } from '@vidura/core';

const ZONE = 'Asia/Kolkata', at = (w: string): number => Date.parse(`${w}:00+05:30`);
/** The night from Thursday 17 to Friday 18 December. `was`: how a thing is called that was done two minutes before; `day`: the day as lived. */
const CLOCKS = [{ now: '2026-12-18T00:18', was: 'today', day: '2026-12-17' }, { now: '2026-12-18T03:59', was: 'today', day: '2026-12-17' }, { now: '2026-12-18T04:00', was: 'yesterday', day: '2026-12-18' }, { now: '2026-12-18T12:00', was: 'today', day: '2026-12-18' }] as const;
const act = (verb: Says['do'], more: Says = {}): Says => ({ do: verb, ...more });
function life(from: string) {
  const l = { time: at(from) }, ai = mind();
  const e = createEngine({ clock: () => l.time, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: ZONE, locale: 'en-IN', relay: ai.relay });
  return { e, set: (w: string) => { l.time = at(w); }, back: (minutes: number) => { l.time -= minutes * 60_000; }, say: (text: string, a: Says) => { ai.next([a]); return e.say(text); } };
}
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

for (const { now, was, day } of CLOCKS) {
  test(`at ${now.slice(11)}, what was done two minutes ago was done ${was}, on every page`, async () => {
    const l = life(now), { e } = l; await e.run({ do: 'connect', source: 'model', on: true }); l.back(2);
    await l.say('Remind me to water the plants', act('task', { what: 'Water the plants' })); await l.say('Remember that Asha likes mangoes', act('remember', { what: 'Asha likes mangoes' })); await l.say('Paid 600 for dinner', act('spend', { what: 'Dinner', sum: '600' }));
    await e.run({ do: 'write', text: 'The blue tiles\n\nNot the green ones' }); const task = e.store.things('task')[0], note = e.store.things('note').find((t) => !isMemory(t))!, fact = memories(e.store).find((t) => /mangoes/.test(t.name))!; assert.ok(task && note && fact);
    await e.run({ do: 'tick', id: task.id, done: true }); l.set(now); assert.equal(e.ctx().today, day);
    const t = (await e.once('task', { id: task.id }))!; assert.equal(t.facts?.find((f) => f.label === 'Done')?.value, upper(was)); assert.match(JSON.stringify(t.source), new RegExp(`You said it ${was}`));
    const date = was === 'yesterday' || day === '2026-12-17' ? 17 : 18; assert.match((await e.once('note', { id: note.id }))!.when, was === 'today' ? /^today$/ : /^17 December$/); assert.match((await e.once('fact', { id: fact.id }))!.since, new RegExp(`^${date} December 2026`));
    assert.match(JSON.stringify(await e.once('known', { about: 'unnamed' })) + JSON.stringify(await e.once('fact', { id: fact.id })), new RegExp(was));
    const found = JSON.stringify(await e.once('find', { words: 'tiles' })); assert.match(found, was === 'today' ? /"lead":"today"/ : /"lead":"17 Dec"/);
    // And nowhere at all is it of a day that has not come.
    const seen: string[] = []; for (const [view, ins] of [...ALL, ['task', [{ id: task.id }]], ['note', [{ id: note.id }]], ['fact', [{ id: fact.id }]], ['find', [{ words: 'plants' }, { words: 'mangoes' }, { words: 'dinner' }]], ['tasks', [{}]]] as typeof ALL) for (const x of ins) { const out = await e.once(view, x as never); if (view === 'day' && (x as { day: string }).day > day || view === 'week' || view === 'night' || view === 'begin') continue; seen.push(`${view} ${JSON.stringify(out)}`); }
    const next = day === '2026-12-17' ? /tomorrow|Fri 18|18 Dec/i : /tomorrow|Sat 19|19 Dec/i; for (const s of seen) assert.ok(!next.test(s), `${s.slice(0, 40)}: …${s.slice(Math.max(0, s.search(next) - 80), s.search(next) + 40)}…`);
  });
}

test('an hour after midnight that is still to come is tonight, from the evening before until it has come', async () => {
  for (const now of ['2026-12-17T12:00', '2026-12-17T22:00', '2026-12-18T00:18']) {
    const l = life(now), { e } = l; await e.run({ do: 'connect', source: 'model', on: true }); await e.run({ do: 'write', text: 'A first line' }); await l.say('Paid 600 for dinner', act('spend', { what: 'Dinner', sum: '600' }));
    const t = await l.say('Remind me tonight at 00:30 to lock the gate', act('task', { what: 'Lock the gate', day: '2026-12-17', time: '00:30' })), task = e.store.things('task')[0]; assert.match(t.line!, /, tonight at 00:30\.( This page cannot ring, so I cannot call you then\.)?$/, now);
    assert.deepEqual([...e.store.haps()].filter((h) => h.thing === task.id).map((h) => h.when.start), ['2026-12-18T00:30'], now);
    assert.equal((await e.once('task', { id: task.id }))!.facts?.find((f) => f.label === 'Planned')?.value, 'Tonight, 00:30'); assert.match(JSON.stringify(await e.once('tasks', {})), /tonight 00:30/); assert.ok(!/tomorrow|Fri 18/i.test(JSON.stringify(t)), now);
    // An hour of the morning is not of this night.
    if (now.slice(11) !== '12:00') assert.match((await l.say('Dentist at 10:00', act('event', { what: 'Dentist', time: '10:00' }))).line!, /Fri 18 at 10:00/, now);
  }
});

test('the call of half past midnight is the last thing on the page of the evening before, and stands on no other', async () => {
  const l = life('2026-12-17T20:00'), { e } = l; await e.run({ do: 'connect', source: 'model', on: true }); const names = (rows: { name: string }[]) => rows.map((r) => r.name), page = async (day: string) => (await e.once('day', { day }))!;
  await l.say('Dinner tonight at 21:00', act('event', { what: 'Dinner', day: '2026-12-17', time: '21:00' })); await l.say('Call Kiran at 00:30', act('task', { what: 'Call Kiran', time: '00:30' })); await l.say('Dentist tomorrow at 10:00', act('event', { what: 'Dentist', day: '2026-12-18', time: '10:00' }));
  const now = await page('2026-12-17'); assert.deepEqual(names(now.below), ['Dinner', 'Call Kiran']); assert.equal(now.below[1].time?.from, '00:30'); assert.deepEqual(names((await page('2026-12-18')).below), ['Dentist']); assert.ok(!JSON.stringify(now.rest).includes('Kiran'), 'nor among the days to come');
  // It stays there: at 00:18 it is still to come, at noon it was yesterday's, and its tick moves it nowhere.
  l.set('2026-12-18T00:18'); assert.deepEqual(names((await page('2026-12-17')).below), ['Call Kiran']); l.set('2026-12-18T12:00'); assert.ok(names((await page('2026-12-17')).above).includes('Call Kiran')); const day = await page('2026-12-18'); assert.ok(!JSON.stringify([day.above, day.today, day.below]).includes('Kiran'));
  l.set('2026-12-18T00:40'); const call = [...e.store.haps()].find((h) => h.thing && e.store.find(h.thing)?.name === 'Call Kiran')!; await e.run({ do: 'tick', id: call.id, done: true }); assert.ok(names((await page('2026-12-17')).above).includes('Call Kiran')); assert.ok(!JSON.stringify((await page('2026-12-18')).above).includes('Kiran'));
});
test('whoever is up for the day before four has that hour on the day that has begun, and a night keeps the day it ends on', async () => {
  const l = life('2026-12-18T03:10'), { e } = l; e.store.commit(e.ctx().w.me, [{ id: 'sleep', role: 'line', name: 'Sleep', by: e.ctx().w.me, via: 'said', page: 'body', line: { unit: 'min', shape: 'mean', kind: 'body' } }, { id: 'slept:1', act: 'do', by: e.ctx().w.me, via: 'measured', state: 'done', text: 'Slept', when: { day: '2026-12-18', start: '2026-12-17T19:00', minutes: 480 }, effects: [{ thing: 'sleep', kind: 'reads', n: 480, unit: 'min' }] }, { id: 'bake', act: 'do', by: e.ctx().w.me, via: 'said', state: 'planned', text: 'Bake', when: { day: '2026-12-18', start: '2026-12-18T03:30', minutes: 15 }, effects: [] }]);
  assert.equal(e.ctx().today, '2026-12-18'); const page = async (day: string) => (await e.once('day', { day }))!; assert.deepEqual((await page('2026-12-18')).below.map((r) => r.name), ['Bake']); assert.match((await page('2026-12-18')).sleptBefore!.text, /^Slept 8h/); assert.deepEqual((await page('2026-12-17')).below, []); l.set('2026-12-18T12:00'); assert.ok((await page('2026-12-18')).above.some((r) => r.name === 'Bake'));
});
test('what ends a day from now is tomorrow, and tomorrow night when it is an hour after midnight', () => {
  const f = life('2026-12-17T12:00').e.ctx().f; for (const [today, start, want] of [['2026-12-17', '2026-12-18T00:30', 'tonight'], ['2026-12-17', '2026-12-19T02:49', 'tomorrow night'], ['2026-12-17', '2026-12-18T04:00', 'tomorrow'], ['2026-12-17', '2026-12-18T21:00', 'tomorrow'], ['2026-12-17', '2026-12-20T00:30', 'Sunday'], ['2026-12-17', '2026-12-17T21:00', 'today']] as const) assert.equal(spoken(f, start.slice(0, 10), today, start), want, start);
});
test('what is said after midnight is kept on the hour that is meant, and never on one that is long over', async () => {
  const l = life('2026-12-18T00:18'), { e } = l; await e.run({ do: 'connect', source: 'model', on: true }); const last = (name: RegExp) => [...e.store.haps()].filter((h) => h.act !== 'said' && name.test(h.text ?? e.store.find(h.thing)?.name ?? '')).at(-1)!;
  await l.say('Dentist today at 16:00', act('event', { what: 'Dentist', day: '2026-12-18', time: '16:00' })); assert.deepEqual([last(/dentist/i).when.start, last(/dentist/i).state], ['2026-12-18T16:00', 'planned']);
  // It has just happened: the hour is of this night and the day is the one that is being lived.
  await l.say('Paid 200 for the taxi at 00:10', act('spend', { what: 'Taxi', sum: '200', time: '00:10' })); assert.deepEqual([last(/taxi/i).when.day, last(/taxi/i).when.start], ['2026-12-17', '2026-12-18T00:10']);
  await l.say('Paid 90 for tea at 23:50', act('spend', { what: 'Tea', sum: '90', time: '23:50' })); assert.equal(last(/tea/i).when.start, '2026-12-17T23:50');
  await l.say('Call Kiran at 01:30', act('task', { what: 'Call Kiran', time: '01:30' })); const call = last(/kiran/i); await e.run({ do: 'move', id: call.id, day: '2026-12-17', at: '02:15' }); assert.equal(last(/kiran/i).when.start, '2026-12-18T02:15');
});

test('the tablet of half past midnight, said to be taken at 00:40, is that one and not the one of the night before', async () => {
  const l = life('2026-12-16T20:00'), { e } = l; await e.run({ do: 'connect', source: 'model', on: true });
  await l.say('Take Ecosprin every night at 00:30', act('task', { medicine: 'yes', name: 'Ecosprin', times: ['00:30'], every: 'day' })); l.set('2026-12-18T00:40');
  const line = e.store.things('line').find((t) => t.line?.unit === 'dose'); assert.ok(line, JSON.stringify(e.store.things().map((t) => t.name))); await l.say('I took my Ecosprin', act('done', { medicine: 'yes', of: 'Ecosprin' }));
  assert.deepEqual([...e.store.haps()].filter((h) => h.act === 'do' && h.state === 'done').map((h) => [h.slot, h.when.start]), [['2026-12-18', '2026-12-18T00:40']]);
});

test('beside an hour stands the day of the calendar: at 00:50 on a Sunday nothing says "Saturday, 00:50" (issue 175)', async () => {
  const l = life('2026-12-27T00:50'), { e } = l; await e.run({ do: 'connect', source: 'model', on: true }); const t = await l.say('Remind me to water the plants', act('task', { what: 'Water the plants' })), at = async () => (await e.once('turn', { id: t.id }))!.at;
  assert.equal(e.ctx().today, '2026-12-26'); assert.equal(t.at, 'Sunday, 00:50'); assert.equal(await at(), 'Sunday, 00:50'); l.set('2026-12-27T12:00'); assert.equal(await at(), 'Sunday, 00:50'); l.set('2027-01-04T12:00'); assert.match(await at(), /^(Sun )?27 Dec(ember)?, 00:50$/);
  // And in the lines about a copy or a calendar, which say it with a word.
  const f = createFormat('en-IN'); for (const [then, now, word] of [['2026-12-27T00:50', '2026-12-27T00:52', 'today'], ['2026-12-27T00:50', '2026-12-27T12:00', 'today'], ['2026-12-26T23:50', '2026-12-27T00:50', 'yesterday'], ['2026-12-27T00:50', '2026-12-28T09:00', 'yesterday']]) assert.equal(spokenAt(f, then, now), word, `${then} at ${now}`);
});

test('said at ten past midnight, a tablet of midnight is filed; and what cannot be changed is said', async () => {
  const l = life('2026-12-18T00:10'), { e } = l; await e.run({ do: 'connect', source: 'model', on: true }); const t = await l.say('Ecosprin every night at midnight', act('task', { medicine: 'yes', name: 'Ecosprin', times: ['00:00'], every: 'day' })); assert.equal(t.state, 'done'); assert.match(t.line!, /^Ecosprin, every day at 00:00\./);
  // One o'clock of this night is still to come, and it is the night of the 17th. Eleven of that night is over.
  const at = (time: string) => act('move', { id: 'M1', times: [time], day: '2026-12-17', until: '2026-12-17' } as never), u = await l.say('Only tonight at one', at('01:00')); assert.match(u.line!, /^Ecosprin, tonight at 01:00\. Afterwards every day at 00:00/);
  const v = await l.say('Only tonight at eleven', at('23:00')); assert.equal(v.change, undefined); assert.match(v.line!, /could not change/);
});
