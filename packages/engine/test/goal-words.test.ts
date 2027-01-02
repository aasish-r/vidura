// Goals, projects and people stand in the row of words on the page of tasks, and the page is one list (docs/decisions/273). Each begins on an empty app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Out } from '@vidura/engine';
import { begun } from './begun.ts';
import { hands } from './hands.ts';

const life = async () => {
  const h = hands(), l = await begun(h), e = l.e, me = e.ctx().w.me, made = { by: me, via: 'said' as const }, page = (filter?: string) => e.once('tasks', filter ? { filter } : {}), find = (name: string) => [...e.store.things()].find((t) => t.name === name)!;
  return { ...l, me, page, find, put: (r: object) => e.change(() => e.store.commit(me, [{ state: 'open', ...made, ...r } as never])), words: async () => (await page()).filters.map((f) => `${f.name} ${f.count}`), names: async (filter?: string) => (await page(filter)).groups.flatMap((g) => g.rows.map((r) => String(r.name))), tag: (name: string, tag: string) => e.run({ do: 'tag', id: find(name).id, name: tag, on: true }), task: (name: string, here?: Parameters<typeof e.say>[1]) => { h.hear({ do: 'task', what: name }); return e.say(`Remind me to ${name}`, here); } };
};
const drawn = (v: Out<'tasks'>) => v.groups.map((g) => [g.id, ...g.rows.map((r) => r.name + (r.tags ? ` [${r.tags.join(', ')}]` : ''))]);

test('a goal is said, two tasks are added to it, and its word holds them, leads to its page, and gives a task said there to it', async () => {
  const l = await life(); await l.say('Save 5000 a month for a Goa trip', [{ do: 'goal', what: 'Goa trip', sum: '5000', every: 'month' }]); const goal = l.find('Goa trip'), here = { to: 'goal', id: goal.id } as const; assert.equal(goal.role, 'goal'); assert.deepEqual(await l.words(), ['All 0', 'Work 0'], 'a goal with nothing to do has no word here');
  for (const x of ['book the flights', 'ask for leave']) await l.task(x, here); await l.task('buy a stamp'); const v = await l.page(); assert.deepEqual(v.filters.map((f) => [f.key, f.name, f.count]), [['', 'All', 3], ['tag:work', 'Work', 0], [goal.id, 'Goa trip', 2]]); assert.equal(v.open, undefined);
  assert.deepEqual(v.groups.map((g) => [g.id, g.name, g.kind]), [['later', 'Later', '3 tasks']], 'one list and no stack for a goal'); assert.deepEqual(v.groups[0].rows.map((r) => `${r.name}: ${r.tags ?? ''}`).sort(), ['Ask for leave: Goa trip', 'Book the flights: Goa trip', 'Buy a stamp: ']);
  const g = await l.page(goal.id); assert.equal(g.at, goal.id); assert.match(String(g.line), /^Two under Goa trip/); assert.deepEqual(g.open, { text: 'Open the goal', go: { to: 'goal', id: goal.id } }); assert.deepEqual(g.groups.flatMap((x) => x.rows.map((r) => r.tags)), [undefined, undefined], 'the page says it already');
  await l.task('choose a place to stay', { to: 'tasks', filter: goal.id }); assert.equal((await l.names(goal.id)).length, 3); assert.equal((await l.e.once('goal', { id: goal.id })).todo.length, 3);
  // Under another name the address leads to the same goal.
  await l.e.run({ do: 'edit', id: goal.id, set: { name: 'Goa in May' } }); const w = await l.page(goal.id); assert.deepEqual([w.at, w.filters[2].name, w.filters[2].count], [goal.id, 'Goa in May', 3]);
});
test('the last task of a goal is ticked: its word stays with what is done alone, Undo brings the task back, and an address of a goal that is over shows all', async () => {
  const l = await life(); l.put({ id: 'goa', role: 'goal', name: 'Goa trip' }); l.put({ id: 't', role: 'task', name: 'Book the flights', parent: 'goa' }); l.put({ id: 'u', role: 'task', name: 'Order milk' });
  const d = await l.e.run({ do: 'tick', id: 't', done: true }), v = await l.page('goa'); assert.deepEqual([v.at, v.groups.map((g) => [g.id, ...g.rows.map((r) => r.name)]), String(v.line), v.filters.at(-1)], ['goa', [['done', 'Book the flights']], 'Nothing waiting here.', { key: 'goa', name: 'Goa trip', count: 0 }]); assert.deepEqual(await l.words(), ['All 1', 'Work 0']); await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(await l.names('goa'), ['Book the flights']);
  await l.e.run({ do: 'tick', id: 't', done: true }); l.put({ id: 'goa', role: 'goal', name: 'Goa trip', state: 'dropped' }); for (const gone of ['goa', 'u', 'nobody']) assert.equal((await l.page(gone)).at, '', gone);
});
test('a goal and a tag of its name are one word, an old address of the tag leads to the goal, and a goal called Work is Work', async () => {
  const l = await life(); for (const x of ['Book the flights', 'Ask for leave', 'Draw the plan', 'Write the report']) l.put({ id: x, role: 'task', name: x }); assert.ok((await l.tag('Book the flights', 'goa trip')).ok); assert.equal((await l.page('tag:goa trip')).at, 'tag:goa trip');
  l.put({ id: 'goa', role: 'goal', name: 'Goa trip' }); l.put({ id: 'Ask for leave', role: 'task', name: 'Ask for leave', parent: 'goa' }); assert.deepEqual(await l.words(), ['All 4', 'Work 0', 'Goa trip 2']); const old = await l.page('tag:goa trip'); assert.equal(old.at, 'goa'); assert.equal(old.groups[0].rows.length, 2);
  l.put({ id: 'w', role: 'project', name: 'Work' }); l.put({ id: 'Draw the plan', role: 'task', name: 'Draw the plan', parent: 'w' }); assert.ok((await l.tag('Write the report', 'Work')).ok); assert.deepEqual(await l.words(), ['All 4', 'Work 2', 'Goa trip 2']); for (const at of ['tag:work', 'w']) { const v = await l.page(at); assert.equal(v.at, 'tag:work'); assert.deepEqual(v.groups[0].rows.map((r) => r.name).sort(), ['Draw the plan', 'Write the report']); assert.equal(v.open?.text, 'Open the project'); }
});
test('two goals of one name are two words that can be told apart, on the rows too', async () => {
  const l = await life(); l.put({ id: 'a', role: 'goal', name: 'Goa trip' }); l.put({ id: 'b', role: 'goal', name: 'Goa trip' }); for (const [x, parent] of [['Book the flights', 'a'], ['Ask for leave', 'b'], ['Buy sun cream', 'b']]) l.put({ id: x, role: 'task', name: x, parent });
  const keys = async () => Object.fromEntries((await l.page()).filters.slice(2).map((f) => [f.key, f.name])), at = await keys(); assert.deepEqual(Object.keys(at).sort(), ['a', 'b']); assert.deepEqual(Object.values(at).sort(), ['Goa trip', 'Goa trip 2']); assert.deepEqual(await l.names('a'), ['Book the flights']); assert.deepEqual((await l.page()).groups[0].rows.find((r) => r.id === 'Ask for leave')!.tags, [at.b]);
  l.put({ id: 'a', role: 'goal', name: 'Goa trip', text: 'with Asha' }); l.put({ id: 'b', role: 'goal', name: 'Goa trip', text: 'with Kiran' }); assert.deepEqual(await keys(), { a: 'Goa trip, with Asha', b: 'Goa trip, with Kiran' });
});
test('a task of two goals stands under both words and once in All, and a person whom a task names has a word too', async () => {
  const l = await life(); for (const [id, role, name] of [['goa', 'goal', 'Goa trip'], ['home', 'project', 'New kitchen'], ['asha', 'person', 'Asha']]) l.put({ id, role, name }); l.put({ id: 't', role: 'task', name: 'Ask for leave', parent: 'goa', linkWords: ['home', 'asha'] });
  assert.deepEqual(await l.words(), ['All 1', 'Work 0', 'Asha 1', 'Goa trip 1', 'New kitchen 1']); for (const k of ['', 'goa', 'home', 'asha']) assert.deepEqual(await l.names(k), ['Ask for leave'], k); assert.deepEqual((await l.page()).groups[0].rows[0].tags, ['Goa trip', 'New kitchen', 'Asha']); assert.deepEqual((await l.page('asha')).open, { text: 'Open their page', go: { to: 'person', id: 'asha' } });
  await l.task('call her back', { to: 'tasks', filter: 'asha' }); assert.deepEqual([...l.e.store.things('task')].find((x) => /call her back/i.test(x.name))!.linkWords, ['asha']);
});
test('under every word the list is today first, late before that, then the rest soonest first, and what comes again at the end', async () => {
  const l = await life(), day = l.e.ctx().today, on = (n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10), t = (id: string, due?: number, more: object = {}) => l.put({ id, role: 'task', name: id, ...(due === undefined ? {} : { due: { day: on(due) } }), ...more }); l.put({ id: 'goa', role: 'goal', name: 'Goa trip' });
  t('some time'); t('in nine days', 9, { parent: 'goa' }); t('in two days', 2); t('today', 0, { parent: 'goa' }); t('late', -2); t('planned in five days'); l.put({ id: 'p', act: 'do', thing: 'planned in five days', state: 'planned', effects: [], when: { day: on(5) } }); l.put({ id: 'bins', role: 'rhythm', state: undefined, name: 'bins', give: 'move', parent: 'goa', rule: { freq: 'week', on: [new Date(Date.parse(on(3))).getUTCDay()], from: on(1) } });
  assert.deepEqual(drawn(await l.page()), [['today', 'late', 'today [Goa trip]'], ['later', 'in two days', 'planned in five days', 'in nine days [Goa trip]', 'some time'], ['again', 'bins [Goa trip]']]); assert.deepEqual(drawn(await l.page('goa')), [['today', 'today'], ['later', 'in nine days'], ['again', 'bins']]); assert.equal((await l.page()).filters.find((f) => f.key === 'goa')!.count, 3);
});
