import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canon } from '@vidura/core';
import { comes, everyView } from '../src/answers/index.ts';
import { demoEngine } from '../src/demo.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { ALL } from './every-view.ts';

await comes('time');   // a file of its own, like the look ahead
const answers = everyView();

const TODAY = '2026-12-17';
test('every view there is has a test here', () => assert.deepEqual([...new Set(ALL.map(([v]) => v))].sort(), Object.keys(answers).sort()));
test('a view never writes: after every view the records, the history and the clock are the same', async () => {
  const e = demoEngine(), s = e.store, before = canon([s.snapshot(), [...s.log]]); for (const [v, ins] of ALL) for (const i of ins) await e.once(v, i as never); assert.equal(canon([s.snapshot(), [...s.log]]), before); const d = s.drain(); void d;
});
test('no answer holds a broken value: no undefined in a sentence, no NaN, no empty name', async () => {
  const e = demoEngine(); for (const [v, ins] of ALL) for (const i of ins) { const out = canon(await e.once(v, i as never)); assert.ok(!/undefined|NaN|Infinity|\[object|"name":""/.test(out), `${v} ${out.match(/.{40}(undefined|NaN|Infinity|\[object|"name":"").{20}/)?.[0]}`); }
});
const bell = (e: Host) => e.once('bell', {});
test('the bell: two things, a sealed guess that opens after the answer, and a count that is the list', async () => {
  const e = demoEngine(), b = await bell(e); assert.equal(b.line, 'Two things. Nothing else needs you today.'); assert.deepEqual(b.tasks.map((t) => [t.name, t.right]), [['Passport form', 'no day, due Mon']]);
  const q = b.questions[0]; assert.deepEqual([q.when, q.title, q.futures.map((f) => [f.label, f.fits])], ['Decide today', 'Hotstar renews tomorrow', [['Renew', true], ['Let it lapse', true]]]); assert.deepEqual(q.futures[1].costs, [{ kind: 'without', text: 'Hotstar' }]); assert.ok(!canon(b).includes('let-it-lapse'), 'the guess must not leave before the answer');
  let bells = -1; e.status((s) => { bells = s.bell; }); await new Promise((r) => setTimeout(r)); assert.equal(bells, 2);
  await e.run({ do: 'answer', id: 'q-hotstar', key: 'way:1' }); const after = await bell(e); assert.equal(bells, 2, 'the form, and the cancelling that is theirs to do today'); assert.equal(after.line, 'Two things left.'); assert.ok(after.tasks.some((t) => t.name === 'Cancel Hotstar')); assert.deepEqual(after.questions[0].decided!.guess, { text: 'Let it lapse' }, 'one answer is no record to show'); assert.equal(after.questions[0].title, 'You let Hotstar go. Cancel it there today, or it renews tomorrow.');
  await e.run({ do: 'undo', change: after.questions[0].decided!.change }); assert.deepEqual(await bell(e), b);
});
test('the week: one short night named, work hours once, a night drawn once', async () => {
  const w = await demoEngine().once('week', { day: TODAY }); assert.equal(w.title, 'Week of 14 December'); assert.equal(w.line, 'Tuesday night ran short.'); assert.equal(w.days[2].shortNight, '6h 40m'); assert.equal(w.now!.at, 16 * 60 + 42 - 300);
  for (const d of w.days) { for (const b of d.blocks) assert.ok(b.at >= 0 && b.minutes > 0 && b.at + b.minutes <= w.minutes); assert.ok(Math.abs(d.strip.parts.reduce((n, p) => n + p.share, 0) - 1) < 1e-9); const nights = d.blocks.filter((b) => b.kind.startsWith('sleep')); for (const a of nights) for (const b of nights) assert.ok(a === b || a.at + a.minutes <= b.at || b.at + b.minutes <= a.at, d.name); }
  assert.deepEqual(w.days[3].blocks.filter((b) => !b.kind.startsWith('sleep')).map((b) => b.name).slice(0, 3), ['Run', 'Work', 'Review: Q4 plan']);
  assert.equal(w.from, '05:00'); assert.equal(w.days[2].blocks[0].name, '6h 40m'); for (const d of w.days.filter((x) => x.past)) assert.ok(!d.blocks.some((b) => b.kind === 'unmarked' && ['Dinner', 'Wind down'].includes(b.name)), `${d.name}: a routine nobody marked is not a failure`);
});
test('planning the week: seven tasks with no day and one with a day but no hour, each placed or given two hours to choose from; and planning again changes nothing', async () => {
  const e = demoEngine(), d = await e.run({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' }), p = await e.once('planned', { change: d.change! }); assert.equal(p.placed.length + p.out.length, 8); assert.match(p.title, /^Week of 21 December, new this afternoon$/);
  const face = e.store.face(), again = await e.run({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' }); assert.equal(again.ok, false); assert.equal(e.store.face(), face);
  for (const o of p.out) { const f = o.futures[0]; assert.ok((await e.run({ do: 'answer', id: o.row.id, key: f.key })).ok); assert.ok(!(await e.once('planned', { change: d.change! })).out.some((x) => x.row.id === o.row.id)); }
});
test('what a change did to a day: what moved off it is named with its new hour', async () => {
  const e = demoEngine(), d = await e.run({ do: 'move', id: 'review1', day: '2026-12-19', at: '09:00' }), c = await e.once('changed', { change: d.change! }); assert.deepEqual(c.moved, { title: 'Moved off today', rows: [{ ...c.moved!.rows[0], name: 'Review: Q4 plan', right: 'Saturday 09:00' }] }); assert.ok(!c.rows.some((r) => r.name === 'Review: Q4 plan'));
});
test('what now: the bill first, and the time left until the next fixed hour', async () => {
  const n = await demoEngine().once('whatNow', {}); assert.equal(n.line, 'Pay the electricity bill, madam. Five minutes, and today is its last day.'); assert.deepEqual(n.can.map((r) => r.name), ['Pay the electricity bill', 'Passport form']); assert.match(n.left, /before Review: Q4 plan at 18:00/); assert.ok(n.shut.some((r) => r.name === 'Book the dentist' && /^opens /.test(r.note!)));
});
test('everything said today, and what each became', async () => {
  const w = await demoEngine().once('words', { day: TODAY }); assert.deepEqual(w.rows.map((r) => [r.time!.from, r.note]), [['08:05', 'Became a task'], ['13:10', 'Became an entry: ₹400, food']]);
});
test('someone who never records sleep: for a week, each day turns at 04:00, and nobody asks after last night', async () => {
  let at = Date.UTC(2026, 11, 21, 6); const e = createEngine({ clock: () => at, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), days: string[] = []; e.status((s) => { days.push(s.dayAt); }); await new Promise((r) => setTimeout(r)); await e.run({ do: 'write', text: 'Here' });
  for (let h = 0; h < 7 * 24; h++) { at += 3_600_000; e.tick(); } assert.deepEqual(days.filter((d, i) => d !== days[i - 1]), ['21', '22', '23', '24', '25', '26', '27', '28'].map((d) => `2026-12-${d}`));
  const d = await e.once('day', { day: '2026-12-28' }); assert.deepEqual([d.isToday, d.sleptBefore, !!d.now], [true, undefined, true]);
  // Once it is followed, a night that nobody saw is unknown and not zero, and the band says that it is about sleep (the owner, 31 December: "What is the last night not seen?").
  await e.run({ do: 'connect', source: 'health', on: true }); const n = (await e.once('day', { day: '2026-12-28' })).sleptBefore!; assert.deepEqual([n.known, n.text], [false, 'Sleep last night · no data']);
});
test('Friday morning after a recorded waking on Thursday only: it is Friday', async () => { const e = demoEngine({ at: Date.UTC(2026, 11, 18, 1, 40) }), d = await e.once('day', { day: '2026-12-18' }); assert.equal(e.ctx().today, '2026-12-18'); assert.equal(d.now, '07:10'); assert.equal(d.sleptBefore!.known, false); });
test('counted things: a month with nothing noted says so, and minutes too few for an hour are minutes', async () => {
  const e = demoEngine(); e.change(() => e.store.commit('meera', [{ id: 'migraine', role: 'line', name: 'Migraine', by: 'meera', via: 'said', page: 'body', line: { unit: 'count', shape: 'sum', kind: 'body' } }, ...['2026-10-20', '2026-12-05'].map((day, i) => ({ id: `mi${i}`, act: 'do' as const, by: 'meera', via: 'said' as const, state: 'done' as const, when: { day }, effects: [{ thing: 'migraine', kind: 'reads' as const, n: 1, unit: 'count' }] })), { id: 'short', act: 'do', by: 'meera', via: 'said', state: 'done', when: { day: '2026-12-11', start: '2026-12-11T20:00', minutes: 5 }, effects: [{ thing: 'reading', kind: 'reads', n: 5, unit: 'min' }] }, { id: 'reading', role: 'line', name: 'Reading', by: 'meera', via: 'said', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' } }]));
  const card = (await e.once('track', { page: 'body' })).groups[0].cards.find((x) => x.id === 'migraine')!; assert.deepEqual(card.bars!.map((b) => [b.label, b.text]), [['October', '1'], ['November', 'none noted'], ['December', '1']]);
  const parts = async (x: ReturnType<typeof demoEngine>) => (await x.once('timeWeek', {})).week.days.find((d) => d.day === '2026-12-11')!.parts; assert.ok(!(await parts(demoEngine())).some((p) => p.is === 'told' && Math.round(p.from * 1440) === 1200)); assert.ok((await parts(e)).some((p) => p.is === 'told' && Math.round(p.from * 1440) === 1200 && Math.round(p.to * 1440) === 1205), 'five minutes are five minutes');
});
test('a payment cannot be moved to a day that has not come', async () => { const e = demoEngine(), was = e.store.face(); assert.equal((await e.run({ do: 'move', id: 'h24', day: '2026-12-20' })).ok, false); assert.equal((await e.run({ do: 'edit', id: 'h24', set: { day: '2026-12-20' } })).ok, false); assert.equal(e.store.face(), was); assert.ok((await e.run({ do: 'move', id: 'h24', day: '2026-12-12' })).ok); });
test('an opened task reads like a note: what is due, what it costs, and how long it takes as she said it', async () => {
  const e = demoEngine(), t = await e.once('task', { id: 'electricity' }); assert.deepEqual(t.facts.map((f) => [f.label, f.value]), [['Amount', '₹1,840'], ['Due', 'Today, 17 December'], ['Takes', '5 min'], ['For', 'November']]);
  await e.run({ do: 'edit', id: 'electricity', set: { minutes: 15 } }); assert.ok((await e.once('task', { id: 'electricity' })).facts.some((f) => f.label === 'Takes' && f.value === '15 min'));
});
test('the first day of a life claims no missed night and shows no empty week; both come when there is something to say', async () => {
  let now = Date.UTC(2026, 11, 17, 11, 12); const e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), day = (d: string) => e.once('day', { day: d });
  const first = await day('2026-12-17'); assert.deepEqual([first.sleptBefore, first.rest], [undefined, undefined]); assert.match(first.empty!, /^Nothing yet/);
  await e.run({ do: 'write', text: 'Rain on the roof' }); assert.equal((await day('2026-12-17')).sleptBefore, undefined); e.store.commit('me', [{ id: 'x', act: 'do', by: 'me', via: 'said', state: 'planned', text: 'Dentist', when: { day: '2026-12-22', start: '2026-12-22T16:00' }, effects: [] }]); assert.ok((await day('2026-12-17')).rest);
  await e.run({ do: 'connect', source: 'health', on: true }); assert.equal((await day('2026-12-17')).sleptBefore, undefined); now += 86_400_000; assert.equal((await day('2026-12-18')).sleptBefore?.text, 'Sleep last night · no data'); assert.equal((await day('2026-12-17')).sleptBefore, undefined, 'and the first day still claims nothing');
});
test('what does not fit into the week comes with two ways, and leaving it is a real answer: no plan takes it up before the week after, and Undo brings the question back', async () => {
  const e = demoEngine(), d = await e.run({ do: 'place', ids: 'all', from: TODAY, to: '2026-12-20' }), at = () => e.once('planned', { change: d.change! }), [o] = (await at()).out;
  assert.deepEqual(o.futures.map((f) => [f.label, f.costs.map((c) => c.text)]), [['Monday 18:00', ['Dinner, moved to Monday 20:00']], ['Leave it for now', ['Still no day, and 19 days left after this week']]]);
  const left = await e.run({ do: 'answer', id: o.row.id, key: o.futures[1].key }); assert.ok(left.ok); assert.match(left.line!, /^It has no day for now\./); assert.deepEqual((await at()).out, []);
  assert.equal((await e.run({ do: 'place', ids: 'all', from: TODAY, to: '2026-12-20' })).ok, false, 'the same week does not take it up');
  const next = await e.run({ do: 'place', ids: 'all', from: '2026-12-21', to: '2026-12-27' }), p = await e.once('planned', { change: next.change! }); assert.ok([...p.placed, ...p.out.map((x) => x.row)].some((r) => r.name === 'Investment proofs'), 'the week after does');
  await e.run({ do: 'undo', change: next.change! }); assert.ok((await e.run({ do: 'undo', change: left.change! })).ok); assert.deepEqual((await at()).out.map((x) => x.row.id), [o.row.id]);
  assert.equal((await e.run({ do: 'answer', id: o.row.id, key: 'leave:2026-12-01' })).ok, false, 'an old card puts nothing off into the past');
});
test('what is there every day of a week steps back; where it moved, or meets something, it does not', async () => {
  const e = demoEngine(), week = (day = '2026-12-23') => e.once('week', { day }), of = async (name: string, day?: string) => (await week(day)).days.flatMap((d) => d.blocks.filter((b) => b.name === name).map((b) => !!b.daily));
  assert.deepEqual(await of('Wind down'), Array(7).fill(true)); assert.deepEqual(await of('Dinner'), [true, false, true, true, false, true, true], 'on Tuesday and Friday it is later'); assert.ok(!(await of('Run')).includes(true)); assert.ok(!(await of('Work')).includes(true), 'five days are not every day');
  const wed = (await week()).days[2].blocks.find((b) => b.name === 'Wind down')!; assert.ok((await e.run({ do: 'move', id: wed.id, day: '2026-12-23', at: '21:30' })).ok); assert.deepEqual(await of('Wind down'), [true, true, false, true, true, true, true]);
  const thu = (await week()).days[3].blocks.find((b) => b.name === 'Dinner')!; assert.ok((await e.run({ do: 'move', id: 'review1', day: '2026-12-24', at: '19:30' })).ok); assert.equal((await week()).days[3].blocks.find((b) => b.id === thu.id)?.daily, undefined, 'it meets the review');
});
test('what you said: what became something is marked, and her own words stand out; two sentences have a stop between them', async () => {
  const e = demoEngine({ at: Date.parse('2026-12-18T07:10+05:30') }), w = await e.once('words', { day: TODAY }); assert.ok(w.rows.length);
  for (const r of w.rows) assert.equal(!!r.strong, r.note === 'Your words, kept', r.name); assert.ok(w.rows.filter((r) => !r.strong).every((r) => r.tone === 'plan'));
  const { stopped } = await import('../src/answers/said.ts'); assert.equal(['From your note “A”', 'Before that: B'].map(stopped).join(' '), 'From your note “A”. Before that: B'); assert.equal(['You said so.', 'Before that: B'].map(stopped).join(' '), 'You said so. Before that: B');
});
test('the button of a choice says what else it does: one thing by its name, more by their number, and never more than a line', async () => {
  const { futureCard } = await import('../src/answers/futures.ts'), c = demoEngine().ctx(), w = (d: string) => ({ day: d, start: `${d}T10:00` }), f = (...names: string[]) => ({ label: 'Go', does: [], costs: names.map((name, i) => ({ k: 'moved' as const, id: `x${i}`, name, from: w('2026-12-18'), to: w('2026-12-19') })), lines: [], fits: true, ask: [], tell: [], proven: true });
  for (const [names, button] of [[[], 'Go'], [['Review: Q4 plan'], 'Go, and move the review'], [['Guitar'], 'Go, and move guitar'], [['Asha at noon'], 'Go, and move Asha at noon'], [['Call Amma'], 'Go, and move one thing'], [['Shortlist the three flats near the lake'], 'Go, and move one thing'], [['Dinner', 'Guitar'], 'Go, and move two things'], [['a', 'b', 'c'], 'Go, and move three things']] as const) assert.equal(futureCard(c, f(...names), 'yes', { button: 'Go' }).button, button);
  assert.equal(futureCard(c, f('Guitar'), 'way:0', { button: 'Renew' }).button, 'Renew'); assert.equal(futureCard(c, f('Guitar'), 'yes', { button: 'Move it' }).button, 'Move it');
});
test('what the phone reads, seen on another device: who reads it and when something new came, and "On" only where it can be read', async () => {
  const seen = (await demoEngine().once('reads', {})).rows; assert.match(seen.find((x) => x.source === 'health')!.note, /^Read by your phone\. The newest came /); for (const x of seen.filter((y) => !y.can)) assert.notEqual(x.right, 'On', x.source);
  const none = await createEngine({ clock: () => Date.UTC(2026, 11, 17, 11), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }).once('reads', {}); assert.deepEqual(none.rows.filter((x) => x.source !== 'files').map((x) => [x.source, x.note, x.right]), [['calendar', 'This page cannot reach a calendar. The phone app can', undefined], ['health', 'Android gives this to the phone app alone', undefined], ['screen', 'Android gives this to the phone app alone', undefined]]);
  // The owner read here that only the phone can read a calendar, when the browser had long been able to (27 December 2026).
  assert.equal(none.line, 'Here, your calendar at Google, and what you hand over. Only the phone app can read sleep, steps and screen time. None of it is required.');
});
test('another day says how far away it is, one ahead claims no night and says what could be said for it, and what is said that way is filed on that day (#80)', async () => {
  const now = Date.UTC(2026, 11, 17, 11, 12), e = createEngine({ clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), day = (n: number) => new Date(now + n * 86_400_000).toISOString().slice(0, 10), of = (n: number) => e.once('day', { day: day(n) });
  e.change(() => e.store.commit(e.ctx().w.me, [{ id: 'old', act: 'said', by: 'me', via: 'said', state: 'done', text: 'Rain on the roof', when: { day: day(-3), start: `${day(-3)}T10:00` }, effects: [] }]));
  await e.run({ do: 'connect', source: 'health', on: true }); assert.deepEqual(await Promise.all([-2, -1, 0, 1, 2, 23].map(async (n) => (await of(n)).away)), ['2 days ago', 'yesterday', undefined, 'tomorrow', 'in 2 days', 'in 23 days']);
  for (let n = -5; n <= 30; n++) { const d = await of(n); assert.equal(/last night/i.test(JSON.stringify(d)), n === 0, `${n}`); assert.equal(!!d.sleptBefore, n > -3 && n <= 0, `${n}: a night that has not been was not missed`); assert.equal(!!d.could, n > 0, `${n}`); assert.equal(!!d.words, n === -3, `${n}`); if (n) assert.equal(d.empty, n < 0 ? 'Nothing was written down on this day.' : 'Nothing is fixed yet.', `${n}`); }
  for (const n of [1, 2, 6, 7, 23]) { const { could } = await of(n), t = await e.say(could!), rows = (await of(n)).below; assert.deepEqual(rows.map((r) => [r.name, r.time?.from]), [['Lunch', '13:00']], `${could}: ${t.line}`); }
});
