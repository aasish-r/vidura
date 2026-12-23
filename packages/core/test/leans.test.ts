// What others stand on stays as long as something stands on it: two and three devices, any order, opened again, and joined from a snapshot.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import type { Happening, Id, Rec, Role, Thing } from '../src/schema.ts';
import { type Change, isThing, Store } from '../src/index.ts';
import { mergeOf } from '../src/merge.ts';

const DAY = '2026-12-17', T = (id: Id, role: Role, more: Partial<Thing> = {}): Rec => ({ id, role, name: id, by: 'me', via: 'said', ...more }) as Rec, H = (id: Id, more: Partial<Happening> = {}): Rec => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', when: { day: DAY }, effects: [], ...more }) as Rec;
const FRAMES = ['side', 'person', 'group', 'goal', 'project', 'line'];
/** Every way in which one record names another that it stands on. */
const names = (r: Rec): Id[] => (isThing(r) ? [r.parent, r.about, r.with, r.holder, r.serves, ...(r.does ?? []).map((x) => x.thing), ...(r.members ?? [])] : [r.thing, r.about, r.with, ...r.effects.filter((x) => x.kind !== 'uses').map((x) => x.thing)]).filter((x): x is Id => !!x);
const loose = (s: Store): string[] => [...s.recs.values()].filter((r) => !r.gone).flatMap((r) => names(r).filter((id) => { const t = s.recs.get(id); return t?.gone && isThing(t) && FRAMES.includes(t.role); }).map((id) => `${r.id} -> ${id}`));
let clock = 1; const made = (tag: string) => new Store(tag, () => 1_800_000_000_000 + clock++ * 1000), stands = (s: Store, id: Id) => !!s.recs.get(id) && !s.recs.get(id)!.gone;

test('what a second sentence leans on stays when the first is undone, and goes with the last that leans on it', () => {
  const s = made('aaaaaa'), one = s.commit('me', [T('asha', 'person'), H('dinner', { about: 'asha', state: 'planned' })]), two = s.commit('me', [T('owed', 'line', { about: 'asha', line: { unit: 'INR', shape: 'level', kind: 'loan' } } as Partial<Thing>), H('lent', { effects: [{ thing: 'owed', kind: 'moves', n: 500, unit: 'INR' }] })]);
  s.undo(one.at, 'me'); assert.deepEqual([stands(s, 'asha'), stands(s, 'dinner'), stands(s, 'owed')], [true, false, true]);
  const back = s.undo(two.at, 'me'); assert.deepEqual([stands(s, 'asha'), stands(s, 'owed'), stands(s, 'lent')], [false, false, false], 'nobody leans on her any more');
  s.undo(back.change.at, 'me'); assert.deepEqual([stands(s, 'asha'), stands(s, 'owed'), stands(s, 'lent')], [true, true, true], 'and with the second she is there again');
});
test('a goal stays for a counted line that was taken off itself and stays for what was counted on it', () => {
  const s = made('aaaaaa'), one = s.commit('me', [T('trip', 'goal')]), two = s.commit('me', [T('fund', 'line', { parent: 'trip' })]), three = s.commit('me', [H('saved', { effects: [{ thing: 'fund', kind: 'reads', n: 1, unit: 'count' }] })]);
  s.undo(one.at, 'me'); s.undo(two.at, 'me'); assert.deepEqual([stands(s, 'trip'), stands(s, 'fund')], [true, true]); s.undo(three.at, 'me'); assert.deepEqual([stands(s, 'trip'), stands(s, 'fund')], [false, false]);
});
test('a tablet that is taken back ends, whatever hangs on it: its line stays for the dose that was taken, and its hours do not', () => {
  const s = made('aaaaaa'), one = s.commit('me', [T('pill', 'line', { line: { unit: 'dose', shape: 'sum', kind: 'body' } } as Partial<Thing>), T('hours', 'rhythm', { serves: 'pill', rule: { freq: 'day', from: DAY, at: '06:00' } })]); s.commit('me', [H('taken', { thing: 'hours', effects: [{ thing: 'pill', kind: 'reads', n: 1, unit: 'dose' }] })]);
  s.undo(one.at, 'me'); assert.deepEqual([stands(s, 'pill'), stands(s, 'hours'), stands(s, 'taken')], [true, false, true]);
});
test('a planned hour of something that was taken back holds nothing up, and one that was done does', () => {
  for (const state of ['planned', 'done'] as const) {
    const s = made('aaaaaa'), one = s.commit('me', [T('pill', 'line', { line: { unit: 'dose', shape: 'sum', kind: 'body' } } as Partial<Thing>), T('hours', 'rhythm', { serves: 'pill', rule: { freq: 'day', from: DAY, at: '06:00' } })]); s.commit('me', [H('dose', { state, thing: 'hours', effects: [{ thing: 'pill', kind: 'reads', n: 1, unit: 'dose' }] })]);
    const u = s.undo(one.at, 'me'); assert.equal(stands(s, 'pill'), state === 'done', state); s.undo(u.change.at, 'me'); assert.ok(stands(s, 'pill') && stands(s, 'hours') && s.get('dose'), 'and all of it is back');
  }
});
test('two devices compare what was taken off and not what they show: one with an older version, that knows nothing of leaning, holds the same', () => {
  const s = made('aaaaaa'), one = s.commit('me', [T('asha', 'person')]); s.commit('me', [H('lent', { about: 'asha' })]); s.undo(one.at, 'me'); assert.ok(stands(s, 'asha')); const old = made('bbbbbb'); old.join(structuredClone(s.snapshot()));
  old.recs.set('asha', { ...old.recs.get('asha')!, gone: true }); assert.equal(mergeOf(old).face(), mergeOf(s).face());
  const other = made('cccccc'); other.commit('me', [T('asha', 'person')]); assert.notEqual(mergeOf(other).face(), mergeOf(s).face());
});
test('a record whose lists are no lists names nobody, and everything else opens and comes in', () => {
  for (const more of [{ does: 'abc' }, { does: { thing: 'asha' } }, { members: 5 }, { members: {} }]) {
    const s = made('aaaaaa'); s.commit('me', [T('asha', 'person')]); s.receive({ at: 'zzzzzzzzzzzbbbbbb', by: 'me', ops: Object.entries(T('x', 'rhythm', more as unknown as Partial<Thing>)).filter(([f]) => f !== 'id').map(([f, v]) => ({ id: 'x', f, v })) });
    const again = made('aaaaaa'); again.restore(structuredClone(s.snapshot()), []); const joined = made('dddddd'); joined.join(structuredClone(s.snapshot())); for (const x of [s, again, joined]) assert.ok(stands(x, 'asha') && x.recs.has('x'), JSON.stringify(more));
  }
});
test('dice: devices that say, undo and undo again in any order end with the same records, and none of them points at what is gone', async () => {
  const ids = ['a', 'b', 'c', 'd', 'e'], pick = fc.constantFrom(...ids), step = fc.record({ dev: fc.nat(2), do: fc.constantFrom('say', 'say', 'say', 'undo', 'meet'), x: pick, y: pick, n: fc.nat(30), role: fc.constantFrom('person', 'line', 'goal', 'side'), how: fc.nat(4) });
  let gone = 0, held = 0;
  await fc.assert(fc.property(fc.array(step, { minLength: 4, maxLength: 18 }), fc.integer(), (steps, order) => {
    const devs = ['aaaaaa', 'bbbbbb', 'cccccc'].map(made), logs: Change[][] = [[], [], []];
    const meet = (k: number) => { for (const [j, l] of logs.entries()) if (j !== k) for (const c of (order & 1 ? [...l].reverse() : l)) devs[k].receive(c); };
    for (const [i, t] of steps.entries()) {
      const s = devs[t.dev], put = (rs: Rec[]) => { const c = s.commit('me', rs); if (c.ops.length) logs[t.dev].push(c); }, all = logs.flat().filter((c) => !c.undoes || t.how > 2);
      if (t.do === 'meet') meet(t.dev);
      else if (t.do === 'undo') { const c = all.filter((q) => s.log.get(q.at))[t.n % Math.max(1, all.length)]; if (c) { const u = s.undo(c.at, 'me').change; if (u.ops.length) logs[t.dev].push(u); } }
      // A sentence makes what it needs and is not there, and a record that leans on it in one of the ways there are.
      else { const need = [t.x, t.y].filter((id, k, l) => l.indexOf(id) === k && !stands(s, id)).map((id) => T(id, t.role as Role)); put([...need, ([() => H(`h${i}`, { about: t.x }), () => H(`h${i}`, { thing: t.x, effects: [{ thing: t.y, kind: 'reads', n: 1, unit: 'count' }] }), () => T(`t${i}`, 'task', { parent: t.x }), () => T(`l${i}`, 'line', { parent: t.x, about: t.y }), () => T(`r${i}`, 'rhythm', { serves: t.x, does: [{ thing: t.y, kind: 'reads', n: 1, unit: 'count' }] })])[t.how]()]); }
      assert.deepEqual(loose(s), [], `after step ${i}`);
    }
    for (const k of [0, 1, 2]) { meet(k); meet(k); } const face = (s: Store) => JSON.stringify([...s.recs.values()].map((r) => [r.id, !!r.gone]).sort()); assert.equal(face(devs[1]), face(devs[0])); assert.equal(face(devs[2]), face(devs[0])); assert.deepEqual(loose(devs[0]), []); assert.equal(devs[1].face(), devs[0].face());
    const again = made('aaaaaa'); again.restore(structuredClone(devs[0].snapshot()), structuredClone([...devs[0].log.values()])); assert.equal(face(again), face(devs[0]), 'opened again');
    const joined = made('dddddd'); joined.join(structuredClone(devs[0].snapshot())); assert.equal(face(joined), face(devs[0]), 'joined from a snapshot');
    // And both go on: what is taken back now is taken back in the one that was closed in between, too.
    for (const c of logs.flat().filter((x) => !x.undoes).slice(-4)) { const u = devs[0].undo(c.at, 'me').change; again.receive(u); joined.receive(u); assert.equal(face(again), face(devs[0]), 'opened again, and one more undone'); assert.equal(face(joined), face(devs[0]), 'joined, and one more undone'); assert.deepEqual(loose(devs[0]), []); }
    for (const r of devs[0].recs.values()) if (isThing(r) && FRAMES.includes(r.role)) { if (r.gone) gone++; else held++; }
  }), { numRuns: 1500, endOnFailure: true });
  assert.ok(gone > 100 && held > 100, `the dice meet both: ${gone} gone, ${held} that stand`);
});
test('what somebody changed by hand after the Undo is theirs: it stays when the last that leans on it goes, whichever kind it is', () => {
  const more: Record<string, [Partial<Thing>, Partial<Thing>]> = { goal: [{}, { due: { day: '2027-03-31' } }], person: [{}, { page: 'body' }], group: [{ members: [] }, { members: ['me'] }], side: [{}, { closed: '2027-01-01T10:00' }], project: [{}, { minutes: 40 }], line: [{ line: { unit: 'INR', shape: 'level', kind: 'fund' } } as Partial<Thing>, { target: { value: 7_000_000, by: '2027-03-31', since: DAY } } as Partial<Thing>] };
  const said = made('aaaaaa'), a = said.commit('me', [T('asha', 'person')]), b = said.commit('me', [H('lent', { about: 'asha' })]); said.undo(a.at, 'me'); said.commit('me', [{ ...said.recs.get('asha')!, text: 'My aunt' } as Rec]); said.undo(b.at, 'me'); assert.ok(stands(said, 'asha'), 'words that somebody wrote');
  for (const role of FRAMES) {
    const [first, by] = more[role], s = made('aaaaaa'), one = s.commit('me', [T('x', role as Role, first)]), two = s.commit('me', [H('put', { about: 'x' })]); s.undo(one.at, 'me'); assert.ok(stands(s, 'x'), role);
    const hand = s.commit('me', [{ ...s.recs.get('x')!, ...by } as Rec]); assert.ok(hand.ops.length, role); const off = s.undo(two.at, 'me'); assert.ok(stands(s, 'x'), `${role} stays`); assert.deepEqual(loose(s), []);
    const again = made('aaaaaa'); again.restore(structuredClone(s.snapshot()), []); const other = made('bbbbbb'); for (const c of [...s.log.values()].reverse()) other.receive(c); assert.ok(stands(again, 'x') && stands(other, 'x'), `${role}, opened again and on another device`);
    s.undo(hand.at, 'me'); assert.equal(stands(s, 'x'), false, `${role}: the change itself is taken back, and nothing holds it any more`); s.undo(off.change.at, 'me'); assert.ok(stands(s, 'x'));
  }
});
test('without a change by hand it goes with the last that leans on it, as before', () => {
  const s = made('aaaaaa'), one = s.commit('me', [T('trip', 'goal')]), two = s.commit('me', [H('put', { about: 'trip' })]); s.undo(one.at, 'me'); s.undo(two.at, 'me'); assert.equal(stands(s, 'trip'), false);
});
