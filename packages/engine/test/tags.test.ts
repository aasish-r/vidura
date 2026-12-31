// Tags in a person's own words, and the link to a goal that comes of a name (docs/decisions/230). It begins on an empty app.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { begun } from './begun.ts';

const life = async () => { const { e } = await begun(), me = e.ctx().w.me; await e.run({ do: 'write', text: 'Ask about the night train' }); const id = e.store.things('note')[0].id;
  e.change(() => e.store.commit(me, [{ id: 'work', role: 'side', name: 'Work', by: me, via: 'said' }, { id: 'personal', role: 'side', name: 'Personal', by: me, via: 'said' }, { id: 'book', role: 'task', name: 'Book the train', by: me, via: 'said', state: 'open', parent: 'work' }]));
  const goal = (name: string, gid = 'goa') => e.change(() => e.store.commit(me, [{ id: gid, role: 'goal', name, by: me, via: 'said', state: 'open', parent: 'personal' }]));
  return { e, id, goal, tag: (of: string, name: string, on = true) => e.run({ do: 'tag', id: of, name, on }), on: async (of = id) => (await e.once('note', { id: of })).tags!.filter((t) => t.on).map((t) => t.name), task: () => e.once('task', { id: 'book' }) }; };

test('a note takes several tags in any words, once each, and each is a filter of its own', async () => {
  const l = await life(); assert.ok((await l.tag(l.id, '#Trains')).ok); assert.ok((await l.tag(l.id, '  slow   travel ')).ok); assert.equal((await l.tag(l.id, 'trains')).ok, false); assert.equal((await l.tag(l.id, ' # ')).ok, false); assert.deepEqual(await l.on(), ['Trains', 'slow travel']);
  const v = await l.e.once('notes', {}); assert.deepEqual(v.filters.map((f) => f.name).filter((n) => /train|travel/i.test(n)).sort(), ['Trains', 'slow travel']); assert.equal((await l.e.once('notes', { filter: 'tag:trains' })).items.length, 1); assert.equal((await l.e.once('notes', { filter: 'tag:boats' })).items.length, 0);
  const d = await l.tag(l.id, 'TRAINS', false); assert.deepEqual(await l.on(), ['slow travel']); await l.e.run({ do: 'undo', change: d.change! }); assert.deepEqual(await l.on(), ['Trains', 'slow travel']);
});
test('a tag that is called like a goal is the link to it, also when the goal comes later, and goals are proposed first', async () => {
  const l = await life(); await l.tag(l.id, 'goa trip'); assert.equal((await l.e.once('note', { id: l.id })).goal, undefined); l.goal('Goa trip'); assert.equal((await l.e.once('note', { id: l.id })).goal!.name, 'Goa trip');
  assert.deepEqual((await l.task()).tags, [{ name: 'Goa trip', on: false, goal: true }]); await l.tag('book', 'Goa trip'); const g = await l.e.once('goal', { id: 'goa' }); assert.deepEqual([g.todo.map((t) => t.name), g.notes.map((n) => n.name)], [['Book the train'], ['Ask about the night train']]);
  const t = await l.e.once('tasks', { side: 'work' }); assert.deepEqual(t.groups.map((x) => [x.name, x.rows.length]), [['Goa trip', 1]], 'it stays with work, under its goal');
  await l.e.run({ do: 'edit', id: 'goa', set: { name: 'Goa in May' } }); assert.deepEqual(await l.on(), ['Goa in May'], 'a goal that is renamed keeps its links'); await l.tag('book', 'Goa in May', false); assert.deepEqual((await l.e.once('goal', { id: 'goa' })).todo, []);
});
test('a project is proposed like a goal, and is said to be a project', async () => {
  const l = await life(); const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'recipes', role: 'project', name: 'Recipes', by: me, via: 'said', state: 'open', parent: 'personal' }])); assert.deepEqual((await l.task()).tags, [{ name: 'Recipes', on: false, goal: true, project: true }]);
});
test('a task that hung on a goal from the beginning is taken off by the same tap and goes back to its side', async () => {
  const l = await life(); l.goal('Goa trip'); await l.e.run({ do: 'edit', id: 'book', set: { parent: 'goa' } }); assert.deepEqual((await l.task()).tags!.filter((t) => t.on), [{ name: 'Goa trip', on: true, goal: true }]);
  await l.tag('book', 'Goa trip', false); assert.equal(l.e.store.thing('book').parent, 'personal'); assert.deepEqual((await l.task()).tags!.filter((t) => t.on), []);
});
test('what is shared, sealed or no note and no task takes no tag', async () => {
  const l = await life(); l.goal('Goa trip'); const me = l.e.ctx().w.me; l.e.change(() => l.e.store.commit(me, [{ id: 'arjun', role: 'person', name: 'Arjun', by: me, via: 'said' }, { id: 'ours', role: 'task', name: 'Bins', by: me, via: 'said', state: 'open', with: 'arjun', holder: me }]));
  for (const id of ['goa', 'arjun', 'ours', 'nobody']) assert.equal((await l.tag(id, 'x')).ok, false, id);
});
