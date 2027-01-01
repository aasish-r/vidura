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
test('what repeats stays under "Today" where the finger ticked it, also when its next turn is tomorrow and the page draws itself again', () => {
  const row = (id: string, of?: string) => ({ id, name: id, right: of ? 'today' : 'tomorrow', ...(of ? { of, tick: 'open' as const } : {}) }), g = (id: string, ...rows: ReturnType<typeof row>[]) => ({ id, name: id, rows }), on = new Set(['telma']);
  const before = [g('today', row('bill', 'b'), row('telma', 't'), row('plants', 'p')), g('again', row('bins'))], now = [g('today', row('bill', 'b'), row('plants', 'p')), g('again', row('telma'), row('bins'))], once = withTicked(before, now, on);
  assert.deepEqual(seen(once), ['today: bill telma plants', 'again: bins']); assert.equal(once[0].rows[1].right, 'tomorrow', 'it reads as it is now'); assert.deepEqual(seen(withTicked(once, now, on)), ['today: bill telma plants', 'again: bins'], 'drawn once more');
  assert.deepEqual(seen(withTicked([g('today', row('telma', 't')), g('again', row('bins'))], [g('again', row('telma'), row('bins'))], on)), ['today: telma', 'again: bins'], 'the last of today'); assert.deepEqual(seen(withTicked(before, now, new Set())), ['today: bill plants', 'again: telma bins'], 'changed from elsewhere, it stands where it belongs');
});
