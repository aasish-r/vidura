// Looking back at a cost that was named: did it come true? (did-it-come-true, first step). What nobody said is not known, and some things are never looked at.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import type { Cost, Future } from '../src/futures.ts';
import { came, mayLook, named, type Came, type Named } from '../src/hindsight.ts';
import type { Happening, Thing } from '../src/schema.ts';
import { Store } from '../src/store.ts';

const D = (n: number): string => `2026-12-${String(n).padStart(2, '0')}`, W = (n: number, h?: string, minutes = 60) => (h ? { day: D(n), start: `${D(n)}T${h}`, minutes } : { day: D(n) });
const life = (over: Partial<Thing> = {}): { s: Store; n: { v: number } } => { const n = { v: 1 }, s = new Store('here', () => ++n.v); s.commit('me', [{ id: 't', role: 'task', name: 'Mend the gate', by: 'me', ...over }, { id: 'fund', role: 'line', name: 'Goa', by: 'me', line: { kind: 'fund', unit: 'INR' } }] as Thing[]); return { s, n }; };
const does = (o: Partial<Happening> = {}): Happening => ({ id: 'h', act: 'do', thing: 't', state: 'planned', when: W(10, '18:00'), effects: [], by: 'me', via: 'said', ...o });
/** The way is chosen: `h` stands as the choice left it. Then, perhaps, somebody says something. */
function after(x: Named, chosen: Partial<Happening>, then?: Partial<Happening>, on = 30): Came {
  const { s } = life(); s.commit('me', [does()]); const at = s.commit('me', [does(chosen)]); if (then) s.commit('me', [does({ ...chosen, ...then })]); return came(s, x, D(on), at.at);
}
const MOVED: Named = { k: 'moved', id: 'h', from: W(10, '18:00'), to: W(12, '09:00'), by: D(12) }, SKIPPED: Named = { k: 'skipped', id: 'h', from: W(10, '18:00'), by: D(10) }, UNPLACED: Named = { k: 'unplaced', id: 'h', from: W(10, '18:00'), by: D(10) }, LATE: Named = { k: 'late', id: 'h', due: D(11), by: D(11) }, SHORTER: Named = { k: 'shorter', id: 'h', was: 60, now: 30, by: D(10) }, FUND: Named = { k: 'fund', id: 'fund', deposit: 'h', was: 1500, now: 900, by: D(10) };
const into = (n: number) => [{ kind: 'moves', thing: 'fund', n, unit: 'INR' }] as Happening['effects'];

test('each kind of cost: as it was said, less, more, or not known', () => {
  const at = { when: W(12, '09:00') };
  assert.equal(after(MOVED, at, { state: 'done' }), 'yes'); assert.equal(after(MOVED, at, { state: 'done', when: W(10, '18:00') }), 'less'); assert.equal(after(MOVED, at, { state: 'skipped' }), 'more'); assert.equal(after(MOVED, at), 'unknown');
  assert.equal(after(SKIPPED, { state: 'skipped' }, { state: 'done' }), 'less'); assert.equal(after(SKIPPED, { state: 'skipped' }), 'unknown', 'the choice itself wrote "left out", and that is nobody’s word');
  assert.equal(after(UNPLACED, {}, { state: 'done', when: W(14) }), 'yes'); assert.equal(after(UNPLACED, {}, { state: 'done', when: W(10) }), 'less'); assert.equal(after(UNPLACED, {}, { state: 'skipped' }), 'more'); assert.equal(after(UNPLACED, {}), 'unknown');
  assert.equal(after(LATE, at, { state: 'done' }), 'yes'); assert.equal(after(LATE, at, { state: 'done', when: W(11) }), 'less'); assert.equal(after(LATE, at), 'unknown');
  assert.equal(after(SHORTER, { when: W(10, '18:00', 30) }, { state: 'done' }), 'yes'); assert.equal(after(SHORTER, { when: W(10, '18:00', 30) }, { state: 'done', when: W(10, '18:00', 60) }), 'less'); assert.equal(after(SHORTER, { when: W(10, '18:00', 30) }, { state: 'skipped' }), 'more');
  assert.equal(after(FUND, { effects: into(900) }, { state: 'done' }), 'yes'); assert.equal(after(FUND, { effects: into(900) }, { state: 'done', effects: into(1500) }), 'less'); assert.equal(after(FUND, { effects: into(900) }, { state: 'done', effects: into(100) }), 'more'); assert.equal(after(FUND, { effects: into(900) }), 'unknown');
});
test('before the day is over nothing is known, and a record that was forgotten says nothing', () => {
  assert.equal(after(MOVED, { when: W(12, '09:00') }, { state: 'done' }, 12), 'unknown');
  const { s } = life(), at = s.commit('me', [does({ when: W(12, '09:00') })]); s.commit('me', [does({ when: W(12, '09:00'), state: 'done' })]); s.forget('h', 'me'); assert.equal(came(s, MOVED, D(30), at.at), 'unknown');
});
const way = (costs: Cost[], d: Happening[] = []): Future => ({ label: '', does: d, costs, lines: [], fits: true, ask: [], tell: [], proven: true });
const cost: Cost = { k: 'moved', id: 'h', name: 'Mend the gate', from: W(10, '18:00'), to: W(12, '09:00') };
test('a routine, the body, what is sealed and what is shared are never looked at, also when they became so later', () => {
  for (const over of [{ role: 'rhythm' }, { page: 'body' }, { sealed: 'x' }, { with: 'g' }] as unknown as Partial<Thing>[]) { const { s } = life(over); s.commit('me', [does()]); assert.deepEqual(named(s, way([cost])), [], JSON.stringify(over)); assert.equal(mayLook(s, 'h'), false); }
  const { s } = life(); s.commit('me', [does()]); assert.equal(named(s, way([cost])).length, 1); s.commit('me', [{ id: 't', role: 'task', name: 'Mend the gate', by: 'me', page: 'body' } as Thing]); assert.equal(mayLook(s, 'h'), false);
});
test('trouble with money: when an account would have run dry nothing of that choice is kept', () => { const { s } = life(); s.commit('me', [does()]); assert.deepEqual(named(s, way([cost, { k: 'below', account: 'a', day: D(11), n: 5 }])), []); });
test('sleep and two fixed things at one hour are not looked at, and what is kept holds no name', () => {
  const { s } = life(); s.commit('me', [does()]); const kept = named(s, way([cost, { k: 'sleep', minutes: 30, lightsOut: 0 }, { k: 'clash', id: 'h', name: 'Mend the gate' }, { k: 'without', name: 'Film' }]));
  assert.deepEqual(kept.map((x) => x.k), ['moved']); assert.doesNotMatch(JSON.stringify(kept), /Mend|Film/);
});
test('a thousand lives by dice: what comes out is what was written into them', () => {
  let r = 7; const roll = (n: number): number => { r = (r * 48271) % 2147483647; return r % n; }, seen: Record<string, number> = {};
  for (let i = 0; i < 1000; i++) {
    const { s } = life(), from = 3 + roll(10), to = from + 1 + roll(8), x: Named = { k: 'moved', id: 'h', from: W(from, '18:00'), to: W(to, '09:00'), by: D(to) };
    s.commit('me', [does({ when: x.from })]); const at = s.commit('me', [does({ when: x.to })]); let h = does({ when: x.to }); const today = from + roll(28 - from);
    // Somebody says things, one after the other. Only the last word counts.
    let word: Came = 'unknown'; for (let k = roll(4); k > 0; k--) { const w = roll(4); h = does({ when: x.to, ...(w === 0 ? { state: 'done' } : w === 1 ? { state: 'done', when: x.from } : w === 2 ? { state: 'skipped' } : { state: 'planned' }) }); s.commit('me', [h]); word = (['yes', 'less', 'more', 'unknown'] as const)[w]; }
    const want = today > to ? word : 'unknown', got = came(s, x, D(today), at.at); assert.equal(got, want, `life ${i}`); seen[got] = (seen[got] ?? 0) + 1;
  }
  for (const k of ['yes', 'less', 'more', 'unknown']) assert.ok(seen[k] > 40, `${k}: ${seen[k]}`);
});
