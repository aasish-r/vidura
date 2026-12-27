// R1's rules, on the real store: random histories of edits, wrong clocks, lost phones and folds, through a server that only keeps order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { H, T, at } from '../src/make.ts';
import { meera } from '../src/meera.ts';
import { mergeOf, openChange, packChange } from '../src/merge.ts';
import type { Happening, Rec, Thing } from '../src/schema.ts';
import { deviceOf, Store, type Change } from '../src/store.ts';

const NOTES = ['n1', 'n2', 'n3'], TAGS = ['aaaa', 'bbbb', 'cccc'];
const step = fc.oneof(
  { weight: 6, arbitrary: fc.record({ t: fc.constant('set' as const), d: fc.nat(2), id: fc.constantFrom(...NOTES), v: fc.nat(99) }) },
  { weight: 6, arbitrary: fc.record({ t: fc.constant('words' as const), d: fc.nat(2), id: fc.constantFrom(...NOTES) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('forget' as const), d: fc.nat(2), id: fc.constantFrom(...NOTES) }) },
  { weight: 2, arbitrary: fc.record({ t: fc.constant('undo' as const), d: fc.nat(2), n: fc.nat(9) }) },
  { weight: 6, arbitrary: fc.record({ t: fc.constant('push' as const), d: fc.nat(2) }) },
  { weight: 6, arbitrary: fc.record({ t: fc.constant('pull' as const), d: fc.nat(2), max: fc.integer({ min: 1, max: 5 }) }) },
  { weight: 2, arbitrary: fc.record({ t: fc.constant('fold' as const), d: fc.nat(2) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('skew' as const), d: fc.nat(2), ms: fc.integer({ min: -4e10, max: 4e10 }) }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('new phone' as const), d: fc.nat(2), seed: fc.nat(99) }) },
);
type Step = typeof step extends fc.Arbitrary<infer S> ? S : never;

/** A server that keeps an order and one snapshot. Everything crosses it as bytes. */
function world() {
  let now = 1_797_000_000_000, words = 0; const skew = [0, 0, 0], born = [0, 0, 0], rows: Uint8Array[] = [], gone = { upto: 0, parts: [] as Uint8Array[] };
  const make = (i: number, tag: string) => { const s = new Store(tag, () => { now += 1000; return now + skew[i]; }); return { s, m: mergeOf(s, { size: 1 }), cursor: 0, waiting: [] as Change[] }; };
  const D = TAGS.map((t, i) => make(i, t)), written: { id: string; text: string; at: string; over?: string }[] = [], forgotten = new Set<string>();
  const did = (d: (typeof D)[number], c: Change) => { d.waiting.push(c); };
  const pull = (d: (typeof D)[number], max = Infinity, seed = 0) => {
    if (d.cursor < gone.upto) { const order = gone.parts.map((p, i) => ({ p, k: (i * 7 + seed) % 11 })).sort((a, b) => a.k - b.k); for (const { p } of [...order, ...order.slice(0, 1)]) d.m.join(p); d.cursor = gone.upto; }
    const next = rows.slice(d.cursor, d.cursor + max); d.m.receive(next); d.cursor += next.length;
  };
  const push = (d: (typeof D)[number]) => { rows.push(...d.waiting.map(packChange)); d.waiting = []; };
  const go = (x: Step) => {
    const d = D[x.d], s = d.s;
    if (x.t === 'set') did(d, s.commit('me', [{ ...(s.get(x.id) as Thing ?? T(x.id, 'note', x.id)), minutes: x.v }]));
    if (x.t === 'words') { if (s.forgotten.has(x.id)) return; const over = s.regs.get(x.id)?.text?.at, text = `w${++words}`, c = s.commit('me', [{ ...(s.get(x.id) as Thing ?? T(x.id, 'note', x.id)), text }]); did(d, c); written.push({ id: x.id, text, at: c.at, ...(over ? { over } : {}) }); }
    if (x.t === 'forget') { did(d, s.forget(x.id, 'me')); forgotten.add(x.id); }
    if (x.t === 'undo') { const mine = [...s.log.values()].filter((c) => deviceOf(c.at) === s.device && !c.forget && !c.ops.some((o) => o.f === 'text')); if (mine.length) did(d, s.undo(mine[x.n % mine.length].at, 'me').change); }
    if (x.t === 'push') { pull(d); push(d); }
    if (x.t === 'pull') pull(d, x.max);
    if (x.t === 'fold') { pull(d); if (!d.waiting.length) { gone.parts = d.m.parts(); gone.upto = d.cursor; } }
    if (x.t === 'skew') skew[x.d] = x.ms;
    if (x.t === 'new phone') { pull(d); push(d); D[x.d] = make(x.d, TAGS[x.d].slice(0, 3) + ++born[x.d]); pull(D[x.d], Infinity, x.seed); }
  };
  const settle = () => { for (const d of D) { pull(d); push(d); } for (const d of D) pull(d); };
  return { D, go, settle, written, forgotten };
}

test('any history: every device ends the same, and so does a new phone that takes the snapshot in pieces', async () => {
  await fc.assert(fc.property(fc.array(step, { maxLength: 60 }), fc.nat(99), (steps, seed) => {
    const w = world(); for (const x of steps) w.go(x); w.settle(); const f = w.D.map((d) => d.m.face()); assert.equal(f[1], f[0]); assert.equal(f[2], f[0]);
    w.go({ t: 'fold', d: 0 }); w.go({ t: 'new phone', d: 1, seed }); assert.equal(w.D[1].m.face(), f[0]); assert.equal(w.D[1].s.face(), w.D[0].s.face());
  }), { numRuns: 600 });
});
test('words a person wrote vanish only if someone who had them in front of them replaced or forgot them', async () => {
  await fc.assert(fc.property(fc.array(step, { maxLength: 60 }), (steps) => {
    const w = world(); for (const x of steps) w.go(x); w.settle();
    const replaced = new Set(w.written.map((x) => x.over)), s = w.D[0].s;
    for (const id of NOTES) { const standing = [(s.get(id) as Thing | undefined)?.text, ...s.versions(id, 'text').map((v) => v.v)].filter(Boolean).sort(), due = w.forgotten.has(id) ? [] : w.written.filter((x) => x.id === id && !replaced.has(x.at)).map((x) => x.text).sort(); assert.deepEqual(standing, due); }
  }), { numRuns: 600 });
});
test('a clock that is a year out cannot win over an edit made after seeing its own', () => {
  const t = { a: 1_797_000_000_000 + 3.15e10, b: 1_797_000_000_000 }, a = new Store('aaaa', () => t.a), b = new Store('bbbb', () => t.b);
  const c = a.commit('me', [T('n', 'note', 'n', { minutes: 1 })]); b.receive(c); const later = b.commit('me', [{ ...b.thing('n'), minutes: 2 }]); a.receive(later);
  assert.equal(a.thing('n').minutes, 2); assert.ok(later.at > c.at);
});
test('two versions stand side by side until one text settles them, on every device', () => {
  const a = new Store('aaaa', () => 1e12), b = new Store('bbbb', () => 1e12 + 5); b.receive(a.commit('me', [T('n', 'note', 'n', { text: 'first' })]));
  const x = a.commit('me', [{ ...a.thing('n'), text: 'from the phone' }]), y = b.commit('me', [{ ...b.thing('n'), text: 'from the laptop' }]); a.receive(y); b.receive(x);
  for (const s of [a, b]) { assert.equal(s.thing('n').text, 'from the laptop'); assert.deepEqual(s.versions('n', 'text').map((v) => v.v), ['from the phone']); }
  const z = a.settle('me', 'n', 'text', 'both'); b.receive(z); for (const s of [a, b]) { assert.equal(s.thing('n').text, 'both'); assert.deepEqual(s.versions('n', 'text'), []); }
});
test('a retry of a change from before a snapshot does not bring replaced words back', () => {
  const a = new Store('aaaa', () => 1e12), old = a.commit('me', [T('n', 'note', 'n', { text: 'old' })]); a.commit('me', [{ ...a.thing('n'), text: 'new' }]);
  const b = new Store('bbbb', () => 1e12); for (const p of mergeOf(a).parts()) mergeOf(b).join(p); b.receive(old); assert.equal(b.thing('n').text, 'new'); assert.deepEqual(b.versions('n', 'text'), []);
});
test('what this version does not know is kept and passed on: a field, a role, an act', () => {
  const a = new Store('aaaa', () => 1e12), odd = { ...T('x', 'task', 'Odd'), role: 'orbit', tilt: { deg: 23 } } as unknown as Thing, hap = { ...H(at('2026-12-17', '10:00', 5), { id: 'h' }), act: 'glide', wind: [1, 2] } as unknown as Happening;
  const c = openChange(packChange(a.commit('me', [odd, hap]))), b = new Store('bbbb', () => 1e12); b.receive(c); b.commit('me', [{ ...b.thing('x'), name: 'Renamed' }]);
  const n = new Store('cccc', () => 1e12); for (const p of mergeOf(b).parts()) mergeOf(n).join(p); assert.deepEqual(n.get('x'), { ...odd, name: 'Renamed' }); assert.deepEqual(n.get('h'), hap);
});
test('after thirty days a change says which fields it wrote and no longer what they held; it cannot be undone', () => {
  let t = 1e12; const s = new Store('aaaa', () => t); const c = s.commit('me', [T('n', 'note', 'n', { text: 'private words' })], { from: 'said' }); t += 31 * 864e5; s.commit('me', [T('m', 'note', 'm')]); s.trim(t - 30 * 864e5);
  assert.ok(!JSON.stringify([...s.log.values()]).includes('private words')); assert.equal(s.log.get(c.at)!.from, 'said'); assert.throws(() => s.undo(c.at, 'me')); assert.equal(s.thing('n').text, 'private words');
});
test('undoing the making of a record on one phone does not hide words written for it on another', () => {
  const a = new Store('aaaa', () => 1e12), b = new Store('bbbb', () => 1e12 + 5), theirs = a.commit('me', [T('n', 'note', 'n', { text: 'kept' })]), mine = b.commit('me', [T('n', 'note', 'n', { minutes: 3 })]), back = b.undo(mine.at, 'me').change;
  assert.equal(b.get('n'), undefined, 'alone, the undo takes it away'); b.receive(theirs); a.receive(mine); a.receive(back);
  for (const s of [a, b]) assert.equal(s.thing('n').text, 'kept'); assert.equal(a.face(), b.face());
});
test('a note is edited, then taken away; undoing the edit does not bring it back', () => {
  const s = new Store('aaaa', () => 1e12); s.commit('me', [T('n', 'note', 'n', { text: 'one' })]); const edit = s.commit('me', [{ ...s.thing('n'), text: 'two' }]), away = s.commit('me', [{ id: 'n', gone: true }]);
  s.undo(edit.at, 'me'); assert.equal(s.get('n'), undefined); s.undo(away.at, 'me'); assert.equal(s.thing('n').text, 'one');
});
test('forgotten words leave the history too, and neither a snapshot nor a late change brings them back', () => {
  const a = new Store('aaaa', () => 1e12), b = new Store('bbbb', () => 1e12 + 5), made = a.commit('me', [T('n', 'note', 'n', { text: 'private words' })]), edit = a.commit('me', [{ ...a.thing('n'), text: 'more private words' }]); b.receive(made); b.forget('n', 'me');
  b.receive(edit); for (const p of mergeOf(a).parts()) mergeOf(b).join(p); assert.equal(b.get('n'), undefined); assert.equal(b.regs.get('n'), undefined);
  assert.ok(!JSON.stringify([[...b.log.values()], b.snapshot()]).includes('private'));
});
test('a snapshot from a phone that had not heard of an edit does not bring the replaced words back', () => {
  const a = new Store('aaaa', () => 1e12), b = new Store('bbbb', () => 1e12 + 5); b.receive(a.commit('me', [T('n', 'note', 'n', { text: 'old' })])); b.commit('me', [{ ...b.thing('n'), text: 'new' }]);
  for (const p of mergeOf(a).parts()) mergeOf(b).join(p); assert.equal(b.thing('n').text, 'new'); assert.deepEqual(b.versions('n', 'text'), []);
});

test('a change travels whole: every op, in its order, with whatever a later version adds', async () => {
  const text = fc.string({ maxLength: 5 }), op = fc.record({ id: fc.constantFrom('a', 'b'), f: fc.constantFrom('name', 'text', 'gone'), v: fc.option(fc.oneof(text, fc.integer(), fc.constant(null), fc.record({ day: text }), fc.array(text)), { nil: undefined }), was: fc.option(text, { nil: undefined }), src: fc.option(text, { nil: undefined }), later: fc.option(text, { nil: undefined }) }, { requiredKeys: ['id', 'f'] });
  await fc.assert(fc.property(fc.record({ at: text, by: text, forget: fc.array(text), new: text, ops: fc.array(op) }, { requiredKeys: ['at', 'by', 'ops'] }), (c) => { assert.deepEqual(openChange(packChange(c as Change)), JSON.parse(JSON.stringify(c))); }), { numRuns: 500 });
});
test('a record whose kind changes stands in one list, here and after it was read from disk', () => {
  // Another version, or two devices with one id: what was a thing is a happening now, and may become a thing again.
  const s = meera(), thing: Rec = { id: 'turns', role: 'note', name: 'Boat', by: 'meera', via: 'said' }, hap: Rec = { id: 'turns', act: 'said', text: 'Boat', state: 'done', effects: [], when: { day: '2026-12-10' }, by: 'meera', via: 'said' };
  const lists = (x: Store) => [x.things().filter((r) => r.id === 'turns').length, [...x.haps()].filter((r) => r.id === 'turns').length];
  for (const [r, is] of [[thing, [1, 0]], [hap, [0, 1]], [thing, [1, 0]]] as const) { s.commit('meera', [r]); assert.deepEqual(lists(s), is); const again = new Store('again', () => 0); again.restore(structuredClone(s.snapshot())); assert.deepEqual(lists(again), is); }
});
test('a field for own words that only a later version knows is merged here as it is merged there', () => {
  // `whyWords` stands for a field that no version knows yet. Both devices are of today: what they do with it is what the first release will do for good.
  const by = 'meera', of = (s: Store) => s.recs.get('n') as unknown as { whyWords?: string; gone?: true }, apart = (a: (s: Store) => Change, b: (s: Store) => Change): [Store, Store] => {
    let t = 1000; const one = new Store('aaaa', () => t++), two = new Store('bbbb', () => t++), first = one.commit(by, [{ id: 'n', role: 'note', name: 'Tea', by, via: 'said', whyWords: 'first' } as Rec]); two.receive(first);
    const x = a(one), y = b(two); one.receive(y); two.receive(x); return [one, two];
  }, says = (w: string) => (s: Store) => s.commit(by, [{ ...s.recs.get('n')!, whyWords: w } as unknown as Rec]);
  for (const s of apart(says('mine'), says('yours'))) { assert.equal(of(s).whyWords, 'yours'); assert.deepEqual(s.versions('n', 'whyWords').map((x) => x.v), ['mine'], 'both are kept'); }
  for (const s of apart(says('still wanted'), (x) => x.commit(by, [{ id: 'n', gone: true }]))) { assert.ok(!of(s).gone, 'words written meanwhile keep the record'); assert.equal(of(s).whyWords, 'still wanted'); }
});
test('two answers to one sentence, and only the later stands: a device that knows the other only from a snapshot does not bring back what that one had made', () => {
  let now = 1_797_000_000_000; const make = (tag: string) => new Store(tag, () => { now += 1000; return now; }), [a, b, c] = ['aaaa', 'bbbb', 'cccc'].map(make);
  const one = a.commit('me', [T('paid', 'task', 'Pay the clinic')], { from: 'said' }); c.join(a.snapshot()); const two = b.commit('me', [T('known', 'note', 'About the clinic')], { from: 'said' }); b.receive(one);
  const later = (x: Change) => x.at === two.at, evened = b.agree('said', later, 'vidura')!; c.receive(two); c.receive(evened);
  assert.ok(!c.log.has(one.at), 'it never saw who had made it'); for (const s of [b, c]) { assert.equal(s.agree('said', later, 'vidura'), undefined); assert.equal(s.get('paid'), undefined); assert.equal((s.get('known') as Thing).name, 'About the clinic'); } assert.equal(b.face(), c.face());
});
test('two devices answered one question alike, one of them takes its answer back while they are apart, and the other answer stands: the day that both had moved is there', () => {
  let now = 1_797_000_000_000; const [a, b] = ['aaaa', 'bbbb'].map((tag) => new Store(tag, () => (now += 1000))), gym = T('gym', 'rhythm', 'Gym'), told = a.commit('me', [gym]), made = () => [H(at('2026-12-17', '21:00'), { id: 'gym@2026-12-17', state: 'planned', thing: 'gym', slot: '2026-12-17' })]; b.receive(told);
  const mine = a.commit('me', made(), { from: 'said' }), theirs = b.commit('me', made(), { from: 'said' }), back = a.undo(mine.at, 'me').change; a.receive(theirs); b.receive(mine); b.receive(back); assert.equal(b.get('gym@2026-12-17'), undefined, 'taken off for a moment');
  for (const s of [a, b]) s.agree('said', (x) => x.at === theirs.at, 'vidura'); for (const [s, o] of [[a, b], [b, a]]) for (const c of [...o.log.values()]) if (c.say === 'evened') s.receive(c);
  for (const s of [a, b]) assert.equal((s.get('gym@2026-12-17') as Happening | undefined)?.when.start, '2026-12-17T21:00'); assert.equal(a.face(), b.face());
});
