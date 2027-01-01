import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import { address, parentOf, type Place, placeAt, same } from '../src/routes.ts';

const id = fc.oneof(fc.string({ minLength: 1 }), fc.constantFrom('-', '--', '%2D', 'run@2026-12-17', 'a/b', '#', 'नोट'));
const maybe = <T>(a: fc.Arbitrary<T>, key: string) => fc.option(a, { nil: undefined }).map((v) => (v === undefined ? {} : { [key]: v }));
const place: fc.Arbitrary<Place> = fc.oneof(
  fc.constantFrom<Place>({ to: 'today' }, { to: 'bell' }, { to: 'notes' }, { to: 'you' }, { to: 'haveOwe' }, { to: 'sealed' }, { to: 'tasks', filter: 'tag:work' }, { to: 'tasks' }, { to: 'track', page: 'money' }),
  fc.tuple(fc.constantFrom('task', 'said', 'turn', 'goal', 'line', 'note', 'person'), id).map(([to, i]) => ({ to, id: i }) as Place),
  fc.tuple(fc.constantFrom('day', 'week', 'night', 'words'), id).map(([to, day]) => ({ to, day }) as Place),
  fc.tuple(maybe(id, 'line'), maybe(id, 'month')).map(([a, b]) => ({ to: 'entries', ...a, ...b }) as Place),
  maybe(id, 'filter').map((a) => ({ to: 'notes', ...a }) as Place),
);

test('an address leads back to the place it was made from', async () => {
  await fc.assert(fc.property(place, (p) => { assert.deepEqual(placeAt(address(p)), p); }));
});

test('any address leads somewhere', async () => {
  await fc.assert(fc.property(fc.string(), (s) => { assert.ok(placeAt(`#/${s}`).to); assert.ok(address(placeAt(s)).startsWith('#/')); }));
  for (const bad of ['', '#', '#/', '#/nowhere', '#/task', '#/day/', '#/__proto__/x', '#/constructor', '#/task/%E0%A4%A']) assert.deepEqual(placeAt(bad), { to: 'today' }, bad);
});

test('the pages about what Vidura knows that there were until January 2027 lead to where it stands now', () => {
  const list = { to: 'notes', filter: 'tag:memory' }; for (const [was, now] of [['#/known', list], ['#/known/people', list], ['#/known/amma', { to: 'person', id: 'amma' }], ['#/fact/k1', { to: 'note', id: 'k1' }], ['#/fact', { to: 'today' }], ['#/known/%E0%A4%A', { to: 'today' }]] as const) assert.deepEqual(placeAt(was), now, was);
  // An answer of then still holds such a place, and its link has to lead somewhere.
  assert.equal(address({ to: 'known' } as unknown as Place), address(list as Place)); assert.equal(address({ to: 'fact', id: 'k1' } as unknown as Place), '#/note/k1');
});

test('going back from any place ends at today', async () => {
  await fc.assert(fc.property(place, (p) => {
    let at = p;
    for (let i = 0; i < 4 && at.to !== 'today'; i++) at = parentOf(at);
    assert.ok(same(at, { to: 'today' }));
  }));
});
