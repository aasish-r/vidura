import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import { address, parentOf, type Place, placeAt, same } from '../src/routes.ts';

const id = fc.oneof(fc.string({ minLength: 1 }), fc.constantFrom('-', '--', '%2D', 'run@2026-12-17', 'a/b', '#', 'नोट'));
const maybe = <T>(a: fc.Arbitrary<T>, key: string) => fc.option(a, { nil: undefined }).map((v) => (v === undefined ? {} : { [key]: v }));
const place: fc.Arbitrary<Place> = fc.oneof(
  fc.constantFrom<Place>({ to: 'today' }, { to: 'bell' }, { to: 'notes' }, { to: 'you' }, { to: 'health' }, { to: 'sealed' }, { to: 'tasks', side: 'work' }, { to: 'tasks' }, { to: 'track' }),
  fc.tuple(fc.constantFrom('task', 'said', 'turn', 'goal', 'line', 'note', 'fact'), id).map(([to, i]) => ({ to, id: i }) as Place),
  fc.tuple(fc.constantFrom('day', 'week', 'night', 'words'), id).map(([to, day]) => ({ to, day }) as Place),
  maybe(id, 'about').map((a) => ({ to: 'known', ...a }) as Place),
);

test('an address leads back to the place it was made from', async () => {
  await fc.assert(fc.property(place, (p) => { assert.deepEqual(placeAt(address(p)), p); }));
});

test('any address leads somewhere', async () => {
  await fc.assert(fc.property(fc.string(), (s) => { assert.ok(placeAt(`#/${s}`).to); assert.ok(address(placeAt(s)).startsWith('#/')); }));
  for (const bad of ['', '#', '#/', '#/nowhere', '#/task', '#/day/', '#/__proto__/x', '#/constructor', '#/task/%E0%A4%A']) assert.deepEqual(placeAt(bad), { to: 'today' }, bad);
});

test('going back from any place ends at today', async () => {
  await fc.assert(fc.property(place, (p) => {
    let at = p;
    for (let i = 0; i < 4 && at.to !== 'today'; i++) at = parentOf(at);
    assert.ok(same(at, { to: 'today' }));
  }));
});
test('an old address of a page that left opens the first page of Track, where the medicines of today stand (#142)', () => {
  for (const old of ['#/track/body', '#/track/money', '#/track/time', '#/track/goals', '#/entries', '#/entries/spending/2026-11', '#/haveOwe']) assert.deepEqual(placeAt(old), { to: 'track' }, old);
  assert.deepEqual(placeAt('#/health'), { to: 'health' }, 'all medicines'); assert.deepEqual(parentOf({ to: 'health' }), { to: 'track' });
});
