// The ten invariants of docs/research/r1.md, each over random histories: edits, undos, lost replies, dead networks, apps closed half-way,
// wrong clocks, key changes, lost phones, copied devices and interrupted folds. It runs the real core, the real locks and the server's
// real decisions. RUNS=2000 node test/sync.test.ts for a long look.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Change, type Stamp, Store as Core, deviceOf } from '@vidura/core';
import { b64 } from '@vidura/crypto';
import * as fc from 'fast-check';
import { decode, encode } from '../src/cbor.ts';
import { tagOf } from '../src/merge.ts';
import { Fault, FOLD, NotNewer, UNDO } from '../src/sync.ts';
import { type Cut, type Device, World, all } from './world.ts';

const RUNS = Number(process.env.RUNS ?? 150), IDS = ['r1', 'r2', 'r3'], WORDS = ['name', 'text'];
const d = fc.nat(2), r = fc.constantFrom(...IDS);
const cut: fc.Arbitrary<Cut | null> = fc.option(fc.record({ at: fc.nat(6), after: fc.boolean() }), { freq: 2 });
const step = fc.oneof(
  { weight: 6, arbitrary: fc.record({ t: fc.constant('set' as const), d, r, v: fc.nat(99) }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('words' as const), d, r }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('hide' as const), d, r }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('forget' as const), d, r }) },
  { weight: 2, arbitrary: fc.record({ t: fc.constant('undo' as const), d, n: fc.nat(9) }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('push' as const), d, cut }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('pull' as const), d, cut }) },
  { weight: 3, arbitrary: fc.record({ t: fc.constant('fold' as const), d, first: fc.boolean(), cut }) },
  { weight: 2, arbitrary: fc.record({ t: fc.constant('reopen' as const), d }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('skew' as const), d, ms: fc.integer({ min: -4e10, max: 4e10 }) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('rekey' as const) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('replace' as const), d }) },   // the phone is lost after sending, and a new one joins
);
/** Did the histories hold enough of what a test is about? Not asked while a rule is broken on purpose: too few would look like a catch. */
const enough = (ok: boolean, why: string) => { if (process.env.MUTANT === undefined) assert.ok(ok, why); };
type Step = typeof step extends fc.Arbitrary<infer T> ? T : never;
const history = fc.array(step, { minLength: 5, maxLength: 60, size: 'max' });    // long ones: a fold needs a good deal to go right first

/** Two stories that random runs in CI came upon, kept as they were found.
 *  A snapshot under a new key, with a box under the old one after it: an honest server was accused. */
const OLD_BOX: Step[] = [{ t: 'set', d: 2, r: 'r1', v: 0 }, { t: 'fold', d: 2, first: true, cut: { at: 0, after: false } }, { t: 'set', d: 1, r: 'r1', v: 0 }, { t: 'push', d: 1, cut: null }, { t: 'rekey' }, { t: 'fold', d: 2, first: false, cut: null }, { t: 'fold', d: 2, first: false, cut: null }, { t: 'pull', d: 0, cut: null }, { t: 'words', d: 0, r: 'r1' }];
/** A change that changed nothing was sent, and after a restart with a clock behind, its stamp was given to a real one: words were lost everywhere. */
const SAME_STAMP: Step[] = [{ t: 'skew', d: 0, ms: 5001 }, { t: 'set', d: 0, r: 'r1', v: 2 }, { t: 'pull', d: 0, cut: null }, { t: 'set', d: 0, r: 'r1', v: 2 }, { t: 'reopen', d: 0 }, { t: 'words', d: 1, r: 'r2' }, { t: 'set', d: 0, r: 'r2', v: 0 }, { t: 'push', d: 0, cut: null }, { t: 'fold', d: 1, first: true, cut: null }, { t: 'hide', d: 0, r: 'r1' }];

const OWN_WORDS: Step[] = SAME_STAMP.map((x) => (x.t === 'set' && x.r === 'r2' ? { t: 'words', d: x.d, r: 'r2' } : x));

/** Runs a history and remembers every change, so that the end can be compared with what it should be. */
class Story {
  w = new World(); all: Change[] = []; words = 0;
  /** By the stamp of a change that took a note away: which versions of its words were in front of the person. */
  hid = new Map<Stamp, { id: string; saw: string[] }>();
  /** By the stamp of each change, and the note: which change had taken the note away, as far as its writer knew. */
  knew = new Map<string, Stamp | undefined>();
  /** No device may ever give one stamp to two changes: the second would be taken for the first, and be lost. */
  private used = new Set<Stamp>();
  did(c: Change): Change { if (c.at) { assert.ok(!this.used.has(c.at), 'a stamp was used twice'); this.used.add(c.at); this.all.push(c); } return c; }
  async run(s: Step): Promise<void> {
    const { w } = this; w.time += 1000;
    if (s.t === 'rekey') { w.rekey(); return; }
    const D = w.devices[s.d], known = 'r' in s && !D.core.forgotten.has(s.r);
    const away = 'r' in s ? D.core.regs.get(s.r)?.gone?.at : undefined;
    if (s.t === 'set' && known) this.knew.set(this.did(D.put(s.r, { minutes: s.v })).at + s.r, away);
    if (s.t === 'words' && known) this.knew.set(this.did(D.put(s.r, { text: `sentence ${++this.words}.` })).at + s.r, away);
    if (s.t === 'hide' && known && D.core.get(s.r)) { const saw = WORDS.flatMap((f) => Object.keys(D.words(s.r, f))); this.hid.set(this.did(D.sent(D.core.commit('me', [{ id: s.r, gone: true }]))).at, { id: s.r, saw }); }
    if (s.t === 'forget') this.did(D.forget(s.r));
    if (s.t === 'undo') { const mine = [...D.core.log.values()].filter((c) => deviceOf(c.at) === D.core.device && !c.forget); if (mine.length) this.did(D.undo(mine[s.n % mine.length].at)); }
    if (s.t === 'push') await D.on(s.cut, (x) => x.push());
    if (s.t === 'pull') await D.on(s.cut, (x) => x.pull());
    if (s.t === 'fold') { if (s.first) await D.on(null, async (x) => { await x.push(); await x.pull(); }); await D.on(s.cut, (x) => x.fold()); }
    if (s.t === 'reopen') w.devices[s.d] = D.reopened();
    if (s.t === 'skew') D.skew = s.ms;
    if (s.t === 'replace' && w.nextSpare < 12) { await D.sync.push(); w.devices[s.d] = w.fresh(); }
  }
  /** What everyone should end with: every change, in the order of its stamp, with no network, no server and no folding. */
  expected(): string {
    const core = new Core('test', () => 0);
    for (const c of [...this.all].sort((a, b) => (a.at < b.at ? -1 : 1))) core.receive(structuredClone(c));
    return all(core);
  }
  /** Every version of a person's words that was ever written, with the ones it knowingly replaced. */
  written(): { at: Stamp; id: string; f: string; v: unknown; over: Stamp[] }[] {
    return this.all.flatMap((c) => c.ops.filter((o) => WORDS.includes(o.f)).map((o) => ({ at: c.at, id: o.id, f: o.f, v: o.v, over: o.over ?? [] })));
  }
}

test('1 converge, 2 nothing acknowledged is lost, 3 folding changes nothing anyone can see', async () => {
  let folded = 0, rekeyed = 0;
  await fc.assert(fc.asyncProperty(history, async (h) => {
    const s = new Story(); for (const x of h) await s.run(x);
    await s.w.settle();
    if (s.w.space.live) folded++; if (s.w.key) rekeyed++;
    const want = s.expected();
    for (const D of [...s.w.devices, ...s.w.devices.map((x) => x.reopened()), s.w.fresh()]) {
      await D.sync.pull();
      assert.equal(all(D.core), want); assert.equal(D.merge.face(), s.w.devices[0].merge.face(), 'the checksum agrees');
      assert.equal(D.sync.differs, false); assert.equal(D.sync.fault, null);
    }
    assert.equal(s.w.differed, 0);
  }), { numRuns: RUNS, examples: [[OLD_BOX], [SAME_STAMP], [OWN_WORDS]] });
  enough(folded > RUNS / 6 && rekeyed > RUNS / 6, `only ${folded} histories folded and ${rekeyed} changed the key`);
});

test('1 the order in which changes arrive does not matter, nor how often, nor what a snapshot already held', async () => {
  await fc.assert(fc.asyncProperty(history, fc.nat(), async (h, seed) => {
    let last = seed; const dice = () => { last = (last * 48271 + 11) % 2147483647; return last; }, s = new Story(); for (const x of h) await s.run(x);
    await s.w.settle(); const want = s.expected(), any = <T>(l: T[]) => [...l, ...l.slice(0, 5)].map((x) => ({ x, k: dice() })).sort((a, b) => a.k - b.k).map((y) => y.x);
    const loose = new Core('test', () => 0); for (const c of any(s.all)) loose.receive(structuredClone(c)); assert.equal(all(loose), want, 'one by one');
    const n = s.w.fresh(); for (const p of any(s.w.devices[0].merge.parts())) n.merge.join(p); assert.equal(all(n.core), want, 'as a snapshot');
    for (const c of any(s.all)) n.core.receive(structuredClone(c)); assert.equal(all(n.core), want, 'and then all of it again');
  }), { numRuns: Math.ceil(RUNS / 2) });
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
    const s = new Story(), seen = new Map<Core, Set<string>>();
    const flicker = () => {
      const written = s.written();
      for (const D of s.w.devices) {
        const gone = seen.get(D.core) ?? new Set(); seen.set(D.core, gone);
        for (const x of written) if (x.at in D.words(x.id, x.f)) { assert.ok(!gone.has(x.at + x.id + x.f), 'a replaced sentence came back'); for (const o of x.over) gone.add(o + x.id + x.f); }
      }
    };
    for (const x of h) { await s.run(x); flicker(); }
    await s.w.settle(); flicker();
    const D = s.w.devices[0], written = s.written(), replaced = new Set(written.flatMap((x) => x.over.map((o) => o + x.id + x.f)));
    for (const x of written) if (!D.core.forgotten.has(x.id)) assert.equal(x.at in D.words(x.id, x.f), !replaced.has(x.at + x.id + x.f), `${String(x.v)} on ${x.id}`);
  }), { numRuns: RUNS, examples: [[OLD_BOX], [SAME_STAMP], [OWN_WORDS]] });
});

test('5 a note taken away on one device stays in sight if another had written on it meanwhile', async () => {
  const w = new World(), [a, b] = w.devices; a.put('r', { text: 'one' }); a.put('q', { text: 'one' }); await w.settle();
  a.put('r', { text: 'two' }); for (const id of ['r', 'q']) b.sent(b.core.commit('me', [{ id, gone: true }]));
  assert.equal(b.core.get('r'), undefined); await w.settle();
  for (const D of w.devices) { assert.ok(D.core.get('r')); assert.ok(D.texts('r').includes('two')); assert.equal(D.core.get('q'), undefined, 'and one nobody wrote on goes'); }
});
test('5 taking a note away does not take words along that the person had not seen', async () => {
  let kept = 0;
  await fc.assert(fc.asyncProperty(history, async (h) => {
    const s = new Story(); for (const x of h) await s.run(x);
    await s.w.settle(); const { core } = s.w.devices[0];
    for (const id of IDS) {
      const last = s.all.filter((c) => c.ops.some((o) => o.id === id && o.f === 'gone')).map((c) => c.at).sort().at(-1), hid = last && s.hid.get(last);
      if (!hid || core.forgotten.has(id)) continue;                       // an undo may have brought it back since, which is another rule
      const unseen = WORDS.flatMap((f) => Object.keys(s.w.devices[0].words(id, f))).filter((at) => !hid.saw.includes(at) && s.knew.has(at + id) && s.knew.get(at + id) !== last);
      if (unseen.length) { kept++; assert.ok(core.get(id), 'words nobody had seen went out of sight'); }
    }
  }), { numRuns: RUNS });
  enough(kept > 0, 'it never happened, so this proves nothing');
});

test('6 an edit made after seeing another always wins, however wrong the clocks are', async () => {
  await fc.assert(fc.asyncProperty(fc.integer({ min: -4e10, max: 4e10 }), fc.integer({ min: -4e10, max: 4e10 }), async (x, y) => {
    const w = new World(), [a, b] = w.devices; a.skew = x; b.skew = y;
    a.put('r', { minutes: 1 }); await a.sync.push(); await b.sync.pull();
    b.put('r', { minutes: 2 }); await b.sync.push(); await a.sync.pull();
    assert.equal(a.core.thing('r').minutes, 2);
  }), { numRuns: RUNS });
});
test('6 a wrong clock is put right by the server, so edits made blind are ordered as they happened', async () => {
  const w = new World(), [a, b] = w.devices; a.skew = 3e10;
  await a.sync.pull(); await b.sync.pull();
  a.put('r', { minutes: 1 }); w.time += 60_000; b.put('r', { minutes: 2 });
  await w.settle(); assert.equal(a.core.thing('r').minutes, 2);
});

test('7 forgotten stays forgotten, and after a fold its bytes are nowhere on the server', async () => {
  await fc.assert(fc.asyncProperty(history, async (h) => {
    const s = new Story(); for (const x of h) await s.run(x);
    await s.w.settle(); s.did(s.w.devices[0].forget('r1')); await s.w.settle();
    for (const D of s.w.devices) { assert.ok(D.core.forgotten.has('r1')); assert.equal(D.core.recs.get('r1'), undefined); assert.equal(D.core.regs.get('r1'), undefined); }
    assert.equal(await s.w.devices[0].sync.fold(), true);
    const left = await s.w.everything(), forgotten = s.written().filter((x) => x.id === 'r1' && x.f === 'text' && x.v);
    for (const x of forgotten) {
      assert.ok(!left.includes(String(x.v)), String(x.v));
      for (const D of s.w.devices) assert.ok(![...D.disk.recs.values(), ...D.disk.log.values()].some((t) => t.includes(String(x.v))), 'nor on a device');
    }
    assert.ok(left.includes('r1'), 'the id stays, so that nothing revives it');
  }), { numRuns: Math.ceil(RUNS / 2) });
});
test('7 a device back from a long absence cannot revive what was forgotten', async () => {
  const w = new World(), [a, b] = w.devices;
  a.put('r1', { text: 'old words' }); await w.settle();
  b.put('r1', { minutes: 5 });
  a.forget('r1'); await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  await w.settle(); for (const D of w.devices) assert.equal(D.core.recs.get('r1'), undefined);
});
test('7 a snapshot that still holds it cannot bring back what was forgotten here', async () => {
  const w = new World(), [a, , c] = w.devices;
  a.put('r1', { text: 'old words' }); await w.settle(); a.put('r2', { minutes: 1 }); await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  c.forget('r1'); await c.sync.pull(); assert.ok(c.core.get('r2'), 'the snapshot was read'); assert.ok(!c.core.recs.has('r1') && !c.core.regs.has('r1'));
  await w.settle(); for (const D of w.devices) assert.equal(D.core.recs.get('r1'), undefined);
});
test('a guest by an account whose app does as it likes: nothing is forgotten by it, nothing counts as folded or forgotten, and what it wrote can be told from everybody else’s', async () => {
  const w = new World(), [a, b, g] = w.devices; a.put('r1', { text: 'hers' }); a.put('r2', { text: 'hers too' }); await w.settle(); w.came = [2];
  g.put('r2', { text: 'not hers' }); g.forget('r1'); b.put('r3', { text: 'also hers' }); await g.sync.push(); await b.sync.push(); await a.sync.pull(); await b.sync.pull();
  for (const x of [a, b]) { assert.ok(x.core.get('r1')); assert.equal(x.core.forgotten.size, 0); assert.equal((decode(x.disk.slot('sync')!) as { forget: unknown }).forget, null, 'nothing has to be folded for it'); assert.deepEqual([...x.core.standsOf().keys()], ['r2']); assert.equal([...x.core.log.values()].filter((c) => c.got !== undefined).length, 1); }
  for (const c of a.core.takeBack('me').changes) a.sent(c); await a.sync.push(); await b.sync.pull(); for (const x of [a, b]) assert.deepEqual([x.texts('r1'), x.texts('r2'), x.texts('r3')], [['hers'], ['hers too'], ['also hers']]); assert.equal(all(a.core), all(b.core));
});
test('a guest’s parcel that does not fit stops nobody: it counts as empty, on every device, and what comes after it is read', async () => {
  const deflate = async (b: Uint8Array): Promise<Uint8Array> => new Uint8Array([1, ...new Uint8Array(await new Response(new Blob([new Uint8Array(b)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())]);
  const w = new World(), [a, b, g] = w.devices; a.put('r1', { text: 'hers' }); await w.settle(); w.came = [2]; const dev = g.seat.dev; let n = w.space.log.filter((r) => r.dev === dev).at(-1)?.n ?? 0;
  const bad: Record<string, Uint8Array> = { 'another format': new Uint8Array([2, 1, 2, 3]), 'no parcel at all': new Uint8Array([1, 9, 9, 9]), empty: new Uint8Array(0), 'no changes': await deflate(encode({ fold: { upto: 1 } })), 'no list': await deflate(encode({ changes: 5 })), 'no bytes': await deflate(encode({ changes: ['x'] })), 'not a change': await deflate(encode({ changes: [new Uint8Array([1, 2, 3])] })), 'thirty megabytes of nothing': await deflate(new Uint8Array(30_000_000)), 'asks for everything': await deflate(encode({ changes: [], wants: [[1, 1]], has: [[1, 1]], lacksMore: 1, forgets: true, fold: { upto: 1, face: 'x' } })) };
  for (const plain of Object.values(bad)) w.space.log.push({ seq: ++w.space.head, dev, n: ++n, box: g.seat.lock.seal({ at: 'box', dev, n }, plain as never) }); b.put('r2', { text: 'after it' }); await b.sync.push(); const before = [a, b].map((x) => x.disk.boxes().length);
  for (const [i, x] of [a, b, w.fresh()].entries()) { const t = performance.now(); await x.sync.pull(); assert.ok(performance.now() - t < 2000); assert.deepEqual([x.texts('r1'), x.texts('r2')], [['hers'], ['after it']]); await x.sync.push(); if (i < 2) assert.equal(x.disk.boxes().length, before[i] ? 0 : before[i], 'and writes nothing down for it'); const m = decode(x.disk.slot('sync')!) as { forget: unknown; folded: number }; assert.equal(m.forget, null); assert.equal(m.folded, 0); }
});
test('there is so much room for a guest’s words, and every device stops at the same parcel, also one that comes by a snapshot', async () => {
  const w = new World(), [a, b, g] = w.devices; a.put('r1', { text: 'hers' }); await w.settle(); w.came = [2]; const many = 'z'.repeat(250_000), fill = async (from: number, n: number) => { for (let i = from; i < from + n; i++) g.put(`big${i}`, { text: `${many}${i}` }); await g.sync.push(); };
  await fill(0, 12); await a.sync.pull(); await b.sync.pull(); b.forget('r1'); await b.sync.push(); await b.sync.pull(); assert.ok(await b.sync.fold()); const c = w.fresh(); await c.sync.pull(); await fill(12, 26); b.put('r2', { text: 'after it' }); await b.sync.push(); for (const x of [a, b, c]) await x.sync.pull(); assert.ok(!b.sync.unheard);
  const kept = (x: Device) => [...x.core.recs.keys()].filter((id) => id.startsWith('big')).length; assert.deepEqual([kept(a), kept(b)], [kept(c), kept(c)]); assert.ok(kept(a) >= 15 && kept(a) < 21, `${kept(a)} of 38`); assert.deepEqual([a, b, c].map((x) => x.texts('r2')), [['after it'], ['after it'], ['after it']]); assert.equal(a.merge.face(), c.merge.face());
});
test('what a guest wrote before a lock stood behind it stays a guest’s, for whoever reads it later too, and what it writes after that is the person’s', async () => {
  const w = new World(), [a, b, g] = w.devices; a.put('r1', { text: 'one' }); a.put('r2', { text: 'two' }); await w.settle(); w.came = [2]; g.forget('r1'); await g.sync.push(); await a.sync.pull(); assert.ok(a.core.get('r1'));
  w.proven.set(2, 'the hash of that change'); g.forget('r2'); await g.sync.push(); await a.sync.pull(); await b.sync.pull(); for (const x of [a, b]) { assert.ok(x.core.get('r1'), 'before'); assert.equal(x.core.get('r2'), undefined, 'after'); } assert.equal(all(a.core), all(b.core));
});
test('7 forgetting is followed by a fold within the day, by the device that forgot, or by another if it is gone', async () => {
  const w = new World(), [a, b] = w.devices;
  a.put('r1', { text: 'secret words' }); await w.settle();
  a.forget('r1'); await a.sync.round(); await b.sync.round();
  assert.ok((await w.everything()).includes('secret words'));
  w.time += FOLD.mine; await b.sync.round(); assert.ok(!w.space.live, 'not yet: that is for the one who forgot');
  const again = a.reopened(); await again.sync.round(); assert.ok(w.space.live); assert.ok(!(await w.everything()).includes('secret words'));
  await b.sync.round(); assert.equal(b.sync.foldDue(), false, 'the others heard that it is done');
  again.forget('r2'); await again.sync.push(); await b.sync.pull(); w.time += FOLD.others; assert.ok(b.sync.foldDue());
});

test('8 undo puts back what it still owns, leaves later edits alone, and ends the same everywhere', async () => {
  const f = fc.constantFrom('minutes', 'count'), field = (id: string, k: string, D: Device) => (D.core.thing(id) as unknown as Record<string, unknown>)[k];
  await fc.assert(fc.asyncProperty(fc.uniqueArray(fc.tuple(r, f), { minLength: 1, selector: String }), fc.subarray(IDS), fc.boolean(), async (touched, later, folds) => {
    const w = new World(), [a, b] = w.devices;
    const write = (D: Device, v: number, of = touched) => D.sent(D.core.commit('me', IDS.filter((id) => of.some(([x]) => x === id)).map((id) => ({ ...(D.core.find(id) ?? { id, role: 'note', name: id, by: 'me', via: 'said' }), ...Object.fromEntries(of.filter(([x]) => x === id).map(([, k]) => [k, v])) }))));
    write(a, 1); await w.settle(); const c = write(a, 2); await w.settle();
    if (folds) assert.ok(await b.sync.fold());
    const lat = touched.filter(([id]) => later.includes(id)); if (lat.length) write(b, 3, lat); await w.settle();
    a.undo(c.at); await w.settle();
    for (const D of [...w.devices, w.fresh()]) { await D.sync.pull(); for (const [id, k] of touched) assert.equal(field(id, k, D), later.includes(id) ? 3 : 1); }
  }), { numRuns: Math.ceil(RUNS / 3) });
});

test('9 a server that swaps, edits, drops, repeats or hides a box is noticed', async () => {
  const setup = async () => { const w = new World(), a = w.devices[0]; for (let v = 1; v < 5; v++) { a.put('r', { minutes: v }); await a.sync.push(); } return { w, log: w.space.log, b: w.devices[1] }; };
  const noticed = (what: string) => (e: unknown) => e instanceof Fault && e.what === what;
  let s = await setup(); s.log[1].box = s.log[0].box; await assert.rejects(s.b.sync.pull(), noticed('broken'));
  s = await setup(); s.log.splice(1, 1); await assert.rejects(s.b.sync.pull(), noticed('withheld')); assert.equal(s.b.core.recs.size, 0, 'and nothing was taken in');
  s = await setup(); s.log.splice(1, 1); for (const [i, x] of s.log.entries()) x.seq = i + 1; s.w.space.head = 3; await assert.rejects(s.b.sync.pull(), noticed('withheld'), 'renumbered to hide the hole');
  s = await setup(); s.log[2].box = s.log[2].box.slice(); s.log[2].box[40] ^= 1; await assert.rejects(s.b.sync.pull(), noticed('broken'));
  s = await setup(); s.log[1].dev = 1; s.log[1].n = 1; await assert.rejects(s.b.sync.pull());
  s = await setup(); await s.b.sync.pull(); s.w.space.head = 2; await assert.rejects(s.b.sync.pull(), noticed('rolled-back'));
  s = await setup(); s.log.length = 0; await assert.rejects(s.b.sync.pull(), noticed('withheld'));
  s = await setup(); await assert.rejects(s.b.sync.round().then(async () => { s.log[3] = { ...s.log[3], seq: 5 }; s.w.space.head = 5; await s.b.sync.round(); }), noticed('withheld'));
  s.w.space.head = 4; s.log[3].seq = 4; await assert.rejects(s.b.sync.round(), noticed('withheld'), 'and it stays stopped until someone looks'); s.b.sync.retry(); await s.b.sync.round();
  // A device wrote one box between two of another's, and the server leaves out just that one: every device's own count still adds up.
  s = await setup(); s.w.devices[2].put('q', { minutes: 1 }); await s.w.devices[2].sync.push(); s.w.devices[0].put('r', { minutes: 9 }); await s.w.devices[0].sync.push();
  s.log.splice(4, 1); await assert.rejects(s.b.sync.pull(), noticed('withheld'));
});
test('9 a box under an old key, slipped in after the key changed, is refused', async () => {
  const w = new World(), [a, b, c] = w.devices;
  c.put('r', { text: 'from the thief' }); await c.sync.push(); const stolen = w.space.log.pop()!; w.space.head = 0; w.space.seats.clear();
  w.rekey(); a.put('r', { text: 'mine' }); await a.sync.push();
  w.space.log.push({ ...stolen, seq: 2 }); w.space.head = 2;
  await assert.rejects(b.sync.pull(), (e) => e instanceof Fault && e.what === 'withheld');
});
test('9 a fold after the key changed leaves no older box behind it, so an honest server is never accused', async () => {
  const w = new World(), [a, b, c] = w.devices;
  c.put('r', { minutes: 1 }); await c.sync.push(); await c.sync.pull(); w.time += 1000; b.put('r', { minutes: 2 }); await b.sync.push(); w.rekey();
  assert.equal(await c.sync.fold(), false, 'under the old key'); assert.equal(await c.sync.fold(), false, 'and under the new one, with a box unread');
  await a.sync.pull(); await w.fresh().sync.pull(); assert.equal(a.core.thing('r').minutes, 2);
  await c.sync.pull(); assert.equal(await c.sync.fold(), true, 'read on, it may'); const n = w.fresh(); await n.sync.pull(); assert.equal(all(n.core), all(c.core));
});
test('9 a snapshot with a part swapped, changed or left out is noticed', async () => {
  const w = new World(), a = w.devices[0];
  for (const x of 'abcdefgh') a.put(x, { minutes: 1 });
  await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  const boxes = w.space.live!.boxes, one = boxes.get(1)!; assert.ok(boxes.size > 3);
  boxes.set(1, boxes.get(2)!); await assert.rejects(w.fresh().sync.pull(), (e) => e instanceof Fault && e.what === 'broken'); boxes.set(1, one);
  w.space.live!.parts--; await assert.rejects(w.fresh().sync.pull(), (e) => e instanceof Fault); w.space.live!.parts++;
  await w.fresh().sync.pull();
});

test('10 a copied device is never silently ignored: it takes a new number, and nothing from either is lost', async () => {
  const where = fc.nat(3);
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(where, r, fc.constantFrom('', 'sync', 'reopen'), cut), { minLength: 2, maxLength: 20 }), fc.nat(10), async (steps, when) => {
    const w = new World(), texts: string[] = [], replaced = new Set<unknown>(); let i = 0, twice: string[] = [];   // by text: a copy's stamps get new names
    for (const [who, id, then, c] of steps) {
      if (i++ === when % steps.length) {                                 // someone restores a backup of device 0
        const old = w.devices[0].disk, waits = old.pending().map((b) => new TextDecoder().decode(b)).join(), boxes = old.boxes().length;
        twice = texts.filter((t) => boxes || waits.includes(t)); w.devices.push(w.join(0, old.copy()));
      }
      const at = who % w.devices.length, D = w.devices[at], top = D.core.find(id)?.text; w.time += 1000;
      const text = `sentence ${texts.length + 1}.`; texts.push(text); if (top) replaced.add(top);
      D.put(id, { text });
      if (then === 'sync') await D.on(c, (x) => x.round());
      if (then === 'reopen') w.devices[at] = D.reopened();
    }
    await w.settle();
    for (const D of [...w.devices, w.fresh()]) { await D.sync.pull(); assert.equal(all(D.core), all(w.devices[0].core)); assert.equal(D.sync.fault, null); assert.equal(D.sync.differs, false); }
    assert.equal(w.differed, 0); const there = IDS.flatMap((x) => w.devices[0].texts(x));
    for (const t of texts) {
      const n = there.filter((x) => x === t).length;
      // What was still waiting when the backup was made is now waiting on both, and may arrive from both: twice is allowed, missing is not.
      if (twice.includes(t)) assert.ok(n <= 2 && (n > 0 || replaced.has(t)), t); else assert.equal(n, replaced.has(t) ? 0 : 1, t);
    }
  }), { numRuns: RUNS });
});
test('10 the copy finds out both ways: when it sends, and when it reads', async () => {
  for (const reads of [false, true]) {
    const w = new World(), a = w.devices[0]; a.put('r', { minutes: 1 }); await w.settle();
    const c = w.join(0, a.disk.copy()), was = c.seat.dev; w.devices.push(c);
    a.put('r', { text: 'original' }); await a.sync.push(); w.time += 5; const mine = c.put('r', { leastMinutes: 7 });
    if (reads) await c.sync.pull(); else await c.sync.push();
    assert.notEqual(c.seat.dev, was); await w.settle(); assert.equal(w.renewed, 1);
    for (const D of w.devices) { const { minutes, text, leastMinutes } = D.core.thing('r'); assert.deepEqual([minutes, text, leastMinutes], [1, 'original', 7]); }
    const at = a.core.regs.get('r')!.leastMinutes.at; assert.equal(deviceOf(at), tagOf(c.seat.dev)); assert.notEqual(at, mine.at);
    c.undo(at); await w.settle(); assert.equal(a.core.thing('r').leastMinutes, undefined, 'and it can still undo what it did');
  }
});

test('10 a copy that has only a snapshot to read loses nothing that the other wrote before it', async () => {
  for (const boxed of [false, true]) {
    const w = new World(), a = w.devices[0]; a.put('r', { minutes: 1 }); await w.settle();
    const c = w.join(0, a.disk.copy()); w.devices.push(c);
    a.put('r1', { text: 'from the original' }); await a.sync.push(); w.time += 60_000; c.put('r2', { text: 'from the copy' });
    if (boxed) await c.on({ at: 0, after: false }, (x) => x.push());                       // it had locked a box, under a number the other has used
    await a.sync.pull(); assert.ok(await a.sync.fold()); await c.sync.pull(); assert.deepEqual(c.texts('r1'), ['from the original']);
    await w.settle(); for (const D of w.devices) { assert.deepEqual([D.texts('r1'), D.texts('r2')], [['from the original'], ['from the copy']]); assert.equal(D.sync.differs, false); } assert.equal(w.renewed, 1);
  }
});

// ---- rare in random histories, so each has its own test ----

test('my own older sentence does not flash back when the server echoes it', async () => {
  const w = new World(), a = w.devices[0]; a.put('r', { text: 'first' }); await a.sync.push();
  a.put('r', { text: 'second' }); await a.sync.pull(); assert.deepEqual(a.texts('r'), ['second']);
});
test('words replaced on a new phone while it is still loading do not come back with a later part, or a later snapshot', async () => {
  for (const stop of [false, true]) {
    const w = new World(), a = w.devices[0];
    a.put('a1', { text: 'old' }); for (const x of 'bcdefg') a.put(x, { minutes: 1 });
    await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
    let n = w.fresh(); w.devices.push(n);
    await n.on({ at: 2, after: false }, (x) => x.pull());                                   // part 0 is here, and then the train enters a tunnel
    assert.equal(n.sync.whole, false); assert.deepEqual(n.texts('a1'), ['old']); assert.equal(n.core.get('g'), undefined);
    n.put('a1', { text: 'new' }); if (stop) { n = n.reopened(); w.devices[3] = n; }
    a.put('h', { minutes: 1 }); await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());   // the snapshot it was reading is replaced
    await n.sync.pull(); assert.deepEqual(n.texts('a1'), ['new']); assert.ok(n.sync.whole);
    await w.settle(); for (const D of w.devices) assert.deepEqual(D.texts('a1'), ['new']);
  }
});
test('one change wrote two records: replacing words of the first on a phone that is still loading does not cost the words of the second', async () => {
  const w = new World(), a = w.devices[0], note = (id: string) => ({ id, role: 'note', name: `${id}, as it was named`, by: 'me', via: 'said', text: 'old' }) as never; a.sent(a.core.commit('me', ['a1', 'g1'].map(note))); await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  const n = w.fresh(); w.devices.push(n); await n.on({ at: 2, after: false }, (x) => x.pull()); assert.deepEqual([n.sync.whole, n.texts('a1'), n.core.get('g1')], [false, ['old'], undefined]); n.put('a1', { text: 'new' }); await w.settle();
  for (const d of w.devices) assert.deepEqual([d.texts('a1'), d.texts('g1'), d.core.thing('a1').name, d.core.thing('g1').name], [['new'], ['old'], 'a1, as it was named', 'g1, as it was named']);
});
test('a new phone can draw before the rest is there, and picks up where it stopped', async () => {
  const w = new World(), a = w.devices[0];
  for (const x of 'abcdefgh') a.put(x, { minutes: 1 });
  await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold()); const parts = w.space.live!.parts; assert.ok(parts > 4);
  const n = w.fresh(); await n.on({ at: 2, after: false }, (x) => x.pull()); assert.equal(n.early, 1); assert.equal(n.core.recs.size, 1);
  const m = n.reopened(); w.sent = []; await m.sync.pull(); assert.equal(w.sent.filter((x) => x.call === 'part').length, parts - 1); assert.equal(m.core.recs.size, 8); assert.equal(m.merge.face(), a.merge.face());
});
test('two devices that would merge differently find out, and the odd one never makes its version the only one', async () => {
  for (const late of [false, true]) {                                                  // it hears of the fold with the rows before it, or after them
    const w = new World(), [a, b] = w.devices; a.put('r', { minutes: 1 }); await w.settle();
    (b.core.recs.get('r') as { minutes: number }).minutes = 2;                           // b's app has a mistake in it
    a.put('r2', { minutes: 1 }); await a.sync.push(); await a.sync.pull(); if (late) await b.sync.pull(); assert.ok(await a.sync.fold());
    await a.sync.push(); await b.sync.pull(); assert.equal(b.sync.differs, true); assert.equal(await b.sync.fold(), false);
    b.put('r3', { minutes: 2 }); await b.sync.round(); await a.sync.pull(); assert.equal(a.core.thing('r3').minutes, 2, 'and it goes on working'); assert.equal(a.sync.differs, false);
  }
});
test('a stop is looked at once more after every start, and one that was real is found again', async () => {
  const w = new World(), [a, b] = w.devices; for (const x of ['one', 'two', 'three']) { a.put(x, { text: x }); await a.sync.push(); } const row = w.space.log[1]; row.seq = 9; await assert.rejects(b.sync.round(), Fault); await assert.rejects(b.sync.round(), Fault);
  const still = b.reopened(); await assert.rejects(still.sync.round(), (e) => e instanceof Fault && e.what === 'withheld'); row.seq = 2; await assert.rejects(still.sync.round(), Fault, 'not in the same start, unless she asks');
  const mended = still.reopened(); await mended.sync.round(); assert.deepEqual([mended.sync.fault, mended.texts('two')], [null, ['two']]);
});
test('a server that lies stays found out through ten starts, also when it does not answer in between, and until it fits nothing more is taken from it', async () => {
  const lies: [string, (w: World) => () => void][] = [
    ['withheld', (w) => { const [gone] = w.space.log.splice(1, 1); return () => { w.space.log.splice(1, 0, gone); }; }],
    ['broken', (w) => { const { log } = w.space, swap = () => { [log[1].box, log[2].box] = [log[2].box, log[1].box]; }; swap(); return swap; }],
    ['rolled-back', (w) => { const { log, head } = w.space; w.space.log = log.slice(0, 1); w.space.head = 1; return () => { w.space.log = log; w.space.head = head; }; }],
  ];
  for (const [what, lie] of lies) {
    const w = new World(), [a] = w.devices; let b = w.devices[1]; a.put('first', { text: 'first' }); await a.sync.push(); if (what === 'rolled-back') { a.put('early', { text: 'early' }); await a.sync.push(); } else a.put('early', { text: 'early' });
    if (what === 'rolled-back') await b.sync.round(); await a.sync.push(); a.put('late', { text: 'late' }); await a.sync.push(); const truth = lie(w), is = (e: unknown) => e instanceof Fault && e.what === what; await assert.rejects(b.sync.round(), is, what); const had = b.core.recs.size;
    for (let i = 0; i < 10; i++) {
      b = b.reopened(); assert.equal(b.sync.fault, what, `start ${i}: said before anything is asked`); await assert.rejects(b.on({ at: 0, after: false }, async (s) => { await s.round(); assert.fail(); }).then(() => { throw new Error('offline'); }), /offline/); assert.equal(b.sync.fault, what, 'no answer is no all-clear');
      await assert.rejects(b.sync.round(), is); await assert.rejects(b.sync.round(), is); assert.equal(b.core.recs.size, had); b.sync.retry(); assert.equal(b.sync.fault, what, 'asking is not enough either');
    }
    truth(); await b.sync.round(); assert.deepEqual([b.sync.fault, b.texts('late')], [null, ['late']], what);
  }
});
test('a difference between two devices is over when they hold the same again, and trying again does not hide it', async () => { for (const how of ['row by row', 'by a snapshot']) {
  const w = new World(), [a, b] = w.devices; a.put('r', { text: 'x' }); await a.sync.round(); await b.sync.round(); const real = b.merge.face; b.merge.face = () => 'something else'; assert.ok(await a.sync.fold()); await a.sync.push(); await b.sync.round(); assert.equal(b.sync.differs, true);
  b.sync.retry(); assert.equal(b.sync.differs, true); assert.equal(await b.sync.fold(), false, 'its version never becomes the only one'); b.merge.face = real; a.put('r', { text: 'y' }); await a.sync.round(); if (how === 'row by row') { await b.sync.round(); assert.equal(b.sync.differs, true, 'nobody has said yet'); } assert.ok(await a.sync.fold()); await a.sync.push(); await b.sync.round(); assert.equal(b.sync.differs, false, how);
} });
test('a new phone compares what it was given, at once', async () => {
  const w = new World(), a = w.devices[0]; a.put('r', { minutes: 1 }); await a.sync.push(); await a.sync.pull(); assert.ok(await a.sync.fold());
  const n = w.fresh(), { join } = n.merge; n.merge.join = (p) => { join(p); (n.core.recs.get('r') as { minutes: number }).minutes = 2; };   // its app reads it wrong
  await n.sync.pull(); assert.equal(n.sync.differs, true); const m = w.fresh(); await m.sync.pull(); assert.equal(m.sync.differs, false);
});
test('nobody folds while something of theirs waits, or before they have read back all they sent', async () => {
  const w = new World(), [a, b] = w.devices; b.put('q', { minutes: 1 }); await b.sync.push(); await a.sync.pull();
  a.put('r', { minutes: 1 }); assert.equal(await a.sync.fold(), false, 'it waits'); await a.sync.push(); assert.equal(await a.sync.fold(), false, 'it was sent, and not read back');
  await a.sync.pull(); assert.equal(await a.sync.fold(), true); assert.equal(await a.sync.fold(), false, 'nothing came since');
});
test('a record named twice in one change is written once, as it was named last', async () => {
  const w = new World(), a = w.devices[0], note = { id: 'r', role: 'note', name: 'r', by: 'me', via: 'said' } as const;
  const c = a.sent(a.core.commit('me', [{ ...note, text: 'first' }, note])); assert.equal(new Set(c.ops.map((o) => o.f)).size, c.ops.length);
  await w.settle(); assert.ok(await a.sync.fold()); const n = w.fresh(); await n.sync.pull(); assert.equal(all(n.core), all(a.core)); assert.equal(n.core.thing('r').text, undefined);
});
test('undo goes back step by step, also for what someone else then sees, and undoing an undo does it again', async () => {
  const w = new World(), [a, b] = w.devices, minutes = async () => { await w.settle(); assert.equal(a.core.thing('r').minutes, b.core.thing('r').minutes); return b.core.thing('r').minutes; };
  a.put('r', { minutes: 1 }); const two = a.put('r', { minutes: 2 }), three = a.put('r', { minutes: 3 }); assert.equal(await minutes(), 3);
  const back = a.undo(three.at); assert.equal(await minutes(), 2); a.undo(two.at); assert.equal(await minutes(), 1, 'the 2 that came back still belongs to the change that wrote it');
  const c = b.put('r', { minutes: 7 }), d = b.undo(c.at); assert.equal(await minutes(), 1); b.undo(d.at); assert.equal(await minutes(), 7); assert.ok(back.undoes);
});
test('nothing is sent before it is safe on this device: if storage fails, no one hears of it', async () => {
  const w = new World(), a = w.devices[0]; await a.sync.pull();
  a.disk.full = true; assert.throws(() => a.put('told', { text: 'the exact words' }), /disk/);
  a.disk.full = false; await a.sync.push(); assert.equal(w.space.head, 0); assert.equal(a.reopened().core.recs.size, 0);
  const b = a.reopened(); w.devices[0] = b; b.put('told', { text: 'the exact words' }); b.disk.full = true;
  await assert.rejects(b.sync.push(), /disk/); assert.equal(w.space.head, 0, 'a box that could not be kept is not sent either');
  b.disk.full = false; await w.settle(); assert.equal(w.devices[1].core.thing('told').text, 'the exact words');
});
test('a disk that fails while others\' work comes in loses none of it', async () => {
  const w = new World(), [a, b] = w.devices; a.put('r', { text: 'from a' }); await a.sync.push();
  b.disk.full = true; await assert.rejects(b.sync.pull(), /disk/); b.disk.full = false; assert.equal(b.sync.cursor, 0);
  const again = b.reopened(); await again.sync.pull(); assert.equal(again.core.thing('r').text, 'from a'); assert.equal(again.reopened().core.thing('r').text, 'from a');
  await b.sync.pull(); assert.equal(b.core.thing('r').text, 'from a');
});
test('a lost answer costs nothing: the same bytes go again and are stored once', async () => {
  const w = new World(), a = w.devices[0]; a.put('r', { minutes: 1 });
  await a.on({ at: 0, after: true }, (x) => x.push()); assert.equal(a.sync.waiting, 1); await a.sync.push();
  const [x, y] = w.sent.filter((m) => m.call === 'push'); assert.equal(b64(x.bytes), b64(y.bytes)); assert.equal(w.space.head, 1); assert.equal(a.sync.waiting, 0);
});
test('a change that changes nothing is given no stamp, is not sent, and is ignored if it comes', async () => {
  const w = new World(), [a, b] = w.devices, first = a.put('r', { text: 'one' }); await w.settle();
  const none = a.core.commit('me', [a.core.get('r')!]); assert.equal(none.at, ''); assert.throws(() => a.sync.add([{ at: none.at, change: new Uint8Array(9) }]), NotNewer); assert.equal(a.sync.waiting, 0);
  // From an older Vidura that did send them, with a clock far ahead.
  const far = new Core(a.core.device, () => w.time + 1e9).forget('x', 'me').at, face = b.merge.face();
  b.merge.receive([new TextEncoder().encode(JSON.stringify({ at: far, by: 'me', ops: [] }))]); assert.equal(b.merge.face(), face); assert.equal(b.core.seen.get(a.core.device), first.at);
  a.put('r', { text: 'two' }); await w.settle(); assert.deepEqual(b.texts('r'), ['two']);
});
test('a stamp is above every stamp sent before, also when the app starts again with its clock set back', async () => {
  for (const back of [3.6e6, 86.4e6, 31.5e9]) for (const heard of [true, false]) {
    const w = new World(), [a, b] = w.devices, before = a.put('r', { text: 'one' }); a.put('r', { text: 'one' }); await w.settle();
    a.skew = -back; let again = a.reopened(); if (heard) { await again.sync.pull(); again = again.reopened(); } w.devices[0] = again;
    const c = again.put('r', { text: 'two' }); assert.ok(c.at > before.at); b.put('r2', { text: 'mine' }); await w.settle();
    for (const D of w.devices) assert.deepEqual([D.texts('r'), D.texts('r2')], [['two'], ['mine']]);
    // If the records' own memory of it were ever lost, sync still refuses, and the change is not half kept.
    const { waiting } = again.sync; assert.throws(() => again.sync.add([{ at: before.at, change: new Uint8Array(9) }]), NotNewer); assert.equal(again.sync.waiting, waiting);
  }
});
test('the key changes while an answer is lost: what arrived is not locked and sent again, or this device would look like a copy', async () => {
  const w = new World(), [a, b] = w.devices;
  a.put('r1', { minutes: 1 }); await a.on({ at: 0, after: true }, (x) => x.push()); assert.equal(w.space.log.length, 1); assert.ok(a.sync.waiting, 'it does not know yet');
  w.rekey(); a.put('r2', { minutes: 2 }); await a.sync.push();
  assert.equal(w.renewed, 0); assert.deepEqual(w.space.log.map((x) => x.n), [1, 2]);
  await b.sync.pull(); assert.equal(all(b.core), all(a.core));
});
test('old values leave the undo history after thirty days, and no device differs because of it', async () => {
  const w = new World(), [a, b] = w.devices, c = a.put('r', { text: 'the first words' }); a.put('r', { text: 'the second words' }); await a.sync.round();
  w.time += UNDO + 86_400_000; await a.sync.round(); assert.ok(![...a.disk.log.values()].some((x) => x.includes('the first words'))); assert.throws(() => a.undo(c.at));
  await w.settle(); assert.equal(a.merge.face(), b.merge.face()); assert.deepEqual(b.texts('r'), ['the second words']);
});
