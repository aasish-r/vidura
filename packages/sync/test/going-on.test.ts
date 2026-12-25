// A box that does not open. The copying stops and the person hears of it, she may say to go on without that box, nothing on this device is lost by
// it, and what was in the box comes back from any device that has it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { bothLack, Store as Core, mergeOf } from '@vidura/core';
import { rand, TooNew } from '@vidura/crypto';
import { Refused } from '../src/account.ts';
import { boxIn, boxOut } from '../src/format.ts';
import { FOLD, Fault, HELP } from '../src/sync.ts';
import { decode, encode } from '../src/cbor.ts';
import { LIMITS } from '../src/protocol.ts';
import { type Device, World, all } from './world.ts';

const broken = (e: unknown) => e instanceof Fault && e.what === 'broken', RUNS = Number(process.env.RUNS ?? 60);
/** Someone with access to the disk of the server, or a mistake of ours, changed the box in this place. */
const spoil = (w: World, i: number) => { const row = w.space.log.at(i)!; row.box = row.box.slice(); row.box[40] ^= 1; return row; };
const rounds = async (...ds: Device[]) => { for (let i = 0; i < 2; i++) for (const d of ds) await d.sync.round(); };
/** Rounds as the app has them, with a person who says yes each time she is asked. */
const willing = async (...ds: Device[]) => { for (let i = 0; i < 3; i++) for (const d of ds) for (let asked = 0; ;) { try { await d.sync.round(); break; } catch (e) { if (!broken(e) || !d.sync.goOn()) throw e; if (++asked > 40) throw new Error('she is asked again and again'); } } };

test('one box that does not open stops only the device that needs it, takes in what came before it, and nothing goes on by itself', async () => {
  const w = new World(), [a, b] = w.devices; for (const x of ['one', 'two', 'three']) { a.put(x, { text: x }); await a.sync.round(); } const row = spoil(w, 1);
  b.put('mine', { text: 'mine' }); await assert.rejects(b.sync.round(), (e) => broken(e) && (e as Fault).at !== null && 'seq' in (e as Fault).at! && (e as { at: { seq: number } }).at.seq === row.seq);
  assert.deepEqual(b.texts('one'), ['one'], 'what came before it is here'); assert.equal(b.sync.fault, 'broken'); await assert.rejects(b.sync.round(), broken); b.put('more', { text: 'more' }); assert.equal(b.sync.waiting, 2);
  assert.equal(a.sync.fault, null, 'whoever has read it already goes on');
});
test('she says go on: the rest comes and goes, and a device that has everything brings the lost box back', async () => {
  const w = new World(), [a, b, c] = w.devices; for (const x of ['one', 'two', 'three']) { a.put(x, { text: x }); await a.sync.round(); } spoil(w, 1); b.put('mine', { text: 'mine' }); await assert.rejects(b.sync.round(), broken);
  assert.equal(b.sync.goOn(), true); assert.equal(b.sync.goOn(), false, 'once is enough'); await rounds(b, a); assert.deepEqual([b.sync.fault, b.sync.lacks, b.sync.waiting, b.sync.differs], [null, true, 0, false]); assert.deepEqual([b.texts('three'), b.texts('two'), a.texts('mine')], [['three'], [], ['mine']]);
  assert.equal(await b.sync.fold(), false, 'its records are never the only ones while another may have more'); await rounds(b); b.forget('mine'); w.time += FOLD.mine + 1; assert.equal(b.sync.foldDue(), false, 'those who have it go first'); await rounds(a, b); assert.equal(b.sync.lacks, false); assert.deepEqual(b.texts('two'), ['two']); assert.equal(all(b.core), all(a.core)); assert.equal(w.differed, 0);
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
test('what a newer Vidura wrote is no fault, and the person may go on without it', async () => {
  const w = new World(), [a, b] = w.devices; a.put('one', { text: 'one' }); await a.sync.push(); const row = w.space.log[0]; row.box = b.seat.lock.seal({ at: 'box', dev: a.seat.dev, n: 1 }, new Uint8Array([2, 0]));
  await assert.rejects(b.sync.round(), TooNew); assert.deepEqual([b.sync.fault, b.sync.lacks, b.sync.goOn()], [null, false, true]); await b.sync.round(); assert.equal(b.sync.lacks, true);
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
test('she is asked once about a snapshot with a hole, also when the note that it was made comes after it', async () => {
  const w = new World(), [a] = w.devices; for (const x of 'abcdef') a.put(x, { text: x }); await a.sync.round(); assert.ok(await a.sync.fold()); await a.sync.push(); const { boxes } = w.space.live!; boxes.set(2, boxes.get(2)!.map((x, i) => (i === 40 ? x ^ 1 : x)) as never);
  const n = w.fresh(); await assert.rejects(n.sync.round(), broken); assert.equal(n.sync.goOn(), true); for (let i = 0; i < 3; i++) await n.sync.round(); assert.deepEqual([n.sync.fault, n.sync.lacks, n.core.recs.size], [null, true, 5]);
});
test('a box did not open, and then the part of a snapshot that held its words did not open either: they are still missing, and still come back', async () => {
  // Found by the random test below: the snapshot said that it held that box, so the box was crossed off, and when the words came they were taken for words that had been read and replaced.
  const w = new World(), [a, b] = w.devices; w.inside.delete(2); a.put('s', { text: 'lost once' }); await a.sync.round(); spoil(w, 0); a.put('p', { text: 'p' }); await a.sync.round(); await willing(b); assert.equal(b.sync.lacks, true); await rounds(a);
  assert.ok(await a.sync.fold()); const { boxes } = w.space.live!; for (const [i, x] of boxes) if (i) boxes.set(i, x.map((y, k) => (k === 40 ? y ^ 1 : y)) as never); a.put('p', { text: 'q' }); await a.sync.round(); await willing(b); assert.deepEqual(b.texts('s'), []);
  for (let i = 0; i < 4; i++) { w.time += FOLD.others + FOLD.mine; await willing(a, b); } assert.deepEqual(b.texts('s'), ['lost once']); assert.equal(all(a.core), all(b.core)); assert.deepEqual([b.sync.lacks, w.differed], [false, 0]);
});
test('while one reads again, what came after the snapshot is here already, and is not taken for a difference', async () => {
  const w = new World(), [a, b, c] = w.devices; for (const x of ['one', 'two', 'three']) { a.put(x, { text: x }); await a.sync.round(); } await c.sync.round(); spoil(w, 1); await willing(b); await rounds(a, c, b); await rounds(a, b); assert.equal(b.sync.lacks, true); assert.ok(await a.sync.fold());
  c.put('between', { text: 'between' }); await c.sync.push(); await a.sync.push(); await willing(b); assert.deepEqual([b.texts('two'), b.texts('between'), b.sync.lacks, w.differed], [['two'], ['between'], false, 0]);
});
test('every part of a snapshot is bad, and the new device has written something already: it goes on all the same', async () => {
  const w = new World(), [a] = w.devices; for (const x of 'abc') a.put(x, { text: x }); await a.sync.round(); assert.ok(await a.sync.fold()); const { boxes } = w.space.live!; for (const [i, x] of boxes) boxes.set(i, x.map((y, k) => (k === 40 ? y ^ 1 : y)) as never); a.put('later', { text: 'later' }); await a.sync.round();
  const n = w.fresh(); n.put('mine', { text: 'mine' }); await n.sync.push(); await willing(n); assert.deepEqual([n.sync.fault, n.sync.lacks, [...n.core.recs.keys()].sort()], [null, true, ['later', 'mine']]); for (let i = 0; i < 4; i++) { w.time += FOLD.others + FOLD.mine; await willing(a, n); } assert.equal(all(a.core), all(n.core)); assert.equal(n.sync.lacks, false);
});
test('a device that lacks part of a snapshot, and whose own box goes bad: it may not write everything down, and in the end both have all of it', async () => {
  const w = new World(), [a] = w.devices; w.inside.delete(1); w.inside.delete(2); for (const x of 'abcdef') a.put(x, { text: x }); await a.sync.round(); assert.ok(await a.sync.fold()); const { boxes } = w.space.live!; boxes.set(2, boxes.get(2)!.map((x, i) => (i === 40 ? x ^ 1 : x)) as never);
  const n = w.fresh(); await willing(n); n.put('own', { text: 'own' }); await n.sync.push(); spoil(w, -1); await willing(n); w.time += FOLD.mine + 1; assert.equal(n.sync.foldDue(), true, 'its own box went bad, and the others need it'); assert.equal(await n.sync.fold(), false, 'but it has not got everything itself');
  for (let i = 0; i < 6; i++) { w.time += FOLD.others + FOLD.mine; await willing(a, n); } assert.deepEqual([a.texts('own'), n.core.recs.size, a.sync.lacks, n.sync.lacks, w.differed], [['own'], 7, false, false, 0]); assert.equal(all(a.core), all(n.core));
});
/** A story told in steps, each `who what id at`: a, b and c write, read, fold and forget, and in between a box or a part of the snapshot goes bad. `late`: one of the newest boxes, where
 *  the devices tell each other what they lack. `leave`, `join`: somebody is taken out, or a new device comes in. */
interface Step { who: number; what: string; id: string; at: number }
const story = (s: string): Step[] => s.split(',').map((x) => { const [who, what, id = 'p', at = '0'] = x.trim().split(' '); return { who: 'abc'.indexOf(who), what, id, at: Number(at) }; });
async function lived(steps: Step[]): Promise<World> {
  const w = new World(), replaced = new Set<string>(), wait = async () => { for (let i = 0; i < 6; i++) { w.time += FOLD.others + FOLD.mine; await willing(...w.devices); } }; let n = 0;
  for (const s of steps) {
    const d = w.devices[s.who % w.devices.length], { log } = w.space; w.time += 1000;
    if (s.what === 'write') { for (const o of d.put(s.id, { text: `${s.id}${n++}` }).ops) for (const x of o.over ?? []) replaced.add(`${o.id} ${x}`); await d.sync.push(); await willing(d); } else if (s.what === 'round') await willing(d); else if (s.what === 'reopen') w.devices[w.devices.indexOf(d)] = d.reopened();
    else if (s.what === 'forget') { if (d.core.find(s.id)) { d.forget(s.id); await willing(d); } } else if (s.what === 'fold') { await willing(d); if (await d.sync.fold()) await willing(d); }
    else if (s.what === 'hole') hole(w, s.at); else if (s.what === 'wait') { w.time += 30 * FOLD.mine; await willing(d); }
    else if (s.what === 'leave') { if (w.devices.length > 2) { w.inside.delete(d.seat.me); w.devices.splice(w.devices.indexOf(d), 1); } } else if (s.what === 'join') { if (w.nextSpare < 9) { const x = w.fresh(); w.devices.push(x); await willing(x); } }
    // Only one that its writer still has, unless that one leaves.
    else if (log.length) spoil(w, s.what === 'late' ? -1 - s.at % log.length : s.at % log.length);
  }
  const words = (d: Device) => ['p', 'q', 'r', 's'].flatMap((x) => [x, `${x}~2`]).flatMap((id) => Object.keys(d.words(id)).map((at) => ({ id, at }))), stood = w.devices.flatMap(words); await wait();
  // What somebody here had is with everybody now, unless it was replaced or forgotten. And what was replaced stands beside its successor nowhere.
  for (const { id, at } of stood) if (!replaced.has(`${id} ${at}`)) for (const d of w.devices) assert.ok(at in d.words(id) || d.core.forgotten.has(id), `${id} ${at} was lost`);
  for (const d of w.devices) { assert.deepEqual([d.sync.fault, d.sync.differs, d.sync.waiting], [null, false, 0]); assert.equal(all(d.core), all(w.devices[0].core)); for (const { id, at } of words(d)) for (const x of d.core.log.get(at)?.ops ?? []) if (x.id === id && x.f === 'text') for (const y of x.over ?? []) assert.ok(!(y in d.words(id)), 'a replaced word is back'); }
  assert.equal(w.differed, 0, 'not even for a moment'); return w;
}
/** What is forgotten after all this still leaves the server: somebody may fold. */
const folds = async (w: World) => { const [d] = w.devices; d.put('last', { text: 'last' }); d.forget('last'); const at = w.space.head; for (let i = 0; i < 6; i++) { w.time += FOLD.others + FOLD.mine; await willing(...w.devices); } assert.ok((w.space.live?.upto ?? 0) > at, 'nobody folds any more'); };
const hole = (w: World, at: number) => { const { boxes } = w.space.live ?? {}, i = at % (boxes?.size || 1), box = boxes?.get(i); if (boxes && box) boxes.set(i, box.map((x, k) => (k === 40 ? x ^ 1 : x)) as never); };
// Both found by the random test below. The box in which a device said what it lacks went bad as well, so nobody heard it, and each waited for the others.
const UNHEARD = ['c write s,a write p,a fold,a hole,a write p,c forget s,b round,a spoil p 6,a forget p,a write p,a write p,a spoil p 4,a write p', 'c write p,c fold,a hole,a write p,b write p,a spoil p 1,c fold,a spoil p 5,a write p,a write p,a write p,a write p'];
for (const [i, s] of UNHEARD.entries()) test(`what a device said in a box that went bad is said again, and all hold the same in the end (${['a forget was in one of them', 'words were in all of them'][i]})`, async () => { const w = await lived(story(s)); assert.deepEqual(w.devices.map((d) => d.sync.lacks), [false, false, false]); await folds(w); });
test('one that lacks part of a snapshot says that it has a box it read after that: the other one waits for this word, and in the end both hold all of it (#101)', async () => {
  // Without it nobody folded, and words that only the later device had were on one of the two for good.
  const w = await lived(story('a write p,a fold,a hole,b write p,a fold,a hole,b write p,a write p,a hole,b write p,a late p 1,a write p,a leave,a write p,a write p')); assert.deepEqual(w.devices.map((d) => d.sync.lacks), [false, false]); assert.equal(Object.values(w.devices[0].words('p')).includes('p0'), true, 'the first words were never replaced: nobody loses them'); await folds(w);
});
test('words that were replaced stay replaced for both, also when the hole they were replaced in has closed and a later one still covers them (#102)', async () => {
  // One replaced p0 while part of a snapshot was missing. It met a second hole and a lost box, the first hole closed, and with it went what it knew: the other device kept p0 beside the new words for good.
  const w = await lived(story('a write p 0,a write q 0,a fold p 0,a hole p 1,b round p 0,c write p 0,a fold p 0,c spoil q 2,a leave p 0,a hole p 3,c write p 3,c spoil p 1,b round p 0')); for (const d of w.devices) assert.deepEqual(d.texts('p'), ['p3', 'p2']); await folds(w);
});
/** One core under this tag, and what it holds as the text of p. */
const coreOf = (tag: string) => { let t = 1_797_000_000_000 + parseInt(tag, 36) * 1000; const core = new Core(tag, () => (t += 1000)), merge = mergeOf(core, { size: 1 }); return { core, merge, put: (id: string, text: string) => core.commit('me', [{ ...(core.find(id) ?? { id, role: 'note', name: id, by: 'me', via: 'said' }), text } as never]), texts: () => { const now = (core.recs.get('p') as { text?: string } | undefined)?.text; return now === undefined ? [] : [now, ...core.versions('p', 'text').map((x) => x.v)]; } }; };
test('words replaced while a snapshot was half read stay replaced, also when the one who wrote it down lacks a part that covers them (#102)', () => {
  const a = coreOf('0000'), b = coreOf('0001'), c = coreOf('0002'); a.put('p', 'first'); a.put('r', 'r'); c.merge.join(a.merge.parts()[0]); c.merge.lack('part:2', ['0000']); c.put('q', 'q');
  const [one, two] = c.merge.parts(); b.merge.join(one); b.put('p', 'second'); b.merge.join(two); assert.deepEqual([b.texts(), b.core.gaps.length], [['second'], 1]);
  for (const x of c.merge.parts()) b.merge.join(x); assert.deepEqual(b.texts(), ['second'], 'they do not come back here'); for (const x of b.merge.parts()) c.merge.join(x); assert.deepEqual(c.texts(), ['second'], 'and they go there');
});
test('a hole that comes with the end of a snapshot knows what was replaced while it was half read (#102)', () => {
  const a = coreOf('0000'), b = coreOf('0001'), first = a.put('p', 'first').at, word = `${first} p text`; b.core.halfway = new Set([word]); b.core.saw([], [{ id: '0:1', d: '0000', from: '' }]); assert.deepEqual(b.core.gaps.map((g) => g.over), [[word]]);
});
test('words replaced while a snapshot was half read, whose next part then does not open, stay replaced on both (#102)', () => {
  const a = coreOf('0000'), b = coreOf('0001'), d = coreOf('0003'); a.put('p', 'first'); a.put('q', 'q'); const [one] = a.merge.parts(); for (const x of a.merge.parts()) d.merge.join(x);
  b.merge.join(one); b.put('p', 'second'); b.merge.lack('part:2', ['0000']);
  for (const x of b.merge.parts()) d.merge.join(x); assert.deepEqual(d.texts(), ['second']); for (const x of d.merge.parts()) b.merge.join(x); assert.deepEqual(b.texts(), ['second']);
});
test('words of a lost box that a later change replaced stay replaced when that box is made good and another one still covers them (#102)', () => {
  const a = coreOf('0000'), b = coreOf('0001'), c = coreOf('0002'), d = coreOf('0003');
  a.put('p', 'first'); for (const x of [c, d]) { x.merge.lack('0:2', ['0000']); for (const y of a.merge.parts()) x.merge.join(y); } const second = c.put('p', 'second');
  b.merge.lack('0:1', ['0000']); b.core.receive(second); b.merge.lack('0:2', ['0000']); b.merge.lacking(['0:2']); assert.deepEqual(b.texts(), ['second']);
  for (const x of d.merge.parts()) b.merge.join(x); assert.deepEqual(b.texts(), ['second'], 'they do not come back here'); for (const x of b.merge.parts()) d.merge.join(x); assert.deepEqual(d.texts(), ['second'], 'and they go there');
});
// Found by the dice of the long run. b had never seen the word, c had read it and replaced it, and c took over from b's snapshot that it lies in a hole. So it came back from the third.
test('what one device never got is not unknown to another that had read it: a word that was replaced stays so, also when somebody has left', async () => {
  const w = await lived(story('a write p,a fold,a hole,a join,a leave,a write q,c fold,a write p,c write q,a late p 0,a late p 3,b round,c fold')); assert.deepEqual(w.devices.map((d) => d.texts('q')), [['q3'], ['q3'], ['q3']]); await folds(w);
});
// Found by the same dice. b had read exactly as far as the snapshot goes, the word that it was made went bad, and whoever made it left. b never heard of it, and each waited for the other.
test('a snapshot that nobody told of is heard of from the one that could not read it, and then somebody writes everything down', async () => {
  const w = await lived(story('a write p,a fold,a hole,a spoil p,b write p,a write p,a late p,b write p,a fold,a leave,a hole,a late p,a write p,a write p,a write p,a write p')); assert.deepEqual(w.devices.map((d) => d.texts('p')), [['p7', 'p2'], ['p7', 'p2']]); await folds(w);
});
// The third that they found. b had a hole, began to read again, and got what c could not open. It has to say so, or c waits for somebody who has it, and b for somebody with everything.
test('what came in after it began to read again is known to be here, and said to the one that lacks it', async () => {
  const w = await lived(story('a write p,a fold,a hole,b write p,a fold,a hole,a write p,a write p,a spoil p 1,b write p,a late p 2,a leave,a write p,a hole,a write p,a write p')); assert.equal(w.devices[0].texts('p').length, 3); await folds(w);
});
// Two snapshots with holes, and boxes between them that b never read. It says that it has none of them.
test('a box that lay between two snapshots with holes is not said to be here', async () => {
  const w = new World(), [a, b, c] = w.devices; a.put('p', { text: 'p' }); await a.sync.round(); await a.sync.fold(); hole(w, 0); await a.sync.push(); await willing(b);
  a.put('q', { text: 'q' }); await a.sync.push(); const { n } = w.space.log.at(-1)!; a.put('r', { text: 'r' }); await a.sync.round(); await a.sync.fold(); for (let i = 0; i < w.space.live!.parts; i++) hole(w, i); await a.sync.push(); a.put('s', { text: 's' }); await a.sync.push(); await willing(b); assert.deepEqual([b.texts('q'), b.texts('s')], [[], ['s']]);
  const last = w.space.log.filter((r) => r.dev === a.seat.dev).at(-1)!.n; assert.ok(last > n + 1); const say = async (wants: [number, number][]) => { await c.seat.call('push', { items: [{ n: ++k, box: c.seat.lock.seal({ at: 'box', dev: c.seat.dev, n: k }, await boxOut({ changes: [], wants })) }] }); }; let k = 0;
  w.time += HELP.read; await say([[a.seat.dev, n], [a.seat.dev, last + 100], [a.seat.dev, last]]); await willing(b); w.time += HELP.read; await willing(b);
  const row = w.space.log.filter((r) => r.dev === b.seat.dev).at(-1)!, said = (await boxIn(b.seat.lock.open({ at: 'box', dev: row.dev, n: row.n }, row.box))).has; assert.deepEqual(said, [[a.seat.dev, last]]);
});
test('after a snapshot two devices lack only what both of them lacked', async () => {
  const at = (n: number) => `${String(n).padStart(11, '0')}dev`, side = fc.record({ seen: fc.nat(12), gaps: fc.array(fc.record({ id: fc.constantFrom('x', 'y'), from: fc.nat(12), to: fc.option(fc.nat(13), { nil: undefined }), over: fc.array(fc.nat(12), { maxLength: 2 }) }), { maxLength: 3 }) });
  const real = (s: { seen: number; gaps: { id: string; from: number; to?: number; over: number[] }[] }) => ({ seen: new Map([['dev', at(s.seen)]]), gaps: s.gaps.map((g) => ({ id: g.id, d: 'dev', from: at(g.from), ...(g.to === undefined ? {} : { to: at(g.to) }), over: g.over.map((n) => `${at(n)} r text`) })) });
  type Side = ReturnType<typeof real>; const lacks = (s: Side, n: number) => !s.gaps.some((g) => g.over?.includes(`${at(n)} r text`)) && (at(n) > s.seen.get('dev')! || s.gaps.some((g) => at(n) > g.from && (!g.to || at(n) < g.to)));
  await fc.assert(fc.property(side, side, (x, y) => {
    const a = real(x), b = real(y), both = { seen: new Map([['dev', at(Math.max(x.seen, y.seen))]]), gaps: bothLack(a, b) as Side['gaps'] };
    // Without any gap there is nothing to keep such a word in, and none was ever noted.
    for (let n = 0; n <= 13; n++) if (both.gaps.length || ![...a.gaps, ...b.gaps].some((g) => g.over?.includes(`${at(n)} r text`))) assert.equal(lacks(both, n), lacks(a, n) && lacks(b, n), `${n}`);
  }), { numRuns: 3000 });
});
test('words that one had read and replaced stay replaced, also when it takes over the gap of another that never had them (#109)', async () => {
  // Found by the random test below, seed -1033879843. The gap was taken over whole, so the one that had replaced p2 said that it had never had it, and p2 stood beside its successor everywhere.
  const w = await lived(story('a write p,a fold,a hole,a write p,c write p,b fold,b write p,a spoil p 2,a write p,a late p 2,a join,a leave,a late p 1,a late,c write p')); for (const d of w.devices) assert.ok(!d.texts('p').includes('p2') || !d.texts('p').includes('p3'), String(d.texts('p'))); await folds(w);
});
test('what is lacked after two were put together is what both of them lacked, in either direction (#109)', () => {
  const change = (x: ReturnType<typeof coreOf>, text: string) => x.put('p', text), whole = (from: ReturnType<typeof coreOf>, to: ReturnType<typeof coreOf>) => { for (const y of from.merge.parts()) to.merge.join(y); };
  for (const mine of [true, false]) {
    const a = coreOf('0000'), b = coreOf('0001'), c = coreOf('0002'), d = coreOf('0003'); a.put('q', 'the lost box'); const first = change(a, 'first'); for (const x of [c, d]) { if (x === c) x.merge.lack('0:1', ['0000']); x.core.receive(first); }
    const second = change(c, 'second'); assert.deepEqual(c.texts(), ['second']); b.merge.lack('0:1', ['0000']);
    // b lacks everything of a, and c only the first box. Whoever takes in the other one's records knows afterwards that 'first' was read and replaced.
    const [into, from] = mine ? [b, c] : [c, b]; whole(from, into); assert.deepEqual(into.texts(), ['second']); assert.ok(into.core.gaps.every((g) => g.from >= first.at || (g.to && g.to <= first.at)), JSON.stringify(into.core.gaps));
    whole(into, d); assert.deepEqual(d.texts(), ['second'], 'and it goes there'); whole(d, into); assert.deepEqual(into.texts(), ['second'], 'and does not come back here'); assert.ok(second);
  }
});
test('whatever box is spoiled, and whoever reads it: as long as one device has it, all hold the same in the end', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.record({ who: fc.nat(2), what: fc.constantFrom('write', 'write', 'round', 'spoil', 'hole', 'forget', 'fold', 'reopen'), id: fc.constantFrom('p', 'q', 'r', 's'), at: fc.nat(6) }), { minLength: 5, maxLength: 40 }), async (steps) => {
    const w = await lived(steps); assert.deepEqual(w.devices.map((d) => d.sync.lacks), [false, false, false]);
  }), { numRuns: RUNS, examples: UNHEARD.map((s) => [story(s)]) });
});
test('whatever box is spoiled, and whoever leaves or comes: those who are there hold the same in the end, lose nothing that one of them has, and somebody folds', async () => {
  // It begins where it is hardest, with a snapshot that has a hole, and most of what goes bad is what the devices said about that.
  await fc.assert(fc.asyncProperty(fc.array(fc.record({ who: fc.nat(2), what: fc.constantFrom('write', 'write', 'write', 'round', 'round', 'late', 'late', 'late', 'spoil', 'hole', 'fold', 'forget', 'leave', 'join'), id: fc.constantFrom('p', 'q'), at: fc.nat(3) }), { minLength: 5, maxLength: 22 }), async (steps) => {
    await folds(await lived([...story('a write p,a fold,a hole'), ...steps]));
  }), { numRuns: Math.ceil(RUNS / 2), examples: [
    // Two holes in the same place, under two names. A box whose writer has left, which one had read after the hole: with another box gone bad, and with two.
    'b write p,a late p 1,a write p,b write p,a write p,a wait,a hole,a write p,b write p', 'c write p,b write p,a late p 0,a spoil p 1,c leave,a write p,a write p', 'c write p,b write p,c leave,a late p 0,a late p 2,a write p,a write p,a write p',
    // One that said it lacks part of an earlier snapshot, and has not seen this one yet: that is no yes to beginning without it.
    'b write p,c write p,a fold,b write p,b fold,a hole,a write p,b write p,a late p 1,a round,a forget q', 'b write p,a join,c write p,a fold,b write p,b fold,a hole,a write p,b write p,a late p 1,a round,a forget q',
  ].map((s) => [story(s)]) });
});

// ---- nobody has everything ----

/** One device wrote a snapshot, part `at` of it went bad, and two or three others have met that and said yes. Each has words of its own. */
async function parted(at: number, more = false) {
  const w = new World(), [a, b, c] = w.devices, some = [b, c]; for (const x of ['p', 'q', 'r']) a.put(x, { text: x }); await a.sync.round(); assert.ok(await a.sync.fold()); hole(w, at); await a.sync.push(); if (more) some.push(w.fresh());
  for (const [i, d] of some.entries()) { d.put(`own${i}`, { text: `own${i}` }); await willing(d); } return { w, a, b, c, some };
}
test('no device has everything, because the one that wrote it down is gone: what each has is put together, and then it is over', async () => {
  for (const at of [0, 1]) for (const more of [false, true]) {
    const { w, some } = await parted(at, more); w.inside.delete(0); w.devices = some; await willing(...some); assert.ok(some.every((d) => d.sync.lacks)); const [b] = some; b.put('q', { text: 'second' }); b.put('q', { text: 'third' }); b.put('away', { text: 'away' }); b.forget('away');
    for (let i = 0; i < 6; i++) { w.time += FOLD.others + FOLD.mine; await willing(...some); }
    for (const d of some) { assert.deepEqual([d.sync.lacks, d.sync.differs, d.sync.fault], [false, false, null]); assert.equal(all(d.core), all(b.core)); assert.deepEqual(some.map((_, i) => d.texts(`own${i}`)), some.map((_, i) => [`own${i}`])); assert.ok(d.texts('q').includes('third') && !d.texts('q').includes('second')); assert.ok(d.core.forgotten.has('away')); }
    await folds(w); const n = w.fresh(); await n.sync.round(); assert.deepEqual([n.sync.fault, n.sync.lacks, n.sync.differs], [null, false, false], 'a new device is not stopped any more'); assert.equal(all(n.core), all(b.core)); n.put('new', { text: 'new' }); await rounds(n, b); assert.deepEqual(b.texts('new'), ['new']); assert.equal(w.differed, 0);
  }
});
test('nobody begins with less while one device may have more, and not before a day has passed', async () => {
  const { w, a, b, c } = await parted(1), { live } = w.space; await willing(b, c); w.time += 30 * FOLD.others; for (let i = 0; i < 3; i++) await willing(b, c); assert.equal(await b.sync.fold(), false); assert.equal(w.space.live, live, 'the one who has it may only be asleep');
  const early = await parted(1), [x, y] = early.some; early.w.inside.delete(0); await willing(x, y); const met = early.w.time; early.w.time = met + FOLD.others - 1; assert.equal(await x.sync.fold(), false, 'the others may still find one that has it'); early.w.time = met + FOLD.others; assert.equal(await x.sync.fold(), true); void a;
});
test('what one said about an earlier hole is no yes: it has everything again, and only sleeps', async () => {
  // b hears that c lacks a part, and sleeps. c gets it back, q is written anew, and all of that is in the next snapshot, where b meets a hole.
  const w = new World(), [a, b, c] = w.devices; for (const x of ['p', 'q', 'r']) a.put(x, { text: x }); await a.sync.round(); await b.sync.round(); assert.ok(await a.sync.fold()); hole(w, 1); await a.sync.push(); await willing(c, b); assert.deepEqual([c.sync.lacks, b.sync.lacks], [true, false]);
  await rounds(a); a.put('q', { text: 'new' }); await rounds(a); w.time += FOLD.mine + 1; await rounds(a); await willing(c); assert.deepEqual([c.sync.lacks, c.texts('q')], [false, ['new']]); hole(w, 1); await willing(b); assert.deepEqual([b.sync.lacks, b.texts('q')], [true, ['q']]); w.inside.delete(0);
  const { live } = w.space; w.time += 30 * FOLD.others; await willing(b); assert.equal(await b.sync.fold(), false); assert.equal(w.space.live, live, 'it waits'); for (let i = 0; i < 3; i++) { w.time += FOLD.others + FOLD.mine; await willing(c, b); } assert.deepEqual([b.texts('q'), b.sync.lacks], [['new'], false]); assert.equal(all(b.core), all(c.core));
});
test('one who sleeps while the records are put together adds its own when it wakes, and if it is taken out the others go on', async () => {
  for (const out of [false, true]) {
    const { w, some } = await parted(1, true), [b, c, d] = some; w.inside.delete(0); await willing(...some); for (let i = 0; i < 4; i++) { w.time += FOLD.others + FOLD.mine; await willing(b, c); } assert.deepEqual([b.sync.lacks, c.sync.lacks], [true, true], 'its records are not in yet'); assert.deepEqual([b.texts('own1'), c.texts('own0')], [['own1'], ['own0']]); assert.equal(all(b.core), all(c.core));
    if (out) w.inside.delete(3); w.devices = out ? [b, c] : [b, c, d]; for (let i = 0; i < 4; i++) { w.time += FOLD.others + FOLD.mine; await willing(...w.devices); } for (const x of w.devices) { assert.deepEqual([x.sync.lacks, x.sync.differs], [false, false]); assert.equal(all(x.core), all(b.core)); } assert.equal(w.differed, 0); await folds(w);
  }
});
test('a device that is at fault begins while another has everything: that one adds what it has, and nothing is lost', async () => {
  const w = new World(), [a, b, c] = w.devices; for (const x of ['p', 'q', 'r']) a.put(x, { text: x }); await a.sync.round(); await b.sync.round(); assert.ok(await a.sync.fold()); hole(w, 1); await a.sync.push(); await willing(c, b); w.inside.delete(0); assert.deepEqual([b.sync.lacks, c.sync.lacks, c.texts('q')], [false, true, []]);
  // It believes that all the others said yes.
  const slot = decode(c.disk.slot('sync')!) as object; c.disk.write({ slots: { sync: encode({ ...slot, less: { 0: 99, 1: 99 } }) } }); const bad = c.reopened(); w.time += FOLD.others; assert.equal(await bad.sync.fold(), true); await bad.sync.push(); w.devices = [bad, b];
  for (let i = 0; i < 4; i++) { w.time += FOLD.others + FOLD.mine; await willing(bad, b); } for (const d of [bad, b]) assert.deepEqual([d.texts('q'), d.sync.lacks, d.sync.differs], [['q'], false, false]); assert.equal(all(bad.core), all(b.core)); assert.equal(w.differed, 0);
});
test('a device that lacks a box, whose writer is gone, still writes everything it has down for one that met a hole', async () => {
  const w = new World(), [a, b, c] = w.devices; w.inside.delete(0); void a; c.put('x', { text: 'x' }); await c.sync.push(); spoil(w, 0); b.put('y', { text: 'y' }); await willing(b, c); w.inside.delete(2); w.time += 2 * FOLD.others; await willing(b); assert.ok(w.space.live); hole(w, 0); const n = w.fresh(); await willing(n); assert.deepEqual(n.texts('y'), []);
  for (let i = 0; i < 4; i++) { w.time += FOLD.others + FOLD.mine; await willing(b, n); } assert.deepEqual(n.texts('y'), ['y']); assert.equal(all(n.core), all(b.core));
});

// ---- what else stopped sync for good, or said nothing ----

test('a long life still folds: the parts grow, and there are never more than the server takes', () => {
  const s = new Core('t', () => 1); for (let i = 0; i < 230; i++) s.commit('me', [{ id: `n${i}`, role: 'note', name: '', by: 'me', via: 'said', text: 'x'.repeat(390_000) } as never]);
  const parts = mergeOf(s).parts(); assert.ok(parts.length <= LIMITS.parts, String(parts.length)); assert.ok(parts.every((p) => p.length < LIMITS.box)); const small = new Core('t', () => 1); small.commit('me', [{ id: 'n', role: 'note', name: '', by: 'me', via: 'said' } as never]); assert.equal(mergeOf(small).parts().length, 1);
});
test('a snapshot that breaks a rule is said, and not tried again in silence for ever', async () => {
  const w = new World(), a = w.devices[0]; a.put('r', { text: 'x' }); await a.sync.round(); a.merge.parts = () => Array.from({ length: LIMITS.parts + 1 }, () => new Uint8Array(1)); a.forget('r'); w.time += FOLD.mine + 1; await assert.rejects(a.sync.round(), Refused); assert.equal(a.sync.fault, null, 'the server may be the older one for a while');
  for (let i = 0; i < 4; i++) { w.time += 900_000; await assert.rejects(a.sync.round(), i < 3 ? Refused : (e) => e instanceof Fault && e.what === 'refused'); } assert.equal(a.sync.fault, 'refused');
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
  const n = w.space.log.length; a.put('some', { text: 'x'.repeat(200_000) }); a.put('much', { text: 'x'.repeat(950_000) }); await a.sync.round(); assert.equal(w.space.log.length, n + 2, 'what had gathered goes alone, before the large one');
});
