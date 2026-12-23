// What a question took along goes with what it was taken from, in whatever order things arrive. The words are kept beside the ids of their records (src/taken.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { type Change, mergeOf, type Rec, sentField, Store } from '../src/index.ts';

const HOLDS = /SECRET/, note = (id: string): Rec => ({ id, role: 'note', name: 'n', text: `SECRET ${id}`, by: 'me', via: 'said' });
const asked = (id: string, device: string, from: string[], state = 'done'): Rec => ({ id, act: 'said', by: 'me', via: 'said', text: 'and the boat?', state: 'done', effects: [], when: { day: '2026-12-17' }, reply: { state, line: `SECRET ${from}`, of: from }, [sentField(device)]: [{ job: 'recall', text: 'question: the boat\n', got: `SECRET ${from}`, taken: from.map((x, i) => ({ at: i + 1, of: [x], is: 'note', words: `SECRET ${x}` })) }] }) as Rec;
const all = (s: Store) => JSON.stringify([[...s.recs.values()], [...s.log.values()]]);
test('forgetting one of two leaves the words of the other', () => {
  const s = new Store('one', () => 1e12); s.commit('me', [note('a'), note('b')]); s.commit('me', [asked('q', 'one', ['a', 'b'])]); s.forget('a', 'me'); assert.doesNotMatch(all(s), /SECRET a/); assert.match(all(s), /"words":"SECRET b"/); s.forget('b', 'me'); assert.doesNotMatch(all(s), HOLDS); assert.deepEqual(s.owes(), [], 'its own forget is said already');
});
test('words that come after the forget are not taken in, and the forget is owed once more', () => {
  const a = new Store('one', () => 1e12), b = new Store('two', () => 1e12 + 5); a.commit('me', [note('a')]); b.join(a.snapshot()); const c = structuredClone(a.commit('me', [asked('q', 'one', ['a'])])); b.forget('a', 'me'); b.receive(c); assert.ok(b.get('q')); assert.doesNotMatch(all(b), HOLDS); assert.deepEqual(b.owes(), ['a']); assert.deepEqual(b.owes(), []);
});
test('a snapshot brings the words, or the forget, or both', () => {
  const a = new Store('one', () => 1e12), b = new Store('two', () => 1e12 + 5); a.commit('me', [note('a')]); b.join(a.snapshot()); a.commit('me', [asked('q', 'one', ['a'])]); b.forget('a', 'me'); assert.deepEqual(b.owes(), []);
  const full = a.snapshot(); b.join(full); assert.doesNotMatch(all(b), HOLDS); assert.deepEqual(b.owes(), ['a'], 'the copy it came in still holds them'); a.join(b.snapshot()); assert.doesNotMatch(all(a), HOLDS); assert.deepEqual(a.owes(), ['a'], 'its own words had gone out before'); assert.equal(a.face(), b.face()); assert.equal(mergeOf(a).face(), mergeOf(b).face());
});
test('whatever the order: all devices end alike, and no word of what was forgotten is left in any of them', async () => {
  const act = fc.oneof(fc.record({ k: fc.constant('ask' as const), d: fc.nat(2), q: fc.constantFrom('q', 'r'), from: fc.subarray(['a', 'b'], { minLength: 1 }) }), fc.record({ k: fc.constant('forget' as const), d: fc.nat(2), id: fc.constantFrom('a', 'b') }), fc.record({ k: fc.constant('undo' as const), d: fc.nat(2), n: fc.nat(5) }), fc.record({ k: fc.constant('hear' as const), d: fc.nat(2), of: fc.nat(2), n: fc.nat(6) }), fc.record({ k: fc.constant('join' as const), d: fc.nat(2), of: fc.nat(2) }));
  await fc.assert(fc.asyncProperty(fc.array(act, { maxLength: 25 }), async (acts) => {
    let now = 1e12; const ss = ['one', 'two', 'three'].map((d) => new Store(d, () => (now += 1))), said: Change[][] = [[], [], []], heard = ss.map(() => [0, 0, 0]); ss[0].commit('me', [note('a'), note('b')]); const first = ss[0].snapshot(); for (const s of ss.slice(1)) s.join(structuredClone(first));
    const say = (d: number, c: Change) => { if (c.ops.length || c.forget) said[d].push(structuredClone(ss[d].log.get(c.at) ?? c)); }, hear = (d: number, of: number, n: number) => { for (; n > 0 && heard[d][of] < said[of].length; n--) ss[d].receive(structuredClone(said[of][heard[d][of]++])); };
    for (const x of acts) {
      const s = ss[x.d]; if (x.k === 'ask') say(x.d, s.commit('me', [asked(x.q, s.device, x.from)])); else if (x.k === 'forget') say(x.d, s.forget(x.id, 'me')); else if (x.k === 'hear') { if (x.of !== x.d) hear(x.d, x.of, x.n); } else if (x.k === 'join') { if (x.of !== x.d) s.join(structuredClone(ss[x.of].snapshot())); }
      else { const c = [...s.log.values()].filter((l) => !l.forget && !l.old && !l.undoes).at(-1 - x.n); if (c) say(x.d, s.undo(c.at, 'me').change); }
    }
    for (let i = 0; i < 2; i++) for (let d = 0; d < 3; d++) for (let of = 0; of < 3; of++) if (of !== d) hear(d, of, 99);
    for (const s of ss) { assert.equal(mergeOf(s).face(), mergeOf(ss[0]).face()); for (const id of s.forgotten) assert.ok(!all(s).includes(`SECRET ${id}`), id); }
  }), { numRuns: Number(process.env.RUNS ?? 500), examples: [[[{ k: 'ask', d: 2, q: 'q', from: ['a'] }, { k: 'join', d: 1, of: 2 }, { k: 'ask', d: 1, q: 'q', from: ['b'] }, { k: 'forget', d: 1, id: 'b' }]]] });
});
test('a snapshot that brings a forget first has all of the history here, and then changes something: a disk that is busy once makes no difference', () => {
  const a = new Store('one', () => 1e12), b = new Store('two', () => 1e12 + 5); a.commit('me', [note('a')]); a.commit('me', [asked('q', 'one', ['a'])]); b.join(structuredClone(a.snapshot())); b.forget('a', 'me'); const log = [...a.log.values()]; let busy = true;
  const x = new Store('one', () => 1e12), read = () => { if (busy) throw new Error('busy'); return structuredClone(log); }; x.restore(structuredClone(a.snapshot()), [], { upto: log.at(-1)!.at, step: () => Boolean(read()), rest: read }); const was = all2(x);
  assert.throws(() => x.join(structuredClone(b.snapshot())), /busy/); assert.equal(all2(x), was, 'nothing was changed'); busy = false; x.join(structuredClone(b.snapshot())); assert.doesNotMatch(all(x), HOLDS); assert.equal(x.face(), b.face());
});
/** Without the history, which is what does not come. */
const all2 = (s: Store) => JSON.stringify([[...s.recs.values()], [...s.forgotten]]);
