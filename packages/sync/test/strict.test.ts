// A device that is in has a broken app, or a changed one, and sends whatever it likes. The others go on, stay the same as each other, and say once whose it was.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomBytes } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import * as fc from 'fast-check';
import { type Change, mergeOf, NotKept, tooLarge, WRITES, packChange, stampOf, timeOf, Store as Core } from '@vidura/core';
import { TooNew } from '@vidura/crypto';
import { encode } from '../src/cbor.ts';
import { boxIn, boxOut, CHANGES, partIn, UNPACKED, Unfit } from '../src/format.ts';
import { tagOf } from '../src/merge.ts';
import { type Call, LIMITS } from '../src/protocol.ts';
import { FOLD, Fault, HELP, TOGETHER } from '../src/sync.ts';
import { own } from '../../../tools/safe/own-time.ts';
import { type Device, World, all } from './world.ts';

const RUNS = Number(process.env.RUNS ?? 60), text = new TextEncoder(), json = (v: unknown) => text.encode(typeof v === 'string' ? v : JSON.stringify(v));
/** Packed as ours are, whatever it holds. */
const pack = (v: unknown, format = 1) => new Uint8Array([format, ...deflateRawSync(encode(v))]);
/** Somebody who holds the key and has an app of their own. Only the lock and the way to the server are real. */
class Changed {
  n = 0; k = 0; readonly d: Device; readonly w: World;
  constructor(d: Device) { this.d = d; this.w = d.w; }
  at(): string { return stampOf(this.w.time * 1000 + ++this.k, tagOf(this.d.seat.dev)); }
  async send(plain: Uint8Array, seal = (p: Uint8Array) => this.d.seat.lock.seal({ at: 'box', dev: this.d.seat.dev, n: this.n }, p)): Promise<void> { this.n++; const r = await this.d.seat.call('push', { items: [{ n: this.n, box: seal(plain) }] }); assert.ok(!('no' in r), JSON.stringify(r)); }
  change(ops: unknown, more: object = {}): Uint8Array { return json({ at: this.at(), by: 'me', ops, ...more }); }
  /** A note as any device writes one, so that it is seen whether what came after the bad thing arrives. */
  async good(id: string): Promise<void> { await this.send(await boxOut({ changes: [packChange({ at: this.at(), by: 'me', ops: Object.entries({ role: 'note', name: id, by: 'me', via: 'said' }).map(([f, v]) => ({ id, f, v })) } as Change)] })); }
}
const rounds = async (...ds: Device[]) => { for (let i = 0; i < 3; i++) for (const d of ds) await d.sync.round(); };
const deep = (n: number): string => `${'['.repeat(n)}1${']'.repeat(n)}`, note = [['role', 'note'], ['name', 'x'], ['by', 'me'], ['via', 'said']];
/** A box of so many single bytes, without making the values here. `head`: what stands before them. */
const many = (n: number, one: number, name = 'changes') => { const list = (s: string, k: number) => [0x60 | s.length, ...Buffer.from(s), 0x9a, k >>> 24, (k >> 16) & 255, (k >> 8) & 255, k & 255], head = [...(name === 'changes' ? [0xa1] : [0xa2, ...list('changes', 0)]), ...list(name, n)], b = Buffer.alloc(head.length + n, one); b.set(head); return new Uint8Array([1, ...deflateRawSync(b)]); };
const lots = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
/** What all of them together may cost the devices here, in seconds of work and in MB. Each takes about a tenth of it. */
const COST = { seconds: 12, mb: 700 };
/** Each: what is sent, and whether it counts as nothing. Those that do not are odd values under good names, which every device keeps and no page shows. */
const BAD: [string, (c: Changed) => Uint8Array | Promise<Uint8Array>, 'nothing' | 'kept'][] = [
  ['a change that is not JSON', (c) => pack({ changes: [json('{"at":'), c.change([['whole', note]])] }), 'nothing'], ['a change that is a number', () => pack({ changes: [json('5')] }), 'nothing'],
  ['no list of changes', () => pack({ forgets: true }), 'nothing'], ['changes that are no bytes', () => pack({ changes: ['x'] }), 'nothing'], ['not a box at all', () => pack(7), 'nothing'],
  ['nothing', () => new Uint8Array(0), 'nothing'], ['a format that never was', () => pack({ changes: [] }, 0), 'nothing'], ['not packed', () => new Uint8Array([1, 9, 9, 9, 9]), 'nothing'], ['half of a box', () => pack({ changes: [new Uint8Array(500)] }).slice(0, 9), 'nothing'],
  ['a million and a half empty changes', () => many(1_500_000, 0x40), 'nothing'], ['a million and a half values under a name that nobody knows', () => many(1_500_000, 0x80, 'later'), 'nothing'],
  ['one change more than a box has', (c) => pack({ changes: lots(CHANGES + 1, (i) => c.change([['odd9', [['text', `${i % 7}`]]]])) }), 'nothing'], ['as many small changes to one text as a box has', (c) => pack({ changes: lots(CHANGES, (i) => c.change([['odd9', [['text', `${i % 7}`]]]])) }), 'kept'],
  ['one write more for a record than a change has', (c) => pack({ changes: [c.change([['odd9', lots(WRITES, (i) => [`f${i}`, 1])], ['odd8', note], ['odd9', [['last', 1]]]])] }), 'nothing'], ['as many writes for each of some records as a change has', (c) => pack({ changes: [c.change(lots(30, (r) => [`odd9${r}`, lots(WRITES, (i) => [`f${i}`, 1])]))] }), 'kept'],
  ['one record that gets twenty new fields from each of many changes', (c) => pack({ changes: lots(4000, (i) => c.change([['odd9', lots(20, (j) => [`f${i}_${j}`, 1])]])) }), 'kept'],
  ['200 MB of nothing', () => new Uint8Array([1, ...deflateRawSync(new Uint8Array(200_000_000))]), 'nothing'],
  ['`id` as a field', (c) => pack({ changes: [c.change([['one', [['id', 'other']]]])] }), 'nothing'], ['a name with commas', (c) => pack({ changes: [c.change([['one', [['role,name,by,via', 1]]]])] }), 'nothing'], ['a name with a space', (c) => pack({ changes: [c.change([['one', [['role name', 1]]]])] }), 'nothing'],
  ['a name every object has', (c) => pack({ changes: [c.change([['one', [['constructor', 1]]]]), c.change([['one', [{ f: 'toString', v: 1 }]]])] }), 'nothing'], ['the name of what an object is', (c) => pack({ changes: [json(`{"at":"${c.at()}","by":"me","ops":[["one",[["reply",{"__proto__":{"x":1}}]]]]}`)] }), 'nothing'],
  ['a field twice', (c) => pack({ changes: [c.change([['one', [['text', 'a'], ['text', 'b']]]])] }), 'nothing'], ['a number without end', (c) => pack({ changes: [json(`{"at":"${c.at()}","by":"me","ops":[["one",[["minutes",1e999]]]]}`)] }), 'nothing'],
  ['a value without a floor', (c) => pack({ changes: [json(`{"at":"${c.at()}","by":"me","ops":[["one",[["reply",${deep(90)}]]]]}`)] }), 'nothing'], ['one that is far deeper', (c) => pack({ changes: [json(`{"at":"${c.at()}","by":"me","ops":[["one",[["reply",${deep(400_000)}]]]]}`)] }), 'nothing'],
  ['half a letter for a name of a record', (c) => pack({ changes: [json(`{"at":"${c.at()}","by":"me","ops":[["a\\ud800",[["role","note"]]]]}`)] }), 'nothing'], ['a stamp that is no time', (c) => pack({ changes: [json({ at: `${'z'.repeat(11)}${c.at().slice(11)}`, by: 'me', ops: [['one', [['text', 'for ever']]]] })] }), 'nothing'],
  ['forgetting something that is no name', (c) => pack({ changes: [c.change([], { forget: [5] })] }), 'nothing'], ['what it replaces is no list', (c) => pack({ changes: [c.change([['one', [{ f: 'text', v: 'x', over: 5 }]]])] }), 'nothing'],
  ['one very long text where a write should be', (c) => pack({ changes: [c.change([['one', ['z'.repeat(990_000)]]])] }), 'nothing'], ['a text where the list of writes should be', (c) => pack({ changes: [c.change([['one', '']]), c.change([['one', 'z'.repeat(900_000)]])] }), 'nothing'],
  ['wishes that are no list', () => pack({ changes: [], wants: 5 }), 'nothing'], ['a hole that is no number', () => pack({ changes: [], has: [['a', 1]] }), 'nothing'], ['a fold that says nothing', () => pack({ changes: [], fold: {} }), 'nothing'],
  ['a field that says whose it is', (c) => pack({ changes: [c.change([['one', [{ f: 'text', v: 'x', id: [] }]]])] }), 'nothing'],
  ['effects: 5', (c) => pack({ changes: [c.change([['odd', [['act', 'do'], ['when', { day: '2026-12-22' }], ['effects', 5]]], ['one', [['from', 7]]]])] }), 'kept'], ['lists of nothing', (c) => pack({ changes: [c.change([['odd2', [['act', 'said'], ['effects', [null, 3]], ['from', [null]], ['reply', { of: 5, uses: null, facts: [null], line: 'x' }], ['sent_a', [null, { taken: [null, { of: 5, words: 'x' }] }]]]]])] }), 'kept'],
  ['every field a number', (c) => pack({ changes: [c.change([['odd3', ['role', 'name', 'text', 'told', 'when', 'rule', 'does', 'line', 'needs', 'locked', 'gone', 'format'].map((f) => [f, 5])]])] }), 'kept'],
];
for (const [what, bad, how] of BAD) test(`${what}: nobody stops, and all stay the same`, { timeout: 60_000 }, async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('one', { text: 'one' }); await rounds(a, b); a.forget((a.put('x', { text: 'x' }), 'x')); await rounds(a, b);
  await c.send(await bad(c)); await c.good('after'); const work = own(), room = process.resourceUsage().maxRSS; await rounds(a, b);        // waits: maxRSS is memory and no clock
  assert.ok(own() - work < COST.seconds * 1000, `${Math.round(own() - work)} ms of work`); assert.ok((process.resourceUsage().maxRSS - room) / 1000 < COST.mb, 'and of memory');      // waits: the same
  for (const d of [a, b]) { assert.deepEqual([d.sync.fault, d.sync.canGoOn, d.sync.differs, d.sync.lacks, !!d.core.find('after')], [null, false, false, false, true]); assert.deepEqual([...d.sync.odd.keys()], how === 'nothing' ? [third.seat.dev] : [], 'and it is known whose it was'); assert.deepEqual(d.texts('one'), ['one']); assert.ok(!d.core.find('whole') === !what.includes('JSON')); }
  // Everybody goes on: they write, somebody new comes in, it is folded, and an app that is opened again has the same.
  const n = w.fresh(); await rounds(n); a.put('two', { text: 'a' }); b.put('one', { text: 'b' }); n.put('three', { text: 'n' }); await rounds(a, b, n); a.forget('three'); w.time += FOLD.mine + 1; await rounds(a, b, n); assert.ok(w.space.live, 'folding goes on'); const late = w.fresh(); await rounds(late, a);
  const state = all(a.core); for (const d of [b, n, late, a.reopened(), late.reopened()]) { assert.equal(all(d.core), state); assert.equal(d.merge.face(), a.merge.face()); } assert.equal(w.differed, 0);
});
test('a name that is well made and that nobody here knows is kept, handed on in a snapshot, and undone like any other', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); await c.send(pack({ changes: [c.change([['one', [...note, ['moodOf2028', { like: ['rain', 3] }], ['songWords', 'la'], { f: 'glow', v: 2, shade: 'new' }]]], { hint: 'later' })], later: { also: 1 } }));
  await rounds(a, b); assert.deepEqual([...a.sync.odd], []); a.put('two', { text: 'x' }); a.forget('two'); w.time += FOLD.mine + 1; await rounds(a, b); assert.ok(w.space.live); const n = w.fresh(); await rounds(n);
  for (const d of [a, b, n, n.reopened()]) { const r = d.core.recs.get('one') as unknown as Record<string, unknown>; assert.deepEqual([r.moodOf2028, r.songWords, r.glow], [{ like: ['rain', 3] }, 'la', 2]); } assert.equal((a.core.log.values().next().value as { hint?: string }).hint, 'later');
  b.put('one', { text: 'and mine' }); await rounds(b, a, n); assert.equal((n.core.recs.get('one') as unknown as { glow: number }).glow, 2, 'writing beside it takes nothing away'); assert.equal(all(n.core), all(a.core));
});
for (const [what, far] of [['the last time there is', Number.MAX_SAFE_INTEGER], ['the one before it', Number.MAX_SAFE_INTEGER - 1], ['the last that moves a clock', 2 ** 52 - 1], ['the first that does not', 2 ** 52]] as const) test(`a box that names ${what}: everybody goes on writing, and all of it arrives`, async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); await rounds(a, b); a.put('p', { text: 'before', state: 'open' }); await rounds(a, b);
  await c.send(pack({ changes: [json({ at: stampOf(far, tagOf(third.seat.dev)), by: 'me', ops: [['theirs', note]] })] })); await rounds(a, b); let ds = [a, b];
  for (let i = 0; i < 6; i++) { if (i === 2 || i === 4) ds = ds.map((d) => d.reopened()); const d = ds[i % 2]; d.put(`n${i}`, { text: `n${i}` }); d.put('p', { text: `p${i}`, state: `s${i}` as never }); await rounds(d, ...ds); }
  for (const d of [...ds, w.fresh()]) { await rounds(d); for (let i = 0; i < 6; i++) assert.deepEqual(d.texts(`n${i}`), [`n${i}`]); assert.deepEqual([d.texts('p'), d.core.find('p')?.state, [...d.sync.odd]], [['p5'], 's5', []]); assert.equal(all(d.core), all(ds[0].core)); }
});
test('a field dated where no later time is left cannot be written over, and that is said: nothing of it is kept, and all else goes on', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('p', { text: 'mine', state: 'open' }); await rounds(a, b);
  await c.send(pack({ changes: [json({ at: stampOf(Number.MAX_SAFE_INTEGER, tagOf(third.seat.dev)), by: 'me', ops: [['p', [['state', 'done']]]] })] })); await rounds(a, b); const { size } = a.core.log;
  assert.throws(() => a.put('p', { text: 'more', state: 'open' }), NotKept); assert.deepEqual([a.texts('p'), a.core.log.size], [['mine'], size]); a.put('p', { text: 'words go' }); a.put('q', { text: 'and this' }); await rounds(a, b); assert.deepEqual([b.texts('p'), b.texts('q')], [['words go'], ['and this']]);
  a.forget('p'); await rounds(a, b); assert.equal(b.core.find('p'), undefined, 'and it can be forgotten'); assert.equal(all(a.core), all(b.core));
});
test('three hundred boxes that speak of a snapshot cost one question to the server', async () => {
  const w = new World(), [a, , third] = w.devices, c = new Changed(third); for (let i = 0; i < 300; i++) await c.send(pack(i % 2 ? { changes: [], lacksMore: 9e9 } : { changes: [], fold: { upto: 9e9, face: 'x' } })); w.sent.length = 0; await a.sync.pull(); assert.equal(w.sent.filter((x) => x.call === 'pull').length, Math.ceil(300 / LIMITS.pull) * 2);
});
test('what a box unpacks to is counted while it unpacks', async () => {
  const big = new Uint8Array([1, ...deflateRawSync(new Uint8Array(400_000_000))]), before = process.memoryUsage().arrayBuffers; await assert.rejects(boxIn(big), Unfit); await assert.rejects(partIn(big), Unfit); assert.ok(process.memoryUsage().arrayBuffers - before < 3 * UNPACKED.part, 'and never held as a whole');
  const most = new Uint8Array(UNPACKED.box - 100), ok = await boxOut({ changes: [most] }); assert.equal((await boxIn(ok)).changes[0].length, most.length); await assert.rejects(boxIn(pack({ changes: [new Uint8Array(UNPACKED.box)] })), Unfit);
});
test('packing and unpacking read no Blob: in Safari’s engine a page that came back from Google cannot, and copying stopped right after signing in', async () => {
  const real = Blob.prototype.stream; Blob.prototype.stream = () => { throw new DOMException('The I/O read operation failed.', 'NotReadableError'); };
  try { for (const n of [0, 10, 65_536, 65_537, 300_000]) { const one = crypto.getRandomValues(new Uint8Array(Math.min(n, 65_536))), change = new Uint8Array(n).map((_, i) => one[i % one.length]); assert.deepEqual((await boxIn(await boxOut({ changes: [change] }))).changes[0], change, `${n}`); } } finally { Blob.prototype.stream = real; }
});
test('many boxes that are small and hold much are opened a few at a time, and what is taken in is written down before the next', async () => {
  const w = new World(), [a, , third] = w.devices, c = new Changed(third), big = pack({ changes: [new Uint8Array(UNPACKED.box - 100)] }); for (let i = 0; i < 12; i++) await c.send(big); await c.good('after'); w.sent.length = 0;
  const lumps: number[] = [], real = a.merge.receive.bind(a.merge); a.merge.receive = (cs, from) => { lumps.push(cs.reduce((n, x) => n + x.length, 0)); return real(cs, from); }; let writes = 0; const write = a.disk.write.bind(a.disk); a.disk.write = (x) => { writes++; write(x); };
  await a.sync.pull(); assert.ok(a.core.find('after')); assert.ok(Math.max(...lumps) <= TOGETHER + UNPACKED.box, `${Math.max(...lumps)} at once`); assert.ok(writes >= 4, `${writes} times`); assert.equal(w.sent.filter((x) => x.call === 'pull').length, 1, 'and the server is asked once');
});
test('nobody writes what the others would take for nothing', () => {
  const op = (id: string, i: number) => ({ id, f: `f${i}`, v: 1 }), of = (ops: object[]) => ({ at: stampOf(1000, 'aaaa'), by: 'me', ops }) as Change;
  assert.equal(tooLarge(of(lots(WRITES, (i) => op('one', i)))), false); assert.equal(tooLarge(of(lots(WRITES + 1, (i) => op('one', i)))), true); assert.equal(tooLarge(of(lots(WRITES * 3, (i) => op(`r${i % 3}`, i)))), false); assert.equal(tooLarge(of([{ id: 'one', f: 'text', v: 'x'.repeat(1_000_000) }])), true);
});
test('a newer Vidura is said to be one, and with one tap the person goes on without all that it has written up to then', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('one', { text: 'one' }); await rounds(a);
  for (let i = 0; i < 5; i++) { await c.send(new Uint8Array([2, i])); a.put(`a${i}`, { text: 'mine' }); await a.sync.push(); }
  await assert.rejects(b.sync.round(), TooNew); assert.deepEqual([b.sync.fault, b.sync.canGoOn, b.texts('one')], [null, true, ['one']], 'what came before it is here'); await assert.rejects(b.reopened().sync.round(), TooNew); assert.deepEqual([...b.sync.odd], [], 'it has no fault');
  assert.equal(b.sync.goOn(), true); assert.equal(b.sync.goOn(), false); await b.sync.round(); assert.deepEqual([b.texts('a4'), b.sync.lacks, b.sync.canGoOn], [['mine'], true, false]);
  await c.send(new Uint8Array([2, 9])); await assert.rejects(b.sync.round(), TooNew); assert.equal(b.sync.canGoOn, true, 'what comes later is said again');
});
test('once this device is newer it takes in what it could not read, and all that came after it', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); await c.good('one'); const row = w.space.log[0], good = row.box; row.box = third.seat.lock.seal({ at: 'box', dev: third.seat.dev, n: 1 }, new Uint8Array([2, 0])); a.put('two', { text: 'two' }); await a.sync.push();
  await assert.rejects(b.sync.round(), TooNew); assert.equal(b.core.find('two'), undefined); row.box = good; const later = b.reopened(); await later.sync.round(); assert.ok(later.core.find('one')); assert.deepEqual([later.texts('two'), later.sync.lacks, later.sync.canGoOn], [['two'], false, false]);
});
test('a snapshot of a newer Vidura, and one with a part that is none: the first asks once, the second nobody, and it heals', async () => {
  for (const how of ['newer', 'none'] as const) {
    const w = new World(), [a, b] = w.devices; for (let i = 0; i < 4; i++) a.put(`r${i}`, { text: `${i}` }); await rounds(a, b); assert.ok(await a.sync.fold()); await rounds(a, b); const { live } = w.space, parts = live!.parts; assert.ok(parts > 2);
    for (const i of how === 'newer' ? [...Array(parts).keys()] : [1]) live!.boxes.set(i, a.seat.lock.seal({ at: 'part', upto: live!.upto, i, parts }, how === 'newer' ? new Uint8Array([2]) : pack({ body: json({ i: 'x' }) })));
    const n = w.fresh(); if (how === 'newer') { await assert.rejects(n.sync.round(), TooNew); assert.equal(n.sync.goOn(), true); } await n.sync.round(); assert.deepEqual([n.sync.fault, n.sync.lacks], [null, true], how);
    await rounds(n, a, b); w.time += FOLD.mine + 1; await rounds(a, b, n); assert.deepEqual([n.sync.lacks, n.sync.differs], [false, false], how); assert.equal(all(n.core), all(a.core));
  }
});
test('fifty boxes that do not open need one tap and not fifty', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); for (let i = 0; i < 50; i++) { await c.send(new Uint8Array(60), (p) => { const x = third.seat.lock.seal({ at: 'box', dev: third.seat.dev, n: 999 }, p); return x; }); if (i % 10 === 0) { a.put(`a${i}`, { text: 'mine' }); await a.sync.push(); } }
  await assert.rejects(b.sync.round(), Fault); assert.equal(b.sync.goOn(), true); await b.sync.round(); assert.deepEqual([b.sync.fault, b.texts('a40')], [null, ['mine']]);
});
test('a device that says it has folded and has not is not believed, and one that says something false about the records makes nobody doubt', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('one', { text: 'one' }); a.put('x', { text: 'secret' }); a.forget('x'); await rounds(a, b); for (let i = 0; i < 3; i++) await c.send(pack({ changes: [], fold: { upto: w.space.head, face: 'false' } })); await rounds(a, b);
  w.time += FOLD.mine + 1; await rounds(a, b); assert.ok(w.space.live, 'what was forgotten leaves the server all the same'); const { upto } = w.space.live!, n = w.fresh(); await n.sync.round();
  await c.send(pack({ changes: [], fold: { upto, face: 'false' } })); await rounds(b, a, n); a.put('two', { text: 'x' }); await rounds(a, b, n); assert.ok(await a.sync.fold()); await a.sync.push(); const now = w.space.live!.upto;      // a true word and a false one after it, read together
  assert.ok(now > upto); await c.send(pack({ changes: [], fold: { upto: now, face: 'false' } })); await rounds(b, n, a); assert.deepEqual([a, b, n].map((d) => d.sync.differs), [false, false, false]);
});
test('whoever asks for everything to be written down again gets it now and then, whatever it says, and others are not kept waiting by it', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third), calls: Call[] = []; let boxes = 0; for (const d of [a, b]) { const real = d.seat.call.bind(d.seat); d.seat.call = ((k: Call, m: never) => { if (k === 'push') boxes++; if (k === 'foldEnd' || k === 'part') calls.push(k); return real(k, m); }) as never; }
  a.put('one', { text: 'one' }); await rounds(a, b); const [mine] = [[a.seat.dev, 1]], count = (k: Call) => calls.filter((x) => x === k).length, hours = 6, times = hours * 30;
  for (let i = 0; i < times; i++) { w.time += 120_000; const { head } = w.space; await c.send(pack({ changes: [], wants: [mine, [a.seat.dev, 1 + i]], has: [mine], lacksMore: i + 1, fold: { upto: Math.max(0, head - 1), face: 'made up', lost: [mine], pool: [third.seat.dev] } })); await a.sync.round(); await b.sync.round(); }
  assert.ok(count('foldEnd') <= 2 * Math.ceil((hours * 3_600_000) / HELP.fold + 1), `${count('foldEnd')} times`); assert.ok(count('foldEnd') > 0, 'but it does get it'); assert.ok(boxes <= 2 * (hours * 6 + count('foldEnd') + 2), `${boxes} boxes`);
  // A real wish of somebody else in the middle of it is answered as soon as ever.
  const n = w.fresh(); await rounds(n, a, b); assert.deepEqual([n.sync.fault, n.texts('one')], [null, ['one']]); assert.equal(all(n.core), all(a.core));
});
test('a device that folds again and again, and says each time that it lacks the others, does not make them read everything each time', async () => {
  const w = new World(1_000_000), [a, b, third] = w.devices, c = new Changed(third); let parts = 0; for (const d of [a, b]) { const real = d.seat.call.bind(d.seat); d.seat.call = ((k: Call, m: never) => { if (k === 'part') parts++; return real(k, m); }) as never; }
  a.put('one', { text: 'one' }); await rounds(a, b); for (let i = 0; i < 60; i++) {
    w.time += 60_000; await c.good(`g${i}`); await a.sync.round(); await b.sync.round(); const upto = w.space.head, said = { face: a.merge.face(), pool: [third.seat.dev] }, { snap } = await third.seat.call('foldStart', { upto, parts: 1 }) as { snap: number };
    await third.seat.call('foldPart', { snap, i: 0, box: third.seat.lock.seal({ at: 'part', upto, i: 0, parts: 1 }, pack({ head: { ...said, read: { [a.seat.dev]: 1, [third.seat.dev]: c.n } }, body: a.merge.parts()[0] })) }); await third.seat.call('foldEnd', { snap }); await c.send(pack({ changes: [], fold: { upto, ...said } })); await a.sync.round(); await b.sync.round();
  }
  assert.ok(parts <= 2 * (60 * 60_000 / HELP.read + 2), `${parts} times`); for (let i = 0; i < 4; i++) { w.time += HELP.fold; await rounds(a, b); } assert.equal(all(a.core), all(b.core)); assert.ok(b.core.find('g59'));
});
test('a record that is made too large stops nobody: it goes into a snapshot in pieces, and what is made up to swell it has an end', { timeout: 60_000 }, async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('one', { text: 'hers' }); a.put('x', { text: 'x' }); a.forget('x'); await rounds(a, b); let k = 0;
  const noise = (n: number) => Buffer.from(randomBytes(n)).toString('base64'), made = () => Array.from({ length: 1000 }, () => stampOf(9_000_000_000_000 + ++k, tagOf(third.seat.dev))), send = async (...writes: unknown[]) => c.send(pack({ changes: [c.change([['one', writes]])] }));
  for (const f of ['aWords', 'bWords', 'cWords', 'note1', 'note2', 'note3']) await send([f, noise(500_000)]); for (let i = 0; i < 5; i++) await send({ f: 'text', v: noise(400_000), over: made() }); for (let i = 0; i < 20; i++) await send({ f: 'name', v: `n${i}`, over: made() }); for (let i = 0; i < 300; i++) await send({ f: 'smallWords', v: `${i}` });
  for (let j = 0; j < 3; j++) await c.send(pack({ changes: [c.change([], { forget: Array.from({ length: 50_000 }, () => noise(12)) })] })); await rounds(a, b); w.time += FOLD.mine + 1; await rounds(a, b); assert.deepEqual([a.sync.fault, a.sync.refused, b.sync.fault, !!w.space.live], [null, false, null, true]); assert.ok(w.space.live!.parts < 40);
  const n = w.fresh(); await rounds(n, a, b); for (const d of [b, n, n.reopened()]) assert.equal(all(d.core), all(a.core)); assert.ok(a.core.regs.get('one')!.name.dead!.length <= 1000 && a.core.versions('one', 'smallWords').length <= 200); b.put('two', { text: 'goes on' }); await rounds(b, a, n); assert.deepEqual(n.texts('two'), ['goes on']); assert.equal(w.differed, 0);
});
test('a change larger than any of ours, and one under the stamp of another device, are no changes', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('one', { text: 'hers' }); await rounds(a, b);
  for (const bad of [c.change([['one', [['text', 'x'.repeat(1_000_001)]]]]), json({ at: stampOf(w.time * 1000 + 9e9, tagOf(a.seat.dev)), by: 'me', ops: [['one', [['text', 'not hers']]]] })]) { await c.send(pack({ changes: [bad] })); await rounds(a, b); }
  a.put('one', { text: 'hers again' }); await rounds(a, b); for (const d of [a, b]) { assert.deepEqual(d.texts('one'), ['hers again']); assert.deepEqual([...d.sync.odd.keys()], [third.seat.dev]); }
});
test('words that are nothing are no words, whichever came first', () => {
  const first = { at: stampOf(1000, 'aaaa'), by: 'me', ops: [{ id: 'n', f: 'text', v: null }] } as Change, then = { at: stampOf(2000, 'bbbb'), by: 'me', ops: [{ id: 'n', f: 'text', v: 'x' }] } as Change, of = (...cs: Change[]) => { const s = new Core('cccc', () => 3); for (const c of cs) s.receive(c); return s; };
  assert.equal(all(of(first, then)), all(of(then, first))); assert.equal(mergeOf(of(first, then)).face(), mergeOf(of(then, first)).face()); const late = of(); mergeOf(late).join(mergeOf(of(then, first)).parts()[0]); assert.equal(all(late), all(of(first, then)));
});

test('a far time costs the one field that it stands on: whoever writes over it, or tries to, is heard by everybody afterwards', async () => {
  for (const t of [2 ** 52 - 1, 2 ** 52, 2 ** 52 + 2 ** 51 - 1, Number.MAX_SAFE_INTEGER]) {
    const w = new World(), [a, b, third] = w.devices, c = new Changed(third), its = (d: Device, id: string) => (d.core.recs.get(id) as { minutes?: number } | undefined)?.minutes; a.put('one', { minutes: 1 }); a.put('two', { minutes: 1 }); await rounds(a, b);
    await c.send(pack({ changes: [json({ at: stampOf(t, tagOf(third.seat.dev)), by: 'me', ops: [['one', [['minutes', 9]]]] })] })); await rounds(a, b); try { a.put('one', { minutes: 2 }); } catch { /* said, and nothing else is touched by it */ }
    a.put('two', { minutes: 2 }); a.put('new', { minutes: 2 }); await rounds(a, b); for (let i = 3; i < 9; i++) for (const id of ['two', 'new']) { (i % 2 ? b : a).put(id, { minutes: i }); await rounds(a, b); assert.deepEqual([its(a, id), its(b, id)], [i, i], `${t}`); }
    const n = w.fresh(); await rounds(n); n.put('two', { minutes: 20 }); await rounds(n, a, b); for (const d of [a, b, n, a.reopened()]) assert.equal(its(d, 'two'), 20); assert.equal(all(a.core), all(n.core));
  }
});
test('a device whose own clock was once two hundred years ahead never gives one time to two changes, also when it is opened again', async () => {
  const w = new World(), [a] = w.devices, was = w.time; w.time = Date.UTC(2200, 0, 1); a.put('one', { text: 'far' }); w.time = was; const again = a.reopened(); for (const id of ['two', 'three']) again.put(id, { text: id });
  const at = ['one', 'two', 'three'].map((id) => again.core.wrote(id, 'text')!); assert.deepEqual([...at].sort(), at); assert.equal(new Set(at).size, 3); assert.deepEqual(again.reopened().texts('three'), ['three']);
});
test('several times in one box, each a little further, lead nobody away: a new device can change what the others wrote afterwards', async () => {
  const TEN = 10 * 365.25 * 86_400e6; for (const ts of [[2 ** 52 - 1, Number.MAX_SAFE_INTEGER], [2 ** 52 - 1, 2 ** 52 + 2 ** 20 - 2, 2 ** 52 + 2 ** 21 - 4, 2 ** 52 + 3 * 2 ** 20 - 6, Number.MAX_SAFE_INTEGER], 'near'] as const) {
    const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('one', { minutes: 1 }); await rounds(a, b); const near = w.time * 1000 + TEN - 1000;
    await c.send(pack({ changes: (ts === 'near' ? [near, near + 999, Number.MAX_SAFE_INTEGER] : ts).map((t, i) => json({ at: stampOf(t, tagOf(third.seat.dev)), by: 'me', ops: [[`x${i}`, note]] })) })); await rounds(a, b);
    a.put('one', { minutes: 2 }); b.put('two', { minutes: 2 }); await rounds(a, b); a.forget('x0'); w.time += FOLD.mine + 1; await rounds(a, b); assert.ok(w.space.live, 'a new one reads only the snapshot');
    const n = w.fresh(); await rounds(n); n.put('one', { minutes: 5 }); n.put('two', { minutes: 5 }); await rounds(n, a, b); for (const d of [a, b, n]) assert.deepEqual(['one', 'two'].map((id) => (d.core.recs.get(id) as { minutes?: number }).minutes), [5, 5]); assert.equal(all(a.core), all(n.core));
  }
});
test('a field dated a little too far ahead can be written over when that is no longer so', async () => {
  const w = new World(), [a, b, third] = w.devices, c = new Changed(third); a.put('p', { minutes: 1 }); await rounds(a, b); await c.send(pack({ changes: [json({ at: stampOf((w.time + 3_600_000) * 1000 + 10 * 365.25 * 86_400e6, tagOf(third.seat.dev)), by: 'me', ops: [['p', [['minutes', 9]]]] })] })); await rounds(a, b);
  assert.throws(() => a.put('p', { minutes: 2 }), NotKept); w.time += 3_700_000; a.put('p', { minutes: 2 }); await rounds(a, b); b.put('p', { minutes: 3 }); await rounds(b, a); for (const d of [a, b]) assert.equal((d.core.recs.get('p') as { minutes?: number }).minutes, 3);
});
test('what is written after another was heard is later in the history, too, whatever it is written on and however wrong my clock is', () => {
  const mine = new Core('a'.repeat(24), () => Date.UTC(2026, 11, 20)), other = new Core('b'.repeat(24), () => Date.UTC(2027, 5, 1)), rec = { role: 'note' as const, name: 'x', by: 'me', via: 'said' as const }, theirs = other.commit('me', [{ ...rec, id: 'theirs' }]); mine.receive(theirs); assert.ok(mine.commit('me', [{ ...rec, id: 'mine' }]).at > theirs.at);
});
test('a device whose clock has stopped in 1970 can still change what the others wrote', () => {
  const mine = new Core('a'.repeat(24), () => 5000), other = new Core('b'.repeat(24), () => Date.UTC(2027, 5, 1)), rec = { id: 'p', role: 'note' as const, name: 'x', by: 'me', via: 'said' as const }; mine.receive(other.commit('me', [{ ...rec, minutes: 1 } as never])); mine.commit('me', [{ ...rec, minutes: 2 } as never]); assert.equal((mine.recs.get('p') as { minutes?: number }).minutes, 2);
});
/** One thing in it is changed, anywhere. */
const damage = (v: unknown, at: number, put: unknown): unknown => {
  let i = 0; const walk = (x: unknown): unknown => { if (i++ === at) return put; if (Array.isArray(x)) return x.map(walk); if (x && typeof x === 'object' && !(x instanceof Uint8Array)) return Object.fromEntries(Object.entries(x).map(([k, y]) => (i++ === at ? [typeof put === 'string' && put ? put : 'k', walk(y)] : [k, walk(y)]))); return x; }; return walk(v);
};
test('a thousand boxes with random damage: two devices take in the same, neither stops, and a third that comes later has it too', { timeout: 280_000 }, async () => {
  const odd = fc.oneof(fc.constantFrom<unknown>(null, 5, -1, 1.5, '', 'id', 'a,b', '__proto__', [], {}, [null], [[1]], true, 'gone', 'role', 'effects', 'zzzzzzzzzzzzzzz'), fc.jsonValue({ maxDepth: 3 }));
  await fc.assert(fc.asyncProperty(fc.constantFrom(0, 1), fc.array(fc.record({ way: fc.constantFrom('json', 'json', 'box', 'bytes', 'text'), at: fc.nat(60), put: odd, id: fc.constantFrom('p', 'q', 'r', 'r@2026-12-22') }), { minLength: 20, maxLength: 20 }), async (size, all20) => {
    const w = new World(size), [a, b, third] = w.devices, c = new Changed(third); a.put('p', { text: 'one' }); a.put('gone', { text: 'x' }); a.forget('gone'); await rounds(a, b);
    for (const [i, x] of all20.entries()) {
      const good = { at: c.at(), by: 'me', from: 's', ops: [[x.id, [['role', 'task'], ['name', 'n'], ['by', 'me'], ['via', 'said'], ['minutes', 5], { f: 'text', v: 'words', over: [], src: '0' }, ['from', [{ id: 's', as: 'said' }]]]], [`h${x.id}`, [['act', 'do'], ['when', { day: '2026-12-22' }], ['effects', [{ thing: x.id, kind: 'reads', n: 1, unit: 'min' }]], ['reply', { of: ['p'], line: 'x' }]]]] };
      const change = json(x.way === 'json' ? damage(good, x.at, x.put) : good), box: Record<string, unknown> = { changes: [change], wants: [[a.seat.dev, 1]], has: [[a.seat.dev, 1]], fold: { upto: 1, face: 'f', lost: [], pool: [1] } };
      if (x.way === 'text') change[x.at * 7 % change.length] ^= 1 << (i % 8); let plain: Uint8Array; try { plain = pack(x.way === 'box' ? damage(box, x.at % 20, x.put) : { changes: [change] }); } catch { continue; } if (x.way === 'bytes') plain[1 + x.at % (plain.length - 1)] ^= 1 << (i % 8);
      await c.send(plain); w.time += 1000; // A bit of the time may have fallen, too. Then the field is dated where nobody can write over it, and that is said: only then.
      if (i % 5 === 0) { try { a.put('q', { minutes: i }); } catch (e) { if (!(e instanceof NotKept) || Object.values(a.core.regs.get('q') ?? {}).every((r) => timeOf(r.at) < (w.time + 9 * 365 * 86_400_000) * 1000)) throw e; } b.put('p', { text: `b${i}` }); await a.sync.round(); }
    }
    await rounds(a, b); assert.deepEqual([a.sync.fault, b.sync.fault], [null, null]); assert.equal(all(a.core), all(b.core)); w.time += FOLD.mine + 1; a.put('z', { text: 'z' }); a.forget('z'); await rounds(a, b); w.time += FOLD.mine + 1; await rounds(a, b); const n = w.fresh(); await rounds(n, a, b);
    for (const d of [b, n, a.reopened(), n.reopened()]) assert.equal(all(d.core), all(a.core)); for (const d of [a, n]) { d.core.things(); [...d.core.haps()]; d.core.between('2026-12-20', '2026-12-24'); d.core.aside(); }
  }), { numRuns: Math.ceil(RUNS * (1000 / 20) / 60) });
});
