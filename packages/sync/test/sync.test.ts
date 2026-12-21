// The ten invariants of docs/research/r1.md, each over random histories: edits, lost replies, dead networks, wrong clocks,
// key changes, lost phones, copied devices and interrupted folds. RUNS=2000 node test/sync.test.ts for a long look.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { b64 } from '@vidura/crypto';
import { type Change, type Op, type Rec, type Stamp, devOf, merge, plus } from '../src/merge.ts';
import { Fault, FOLD } from '../src/sync.ts';
import { encode, decode } from '../src/cbor.ts';
import type { MemoryStore } from '../src/store.ts';
import { type Cut, Device, World, face } from './world.ts';

const RUNS = Number(process.env.RUNS ?? 150), REC = ['r1', 'r2', 'r3'], FLD = ['title', 'day'];
const d = fc.nat(2), r = fc.constantFrom(...REC), f = fc.constantFrom(...FLD);
const cut: fc.Arbitrary<Cut | null> = fc.option(fc.record({ at: fc.nat(6), after: fc.boolean() }), { freq: 2 });
const step = fc.oneof(
  { weight: 6, arbitrary: fc.record({ t: fc.constant('set' as const), d, r, f, v: fc.nat(99) }) },
  { weight: 4, arbitrary: fc.record({ t: fc.constant('keep' as const), d, r }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('forget' as const), d, r }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('push' as const), d, cut }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('pull' as const), d, cut }) },
  { weight: 3, arbitrary: fc.record({ t: fc.constant('fold' as const), d, first: fc.boolean(), cut }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('skew' as const), d, ms: fc.integer({ min: -4e10, max: 4e10 }) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('rekey' as const) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('replace' as const), d }) },   // the phone is lost after sending, and a new one joins
);
type Step = typeof step extends fc.Arbitrary<infer T> ? T : never;
const history = fc.array(step, { minLength: 5, maxLength: 60 });

const copyOf = (d: Device) => (d.store as MemoryStore).copy();

/** Runs a history and remembers what was done, so that the end can be compared with what it should be. */
class Story {
  w = new World(); all: Change[] = []; keeps: { s: Stamp; r: string; text: string; over: Stamp[] }[] = []; words = 0;
  write(D: Device, ops: Op[]): Change { const c = D.do(ops); this.all.push(c); return c; }
  async run(s: Step): Promise<void> {
    const { w } = this; w.time += 1000;
    if (s.t === 'rekey') { w.rekey(); return; }
    const D = w.devices[s.d];
    if (s.t === 'set') this.write(D, [{ k: 'set', r: s.r, f: s.f, v: s.v }]);
    if (s.t === 'keep') {
      const over = Object.keys(D.words(s.r)), text = `sentence ${++this.words}.`;
      this.keeps.push({ s: this.write(D, [{ k: 'keep', r: s.r, f: 'body', v: text, over }]).s, r: s.r, text, over });
    }
    if (s.t === 'forget') this.write(D, [{ k: 'forget', r: s.r }]);
    if (s.t === 'push') await D.on(s.cut, (x) => x.push());
    if (s.t === 'pull') await D.on(s.cut, (x) => x.pull());
    if (s.t === 'fold') { if (s.first) await D.on(null, async (x) => { await x.push(); await x.pull(); }); await D.on(s.cut, (x) => x.fold()); }
    if (s.t === 'skew') D.skew = s.ms;
    if (s.t === 'replace' && w.nextSpare < 12) { await D.sync.push(); w.devices[s.d] = w.fresh(); }
  }
  /** What everyone should end with: every change, in the order of its stamp, with no network, no server and no folding. */
  expected(): string {
    const recs = new Map<string, Rec>();
    for (const c of [...this.all].sort((a, b) => (a.s < b.s ? -1 : 1))) for (const op of c.ops) recs.set(op.r, merge(recs.get(op.r), c.s, op));
    return face(recs);
  }
}

test('1 converge, 2 nothing acknowledged is lost, 3 folding changes nothing anyone can see', async () => {
  let folded = 0, rekeyed = 0;
  await fc.assert(fc.asyncProperty(history, async (h) => {
    const s = new Story(); for (const x of h) await s.run(x);
    await s.w.settle();
    if (s.w.space.live) folded++; if (s.w.key) rekeyed++;
    const want = s.expected();
    for (const D of [...s.w.devices, s.w.fresh()]) {
      await D.sync.pull();
      assert.equal(face(D.store), want); assert.equal(D.sync.sum, s.w.devices[0].sync.sum, 'the checksum agrees');
      assert.equal(D.sync.differs, false); assert.equal(D.sync.fault, null);
    }
  }), { numRuns: RUNS });
  assert.ok(folded > RUNS / 6 && rekeyed > RUNS / 6, `only ${folded} histories folded and ${rekeyed} changed the key`);
});

test('4 rows have no holes, and each device in order; the key never goes back', async () => {
  await fc.assert(fc.asyncProperty(history, async (h) => {
    const s = new Story(); for (const x of h) await s.run(x);
    await s.w.settle();
    const last = new Map<number, number>();
    for (const [i, x] of s.w.space.log.entries()) {
      if (i) assert.equal(x.seq, s.w.space.log[i - 1].seq + 1);
      if (last.has(x.dev)) assert.equal(x.n, last.get(x.dev)! + 1);
      last.set(x.dev, x.n);
    }
  }), { numRuns: Math.ceil(RUNS / 4) });
});

test('5 words vanish only if someone who had read them replaced or forgot them, and never flicker back', async () => {
  await fc.assert(fc.asyncProperty(history, async (h) => {
    const s = new Story();
    const seen = new Map<Device, Set<Stamp>>();
    const flicker = () => {
      for (const D of s.w.devices) {
        const gone = seen.get(D) ?? new Set(); seen.set(D, gone);
        for (const k of s.keeps) if (k.s in D.words(k.r)) { assert.ok(!gone.has(k.s), 'a replaced sentence came back'); for (const o of k.over) gone.add(o); }
      }
    };
    for (const x of h) { await s.run(x); flicker(); }
    await s.w.settle(); flicker();
    const replaced = new Set(s.keeps.flatMap((k) => k.over)), D = s.w.devices[0];
    for (const k of s.keeps) if (!D.rec(k.r)!.gone) assert.equal(k.s in D.words(k.r), !replaced.has(k.s));
  }), { numRuns: RUNS });
});

test('6 an edit made after seeing another always wins, however wrong the clocks are', async () => {
  await fc.assert(fc.asyncProperty(fc.integer({ min: -4e10, max: 4e10 }), fc.integer({ min: -4e10, max: 4e10 }), async (x, y) => {
    const w = new World(), [a, b] = w.devices; a.skew = x; b.skew = y;
    a.do([{ k: 'set', r: 'r', f: 'f', v: 'first' }]); await a.sync.push(); await b.sync.pull();
    b.do([{ k: 'set', r: 'r', f: 'f', v: 'second' }]); await b.sync.push(); await a.sync.pull();
    assert.equal(a.rec('r')!.set.f[1], 'second');
  }), { numRuns: RUNS });
});
test('6 a wrong clock is put right by the server, so edits made blind are ordered as they happened', async () => {
  const w = new World(), [a, b] = w.devices; a.skew = 3e10;
  await a.sync.pull(); await b.sync.pull();
  a.do([{ k: 'set', r: 'r', f: 'f', v: 'earlier' }]); w.time += 60_000; b.do([{ k: 'set', r: 'r', f: 'f', v: 'later' }]);
  await w.settle(); assert.equal(a.rec('r')!.set.f[1], 'later');
});

test('7 forgotten stays forgotten, and after a fold its bytes are nowhere on the server', async () => {
  await fc.assert(fc.asyncProperty(history, async (h) => {
    const s = new Story(); for (const x of h) await s.run(x);
    await s.w.settle(); s.write(s.w.devices[0], [{ k: 'forget', r: 'r1' }]); await s.w.settle();
    for (const D of s.w.devices) assert.deepEqual(D.rec('r1'), { gone: true, set: {}, keep: {} });
    assert.equal(await s.w.devices[0].sync.fold(), true);
    const left = await s.w.everything();
    for (const k of s.keeps) if (k.r === 'r1') assert.ok(!left.includes(k.text), k.text);
    assert.ok(left.includes('r1'), 'the id stays, so that nothing revives it');
  }), { numRuns: Math.ceil(RUNS / 2) });
});
test('7 a device back from a long absence cannot revive what was forgotten', async () => {
  const w = new World(), [a, b] = w.devices;
  a.do([{ k: 'keep', r: 'r1', f: 'body', v: 'old words', over: [] }]); await w.settle();
  b.do([{ k: 'set', r: 'r1', f: 'title', v: 'written offline' }]);
  a.do([{ k: 'forget', r: 'r1' }]); await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  await w.settle(); for (const D of w.devices) assert.ok(D.rec('r1')!.gone);
});
test('7 forgetting is followed by a fold within the day, by the device that forgot, or by another if it is gone', async () => {
  const w = new World(), [a, b] = w.devices;
  a.do([{ k: 'keep', r: 'r1', f: 'body', v: 'secret words', over: [] }]); await w.settle();
  a.do([{ k: 'forget', r: 'r1' }]); await a.sync.round(); await b.sync.round();
  assert.ok((await w.everything()).includes('secret words'));
  w.time += FOLD.mine; await b.sync.round(); assert.ok(!w.space.live, 'not yet: that is for the one who forgot');
  await a.sync.round(); assert.ok(w.space.live); assert.ok(!(await w.everything()).includes('secret words'));
  await b.sync.round(); assert.equal(b.sync.foldDue(), false, 'the others heard that it is done');
  a.do([{ k: 'forget', r: 'r2' }]); await a.sync.push(); await b.sync.pull(); w.time += FOLD.others; assert.ok(b.sync.foldDue());
});

test('8 undo puts back what it still owns, leaves later edits alone, and ends the same everywhere', async () => {
  // Undo itself is the core's. What sync owes it is the stamp on every field, from which anyone can tell who wrote it last.
  const undo = (D: Device, c: Change, was: string): Op[] => c.ops.flatMap((o): Op[] => o.k === 'set' && D.rec(o.r)?.set[o.f]?.[0] === c.s ? [{ k: 'set', r: o.r, f: o.f, v: was }] : []);
  await fc.assert(fc.asyncProperty(fc.uniqueArray(fc.tuple(r, f), { minLength: 1, selector: String }), fc.subarray(REC), fc.boolean(), async (touched, later, folds) => {
    const w = new World(), [a, b] = w.devices, all = (v: string, of = touched) => of.map(([r, f]): Op => ({ k: 'set', r, f, v }));
    a.do(all('old')); await w.settle(); const c = a.do(all('new')); await w.settle();
    if (folds) assert.ok(await b.sync.fold());
    const lat = touched.filter(([r]) => later.includes(r)); if (lat.length) b.do(all('later', lat)); await w.settle();
    const ops = undo(a, c, 'old'); if (ops.length) a.do(ops); await w.settle();
    for (const D of [...w.devices, w.fresh()]) { await D.sync.pull(); for (const [r, f] of touched) assert.equal(D.rec(r)!.set[f][1], later.includes(r) ? 'later' : 'old'); }
  }), { numRuns: Math.ceil(RUNS / 3) });
});

test('9 a server that swaps, edits, drops, repeats or hides a box is noticed', async () => {
  const setup = async () => { const w = new World(), a = w.devices[0]; for (let v = 0; v < 4; v++) { a.do([{ k: 'set', r: 'r', f: 'f', v }]); await a.sync.push(); } return { w, log: w.space.log, b: w.devices[1] }; };
  const noticed = (what: string) => (e: unknown) => e instanceof Fault && e.what === what;
  let s = await setup(); s.log[1].box = s.log[0].box; await assert.rejects(s.b.sync.pull(), noticed('broken'));
  s = await setup(); s.log.splice(1, 1); await assert.rejects(s.b.sync.pull(), noticed('withheld'));
  s = await setup(); s.log.splice(1, 1); for (const [i, x] of s.log.entries()) x.seq = i + 1; s.w.space.head = 3; await assert.rejects(s.b.sync.pull(), noticed('withheld'), 'renumbered to hide the hole');
  s = await setup(); s.log[2].box = s.log[2].box.slice(); s.log[2].box[40] ^= 1; await assert.rejects(s.b.sync.pull(), noticed('broken'));
  s = await setup(); s.log[1].dev = 1; s.log[1].n = 1; await assert.rejects(s.b.sync.pull());
  s = await setup(); await s.b.sync.pull(); s.w.space.head = 2; await assert.rejects(s.b.sync.pull(), noticed('rolled-back'));
  s = await setup(); s.log.length = 0; await assert.rejects(s.b.sync.pull(), noticed('withheld'));
  s = await setup(); await assert.rejects(s.b.sync.round().then(async () => { s.log[3] = { ...s.log[3], seq: 5 }; s.w.space.head = 5; await s.b.sync.round(); }), noticed('withheld'));
  await assert.rejects(s.b.sync.round(), noticed('withheld'), 'and it stays stopped until someone looks'); s.w.space.head = 4; s.log[3].seq = 4; s.b.sync.retry(); await s.b.sync.round();
});
test('9 a box under an old key, slipped in after the key changed, is refused', async () => {
  const w = new World(), [a, b, c] = w.devices;
  c.do([{ k: 'set', r: 'r', f: 'f', v: 'from the thief' }]); await c.sync.push(); const stolen = w.space.log.pop()!; w.space.head = 0; w.space.seats.clear();
  w.rekey(); a.do([{ k: 'set', r: 'r', f: 'f', v: 'mine' }]); await a.sync.push();
  w.space.log.push({ ...stolen, seq: 2 }); w.space.head = 2;
  await assert.rejects(b.sync.pull(), (e) => e instanceof Fault && e.what === 'withheld');
});
test('9 a snapshot with a part swapped or changed is noticed', async () => {
  const w = new World(), a = w.devices[0];
  for (const x of 'abcdefgh') a.do([{ k: 'set', r: x, f: 'f', v: 'x'.repeat(60) }]);
  await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  const boxes = w.space.live!.boxes, one = boxes.get(1)!; assert.ok(boxes.size > 3);
  boxes.set(1, boxes.get(2)!); await assert.rejects(w.fresh().sync.pull(), (e) => e instanceof Fault && e.what === 'broken'); boxes.set(1, one);
  w.space.live!.parts--; await assert.rejects(w.fresh().sync.pull(), (e) => e instanceof Fault); w.space.live!.parts++;
  await w.fresh().sync.pull();
});

test('10 a copied device is never silently ignored: it takes a new number, and nothing from either is lost', async () => {
  const where = fc.nat(3);
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(where, r, fc.boolean(), cut), { minLength: 2, maxLength: 20 }), fc.nat(10), async (steps, when) => {
    const s = new Story(), { w } = s, texts: string[] = [], replaced = new Set<unknown>(); let i = 0, twice: string[] = [];   // by text: a copy's stamps get new names
    for (const [who, rec, sync, c] of steps) {
      if (i++ === when % steps.length) {                                 // someone restores a backup of device 0
        const waits = JSON.stringify(w.devices[0].store.pending()), boxes = w.devices[0].store.boxes().length;
        twice = texts.filter((t) => boxes || waits.includes(t)); w.devices.push(w.join(0, copyOf(w.devices[0])));
      }
      const D = w.devices[who % w.devices.length]; w.time += 1000;
      const over = D.words(rec), text = `sentence ${++s.words}.`; texts.push(text); for (const o of Object.values(over)) replaced.add(o);
      s.write(D, [{ k: 'keep', r: rec, f: 'body', v: text, over: Object.keys(over) }]);
      if (sync) await D.on(c, (x) => x.round());
    }
    await w.settle();
    for (const D of w.devices) { assert.equal(face(D.store), face(w.devices[0].store)); assert.equal(D.sync.sum, w.devices[0].sync.sum); assert.equal(D.sync.fault, null); }
    const there = REC.flatMap((x) => Object.values(w.devices[0].words(x)));
    for (const t of texts) {
      const n = there.filter((x) => x === t).length;
      // What was still waiting when the backup was made is now waiting on both, and may arrive from both: twice is allowed, missing is not.
      if (twice.includes(t)) assert.ok(n <= 2 && (n > 0 || replaced.has(t)), t); else assert.equal(n, replaced.has(t) ? 0 : 1, t);
    }
  }), { numRuns: RUNS });
});
test('10 the copy finds out both ways: when it sends, and when it reads', async () => {
  for (const reads of [false, true]) {
    const w = new World(), a = w.devices[0]; a.do([{ k: 'set', r: 'r', f: 'one', v: 1 }]); await w.settle();
    const c = w.join(0, copyOf(a)), was = c.seat.dev; w.devices.push(c);
    a.do([{ k: 'set', r: 'r', f: 'mine', v: 'original' }]); await a.sync.push(); w.time += 5; c.do([{ k: 'set', r: 'r', f: 'copy', v: 'copy' }]);
    if (reads) await c.sync.pull(); else await c.sync.push();
    assert.notEqual(c.seat.dev, was); await w.settle(); assert.equal(w.renewed, 1);
    for (const D of w.devices) assert.deepEqual(Object.fromEntries(Object.entries(D.rec('r')!.set).map(([k, [, v]]) => [k, v])), { one: 1, mine: 'original', copy: 'copy' });
    assert.equal(devOf(a.rec('r')!.set.copy[0]), c.seat.dev);
  }
});

// ---- rare in random histories, so each has its own test ----

test('my own older sentence does not flash back when the server echoes it', async () => {
  const w = new World(), a = w.devices[0], one = a.do([{ k: 'keep', r: 'r', f: 'body', v: 'first', over: [] }]); await a.sync.push();
  a.do([{ k: 'keep', r: 'r', f: 'body', v: 'second', over: [one.s] }]); await a.sync.pull();
  assert.deepEqual(Object.values(a.words('r')), ['second']);
});
test('words replaced on a new phone while it is still loading do not come back with a later part, or a later snapshot', async () => {
  const w = new World(), a = w.devices[0];
  const old = a.do([{ k: 'keep', r: 'r1', f: 'body', v: 'old', over: [] }]); for (const x of 'abcdef') a.do([{ k: 'set', r: x, f: 'f', v: 'x'.repeat(80) }]);
  await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  const n = w.fresh(); w.devices.push(n);
  await n.on({ at: 2, after: false }, (x) => x.pull());                                   // part 0 is here, and then the train enters a tunnel
  assert.equal(n.sync.whole, false); assert.deepEqual(Object.values(n.words('r1')), ['old']); assert.equal(n.rec('f'), undefined);
  n.do([{ k: 'keep', r: 'r1', f: 'body', v: 'new', over: [old.s] }]);
  a.do([{ k: 'set', r: 'g', f: 'f', v: 1 }]); await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());   // the snapshot it was reading is replaced
  await n.sync.pull(); assert.deepEqual(Object.values(n.words('r1')), ['new']); assert.ok(n.sync.whole);
  await w.settle(); for (const D of w.devices) assert.deepEqual(Object.values(D.words('r1')), ['new']);
});
test('a new phone has today before the rest, and picks up where it stopped', async () => {
  const w = new World(), a = w.devices[0];
  for (const x of ['a', 'b', 'c', 'd', 'e', 'f', 'r1', 'z']) a.do([{ k: 'set', r: x, f: 'f', v: 'x'.repeat(80) }]);
  await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold()); const parts = w.space.live!.parts; assert.ok(parts > 4);
  const n = w.fresh(); await n.on({ at: 2, after: false }, (x) => x.pull()); assert.equal(n.early, 1);
  assert.deepEqual([...n.store.recs()].map(([id]) => id), ['r1']);
  w.sent = []; await n.sync.pull(); assert.equal(w.sent.filter((x) => x.call === 'part').length, parts - 1); assert.equal([...n.store.recs()].length, 8);
});
test('two devices that would merge differently find out, and neither makes its version the only one', async () => {
  const w = new World(), [a, b] = w.devices; a.do([{ k: 'set', r: 'r', f: 'f', v: 1 }]); await w.settle();
  // b's app has a mistake in it: it holds something else than what the same boxes gave a.
  const id = 'r', wrong = structuredClone(b.rec(id)!); wrong.set.f[1] = 2; b.store.write({ recs: [[id, wrong]] });
  b.do([{ k: 'set', r: 'r2', f: 'f', v: 1 }]); await w.settle();
  assert.equal(await b.sync.fold(), false); assert.equal(b.sync.differs, true, 'its own records no longer add up');
  const c = w.devices[2]; c.do([{ k: 'set', r: 'r3', f: 'f', v: 1 }]); await w.settle();
  const meta = decode(c.store.slot('sync')!) as { sum: [number, number]; sums: [number, [number, number]][] };
  c.store.write({ slots: { sync: encode({ ...meta, sum: plus(meta.sum, [1, 1]), sums: meta.sums.map(([n, x]) => [n, plus(x, [1, 1])]) }) } });
  const again = new Device(w, c.seat, c.store); await a.sync.pull(); assert.ok(await a.sync.fold()); await a.sync.push(); await again.sync.pull();
  assert.equal(again.sync.differs, true); assert.equal(await again.sync.fold(), false); again.do([{ k: 'set', r: 'r3', f: 'f', v: 2 }]); await again.sync.round();
});
test('nothing is sent before it is safe on this device: if storage fails, no one hears of it', async () => {
  const w = new World(), a = w.devices[0], write = a.store.write.bind(a.store); await a.sync.pull(); w.sent = [];
  a.store.write = () => { throw new Error('the disk is full'); };
  assert.throws(() => a.do([{ k: 'set', r: 'told', f: 'text', v: 'the exact words' }]), /disk/); assert.equal(a.rec('told'), undefined);
  a.store.write = write; await a.sync.push(); assert.equal(w.space.head, 0);
  a.do([{ k: 'set', r: 'told', f: 'text', v: 'the exact words' }]); a.store.write = () => { throw new Error('the disk is full'); };
  await assert.rejects(a.sync.push(), /disk/); assert.equal(w.space.head, 0, 'a box that could not be kept is not sent either');
  a.store.write = write; await w.settle(); assert.equal(w.devices[1].rec('told')!.set.text[1], 'the exact words');
});
test('a lost answer costs nothing: the same bytes go again and are stored once', async () => {
  const w = new World(), a = w.devices[0]; a.do([{ k: 'set', r: 'r', f: 'f', v: 1 }]);
  await a.on({ at: 0, after: true }, (x) => x.push()); assert.equal(a.sync.waiting, 1); await a.sync.push();
  const [x, y] = w.sent.filter((m) => m.call === 'push'); assert.equal(b64(x.bytes), b64(y.bytes)); assert.equal(w.space.head, 1); assert.equal(a.sync.waiting, 0);
});
