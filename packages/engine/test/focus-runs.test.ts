// A focus from its first tap to its hours on the project (#191, #144): on the day, more time, done, forgotten, over midnight. No sentence is read here and no model is asked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec, Wall } from '@vidura/core';
import { agendaOf } from '../src/agenda.ts';
import { createEngine } from '../src/host.ts';
import { act, begin, stop } from './on-now.ts';

/** Tuesday 22 December, ten in the morning, on an empty app. */
async function life(at = '2026-12-22T10:00') {
  let t = Date.parse(`${at}:00+05:30`), asked = 0; const e = createEngine({ rules: true, clock: () => t, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: (async () => { asked++; return { ok: false, why: 'late' }; }) as never });
  const later = async (min: number) => { t += min * 60_000; e.tick(); await e.idle(); await new Promise((r) => { setTimeout(r, 20); }); }, write = (...recs: object[]) => e.ctx().s.commit(e.ctx().w.me, recs.map((r) => ({ by: e.ctx().w.me, via: 'said', ...('role' in r ? { made: e.ctx().now } : {}), ...r }) as Rec));
  return { e, later, write, day: () => e.once('day', { day: e.ctx().today }), all: () => [...e.ctx().s.haps()].filter((h) => h.focus), asked: () => asked, [Symbol.dispose]: () => e.stop() };
}
const TASK = { id: 'k', role: 'task', name: 'Write the pitch', parent: 'web' }, WEB = { id: 'web', role: 'project', name: 'Meridian website' };

test('from the page of a task: one tap, and it stands on top of the day and nowhere else in it', async () => {
  using l = await life(); l.write(WEB, TASK); assert.ok((await l.e.once('task', { id: 'k' })).buttons.some((b) => b.key === 'focus')); assert.ok((await l.e.run({ do: 'focus', id: 'k', how: 'start' })).ok); const v = await l.day();
  assert.equal(v.focus?.name, 'Write the pitch'); assert.equal(v.focus?.text, 'Since 10:00.'); assert.equal(v.focus?.share, undefined); assert.match(v.line!, /since 10:00\.$/); assert.ok(![...v.above, ...v.today, ...v.below].some((r) => /pitch/.test(r.name)) || v.today.length === 1); assert.ok(!(await l.e.once('task', { id: 'k' })).buttons.some((b) => b.key === 'focus'), 'not a second time');
  for (const id of ['web', 'nothing', 'me']) assert.equal((await l.e.run({ do: 'focus', id, how: 'start' })).ok, false, id); assert.equal(l.asked(), 0);
});
test('it runs until the end it was given, and is over there and not when somebody looked', async () => {
  using l = await life(); begin(l.e, 'Meridian deck', '11:30'); let v = await l.day(); assert.equal(v.line, 'You are on the Meridian deck until 11:30.'); assert.equal(v.focus?.text, 'Since 10:00. 90 minutes to go.');
  await l.later(38); v = await l.day(); assert.equal(v.focus?.text, 'Since 10:00. 52 minutes to go.'); assert.ok(Math.abs(v.focus!.share! - 38 / 90) < 0.01); await l.later(200); v = await l.day(); assert.equal(v.focus, undefined); assert.deepEqual(l.all().map((h) => [h.state, h.when.minutes]), [['done', 90]]); assert.ok(v.above.some((r) => r.name === 'Meridian deck' && r.right === '1h 30m'));
});
test('the buttons: fifteen minutes more, and done now, each with one Undo', async () => {
  using l = await life(); begin(l.e, 'deck', '11:30'); await l.later(30); const id = l.all()[0].id, m = await l.e.run({ do: 'focus', id, how: 'more' }); assert.match((await l.day()).line!, /until 11:45/); await l.e.run({ do: 'undo', change: m.change! }); assert.match((await l.day()).line!, /until 11:30/);
  const d = await l.e.run({ do: 'focus', id, how: 'done' }); assert.deepEqual([l.all()[0].state, l.all()[0].when.minutes], ['done', 30]); await l.e.run({ do: 'undo', change: d.change! }); assert.ok((await l.day()).focus, 'and it runs again');
});
test('without an end it is asked about after three hours, and counts nothing before somebody says', async () => {
  using l = await life(); begin(l.e, 'deck'); await l.later(500); const v = await l.day(), id = l.all()[0].id; assert.equal(v.focus?.asks?.text, 'Still on it, or did you stop around 13:00?'); assert.equal(l.all()[0].state, 'planned');
  assert.ok((await l.e.run({ do: 'focus', id, how: 'still' })).ok); assert.equal((await l.day()).focus?.asks, undefined); await l.later(181); assert.ok((await l.day()).focus?.asks);
  const no = await l.e.run({ do: 'focus', id, how: 'stopped', at: '23:30' }); assert.equal(no.ok, false); assert.ok(no.line, 'an hour that has not been yet is refused'); assert.ok((await l.e.run({ do: 'focus', id, how: 'stopped', at: '12:20' })).ok); assert.deepEqual([l.all()[0].state, l.all()[0].when.minutes], ['done', 140]);
});
test('where something else began meanwhile, that is the hour it offers', async () => {
  using l = await life(); l.write({ id: 'call', act: 'do', state: 'planned', text: 'Call with Asha', when: { day: '2026-12-22', start: '2026-12-22T11:30', minutes: 30 }, effects: [] }); begin(l.e, 'deck'); await l.later(300); assert.match((await l.day()).focus!.asks!.text, /around 11:30\?$/); await l.e.run({ do: 'focus', id: l.all()[0].id, how: 'stopped' }); assert.equal(l.all()[0].when.minutes, 90);
});
test('over midnight it is one stretch, on the evening it began', async () => {
  using l = await life('2026-12-22T23:00'); begin(l.e, 'deck'); await l.later(240); await l.e.run({ do: 'focus', id: l.all()[0].id, how: 'stopped', at: '01:00' }); assert.deepEqual([l.all()[0].when.day, l.all()[0].when.minutes], ['2026-12-22', 120]);
});
test('the next one ends the one before, and an Undo takes both steps back', async () => {
  using l = await life(); begin(l.e, 'Meridian deck', '12:00'); await l.later(20); const b = begin(l.e, 'budget', '11:00')!; assert.equal(b.before, 'Meridian deck 20'); assert.deepEqual(l.all().map((h) => [h.text, h.state, h.when.minutes]).sort(), [['Meridian deck', 'done', 20], ['budget', 'planned', 40]]); await l.e.run({ do: 'undo', change: b.change }); assert.equal((await l.day()).focus?.name, 'Meridian deck');
});
test('its hours reach the project it is for, and "Deep work" where somebody tracks that, and only once it is over', async () => {
  using l = await life(); l.write(WEB, TASK, { id: 'dw', role: 'line', name: 'Deep work', page: 'time', line: { unit: 'min', shape: 'mean', kind: 'time' } }); const sums = () => ['web', 'dw'].map((id) => [...l.e.ctx().s.haps()].filter((h) => h.state === 'done').flatMap((h) => h.effects).filter((e) => e.thing === id).reduce((a, e) => a + e.n!, 0));
  begin(l.e, 'pitch', '10:40', 'k'); assert.deepEqual(sums(), [0, 0]); await l.later(41); assert.deepEqual(sums(), [40, 40]); const a = act(l.e, { do: 'spent', name: 'website', thing: 'web', day: '2026-12-21', minutes: 120 })!; assert.deepEqual(sums(), [160, 160]); await l.e.run({ do: 'undo', change: a.change }); assert.deepEqual(sums(), [40, 40]);
});
test('it stands in the place of its block in the day, and nothing of it rings', async () => {
  using l = await life(); l.write(TASK, { id: 'b', act: 'do', thing: 'k', state: 'planned', when: { day: '2026-12-22', start: '2026-12-22T10:00', minutes: 90 }, effects: [] }); const rows = async () => { const v = await l.day(); return [...v.above, ...v.today, ...v.below].filter((r) => /pitch/i.test(r.name)).length; };
  assert.equal(await rows(), 1); begin(l.e, 'pitch', '11:00', 'k'); assert.equal(await rows(), 0); assert.deepEqual(agendaOf(l.e.ctx()).entries.filter((x) => /pitch/i.test(JSON.stringify(x))), []); await l.later(90); assert.equal(await rows(), 1, 'and once afterwards');
});
test('what cannot be is not written: before now, no length, or longer than a waking day', async () => {
  using l = await life(); const at = (x: string) => `2026-12-${x}` as Wall; for (const [from, until] of [['22T11:00', '22T12:00'], ['22T10:00', '22T10:00'], ['22T10:00', '24T10:00']]) assert.equal(act(l.e, { do: 'begin', name: 'x', from: at(from), until: at(until) }), undefined); assert.equal(l.all().length, 0); begin(l.e, 'deck'); await l.later(5); stop(l.e, at('22T09:00')); assert.notEqual(l.all()[0].state, 'done', 'ended before it began it is a mistake');
});
