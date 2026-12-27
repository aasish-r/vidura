// The coach's next step (#128, decision 210), as a person walks through it: offered on the one line that needs it, taken on, asked about in the evening, made smaller, put down.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { COACH } from '../src/opens.ts';
import { nodeSql } from './node-sql.ts';

const DAY = 864e5, at = (d: string, h: string) => Date.parse(`${d}T${h}:00+05:30`);
/** Meera wants 3 hours of deep work a day and stands near two. Twenty days are on record: the long ones began early. */
async function life(o: { open?: boolean; target?: number; line?: object } = {}) {
  let now = at('2026-12-28', '10:00'); const e = createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql(), weighs: () => o.open ?? true });
  const base = { by: 'me', via: 'said' as const, made: '2026-11-01T09:00' };
  e.store.commit('me', [{ ...base, id: 'deep', role: 'line', name: 'Deep work', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' }, target: { value: o.target ?? 180, by: '2027-01-31', since: '2026-12-01', start: 110 }, ...o.line }, { ...base, id: 'broke', role: 'line', name: 'What broke in', serves: 'deep', line: { unit: 'min', shape: 'sum' } },
    ...Array.from({ length: 20 }, (_, i) => { const d = addDays('2026-12-08', i), long = i % 2 === 0; return { id: `w${i}`, act: 'do', by: 'me', via: 'said', state: 'done', text: 'Deep work', when: { day: d, start: `${d}T${long ? '09:10' : '11:20'}`, minutes: long ? 150 : 80 }, effects: [{ thing: 'deep', kind: 'reads', n: long ? 150 : 80, unit: (o.line as { line?: { unit: string } } | undefined)?.line?.unit ?? 'min' }] }; }),
    { id: 's1', act: 'do', by: 'me', via: 'said', state: 'done', text: 'Slack', when: { day: '2026-12-26' }, effects: [{ thing: 'broke', kind: 'reads', n: 38, unit: 'min' }] }] as never);
  const tick = async () => { e.tick(); await e.idle(); }; await tick();
  return { e, tick, go: async (d: string, h: string) => { now = at(d, h); await tick(); }, on: async (days: number, h: string) => { const day = new Date(now + 5.5 * 36e5 + days * DAY).toISOString().slice(0, 10); now = at(day, h); await tick(); }, bell: () => e.once('bell', {}), line: () => e.once('line', { id: 'deep' }), day: async () => { const d = new Date(now + 5.5 * 36e5).toISOString().slice(0, 10); return e.once('day', { day: d as never }); }, answer: async (id: string, key: string) => { const d = await e.run({ do: 'answer', id, key }); await e.idle(); return d; } };
}
type L = Awaited<ReturnType<typeof life>>;
const steps = (l: L) => l.e.store.things('rhythm').filter((t) => t.by === 'vidura');

test('the one line that is behind gets an offer, in the bell and on its page, with a reason in figures for each', async () => {
  const l = await life(), b = await l.bell(), v = await l.line(); assert.deepEqual(b.tasks.map((t) => [t.name, t.go]), [['Deep work: one small step', { to: 'line', id: 'deep' }]]);
  assert.match(v.offer!.line, /^Deep work is .* behind for .*31.* One small step may move it\. Which would you try\?$/); assert.deepEqual(v.offer!.ideas.map((x) => [x.name, x.why]), [['Slack stays closed during Deep work', 'Slack broke into it for 38m in two weeks.'], ['Begin Deep work by 09:30', 'On the 10 days with the most of it you began at about 09:10, on the 10 with the least at 11:20.']]);
  assert.equal(v.offer!.rest, 'Not now'); assert.doesNotMatch(JSON.stringify(v.offer), /should|fail|streak|great|well done/i);
});
test('right after an opening nothing is looked for: whoever has just opened it may be speaking', async () => {
  const l = await life(), e = createEngine({ rules: true, clock: () => at('2026-12-28', '10:00'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql: nodeSql() }); e.store.commit('me', [l.e.store.find('deep')!, ...l.e.store.between('2026-12-08' as never, '2026-12-27' as never).filter((h) => h.state === 'done')]);
  await e.ready(async () => {}); e.tick(); await e.idle(); assert.deepEqual((await e.once('bell', {})).tasks, []); e.stop();
});
test('whoever does not have it open gets no offer, no question in the evening, and can take nothing on', async () => {
  const l = await life({ open: false }); assert.deepEqual((await l.bell()).tasks, []); assert.equal((await l.line()).offer, undefined); assert.equal((await l.answer('step:deep', 'own:No phone before lunch')).ok, false); assert.equal(steps(l).length, 0);
  l.e.store.commit('vidura', [{ id: 'st', role: 'rhythm', name: 'No phone', by: 'vidura', via: 'worked', state: 'open', serves: 'deep', rule: { freq: 'day', from: '2026-12-20' } } as never]); await l.go('2026-12-28', '21:00'); assert.equal((await l.day()).asks, undefined);
});
test('whoever has a vault has it with the word of the server, and without that word it is closed', async () => {
  const l = await life(), sql = nodeSql(), away = async () => { throw new Error('offline'); }, now = at('2026-12-28', '10:00'), open = () => createEngine({ rules: true, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, joins: { base: 'https://app.example', host: 'app.example', name: 'Laptop', seeds: { take: () => undefined, slots: () => [], begin: away, open: away }, transport: away, post: away } as never }); open().stop();
  for (const words of [[], ['choices']]) { sql.run('INSERT OR REPLACE INTO kept VALUES (?, ?)', ['opens', JSON.stringify({ words, at: now, decided: true })]); const e = open(); if (!e.store.find('deep')) e.store.commit('me', [l.e.store.find('deep')!, ...l.e.store.between('2026-12-08' as never, '2026-12-27' as never).filter((h) => h.state === 'done')]); e.tick(); await e.idle(); assert.equal(COACH, true); assert.equal((await e.once('bell', {})).tasks.length, words.length); assert.equal(!!(await e.once('line', { id: 'deep' })).offer, words.length > 0); e.stop(); }
});
test('a line that is ahead, a reading of the body and a line without an aim are left alone', async () => {
  for (const o of [{ target: 112 }, { line: { line: { unit: 'kg', shape: 'level', kind: 'body' } } }, { line: { target: undefined } }]) { const l = await life(o as never); assert.deepEqual((await l.bell()).tasks, [], JSON.stringify(o)); assert.equal((await l.line()).offer, undefined); }
});
test('a payment and a tablet that hang on a line are no step in play, and hold back no offer', async () => {
  const l = await life(), base = { by: 'me', via: 'said', made: '2026-12-01T09:00', state: 'open' }; l.e.store.commit('me', [{ ...base, id: 'bills', role: 'line', name: 'Bills', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }, { ...base, id: 'rent', role: 'rhythm', name: 'Rent', serves: 'bills', rule: { freq: 'month', monthDay: 1, from: '2027-01-01' } }] as never); await l.tick(); assert.equal((await l.bell()).tasks.length, 1);
});
test('taken on, it is the one step in play, the offer is gone, and Undo brings it back', async () => {
  const l = await life(), idea = (await l.line()).offer!.ideas[1], d = await l.answer('step:deep', idea.key); assert.equal(d.ok, true); assert.deepEqual(steps(l).map((s) => [s.name, s.state, s.rule!.from]), [['Begin Deep work by 09:30', 'open', '2026-12-28']]);
  assert.deepEqual((await l.bell()).tasks, []); const v = await l.line(); assert.equal(v.offer, undefined); assert.equal(v.step!.text, 'Begin Deep work by 09:30.'); assert.equal((await l.answer('step:deep', 'take:Something nobody offered')).ok, false);
  await l.e.run({ do: 'undo', change: d.change! }); await l.tick(); assert.equal(steps(l).length, 0); assert.equal((await l.bell()).tasks.length, 1);
});
test('their own words: kept as they are, and never a tablet, a secret or the words of a bad moment', async () => {
  const l = await life(); for (const [w, want] of [['ab', /few words/], ['skip my BP tablet', /tablet is not a step/], ['type 4821 as my PIN each morning', /secret/]] as const) { const d = await l.answer('step:deep', `own:${w}`); assert.equal(d.ok, false, w); assert.match(d.line!, want); }
  const bad = await l.answer('step:deep', 'own:I want to end my life'); assert.deepEqual([bad.ok, bad.care], [false, true]); assert.equal(steps(l).length, 0);
  assert.equal((await l.answer('step:deep', 'own:  phone stays in the hall till 11 ')).ok, true); assert.equal(steps(l)[0].name, 'Phone stays in the hall till 11');
});
test('"Not now" is quiet for four weeks, for every line, and then it may ask again', async () => {
  const l = await life(); assert.equal((await l.answer('step:deep', 'rest')).ok, true); assert.deepEqual((await l.bell()).tasks, []); assert.deepEqual((await l.bell()).questions, [], 'and it is no decision to read about'); assert.equal((await l.line()).offer, undefined);
  await l.on(27, '10:00'); assert.deepEqual((await l.bell()).tasks, []);
});
test('it is asked about in the evening, once, and a day nobody spoke of stays unknown', async () => {
  const l = await life(); await l.answer('step:deep', 'own:Phone stays in the hall'); const id = steps(l)[0].id; assert.equal((await l.day()).asks, undefined, 'not in the morning');
  await l.go('2026-12-28', '20:30'); const q = (await l.day()).asks![0]; assert.deepEqual([q.id, q.said, q.text, q.stays, q.options.map((o) => o.label)], [id, 'Phone stays in the hall', 'Was it kept today?', true, ['Kept', 'Not today']]);
  const d = await l.e.run({ do: 'choose', turn: id, key: 'missed' }); assert.equal(d.ok, true); assert.equal((await l.day()).asks, undefined); assert.equal((l.e.store.get(`${id}@2026-12-28`) as { state: string }).state, 'skipped');
  await l.go('2026-12-30', '09:00'); assert.equal((await l.day()).asks, undefined); const h = l.e.store.get(`${id}@2026-12-29`) as { state?: string } | undefined; assert.ok(!h || h.state === 'planned', 'the 29th is unknown, and no failure');
});
/** Answers every evening from today on, y or n. */
const evenings = async (l: L, id: string, days: string) => { for (const c of days) { await l.on(0, '21:00'); assert.equal((await l.e.run({ do: 'choose', turn: id, key: c === 'y' ? 'kept' : 'missed' })).ok, true); await l.on(1, '09:00'); } };
test('missed two stretches running, it is made smaller by half, and the smaller one takes its place', async () => {
  const l = await life({ line: {} }); l.e.store.commit('me', [{ id: 'broke', gone: true }, { id: 's1', gone: true }]); await l.tick(); const least = (await l.line()).offer!.ideas.find((x) => /^At least/.test(x.name))!; assert.deepEqual([least.name, least.why], ['At least 1h 20m of Deep work', 'One day in four had 1h 20m or less.']);
  await l.answer('step:deep', least.key); const first = steps(l)[0]; await evenings(l, first.id, 'ynnynnynnyynnynnnnyn'); const v = await l.line(); assert.match(v.step!.line, /too big/); assert.equal(v.step!.buttons[0].label, 'Make it 40m'); assert.ok(v.offer, 'or another one in its place'); assert.equal(v.offer!.rest, undefined);
  assert.equal((await l.answer(first.id, 'smaller')).ok, true); const [a, b] = [l.e.store.find(first.id)!, steps(l).find((s) => s.id !== first.id)!]; assert.equal(a.state, 'dropped'); assert.deepEqual([b.name, b.replaces, b.minutes, b.state], ['At least 40m of Deep work', first.id, 40, 'open']); assert.equal(steps(l).filter((s) => s.state === 'open').length, 1);
});
