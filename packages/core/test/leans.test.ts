// What others stand on stays as long as something stands on it: two and three devices, any order, opened again, and joined from a snapshot.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import type { Happening, Id, Rec, Role, Thing } from '../src/schema.ts';
import { type Change, isThing, Store } from '../src/index.ts';
import { mergeOf } from '../src/merge.ts';
import { each } from '../../../tools/safe/own-time.ts';

const DAY = '2026-12-17', T = (id: Id, role: Role, more: Partial<Thing> = {}): Rec => ({ id, role, name: id, by: 'me', via: 'said', ...more }) as Rec, H = (id: Id, more: Partial<Happening> = {}): Rec => ({ id, act: 'do', by: 'me', via: 'said', state: 'done', when: { day: DAY }, effects: [], ...more }) as Rec;
const FRAMES = ['side', 'person', 'group', 'goal', 'project', 'line'];
/** Every way in which one record names another that it stands on. */
const names = (r: Rec): Id[] => (isThing(r) ? [r.parent, r.about, r.with, r.holder, r.serves, ...(r.does ?? []).map((x) => x.thing), ...(r.members ?? [])] : [r.thing, r.about, r.with, ...r.effects.filter((x) => x.kind !== 'uses').map((x) => x.thing)]).filter((x): x is Id => !!x);
/** What stands, by the first and slow way: over all of them again until nothing changes. */
const slowly = (s: Store): Set<Id> => {
  const off = [...s.recs.values()].filter((r) => isThing(r) && FRAMES.includes(r.role) && s.isOff(r.id)), up = new Set<Id>(), on = new Map([...s.recs.values()].map((r) => [r.id, names(r)]));
  // Only planned for something that is taken back: it stands on that, and holds nothing else up until that is there again.
  const down = (id: Id) => s.isOff(id) && !up.has(id), waits = (by: Id, id: Id) => { const h = s.recs.get(by)!; return !isThing(h) && h.act === 'do' && h.state === 'planned' && !h.text && !!h.thing && h.thing !== id && down(h.thing); };
  for (let more = true; more;) { more = false; for (const f of off) if (!up.has(f.id) && [...on].some(([by, ids]) => by !== f.id && !down(by) && ids.includes(f.id) && !waits(by, f.id))) { up.add(f.id); more = true; } }
  return up;
};
const same = (s: Store) => { const up = slowly(s); for (const r of s.recs.values()) if (isThing(r) && FRAMES.includes(r.role) && s.isOff(r.id)) assert.equal(!r.gone, up.has(r.id), r.id); };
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

test('something planned for a thing that is up again holds up what else it names, whichever of the two was taken off first', () => {
  for (const order of [['trip', 'asha'], ['asha', 'trip']]) {
    const s = made('aaaaaa'); s.commit('me', [T('trip', 'goal'), T('asha', 'person')]); s.commit('me', [H('visit', { state: 'planned', thing: 'trip', about: 'asha' })]); const at = order.map((id) => s.commit('me', [{ id, gone: true as const }]).at);
    assert.ok(stands(s, 'trip'), 'by what is planned for it'); assert.ok(stands(s, 'asha'), `${order.join(', ')}: and she by that`); assert.equal(at.length, 2);
  }
});
test('random small lives of things that lean on each other in every way, in rings too: what stands is what the slow way finds', async () => {
  const n = fc.nat(7), thing = fc.record({ role: fc.constantFrom('side', 'person', 'goal', 'project', 'line', 'task', 'rhythm'), parent: fc.option(n), about: fc.option(n), serves: fc.option(n), does: fc.array(n, { maxLength: 2 }), members: fc.array(n, { maxLength: 2 }) }), hap = fc.record({ planned: fc.boolean(), thing: fc.option(n), about: fc.option(n), effects: fc.array(fc.tuple(n, fc.boolean()), { maxLength: 3 }) });
  let up = 0, down = 0;
  await fc.assert(fc.property(fc.array(thing, { minLength: 4, maxLength: 8 }), fc.array(hap, { maxLength: 3 }), fc.uniqueArray(fc.nat(10), { maxLength: 11 }), fc.array(fc.nat(10), { maxLength: 4 }), (ts, hs, offs, backs) => {
    const s = made('aaaaaa'), id = (k: number | null) => (k === null ? {} : { v: `t${k}` }).v, recs = [...ts.map((t, i) => T(`t${i}`, t.role as Role, JSON.parse(JSON.stringify({ parent: id(t.parent), about: id(t.about), serves: id(t.serves), does: t.does.map((k) => ({ thing: id(k), kind: 'serves', n: 1 })), members: t.members.map(id) })) as Partial<Thing>)), ...hs.map((h, i) => H(`h${i}`, JSON.parse(JSON.stringify({ state: h.planned ? 'planned' : 'done', thing: id(h.thing), about: id(h.about), effects: h.effects.map(([k, uses]) => ({ thing: id(k), kind: uses ? 'uses' : 'serves', n: 1 })) })) as Partial<Happening>))];
    const did = recs.map((r) => s.commit('me', [r]).at), undone = new Map<number, string>(); for (const k of offs) if (did[k]) { undone.set(k, s.undo(did[k], 'me').change.at); same(s); } for (const k of backs) { const u = undone.get(k); if (u) { s.undo(u, 'me'); undone.delete(k); same(s); } }
    const again = made('aaaaaa'); again.restore(structuredClone(s.snapshot()), structuredClone([...s.log.values()])); same(again); const joined = made('dddddd'); joined.join(structuredClone(s.snapshot())); same(joined);
    for (const r of s.recs.values()) if (s.isOff(r.id) && isThing(r) && FRAMES.includes(r.role)) { if (r.gone) down++; else up++; }
  }), { numRuns: Number(process.env.RUNS ?? 600) });
  assert.ok(up > 50 && down > 50, `both must come up: ${up} and ${down}`);
});
/** `n` projects taken off, and one note that stands on them: in a chain, in either order, or on all of them at once. How long the store needs for one ordinary change after that, by its own time (tools/safe/own-time.ts): other tests run beside it. */
function costs(n: number, how: 'down' | 'up' | 'one' | 'plan'): number {
  const s = made('aaaaaa'), all = Array.from({ length: n }, (_, i) => i), next = (i: number) => (how === 'down' ? i - 1 : i + 1);
  s.commit('me', all.map((i) => T(`p${i}`, 'project', how !== 'one' && how !== 'plan' && next(i) >= 0 && next(i) < n ? { parent: `p${next(i)}` } : {}))); const last = how === 'down' ? n - 1 : 0;
  // Each is up only once the one before is: something planned for that one names it.
  if (how === 'plan') s.commit('me', all.slice(1).map((i) => H(`w${i}`, { state: 'planned', thing: `p${i - 1}`, about: `p${i}` })));
  s.commit('me', [how === 'one' ? H('all', { effects: all.map((i) => ({ thing: `p${i}`, kind: 'serves' as const, n: 1, unit: 'count' as const })) }) : T('note', 'note', { parent: `p${last}` })]); s.commit('me', all.map((i) => ({ id: `p${i}`, gone: true as const }))); same2(s, n);
  return each((i) => s.commit('me', [T(`n${i}`, 'note')]));
}
const same2 = (s: Store, n: number) => { for (let i = 0; i < n; i++) assert.ok(stands(s, `p${i}`), `p${i} is held by what stands on it`); };
for (const [how, what] of [['down', 'each on the one before'], ['up', 'each on the next'], ['one', 'all under one happening'], ['plan', 'each by what is planned for the one before']] as const) test(`thousands that were taken off, ${what}: the next change costs little, and four times as many cost about four times as much`, () => {
  // Straight work took 4 to 9 times as much, and once 12 on a full machine; work that walks everything again for each takes 16 and more, every time. So what is over is asked again, unless it is far over.
  let two = 0, eight = 0; for (let i = 0; i < 5 && (!i || (eight < 500 && (eight >= 50 || eight >= 12 * two))); i++) { two = costs(2000, how); eight = costs(8000, how); }
  assert.ok(eight < 50, `${eight} ms`); assert.ok(eight < 12 * two, `${two} ms and ${eight} ms`);
});
