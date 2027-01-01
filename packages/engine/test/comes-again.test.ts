// What repeats stands on the page of tasks, one row for each, with its next time (the owner, 1 January 2027). Each begins on an empty app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life } from './acted.ts';

const ZORVEX: Act = { do: 'task', name: 'Zorvex', times: ['20:00'], medicine: 'yes' }, page = async (l: Awaited<ReturnType<typeof life>>, filter?: string) => l.e.once('tasks', filter ? { filter } : {}), again = async (l: Awaited<ReturnType<typeof life>>, filter?: string) => (await page(l, filter)).groups.flatMap((g) => g.rows).filter((r) => l.e.store.find(r.id)?.role === 'rhythm'), short = async (l: Awaited<ReturnType<typeof life>>) => (await again(l)).map((r) => `${r.name} ${r.right}${r.tick ? ` ${r.tick}` : ''}`);

test('a medicine is one row under its tag with the next time, and a tick marks that dose and shows the one after it', async () => {
  const l = await life('2027-01-04T12:00'); await l.say('Zorvex at 8 every evening', [ZORVEX]); assert.deepEqual(await short(l), ['Zorvex 20:00'], 'before its hour nobody marks it by a slip');
  const v = await page(l); assert.ok(v.filters.some((f) => f.key === 'tag:medicine' && f.name === 'Medicine' && f.count === 1)); assert.deepEqual((await again(l))[0].tags, ['Medicine']); assert.deepEqual((await again(l, 'tag:medicine')).map((r) => r.name), ['Zorvex']);
  l.to('20:05'); const [r] = await again(l); assert.deepEqual([r.tick, r.mark, r.right], ['open', 'Taken', '20:00']); const d = await l.e.run({ do: 'tick', id: r.of!, done: true }); assert.ok(d.ok);
  assert.deepEqual(l.all('2027-01-04', '2027-01-05'), ['04 20:05 Zorvex done', '05 20:00 Zorvex planned']); assert.deepEqual(await short(l), ['Zorvex tomorrow 20:00']); await l.undo(d); assert.deepEqual(await short(l), ['Zorvex 20:00 open']);
});
test('two hours of one medicine are one row, and the same medicine of two people is two', async () => {
  const l = await life('2027-01-04T07:00'); await l.say('Zorvex at 8 and 8', [{ ...ZORVEX, times: ['08:00', '20:00'] }]); await l.say("Amma's Zorvex at 8", [{ ...ZORVEX, times: ['08:00'], whose: 'Amma' }]); l.to('08:10'); const rows = await again(l); assert.equal(rows.length, 2);
  const mine = rows.find((r) => r.name === 'Zorvex')!; await l.e.run({ do: 'tick', id: mine.of!, done: true }); assert.deepEqual(l.all('2027-01-04').filter((x) => x.endsWith('done')), ['04 08:10 Zorvex done']); assert.deepEqual((await short(l)).sort(), ["Amma's Zorvex 08:00 open", 'Zorvex 20:00']);
  l.to('20:10'); const late = (await again(l)).find((r) => r.name === 'Zorvex')!; assert.equal(late.right, '20:00'); await l.e.run({ do: 'tick', id: late.of!, done: true }); assert.deepEqual(l.all('2027-01-04').filter((x) => x.endsWith('done')), ['04 08:10 Zorvex done', '04 20:10 Zorvex done'], 'the very dose that the row names, whichever record it stands on');
  // Written down without the owner in its name, it is still somebody else's.
  const me = l.e.ctx().w.me, hers = [...l.e.store.things()].find((t) => t.role === 'rhythm' && !!t.about)!; l.e.change(() => l.e.store.commit(me, [{ ...hers, name: 'Zorvex' }, { ...l.e.store.find(hers.serves)!, name: 'Zorvex' }])); assert.equal((await again(l)).length, 2);
});
test('a dose that was missed yesterday is not offered as one of today', async () => {
  const l = await life('2027-01-04T12:00'); await l.say('Zorvex at 8 every evening', [ZORVEX]); l.to('2027-01-05T12:00'); assert.deepEqual(await short(l), ['Zorvex 20:00']);
});
test('a task that repeats is there too: with a turn of today under "Today", otherwise below the tasks, and is counted with its tag', async () => {
  const l = await life('2027-01-04T12:00'); await l.say('Call Asha', [{ do: 'task', what: 'Call Asha' }]); await l.say('Bins every Thursday', [{ do: 'task', what: 'Bins', every: 'week', on: [4] }]); await l.say('Water the plants every day at 7 pm', [{ do: 'task', what: 'Water the plants', time: '19:00', every: 'day' }]);
  const v = await page(l); assert.deepEqual(v.groups.map((g) => [g.id, g.rows.map((r) => r.name)]), [['today', ['Water the plants']], ['on-their-own', ['Call Asha']], ['again', ['Bins']]]); assert.deepEqual(await short(l), ['Water the plants 19:00 open', 'Bins Thursday']); assert.match(String(v.line), /^One of your own/); assert.equal(v.filters[0].count, 3);
  const r = v.groups[0].rows[0]; await l.e.run({ do: 'tick', id: r.of!, done: true }); assert.deepEqual(await short(l), ['Water the plants tomorrow 19:00', 'Bins Thursday']); await l.e.run({ do: 'tag', id: r.id, name: 'Garden', on: true }); assert.match(String((await page(l, 'tag:garden')).line), /^One under Garden/);
});
test('a class, a payment that only goes out, hours of work and what is over are not listed', async () => {
  const l = await life('2027-01-04T12:00'); await l.say('Yoga class every Monday at 7 pm', [{ do: 'event', what: 'Yoga class', time: '19:00', every: 'week', on: [1] }]); await l.say('The phone is 499 a month', [{ do: 'spend', what: 'Phone', sum: '499', every: 'month' }]); await l.say('I work 10 to 6', [{ do: 'work_hours', time: '10:00', end: '18:00', every: 'week', on: [1, 2, 3, 4, 5] }]); await l.say('Zorvex tonight at 8', [{ ...ZORVEX, day: '2027-01-04', until: '2027-01-04' }]);
  assert.deepEqual(await short(l), ['Zorvex 20:00']); l.to('2027-01-05T12:00'); assert.deepEqual(await again(l), []); assert.equal(String((await page(l)).line), 'Nothing waiting here.');
});
