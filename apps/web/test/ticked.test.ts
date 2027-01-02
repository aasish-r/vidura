import assert from 'node:assert/strict';
import test from 'node:test';
import { inPlace, withTicked } from '../src/screens/tasks/ticked.ts';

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
const none = () => ({ ticked: new Set<string>(), done: new Set<string>(), back: new Set<string>() }), shown = (groups: ReturnType<typeof inPlace>) => groups.map((g) => `${g.id}: ${g.rows.map((r) => (r.tick === 'done' ? `[${r.id}]` : r.id)).join(' ')}`), over = (...rows: string[]) => ({ id: 'done', name: 'Done', rows: rows.map((r) => ({ id: r, name: r, tick: 'done' as const })) });
test('what was ticked is not said twice: it stays above until the page rests, and then stands under "Done"', () => {
  const before = [group('later', 'stamp', 'door'), over('gate')], now = [group('later', 'door'), over('stamp', 'gate')]; assert.deepEqual(shown(inPlace(before, now, { ...none(), ticked: new Set(['stamp']), done: new Set(['stamp']) })), ['later: [stamp] door', 'done: [gate]']); assert.deepEqual(shown(inPlace([], now, none())), ['later: door', 'done: [stamp] [gate]']);
  assert.deepEqual(shown(inPlace([group('later', 'stamp')], [over('stamp')], { ...none(), ticked: new Set(['stamp']), done: new Set(['stamp']) })), ['later: [stamp]'], 'the first one of all');
});
test('what was taken back under "Done" stays there, open, and is marked again in the same place; above, nothing moves meanwhile', () => {
  const before = [group('later', 'door'), over('a', 'stamp', 'b')], back = { ...none(), back: new Set(['stamp']) }, once = inPlace(before, [group('later', 'stamp', 'door'), over('a', 'b')], back); assert.deepEqual(shown(once), ['later: door', 'done: [a] stamp [b]']);
  assert.deepEqual(shown(inPlace(once, [group('later', 'door'), over('stamp', 'a', 'b')], back)), ['later: door', 'done: [a] [stamp] [b]']); assert.deepEqual(shown(inPlace([], [group('later', 'stamp', 'door'), over('a', 'b')], none())), ['later: stamp door', 'done: [a] [b]']);
  assert.deepEqual(shown(inPlace([over('stamp')], [group('later', 'stamp')], back)), ['done: stamp'], 'the only one');
});
test('a turn of what repeats that was taken back keeps its row above in its group', () => {
  const go = { to: 'task' as const, id: 'telma' }, before = [{ id: 'again', name: 'again', rows: [{ id: 'telma', name: 'Telma', go }, { id: 'bins', name: 'Bins' }] }, { id: 'done', name: 'Done', rows: [{ id: 'telma@1', name: 'Telma', go, tick: 'done' as const }] }];
  const now = [{ id: 'today', name: 'today', rows: [{ id: 'telma', name: 'Telma', go, of: 'telma@1', tick: 'open' as const }] }, { id: 'again', name: 'again', rows: [{ id: 'bins', name: 'Bins' }] }]; assert.deepEqual(shown(inPlace(before, now, { ...none(), back: new Set(['telma@1']) })), ['again: telma bins', 'done: telma@1']);
});
