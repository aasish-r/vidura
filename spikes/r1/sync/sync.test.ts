// The invariants a builder must keep. Each one is a property over random histories, not an example.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { apply, canon, empty, type Change, type Op } from './core.ts';
import { Device, open, seal, undoOps, Withheld } from './device.ts';
import { Fork, Vault } from './server.ts';

const RUNS = Number(process.env.RUNS ?? 400), DEV = ['aaaa', 'bbbb', 'cccc'], REC = ['r1', 'r2', 'r3'], FLD = ['title', 'day'];
const d = fc.nat(2), r = fc.constantFrom(...REC), f = fc.constantFrom(...FLD);
const step = fc.oneof(
  { weight: 6, arbitrary: fc.record({ t: fc.constant('set' as const), d, r, f, v: fc.nat(99) }) },
  { weight: 4, arbitrary: fc.record({ t: fc.constant('keep' as const), d, r }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('forget' as const), d, r }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('push' as const), d, lose: fc.boolean() }) },
  { weight: 5, arbitrary: fc.record({ t: fc.constant('pull' as const), d, max: fc.integer({ min: 1, max: 4 }) }) },
  { weight: 3, arbitrary: fc.record({ t: fc.constant('compact' as const), d, first: fc.boolean(), stop: fc.option(fc.nat(3), { nil: undefined }) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('skew' as const), d, ms: fc.integer({ min: -4e10, max: 4e10 }) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('rekey' as const), d }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('replace' as const), d }) }, // the phone is lost after a sync, a new one joins
);

function world() {
  let now = 1_797_000_000_000, words = 0, born = 0;
  const vault = new Vault(), skew = [0, 0, 0];
  const make = (i: number, tag: string) => new Device(tag, vault, () => skew[i], () => (now += 1000));
  const devs = DEV.map((t, i) => make(i, t));
  const all: Change[] = [], keeps: { s: string; r: string; text: string; over: string[] }[] = [];
  const run = (s: any) => {
    const D = devs[s.d];
    if (s.t === 'set') all.push(D.do([{ k: 'set', r: s.r, f: s.f, v: s.v }]));
    if (s.t === 'keep') {
      const over = Object.keys(D.st.rec.get(s.r)?.keep.body ?? {}), text = `sentence ${++words}`;
      const c = D.do([{ k: 'keep', r: s.r, f: 'body', v: text, over }]);
      all.push(c); keeps.push({ s: c.s, r: s.r, text, over });
    }
    if (s.t === 'forget') all.push(D.do([{ k: 'forget', r: s.r }]));
    if (s.t === 'push') D.push(s.lose);
    if (s.t === 'pull') D.pull(s.max);
    if (s.t === 'compact') { if (s.first) { D.push(); D.pull(); } D.compact(s.stop); }
    if (s.t === 'rekey') vault.epoch++;
    if (s.t === 'skew') skew[s.d] = s.ms;
    if (s.t === 'replace') { D.push(); devs[s.d] = make(s.d, 'n' + String(++born).padStart(3, '0')); }
  };
  const settle = () => { for (let k = 0; k < 2; k++) for (const D of devs) { D.push(); D.pull(); } };
  return { vault, devs, all, keeps, run, settle };
}
const history = fc.array(step, { minLength: 5, maxLength: 60 });

test('1 converge, 2 nothing acknowledged is lost, 3 folding the log is invisible', async () => {
  let folded = 0;
  await fc.assert(fc.property(history, h => {
    const w = world(); h.forEach(w.run); w.settle();
    if ((w.vault.db.prepare('SELECT count(*) c FROM snap WHERE live=1').get() as any).c) folded++;
    // The oracle never folds, never loses a reply and applies every change in causal order.
    const oracle = empty(); for (const c of [...w.all].sort((a, b) => (a.s < b.s ? -1 : 1))) apply(oracle, c);
    for (const D of w.devs) assert.equal(D.canon(), canon(oracle));
    const fresh = new Device('zzzz', w.vault, () => 0, () => 0); fresh.pull();
    assert.equal(fresh.canon(), canon(oracle));
  }), { numRuns: RUNS });
  assert.ok(folded > RUNS / 6, `only ${folded} histories folded`);
});

test('4 the server numbers rows without holes, and each device in order', async () => {
  await fc.assert(fc.property(history, h => {
    const w = world(); h.forEach(w.run); w.settle();
    const rows = w.vault.db.prepare('SELECT seq,dev,n FROM log ORDER BY seq').all() as any[], last: Record<string, number> = {};
    rows.forEach((x, i) => { if (i) assert.equal(x.seq, rows[i - 1].seq + 1); if (last[x.dev]) assert.equal(x.n, last[x.dev] + 1); last[x.dev] = x.n; });
  }), { numRuns: RUNS / 4 });
});

test('5 a person\'s words vanish only if someone who had read them replaced or forgot them', async () => {
  await fc.assert(fc.property(history, h => {
    const w = world();
    const flicker = () => { // a replaced sentence must not come back, not even until the next row arrives
      for (const D of w.devs) for (const k of w.keeps) if (k.s <= (D.st.seen.get(k.s.slice(11)) ?? ''))
        for (const o of k.over) assert.ok(!(o in (D.st.rec.get(k.r)!.keep.body ?? {})), `${o} came back`);
    };
    for (const s of h) { w.run(s); flicker(); }
    w.settle(); flicker();
    const replaced = new Set(w.keeps.flatMap(k => k.over));
    for (const k of w.keeps) {
      const rec = w.devs[0].st.rec.get(k.r)!;
      if (!rec.gone) assert.equal(k.s in (rec.keep.body ?? {}), !replaced.has(k.s));
    }
  }), { numRuns: RUNS });
});

test('6 an edit made after seeing another always wins, however wrong the clocks are', async () => {
  await fc.assert(fc.property(fc.integer({ min: -4e10, max: 4e10 }), fc.integer({ min: -4e10, max: 4e10 }), (x, y) => {
    const v = new Vault(), a = new Device('aaaa', v, () => x, () => 1.797e12), b = new Device('bbbb', v, () => y, () => 1.797e12);
    a.do([{ k: 'set', r: 'r', f: 'f', v: 'first' }]); a.push(); b.pull();
    b.do([{ k: 'set', r: 'r', f: 'f', v: 'second' }]); b.push(); a.pull();
    assert.equal(a.st.rec.get('r')!.reg.f[1], 'second');
  }), { numRuns: RUNS });
});

test('7 forgotten stays forgotten, and folding removes its bytes from the server', async () => {
  await fc.assert(fc.property(history, h => {
    const w = world(); h.forEach(w.run); w.settle();
    w.devs[0].do([{ k: 'forget', r: 'r1' }]); w.settle();
    for (const D of w.devs) assert.deepEqual(D.st.rec.get('r1'), { gone: true, reg: {}, keep: {} });
    assert.equal(w.devs[0].compact(), true);
    assert.equal((w.vault.db.prepare('SELECT count(*) c FROM log').get() as any).c, 0);
    const p = w.vault.pull(0).snap!, text = p.parts.map((b, i) => open(b, `snap|${p.upto}|${i}|${p.parts.length}`)).join('');
    for (const k of w.keeps.filter(k => k.r === 'r1')) assert.ok(!text.includes(`"${k.text}"`) && !text.includes(`${k.text}\\"`));
  }), { numRuns: RUNS / 2 });
});

test('8 undo restores what it still owns and leaves later edits alone', async () => {
  await fc.assert(fc.property(fc.uniqueArray(fc.tuple(r, f), { minLength: 1, selector: String }), fc.subarray(REC), (touched, later) => {
    const v = new Vault(), a = new Device('aaaa', v, () => 0, () => 1.797e12), b = new Device('bbbb', v, () => 0, () => 1.797e12);
    a.do(touched.map(([r, f]): Op => ({ k: 'set', r, f, v: 'old' }))); a.push(); b.pull();
    const before = new Map(touched.map(([r, f]) => [r + f, 'old']));
    const c = a.do(touched.map(([r, f]): Op => ({ k: 'set', r, f, v: 'new' }))); a.push(); b.pull();
    const lat = touched.filter(([r]) => later.includes(r));
    if (lat.length) { b.do(lat.map(([r, f]): Op => ({ k: 'set', r, f, v: 'later' }))); b.push(); a.pull(); }
    const ops = undoOps(a.st, c, before); if (ops.length) a.do(ops);
    a.push(); b.pull();
    for (const [r, f] of touched) assert.equal(b.st.rec.get(r)!.reg[f][1], later.includes(r) ? 'later' : 'old');
    assert.equal(a.canon(), b.canon());
  }), { numRuns: RUNS / 2 });
});

test('9 a server that swaps, edits or drops a box is noticed', async () => {
  const setup = () => { const v = new Vault(), a = new Device('aaaa', v, () => 0, () => 1.797e12); for (let i = 0; i < 4; i++) { a.do([{ k: 'set', r: 'r', f: 'f', v: i }]); a.push(); } return { v, b: new Device('bbbb', v, () => 0, () => 0) }; };
  let s = setup(); s.v.db.exec('UPDATE log SET box=(SELECT box FROM log WHERE seq=1) WHERE seq=2'); assert.throws(() => s.b.pull());
  s = setup(); s.v.db.exec('DELETE FROM log WHERE seq=2'); assert.throws(() => s.b.pull(), Withheld);
  s = setup(); const x = Buffer.from((s.v.db.prepare('SELECT box FROM log WHERE seq=3').get() as any).box); x[40] ^= 1; s.v.db.prepare('UPDATE log SET box=? WHERE seq=3').run(x); assert.throws(() => s.b.pull());
});

test('10 a copied device (restored backup) is refused, not silently ignored', async () => {
  const v = new Vault(), a = new Device('aaaa', v, () => 0, () => 1.797e12);
  a.do([{ k: 'set', r: 'r', f: 'f', v: 1 }]); a.push();
  const clone = new Device('aaaa', v, () => 0, () => 1.798e12); clone.do([{ k: 'set', r: 'r', f: 'f', v: 'from the copy' }]);
  assert.throws(() => clone.push(), Fork);
  a.do([{ k: 'set', r: 'r', f: 'f', v: 2 }]); a.push();
  assert.throws(() => clone.push(), Fork);
});

test('11 my own older sentence does not flash back when the server echoes it', () => { // rare in random histories, so pinned
  const v = new Vault(), a = new Device('aaaa', v, () => 0, () => 1.797e12);
  const one = a.do([{ k: 'keep', r: 'r', f: 'body', v: 'first', over: [] }]); a.box();
  a.do([{ k: 'keep', r: 'r', f: 'body', v: 'second', over: [one.s] }]); a.push();
  a.pull(1); assert.deepEqual(Object.values(a.st.rec.get('r')!.keep.body), ['second']);
});

test('padding round-trips', async () => { await fc.assert(fc.property(fc.string({ maxLength: 3000 }), s => open(seal(s, 'x'), 'x') === s)); });
