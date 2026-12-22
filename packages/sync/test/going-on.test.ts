// A box that does not open. The copying stops and the person hears of it, she may say to go on without that box, nothing on this device is lost by
// it, and what was in the box comes back from any device that has it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { Store as Core, mergeOf } from '@vidura/core';
import { rand, TooNew } from '@vidura/crypto';
import { FOLD, Fault } from '../src/sync.ts';
import { LIMITS } from '../src/protocol.ts';
import { type Device, World, all } from './world.ts';

const broken = (e: unknown) => e instanceof Fault && e.what === 'broken', RUNS = Number(process.env.RUNS ?? 60);
/** Someone with access to the disk of the server, or a mistake of ours, changed the box in this place. */
const spoil = (w: World, i: number) => { const row = w.space.log.at(i)!; row.box = row.box.slice(); row.box[40] ^= 1; return row; };
const rounds = async (...ds: Device[]) => { for (let i = 0; i < 2; i++) for (const d of ds) await d.sync.round(); };
/** Rounds as the app has them, with a person who says yes each time she is asked. */
const willing = async (...ds: Device[]) => { for (let i = 0; i < 3; i++) for (const d of ds) for (;;) { try { await d.sync.round(); break; } catch (e) { if (!broken(e) || !d.sync.goOn()) throw e; } } };

test('one box that does not open stops only the device that needs it, takes in what came before it, and nothing goes on by itself', async () => {
  const w = new World(), [a, b] = w.devices; for (const x of ['one', 'two', 'three']) { a.put(x, { text: x }); await a.sync.round(); } const row = spoil(w, 1);
  b.put('mine', { text: 'mine' }); await assert.rejects(b.sync.round(), (e) => broken(e) && (e as Fault).at !== null && 'seq' in (e as Fault).at! && (e as { at: { seq: number } }).at.seq === row.seq);
  assert.deepEqual(b.texts('one'), ['one'], 'what came before it is here'); assert.equal(b.sync.fault, 'broken'); await assert.rejects(b.sync.round(), broken); b.put('more', { text: 'more' }); assert.equal(b.sync.waiting, 2);
  assert.equal(a.sync.fault, null, 'whoever has read it already goes on');
});
test('she says go on: the rest comes and goes, and a device that has everything brings the lost box back', async () => {
  const w = new World(), [a, b, c] = w.devices; for (const x of ['one', 'two', 'three']) { a.put(x, { text: x }); await a.sync.round(); } spoil(w, 1); b.put('mine', { text: 'mine' }); await assert.rejects(b.sync.round(), broken);
  assert.equal(b.sync.goOn(), true); assert.equal(b.sync.goOn(), false, 'once is enough'); await rounds(b, a); assert.deepEqual([b.sync.fault, b.sync.lacks, b.sync.waiting, b.sync.differs], [null, true, 0, false]); assert.deepEqual([b.texts('three'), b.texts('two'), a.texts('mine')], [['three'], [], ['mine']]);
  assert.equal(await b.sync.fold(), false, 'its records are never the only ones while another may have more'); w.time += FOLD.mine + 1; await rounds(a, b); assert.equal(b.sync.lacks, false); assert.deepEqual(b.texts('two'), ['two']); assert.equal(all(b.core), all(a.core)); assert.equal(b.sync.differs, false);
  await rounds(c); assert.equal(all(c.core), all(a.core), 'who comes later reads the snapshot and is never asked'); const n = w.fresh(); await n.sync.round(); assert.equal(all(n.core), all(a.core));
});
test('she closes the app before she answers, or after: it looks once more by itself, and her yes is not forgotten', async () => {
  const w = new World(), [a, b] = w.devices; for (const x of ['one', 'two', 'three']) { a.put(x, { text: x }); await a.sync.round(); } const good = w.space.log[1].box, row = spoil(w, 1); await assert.rejects(b.sync.round(), broken);
  const again = b.reopened(); await assert.rejects(again.sync.round(), broken); again.sync.goOn(); const third = again.reopened(); await third.sync.round(); assert.deepEqual([third.sync.lacks, third.texts('three')], [true, ['three']]);
  row.box = good; const c = w.devices[2]; spoil(w, 1); await assert.rejects(c.sync.round(), broken); row.box = good; const d = c.reopened(); await d.sync.round(); assert.deepEqual([d.sync.fault, d.sync.lacks, d.texts('two')], [null, false, ['two']]);
});
test('my own box went bad on the server: I do not stop, and I write it down afresh for the others', async () => {
  const w = new World(), [a, b] = w.devices; a.put('one', { text: 'one' }); await a.sync.push(); spoil(w, 0); await a.sync.round(); assert.equal(a.sync.fault, null); await willing(b); assert.equal(b.sync.lacks, true); w.time += FOLD.mine + 1; await rounds(a, b);
  assert.deepEqual([b.texts('one'), b.sync.lacks], [['one'], false]); assert.equal(all(a.core), all(b.core));
});
test('nobody can open the box: once every device has met it and its person said go on, the log is folded without it, and no new device stops there', async () => {
  const w = new World(), [a, b, c] = w.devices; c.put('gone', { text: 'gone' }); await c.sync.push(); spoil(w, 0); a.put('one', { text: 'one' }); await willing(a); w.time += 3 * FOLD.others; await rounds(a); assert.equal(await a.sync.fold(), false); assert.equal(w.space.live, undefined, 'the other two have not said anything');
  await willing(b, a); w.time += 3 * FOLD.others; await rounds(a, b); assert.equal(w.space.live, undefined, 'the one who has everything may only be asleep');
  w.inside.delete(2); await rounds(a, b); assert.ok(w.space.live, 'she took that one out: it was lost'); const n = w.fresh(); await n.sync.round(); assert.deepEqual([n.sync.fault, n.texts('one'), n.texts('gone')], [null, ['one'], []]); assert.deepEqual([a, b, n].map((d) => d.sync.differs), [false, false, false]); assert.equal(all(n.core), all(a.core));
});
test('good words are never lost by going on: a box that another device can still open stays on the server until that one has read it', async () => {
  // The writer is gone, one device was handed a spoiled copy, and the third has not been here for a month. The box itself is good.
  const w = new World(), [a, b, c] = w.devices; c.put('good', { text: 'good' }); await c.sync.push(); w.inside.delete(2); const row = w.space.log[0], good = row.box; spoil(w, 0); a.put('one', { text: 'one' }); a.forget('one'); await willing(a); row.box = good;
  for (let i = 0; i < 3; i++) { w.time += 10 * FOLD.others; await willing(a); } assert.equal(await a.sync.fold(), false); assert.ok(w.space.log.some((r) => r.box === good), 'it is still there');
  await rounds(b); assert.deepEqual(b.texts('good'), ['good']); w.time += FOLD.mine + 1; await rounds(b, a); assert.deepEqual([a.texts('good'), a.sync.lacks, a.sync.differs], [['good'], false, false]); assert.equal(all(a.core), all(b.core));
});
test('each of two devices has what the other lacks: both have everything in the end', async () => {
  const w = new World(), [a, b, c] = w.devices; w.inside.delete(2); for (const x of ['p', 'q']) { c.put(x, { text: x }); await c.sync.push(); } const [p, q] = w.space.log, [gp, gq] = [p.box, q.box];
  spoil(w, 0); await willing(a); p.box = gp; spoil(w, 1); await willing(b); q.box = gq; assert.deepEqual([a.texts('p'), a.texts('q'), b.texts('p'), b.texts('q')], [[], ['q'], ['p'], []]);
  for (let i = 0; i < 4; i++) { w.time += FOLD.mine + 1; await rounds(a, b); } for (const d of [a, b]) assert.deepEqual([d.texts('p'), d.texts('q'), d.sync.lacks, d.sync.differs], [['p'], ['q'], false, false]);
});
test('words that were replaced do not come back, though the one who folds never had them, nor anything else of their writer', async () => {
  // Found by the random test below, seed 926820538. Only a later change told b that c's first words were gone.
  const w = new World(), [a, b, c] = w.devices; c.put('p', { text: 'first' }); await rounds(c); await rounds(a); spoil(w, 0); w.time += 1000; a.put('p', { text: 'second' }); await rounds(a); w.time += 1000; b.put('p', { text: 'third' }); await willing(b); assert.equal(b.sync.lacks, true);
  for (let i = 0; i < 4; i++) { w.time += FOLD.others + FOLD.mine; await willing(a, b, c); } for (const d of [a, b, c]) assert.deepEqual([d.texts('p'), d.sync.differs, d.sync.lacks], [['third', 'second'], false, false]); assert.equal(all(a.core), all(c.core)); assert.equal(all(b.core), all(c.core));
});
test('what a newer Vidura wrote is never offered to be left out', async () => {
  const w = new World(), [a, b] = w.devices; a.put('one', { text: 'one' }); await a.sync.push(); const row = w.space.log[0]; row.box = b.seat.lock.seal({ at: 'box', dev: a.seat.dev, n: 1 }, new Uint8Array([2, 0]));
  await assert.rejects(b.sync.round(), TooNew); assert.deepEqual([b.sync.fault, b.sync.goOn(), b.sync.lacks], [null, false, false]);
});
test('a key that this device has not fetched yet is fetched, and nobody is asked', async () => {
  const w = new World(), [a, b] = w.devices; await rounds(a, b); w.rekey(); await a.seat.refresh(); a.put('one', { text: 'one' }); await a.sync.push(); await b.sync.round(); assert.deepEqual([b.sync.fault, b.texts('one')], [null, ['one']]);
});
test('a part of a snapshot that does not open: a new device goes on without it, never folds, and gets it from the next one', async () => {
  for (const part of [0, 2]) {
    const w = new World(), [a, b] = w.devices; for (const x of 'abcdef') a.put(x, { text: x }); await a.sync.round(); await b.sync.round(); assert.ok(await a.sync.fold()); const boxes = w.space.live!.boxes; boxes.set(part, boxes.get(part)!.map((x, i) => (i === 40 ? x ^ 1 : x)) as never);
    const n = w.fresh(); await assert.rejects(n.sync.round(), broken); n.put('new', { text: 'new' }); await willing(n); assert.equal(n.sync.lacks, true); assert.equal(n.core.recs.size, 6, 'five of six, and its own'); n.put('later', { text: 'later' }); await rounds(n); w.time += 30 * FOLD.others; assert.equal(await n.sync.fold(), false);
    await rounds(a); w.time += FOLD.mine + 1; await rounds(a, n, b); assert.deepEqual([n.sync.lacks, n.sync.differs, n.sync.fault], [false, false, null], `part ${part}`); assert.equal(all(n.core), all(a.core)); assert.deepEqual(a.texts('later'), ['later']);
  }
});
test('whatever box is spoiled, and whoever reads it: as long as one device has it, all hold the same in the end', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.record({ who: fc.nat(2), what: fc.constantFrom('write', 'write', 'round', 'spoil', 'forget', 'fold', 'reopen'), id: fc.constantFrom('p', 'q', 'r', 's'), at: fc.nat(6) }), { minLength: 5, maxLength: 40 }), async (steps) => {
    const w = new World(); let n = 0;
    for (const s of steps) {
      const d = w.devices[s.who]; w.time += 1000;
      if (s.what === 'write') { d.put(s.id, { text: `${s.id}${n++}` }); await d.sync.push(); await willing(d); } else if (s.what === 'round') await willing(d); else if (s.what === 'reopen') w.devices[s.who] = d.reopened();
      else if (s.what === 'forget') { if (d.core.find(s.id)) { d.forget(s.id); await willing(d); } } else if (s.what === 'fold') { await willing(d); if (await d.sync.fold()) await willing(d); }
      // Only one that its writer still has, and that is every one of them here: nobody loses a phone in this story.
      else if (w.space.log.length) spoil(w, s.at % w.space.log.length);
    }
    for (let i = 0; i < 6; i++) { w.time += FOLD.others + FOLD.mine; await willing(...w.devices); }
    const [a, b, c] = w.devices; for (const d of [a, b, c]) assert.deepEqual([d.sync.fault, d.sync.lacks, d.sync.differs, d.sync.waiting], [null, false, false, 0]); assert.equal(all(a.core), all(b.core)); assert.equal(all(c.core), all(b.core));
  }), { numRuns: RUNS });
});

// ---- what else stopped sync for good, or said nothing ----

test('a long life still folds: the parts grow, and there are never more than the server takes', () => {
  const s = new Core('t', () => 1); for (let i = 0; i < 230; i++) s.commit('me', [{ id: `n${i}`, role: 'note', name: '', by: 'me', via: 'said', text: 'x'.repeat(390_000) } as never]);
  const parts = mergeOf(s).parts(); assert.ok(parts.length <= LIMITS.parts, String(parts.length)); assert.ok(parts.every((p) => p.length < LIMITS.box)); const small = new Core('t', () => 1); small.commit('me', [{ id: 'n', role: 'note', name: '', by: 'me', via: 'said' } as never]); assert.equal(mergeOf(small).parts().length, 1);
});
test('a snapshot that breaks a rule is said, and not tried again in silence for ever', async () => {
  const w = new World(), a = w.devices[0]; a.put('r', { text: 'x' }); await a.sync.round(); a.merge.parts = () => Array.from({ length: LIMITS.parts + 1 }, () => new Uint8Array(1)); a.forget('r'); w.time += FOLD.mine + 1; await assert.rejects(a.sync.round(), (e) => e instanceof Fault && e.what === 'refused'); assert.equal(a.sync.fault, 'refused');
});
test('no room beside the old snapshot today: tried again later, and nothing stops', async () => {
  const w = new World(), a = w.devices[0]; a.put('r', { text: 'x' }); await a.sync.round(); a.forget('r'); w.time += FOLD.mine + 1; w.space.allow = { day: Math.floor(w.time / 86_400_000), read: 0, words: 0, paper: 0, holders: 0, links: 0, writes: LIMITS.writesADay }; await rounds(a); assert.deepEqual([a.sync.fault, w.space.live], [null, undefined]);
  w.sent = []; await rounds(a); assert.equal(w.sent.filter((x) => x.call === 'foldStart').length, 0, 'not at every round'); w.time += FOLD.others; await rounds(a); assert.ok(w.space.live);
});
test('a file, after someone was shut out: under the new key, without a word', async () => {
  const w = new World(), [a, b] = w.devices, file = rand(16), body = new Uint8Array(1_500_000).fill(3); await rounds(a, b); w.rekey(); await a.sync.sendFile(file, body); assert.deepEqual(await b.sync.getFile(file), body);
});
test('two large changes do not end up in one box that is too large to send', async () => {
  const w = new World(), [a, b] = w.devices; a.put('small', { text: 's' }); for (const x of ['p', 'q']) a.put(x, { text: Array.from({ length: 330_000 }, () => Math.random().toString(36)[2]).join('') }); await rounds(a, b); assert.equal(all(a.core), all(b.core)); assert.ok(w.space.log.every((r) => r.box.length <= LIMITS.box));
});
