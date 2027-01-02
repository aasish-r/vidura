// Tags in a person's own words, and the link to a goal that comes of a name (docs/decisions/230). It begins on an empty app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { begun } from './begun.ts';
import { hands } from './hands.ts';
import type { Tag } from '../src/views/notes.ts';

/** What a chip says, without where it leads. */
const said = (tags: Tag[] | undefined) => tags!.map(({ go: _, of: __, ...t }) => t);
const life = async () => { const { e } = await begun(), me = e.ctx().w.me; await e.run({ do: 'write', text: 'Ask about the night train' }); const id = e.store.things('note')[0].id;
  e.change(() => e.store.commit(me, [{ id: 'book', role: 'task', name: 'Book the train', by: me, via: 'said', state: 'open', tagWords: ['Work'] }]));
  const goal = (name: string, gid = 'goa') => e.change(() => e.store.commit(me, [{ id: gid, role: 'goal', name, by: me, via: 'said', state: 'open' }]));
  return { e, id, goal, tag: (of: string, name: string, on = true) => e.run({ do: 'tag', id: of, name, on }), on: async (of = id) => (await e.once('note', { id: of })).tags!.filter((t) => t.on).map((t) => t.name), task: () => e.once('task', { id: 'book' }) }; };

test('a note takes several tags in any words, once each, and each is a filter of its own', async () => {
  const l = await life(); assert.ok((await l.tag(l.id, '#Trains')).ok); assert.ok((await l.tag(l.id, '  slow   travel ')).ok); assert.equal((await l.tag(l.id, 'trains')).ok, false); assert.equal((await l.tag(l.id, ' # ')).ok, false); assert.deepEqual(await l.on(), ['Trains', 'slow travel']);
  const v = await l.e.once('notes', {}); assert.deepEqual(v.filters.map((f) => f.name).filter((n) => /train|travel/i.test(n)).sort(), ['Trains', 'slow travel']); assert.equal((await l.e.once('notes', { filter: 'tag:trains' })).items.length, 1); assert.equal((await l.e.once('notes', { filter: 'tag:boats' })).items.length, 0);
  const d = await l.tag(l.id, 'TRAINS', false); assert.deepEqual(await l.on(), ['slow travel']); await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(await l.on(), ['Trains', 'slow travel']);
});
test('a tag that is called like a goal is the link to it, also when the goal comes later, and goals are proposed first', async () => {
  const l = await life(); await l.tag(l.id, 'goa trip'); assert.equal((await l.e.once('note', { id: l.id })).goal, undefined); l.goal('Goa trip'); assert.equal((await l.e.once('note', { id: l.id })).goal!.name, 'Goa trip');
  assert.deepEqual(said((await l.task()).tags), [{ name: 'Work', on: true }, { name: 'Goa trip', on: false, goal: true }]); await l.tag('book', 'Goa trip'); const g = await l.e.once('goal', { id: 'goa' }); assert.deepEqual([g.todo.map((t) => t.name), g.notes.map((n) => n.name)], [['Book the train'], ['Ask about the night train']]);
  const t = await l.e.once('tasks', { filter: 'tag:work' }); assert.deepEqual(t.groups.map((x) => [x.name, x.rows.map((r) => r.tags)]), [['Later', [['Goa trip']]]], 'it stays with work, and says its goal');
  await l.e.run({ do: 'edit', id: 'goa', set: { name: 'Goa in May' } }); assert.deepEqual(await l.on(), ['Goa in May'], 'a goal that is renamed keeps its links'); await l.tag('book', 'Goa in May', false); assert.deepEqual((await l.e.once('goal', { id: 'goa' })).todo, []);
});
test('a project is proposed like a goal, and is said to be a project', async () => {
  const l = await life(); const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'recipes', role: 'project', name: 'Recipes', by: me, via: 'said', state: 'open' }])); assert.deepEqual(said((await l.task()).tags), [{ name: 'Work', on: true }, { name: 'Recipes', on: false, goal: true, project: true }]);
});
test('a task that hung on a goal from the beginning is taken off by the same tap', async () => {
  const l = await life(); l.goal('Goa trip'); await l.e.run({ do: 'edit', id: 'book', set: { parent: 'goa' } }); assert.deepEqual(said((await l.task()).tags!.filter((t) => t.on)), [{ name: 'Goa trip', on: true, goal: true }, { name: 'Work', on: true }]);
  await l.tag('book', 'Goa trip', false); assert.equal(l.e.store.thing('book').parent, undefined); assert.deepEqual(said((await l.task()).tags!.filter((t) => t.on)), [{ name: 'Work', on: true }]);
});
test('what is shared, sealed or no note and no task takes no tag', async () => {
  const l = await life(); l.goal('Goa trip'); const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'arjun', role: 'person', name: 'Arjun', by: me, via: 'said' }, { id: 'ours', role: 'task', name: 'Bins', by: me, via: 'said', state: 'open', with: 'arjun', holder: me }]));
  for (const id of ['goa', 'arjun', 'ours', 'nobody']) assert.equal((await l.tag(id, 'x')).ok, false, id);
});

// Tags in place of Work and Personal (docs/decisions/233). Each begins on an empty app, and what is on record was said or tapped.
const HOURS = { do: 'work_hours', time: '10:00', end: '18:00', every: 'week', on: [1, 2, 3, 4, 5] } as const;
const own = async () => { const l = await begun(hands()), e = l.e, find = (name: string) => [...e.store.things()].find((t) => t.name === name)!; return { ...l, find, put: (name: string, tag: string, on = true) => e.run({ do: 'tag', id: find(name).id, name: tag, on }), rows: async (filter?: string) => (await e.once('tasks', filter ? { filter } : {})).groups.flatMap((g) => g.rows), names: async (filter?: string) => (await e.once('tasks', filter ? { filter } : {})).groups.flatMap((g) => g.rows.map((r) => String(r.name))) }; };
test('Work is there on an empty app, a task gets it by a tap, and only then may it lie in the hours of work', async () => {
  const l = await own(); await l.say('I work Monday to Friday, 10 to 6', [HOURS]); await l.say('Write the report, 2 hours', [{ do: 'task', what: 'Write the report', n: 2, unit: 'hours' }]); await l.say('Oil the door, 2 hours', [{ do: 'task', what: 'Oil the door', n: 2, unit: 'hours' }]);
  const { id } = l.find('Write the report'); assert.deepEqual(said((await l.e.once('task', { id })).tags), [{ name: 'Work', on: false }]); assert.deepEqual(await l.names('tag:work'), []); assert.ok((await l.put('Write the report', 'work')).ok); assert.deepEqual(l.find('Write the report').tagWords, ['Work']); assert.deepEqual([await l.names('tag:work'), (await l.names()).sort()], [['Write the report'], ['Oil the door', 'Write the report']]);
  await l.e.run({ do: 'place', ids: 'all', from: '2026-12-28', to: '2026-12-31' }); const at = (name: string) => [...l.e.store.haps()].find((h) => h.thing === l.find(name).id && h.state === 'planned')!.when.start!.slice(11); assert.ok(at('Write the report') > '08:00' && at('Write the report') < '18:00', at('Write the report')); const oil = at('Oil the door'); assert.ok(oil <= '08:00' || oil >= '18:00', oil);
  await l.put('Write the report', 'Work', false); assert.deepEqual(await l.names('tag:work'), []); assert.equal(l.find('Write the report').tagWords, undefined);
});
test('the page by tags counts each tag that is in use, Work first, and a task that is said under a tag has it', async () => {
  const l = await own(); for (const x of ['Mend the gate', 'Call Asha', 'Draw the plan']) await l.say(x, [{ do: 'task', what: x }]); await l.put('Mend the gate', 'Garden'); await l.put('Call Asha', 'Garden'); await l.put('Draw the plan', 'Work'); const v = await l.e.once('tasks', {});
  assert.deepEqual(v.filters.map((f) => [f.key, f.name, f.count]), [['', 'All', 3], ['tag:work', 'Work', 1], ['tag:garden', 'Garden', 2]]); assert.equal(v.at, ''); assert.deepEqual((await l.names('tag:garden')).sort(), ['Call Asha', 'Mend the gate']); assert.match(String((await l.e.once('tasks', { filter: 'tag:garden' })).line), /^Two under Garden/);
  assert.equal((await l.e.once('tasks', { filter: 'tag:gone' })).at, '', 'an address of a tag that is gone shows all'); await l.e.say('Buy seeds', { to: 'tasks', filter: 'tag:garden' }); assert.deepEqual((await l.names('tag:garden')).length, 3);
});
test('a goal called Work that gets another name leaves the tag Work where it is, and its tasks stay with it', async () => {
  const l = await own(); await l.say('Draw the plan', [{ do: 'task', what: 'Draw the plan' }]); await l.put('Draw the plan', 'Work'); const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'g', role: 'goal', name: 'Work', by: me, via: 'said', state: 'open' }])); assert.ok((await l.e.run({ do: 'edit', id: 'g', set: { name: 'The studio' } })).ok);
  assert.deepEqual([l.find('Draw the plan').tagWords, l.find('Draw the plan').linkWords], [['Work'], ['g']]); assert.deepEqual(await l.names('tag:work'), ['Draw the plan']); assert.deepEqual((await l.e.once('goal', { id: 'g' })).todo.map((t) => t.name), ['Draw the plan']);
});
test('a routine takes tags too, and neither a medicine nor the hours of work do', async () => {
  const l = await own(); await l.say('Water the plants every day at 7 pm', [{ do: 'task', what: 'Water the plants', time: '19:00', every: 'day' }]); await l.say('I work Monday to Friday, 10 to 6', [HOURS]); assert.ok((await l.put('Water the plants', 'Garden')).ok); assert.equal((await l.put('Work', 'Garden')).ok, false);
  const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'm', role: 'line', name: 'Metformin', by: me, via: 'said', line: { unit: 'dose', shape: 'sum' } }, { id: 'm1', role: 'rhythm', name: 'Metformin', serves: 'm', by: me, via: 'said', rule: { freq: 'day', from: '2026-12-28', at: '08:00' } }])); assert.equal((await l.e.run({ do: 'tag', id: 'm1', name: 'Garden', on: true })).ok, false);
});
test('each row carries its tags, Work first, its goal before them, without the one the list is open on', async () => {
  const l = await own(); await l.say('Ask for leave', [{ do: 'task', what: 'Ask for leave' }]); const me = l.e.ctx().w.me, tags = async (filter?: string) => (await l.rows(filter)).map((r) => r.tags); assert.deepEqual(await tags(), [undefined]);
  for (const g of ['Goa trip', 'Home']) l.e.change(() => l.e.store.commit(me, [{ id: g, role: 'goal', name: g, by: me, via: 'said', state: 'open' }])); for (const w of ['Papers', 'Goa trip', 'Home', 'Work']) assert.ok((await l.put('Ask for leave', w)).ok);
  assert.deepEqual(await tags(), [['Goa trip', 'Work', 'Papers', 'Home']]); assert.deepEqual(await tags('tag:work'), [['Goa trip', 'Papers', 'Home']]); assert.deepEqual(await tags('tag:papers'), [['Goa trip', 'Work', 'Home']]); assert.deepEqual(await tags('Goa trip'), [['Work', 'Papers', 'Home']]);
});
test('every tag in use has its list, however many there are, and the count of Work is what its list holds', async () => {
  const l = await own(), many = Array.from({ length: 11 }, (_, i) => `Kind ${i}`); await l.say('Mend the gate', [{ do: 'task', what: 'Mend the gate' }]); for (const w of [...many, 'Work']) assert.ok((await l.put('Mend the gate', w)).ok, w); assert.equal((await l.put('Mend the gate', 'One more')).ok, false);
  const v = await l.e.once('tasks', {}); assert.equal(v.filters.length, 13); for (const f of v.filters) { assert.equal(f.count, 1, String(f.name)); assert.deepEqual(await l.names(f.key), ['Mend the gate']); }
  const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'g', role: 'goal', name: 'Work', by: me, via: 'said', state: 'open' }])); const w = await l.e.once('tasks', { filter: 'tag:work' }); assert.deepEqual([w.filters[1].count, w.groups.map((g) => g.rows.length)], [1, [1]], 'a goal called Work changes nothing about it');
});
test('the last task under a tag is ticked: the list stays with what is done alone, and Undo brings the task back to it', async () => {
  const l = await own(); for (const x of ['Mend the gate', 'Call Asha']) await l.say(x, [{ do: 'task', what: x }]); await l.put('Mend the gate', 'Garden'); const d = await l.e.run({ do: 'tick', id: l.find('Mend the gate').id, done: true }); const v = await l.e.once('tasks', { filter: 'tag:garden' });
  assert.deepEqual([v.at, v.groups.map((g) => [g.id, ...g.rows.map((r) => r.name)]), String(v.line)], ['tag:garden', [['done', 'Mend the gate']], 'Nothing waiting here.']); assert.deepEqual(v.filters.map((f) => [f.name, f.count]), [['All', 1], ['Work', 0], ['Garden', 0]]); await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(await l.names('tag:garden'), ['Mend the gate']);
});
test('two tasks of one name keep their hours on the page beside their tags', async () => {
  const l = await own(); for (const time of ['17:00', '18:00']) await l.say(`Call Asha on the 20th at ${time}`, [{ do: 'task', what: 'Call Asha', day: '2027-01-20', time }]); const both = [...l.e.store.things('task')].filter((t) => t.name === 'Call Asha'); assert.equal(both.length, 2); for (const t of both) assert.ok((await l.e.run({ do: 'tag', id: t.id, name: 'Family', on: true })).ok);
  const rows = await l.rows(); assert.deepEqual(rows.map((r) => r.tags), [['Family'], ['Family']]); assert.deepEqual(rows.map((r) => /17:00|18:00/.exec(String(r.right))?.[0]).sort(), ['17:00', '18:00']);
});
