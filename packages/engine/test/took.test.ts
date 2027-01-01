// "About how long did it take?" (#144): once, after a bigger task of a project is ticked off, and what has gone in stands on the project.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from './ai.ts';

/** Each look at the clock is a moment later. A short one: with a whole second the minutes of a focus hung on how often the app looks. */
function life() {
  let t = Date.parse('2026-12-22T10:00:00+05:30'); const e = createEngine({ clock: () => (t += 10), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) });
  const write = (...recs: object[]) => e.ctx().s.commit(e.ctx().w.me, recs.map((r) => ({ by: e.ctx().w.me, via: 'said', ...('role' in r ? { made: e.ctx().now } : {}), ...r }) as Rec)); write({ id: 'web', role: 'project', name: 'Meridian website' });
  return { e, write, wait: (min: number) => { t += min * 60_000; }, page: () => e.once('goal', { id: 'web' }), task: (id: string, name: string, more: object = {}) => write({ id, role: 'task', name, parent: 'web', ...more }), tick: (id: string, done = true) => e.run({ do: 'tick', id, done }), took: (id: string, minutes: number) => e.run({ do: 'took', id, minutes }), [Symbol.dispose]: () => e.stop() };
}
test('ticked off, asked on the page of its project, answered with one tap, and an Undo asks again', async () => {
  using l = life(); l.task('k', 'home page text'); assert.equal((await l.page()).took, undefined); await l.tick('k'); const q = (await l.page()).took!; assert.equal(q.done, 'Home page text is done.'); assert.deepEqual(q.options.map((o) => o.label), ['1h', '2h', '4h', 'Skip']);
  const d = await l.took('k', 120); assert.equal(d.line, 'Noted: about 2h.'); const v = await l.page(); assert.equal(v.took, undefined); assert.deepEqual(v.given.map((r) => [r.name, r.right]), [['home page text', 'today, 2h']]); const day = await l.e.once('day', { day: '2026-12-22' }); assert.equal([...day.above, ...day.today, ...day.below].filter((r) => /home page/i.test(r.name)).length, 1, 'the day has one row of it');
  await l.e.run({ do: 'undo', change: d.change! }); assert.ok((await l.page()).took); assert.equal((await l.page()).given.length, 0);
});
test('skipped is skipped: it does not come back, and neither does one that was done before it', async () => {
  using l = life(); l.task('a', 'First sketch'); l.task('b', 'Home page text'); await l.tick('a'); l.wait(5); await l.tick('b'); assert.equal((await l.page()).took!.id, 'b'); assert.equal((await l.took('b', 0)).line, 'Skipped.'); assert.equal((await l.page()).took, undefined); assert.equal((await l.page()).given.length, 0, 'nothing is guessed for it');
  l.wait(5); l.task('c', 'Pictures'); await l.tick('c'); assert.equal((await l.page()).took!.id, 'c');
});
test('not asked: what is small, what is long ago, and what a focus has counted already', async () => {
  using l = life(); l.task('s', 'Call the printer', { minutes: 10 }); await l.tick('s'); assert.equal((await l.page()).took, undefined);
  l.task('f', 'Write the pitch'); await l.e.run({ do: 'focus', id: 'f', how: 'start' }); l.wait(50); const id = [...l.e.ctx().s.haps()].find((x) => x.focus)!.id; await l.e.run({ do: 'focus', id, how: 'done' }); await l.tick('f'); assert.equal((await l.page()).took, undefined); assert.match((await l.page()).given[0].right!, /50m$/);
  l.wait(1); l.task('o', 'Old thing'); await l.tick('o'); assert.ok((await l.page()).took); l.wait(8 * 1440); assert.equal((await l.page()).took, undefined);
});
test('an answer about nothing changes nothing', async () => {
  using l = life(); l.task('k', 'Home page text'); for (const [id, n] of [['k', 60], ['web', 60], ['nothing', 60]] as const) assert.equal((await l.took(id, n)).ok, false, id); await l.tick('k'); for (const n of [7, -60, 6000, Number.NaN]) assert.equal((await l.took('k', n)).ok, false, `${n}`);
});
test('opened again, it takes its hours along with the tick', async () => {
  using l = life(); l.task('k', 'Home page text'); await l.tick('k'); await l.took('k', 240); await l.tick('k', false); assert.equal((await l.page()).given.length, 0);
});
test('how much is left is never worked out from an earlier one: the page says what has gone in, and no guess beside it (234)', async () => {
  using l = life(); l.write({ id: 'har', role: 'project', name: 'Harbour website' }, { id: 'h1', role: 'task', name: 'Part 1', parent: 'har' }); await l.tick('h1'); await l.took('h1', 240); l.wait(5); await l.tick('har');
  l.task('a', 'First sketch'); await l.tick('a'); await l.took('a', 60); const v = await l.page(); assert.doesNotMatch(JSON.stringify(v), /left"|went by|about \d+h/); assert.match(v.given[0].right!, /1h$/);
});
