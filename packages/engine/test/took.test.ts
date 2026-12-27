// "About how long did it take?" (#144): once, after a bigger task of a project is ticked off, and what has gone in stands on the project.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';

function life() {
  let t = Date.parse('2026-12-22T10:00:00+05:30'); const e = createEngine({ rules: true, clock: () => (t += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) });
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
  l.task('o', 'Old thing'); await l.tick('o'); assert.ok((await l.page()).took); l.wait(8 * 1440); assert.equal((await l.page()).took, undefined);
});
test('an answer about nothing changes nothing', async () => {
  using l = life(); l.task('k', 'Home page text'); for (const [id, n] of [['k', 60], ['web', 60], ['nothing', 60]] as const) assert.equal((await l.took(id, n)).ok, false, id); await l.tick('k'); for (const n of [7, -60, 6000, Number.NaN]) assert.equal((await l.took('k', n)).ok, false, `${n}`);
});
test('opened again, it takes its hours along with the tick', async () => {
  using l = life(); l.task('k', 'Home page text'); await l.tick('k'); await l.took('k', 240); await l.tick('k', false); assert.equal((await l.page()).given.length, 0);
});
/** An earlier one of theirs that is over, with its hours: each task ticked off and answered, as a person does it. */
const over = async (l: ReturnType<typeof life>, id: string, name: string, took: number[], role = 'project') => {
  l.write({ id, role, name }); for (const [i, n] of took.entries()) { l.wait(5); l.write({ id: `${id}${i}`, role: 'task', name: `Part ${i + 1}`, parent: id }); await l.tick(`${id}${i}`); await l.took(`${id}${i}`, n); } l.wait(5); await l.tick(id);
};
test('what is likely left goes by the last two of its kind that are over, and names them', async () => {
  using l = life(); await over(l, 'old', 'Website for Kiran', [60]); await over(l, 'har', 'Harbour website', [240, 240, 240, 240, 120, 60]); await over(l, 'oli', 'Olive website', [240, 240, 240, 120]); await over(l, 'dinner', 'Birthday dinner', [60]);
  l.task('a', 'First sketch'); await l.tick('a'); await l.took('a', 240); l.task('b', 'Home page text'); l.wait(5); await l.tick('b'); await l.took('b', 240); l.task('d', 'Pictures'); l.wait(5); await l.tick('d'); await l.took('d', 60);
  const v = await l.page(); assert.deepEqual(v.hours, { done: '9h done', left: 'about 7h left', share: 9 / 16, by: 'Olive website took 14h and Harbour website took 19h, so I went by 16h.' }); assert.equal(v.line, '9 hours have gone in. About 7 hours are left.');
  l.write({ id: 'account', role: 'line', name: 'Account', line: { unit: 'INR', shape: 'level', kind: 'account' } }, { id: 'shop', role: 'line', name: 'Shopping', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }); l.write({ id: 'p', act: 'do', text: 'Pictures from a shop', state: 'done', when: { day: '2026-12-22' }, effects: [{ thing: 'account', kind: 'moves', n: -20_000, unit: 'INR' }, { thing: 'shop', kind: 'moves', n: 20_000, unit: 'INR' }, { thing: 'web', kind: 'serves', n: 20_000, unit: 'INR' }] }); assert.equal((await l.page()).line, '9 hours and ₹200 have gone in. About 7 hours are left.');
});
test('one earlier one is enough, a goal is one too, and it is said for what is short in half hours', async () => {
  using l = life(); await over(l, 'g', 'Website for Asha', [120, 60], 'goal'); l.task('a', 'First sketch'); await l.tick('a'); await l.took('a', 60); const v = await l.page(); assert.equal(v.hours!.by, 'Website for Asha took 3h, so I went by that.'); assert.equal(v.hours!.left, 'about 2h left'); assert.equal(v.line, '1 hour has gone in. About 2 hours are left.');
});
test('nothing is said where nothing is known: no earlier one, no hours yet, one that was not told whole, and past what they took', async () => {
  using l = life(); const hours = async () => (await l.page()).hours; await over(l, 'din', 'Birthday dinner', [240]); l.task('a', 'First sketch'); await l.tick('a'); await l.took('a', 120); assert.equal(await hours(), undefined, 'nothing of its kind');
  await over(l, 'har', 'Harbour website', [240, 0]); assert.equal(await hours(), undefined, 'one part was skipped, so nobody knows how long it took'); l.write({ id: 'open', role: 'project', name: 'Olive website' }, { id: 'o1', role: 'task', name: 'Text', parent: 'open' }); l.wait(5); await l.tick('o1'); await l.took('o1', 240); assert.equal(await hours(), undefined, 'one that is not over took nobody knows how long');
  await l.tick('open'); assert.equal((await hours())!.left, 'about 2h left'); l.task('b', 'Home page text'); l.wait(5); await l.tick('b'); await l.took('b', 120); assert.equal(await hours(), undefined, 'past it, nobody knows');
  l.write({ id: 'new', role: 'project', name: 'Kiran website' }); assert.equal((await l.e.once('goal', { id: 'new' })).hours, undefined, 'nothing has gone in yet'); assert.equal((await l.e.once('goal', { id: 'open' })).hours, undefined, 'it is over');
});
