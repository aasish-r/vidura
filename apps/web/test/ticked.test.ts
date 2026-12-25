import assert from 'node:assert/strict';
import test from 'node:test';
import { withTicked } from '../src/screens/tasks/ticked.ts';

const group = (id: string, ...rows: string[]) => ({ id, name: id, rows: rows.map((r) => ({ id: r, name: r, tick: 'open' as const })) });
const seen = (groups: ReturnType<typeof withTicked>) => groups.map((g) => `${g.id}: ${g.rows.map((r) => (r.tick === 'done' ? `[${r.id}]` : r.id)).join(' ')}`);

test('a ticked task stays in its place, also when it was the last of its group', () => {
  const before = [group('goa', 'leave', 'flights', 'stay'), group('home', 'flats'), group('own', 'bill')];
  assert.deepEqual(seen(withTicked(before, [group('goa', 'leave', 'stay'), group('own', 'bill')], new Set(['flights', 'flats']))), ['goa: leave [flights] stay', 'home: [flats]', 'own: bill']);
});
test('what left the list for another reason is not brought back, and what came back is there once', () => {
  const before = [group('goa', 'leave', 'flights')];
  assert.deepEqual(seen(withTicked(before, [group('goa', 'leave')], new Set())), ['goa: leave']);
  assert.deepEqual(seen(withTicked(before, [group('goa', 'leave', 'flights')], new Set(['flights']))), ['goa: leave flights']);
});
