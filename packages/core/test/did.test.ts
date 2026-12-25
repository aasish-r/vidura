// What was done stays done, whatever another device planned before it heard of it, and a changed length does not take a move back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { type Change, type Happening, type Rec, Store } from '../src/index.ts';

const DAY = '2026-12-18', h = (more: Partial<Happening> = {}): Happening => ({ id: 'h', act: 'do', by: 'me', via: 'said', state: 'planned', effects: [], text: 'Dentist', when: { day: DAY, start: `${DAY}T10:00` }, ...more });
let now = 1_797_000_000_000; const device = (tag: string) => new Store(tag.padEnd(24, '0'), () => ++now), of = (s: Store) => s.get('h') as Happening | undefined;
const say = (s: Store, more: Partial<Happening>): Change => { const next = { ...of(s)!, ...more }; return s.commit('me', [next]); };
const plain = (s: Store) => { const { did: _, lasts: __, ...r } = of(s)!; return r; };
/** Everything a store holds, and the same store read again from what goes to the disk. */
const again = (s: Store) => { const t = new Store(s.device, () => ++now); t.restore({ ...s.snapshot(), floor: [...s.floor] }, [...s.log.values()]); return t; };

test('done on one, moved or left out on the other: it is done, at its minute, in either order and by either road', () => {
  for (const plan of [{ when: { day: '2026-12-22', start: '2026-12-22T11:00' } }, { state: 'skipped' as const }]) for (const first of [true, false]) for (const road of ['changes', 'snapshot']) for (const fresh of [true, false]) {
    const a = device('a'), b = device('b'); if (!fresh) b.receive(a.commit('me', [h()])); const mark = () => (fresh ? a.commit('me', [h({ state: 'done', when: { day: DAY, start: `${DAY}T07:01` } })]) : say(a, { state: 'done', when: { day: DAY, start: `${DAY}T07:01` } })), move = () => (fresh ? b.commit('me', [h(plan)]) : say(b, plan));
    const [x, y] = first ? [mark(), move()].slice(0, 2) : [move(), mark()].reverse(); if (road === 'changes') { b.receive(x); a.receive(y); } else { const q = a.snapshot(); a.join(b.snapshot()); b.join(q); }
    for (const s of [a, b, again(a), again(b)]) { assert.deepEqual([of(s)!.state, of(s)!.when], ['done', { day: DAY, start: `${DAY}T07:01` }]); assert.deepEqual(s.between(DAY, DAY).map((r) => r.id), ['h']); assert.equal(s.between('2026-12-22', '2026-12-22').length, 0); }
    assert.equal(a.face(), b.face());
  }
});
test('whoever has seen that it is done can take that back, move it or leave it out', () => {
  for (const next of [{ state: 'planned' as const }, { state: 'skipped' as const }, { when: { day: '2026-12-17' } }]) { const a = device('a'), b = device('b'); b.receive(a.commit('me', [h()])); b.receive(say(a, { state: 'done' })); a.receive(say(b, next)); for (const s of [a, b, again(a)]) for (const [k, v] of Object.entries(next)) assert.deepEqual(of(s)![k as 'when'], v); assert.equal(a.face(), b.face()); }
});
test('moved on one and made longer on the other: both hold, also when it is made shorter or loses its length', () => {
  for (const [had, long] of [[undefined, 90], [30, 90], [90, 30], [30, undefined]] as const) for (const first of [true, false]) {
    const m = (n?: number) => (n ? { minutes: n } : {}), a = device('a'), b = device('b'); b.receive(a.commit('me', [h({ when: { day: DAY, start: `${DAY}T10:00`, ...m(had) } })]));
    const move = () => say(a, { when: { day: '2026-12-22', start: '2026-12-22T11:00', ...m(had) } }), size = () => say(b, { when: { ...of(b)!.when, minutes: long } as Happening['when'] }), [x, y] = first ? [move(), size()] : [size(), move()].reverse(); a.receive(y); b.receive(x);
    for (const s of [a, b, again(b)]) assert.deepEqual(JSON.parse(JSON.stringify(of(s)!.when)), { day: '2026-12-22', start: '2026-12-22T11:00', ...m(long) }); assert.equal(a.face(), b.face());
  }
});
test('an Undo of the move leaves what was marked, and an Undo of the mark leaves the move', () => {
  for (const fresh of [true, false]) {
    const make = () => { const a = device('a'), b = device('b'); if (!fresh) b.receive(a.commit('me', [h()])); const done = { state: 'done' as const, when: { day: DAY, start: `${DAY}T07:01` } }, off = { when: { day: DAY, start: `${DAY}T09:00` } }; const x = fresh ? a.commit('me', [h(done)]) : say(a, done), y = fresh ? b.commit('me', [h(off)]) : say(b, off); a.receive(y); b.receive(x); return { a, b, x, y }; };
    { const { a, b, y } = make(); a.receive(b.undo(y.at, 'me').change); for (const s of [a, b]) assert.equal(of(s)?.state, 'done'); assert.equal(a.face(), b.face()); }
    { const { a, b, x } = make(); b.receive(a.undo(x.at, 'me').change); for (const s of [a, b]) assert.deepEqual([of(s)?.state, of(s)?.when.start], ['planned', `${DAY}T09:00`]); assert.equal(a.face(), b.face()); }
  }
});
test('three devices, any story, any order, by changes and by snapshots: the same on all, and nothing done is lost that nobody who knew took back', async () => {
  const step = fc.record({ who: fc.nat(2), what: fc.constantFrom('done', 'open', 'skip', 'move', 'long', 'name', 'undo', 'meet', 'read', 'again'), n: fc.nat(5) });
  await fc.assert(fc.property(fc.array(step, { minLength: 3, maxLength: 25 }), fc.boolean(), (steps, fresh) => {
    const ds = ['a', 'b', 'c'].map(device), all: Change[] = [], knows: Set<string>[] = [new Set(), new Set(), new Set()], done = new Set<string>(), off = new Set<string>(), note = (i: number, c: Change) => { if (c.ops.length) all.push(c); };
    if (!fresh) { const c = ds[0].commit('me', [h()]); all.push(c); for (const d of ds) d.receive(c); }
    for (const { who, what, n } of steps) {
      const d = ds[who], old = of(d) ?? h(), put = (more: Partial<Happening>) => { const c = d.commit('me', [{ ...old, ...more } as Rec]); note(who, c); return c; };
      if (what === 'done') { const c = put({ state: 'done', when: { ...old.when, start: `${old.when.day}T0${n}:01` } }); if (c.ops.some((o) => o.f === 'did')) { done.add(c.at); knows[who].add(c.at); } }
      else if (what === 'open' || what === 'skip') { if (of(d)) { put({ state: what === 'open' ? 'planned' : 'skipped' }); for (const x of knows[who]) off.add(x); } }
      else if (what === 'move') put({ when: { ...old.when, day: `2026-12-2${n}`, start: `2026-12-2${n}T11:00` } }); else if (what === 'long') put({ when: { ...old.when, minutes: 15 * (n + 1) } }); else if (what === 'name') put({ text: `n${n}` });
      else if (what === 'undo') { const mine = all.filter((c) => c.at.endsWith(d.device)).at(-1); if (mine) { note(who, d.undo(mine.at, 'me').change); for (const x of knows[who]) off.add(x); } }
      else if (what === 'again') ds[who] = again(d); else if (what === 'read') { const from = (who + 1 + (n % 2)) % 3; d.join(ds[from].snapshot()); for (const x of knows[from]) knows[who].add(x); }
      else for (const c of all) { d.receive(c); if (done.has(c.at)) knows[who].add(c.at); }
    }
    for (const c of all) for (const d of ds) d.receive(c); for (const d of ds) for (const x of ds) d.join(x.snapshot());
    for (const d of [...ds, ...ds.map(again)]) { assert.equal(d.face(), ds[0].face()); assert.deepEqual(d.recs.get('h'), ds[0].recs.get('h')); }
    if (done.size && !off.size) assert.equal(of(ds[0])?.state, 'done');
  }), { numRuns: Number(process.env.RUNS ?? 400) });
});
test('a record that an older Vidura marked is as it was, and odd values in the new fields break nothing', () => {
  const a = device('a'); a.receive({ at: `0hozaaaaaaa${'z'.repeat(24)}`, by: 'me', ops: Object.entries(h({ state: 'done' })).filter(([f]) => f !== 'id').map(([f, v]) => ({ id: 'h', f, v })) }); assert.equal(of(a)!.state, 'done'); assert.equal(plain(a).text, 'Dentist');
  for (const v of [5, 'x', null, [], {}, { day: 5 }, true]) for (const f of ['did', 'lasts']) { const s = device('s'); s.commit('me', [h()]); s.receive({ at: `0hpzaaaaaaa${'z'.repeat(24)}`, by: 'me', ops: [{ id: 'h', f, v }] }); assert.doesNotThrow(() => { s.between(DAY, DAY); s.face(); s.snapshot(); again(s); }); }
});
test('taken, taken back, left out, and that taken back too: it is planned again, and no "done" that was taken back returns', () => {
  const taken = { state: 'done' as const, when: { day: DAY, start: `${DAY}T09:00` } };
  for (const made of ['before', 'with it'] as const) for (const then of [{ state: 'skipped' as const }, { when: { day: '2026-12-22', start: '2026-12-22T11:00' } }]) {
    const a = device('a'), b = device('b'), both = (c: Change) => { b.receive(c); return c; }; if (made === 'before') both(a.commit('me', [h()]));
    const first = both(a.commit('me', [h(taken)])); both(a.undo(first.at, 'me').change); const was = [a, b].map((s) => [s.get('h')?.gone, of(s)?.state]);
    const next = both(a.commit('me', [h(then)])); both(a.undo(next.at, 'me').change);
    for (const [i, s] of [a, b].entries()) { assert.deepEqual([s.get('h')?.gone, of(s)?.gone ? was[i][1] : of(s)?.state], was[i], `${made} ${JSON.stringify(then)}`); assert.equal(s.between(DAY, DAY).some((r) => r.state === 'done'), false); }
    assert.equal(again(a).between(DAY, DAY).some((r) => r.state === 'done'), false); assert.equal(a.face(), b.face());
  }
});
