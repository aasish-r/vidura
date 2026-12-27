// Taken back, and that taken back: worked out in one loop, and the same as if each had asked the next.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { own } from '../../../tools/safe/own-time.ts';
import { T } from '../src/make.ts';
import { Store } from '../src/store.ts';
import { isUndone, overUndos } from '../src/undone.ts';

/** The slow way: each asks those that take it back. One that is in a circle with it does not count: whoever follows what `at` takes back comes to that one. */
const slowly = (at: number, takes: (number | undefined)[]): boolean => {
  const circle = (u: number): boolean => { let x: number | undefined = at; for (let k = 0; k <= takes.length && x !== undefined; k++) { x = takes[x]; if (x === u) { let y: number | undefined = u; for (let n = 0; n <= takes.length && y !== undefined; n++) { y = takes[y]; if (y === at) return true; } } } return false; };
  return takes.some((t, u) => t === at && !circle(u) && !slowly(u, takes));
};
test('by dice: whatever takes back what, in circles too, and in whichever order it is asked, it is what the slow way finds', async () => {
  let round = 0, both = 0;
  await fc.assert(fc.property(fc.array(fc.option(fc.nat(11), { nil: undefined, freq: 6 }), { minLength: 2, maxLength: 12 }), fc.array(fc.nat(11), { maxLength: 24 }), (some, asks) => {
    // Each takes back one at the most, as an Undo does.
    const n = some.length, takes = some.map((k) => (k === undefined ? k : k % n)), of = new Map<string, string[]>(); takes.forEach((k, i) => { if (k !== undefined) of.set(`${k}`, [...of.get(`${k}`) ?? [], `${i}`]); });
    const known = new Map<string, boolean>(), got = new Set<boolean>();
    for (const a of [...asks.map((x) => x % n), ...takes.keys()]) { const is = overUndos(`${a}`, (x) => of.get(x) ?? [], isUndone, true, known); got.add(is); assert.equal(is, slowly(a, takes), `${a} in ${JSON.stringify(takes)}`); }
    if (got.size === 2) both++; for (let i = 0; i < n; i++) { let x: number | undefined = i; for (let k = 0; k <= n && x !== undefined; k++) { x = takes[x]; if (x === i) { round++; i = n; break; } } }
  }), { numRuns: 2000 });
  assert.ok(round > 100 && both > 100, `${round} with a circle, ${both} with both answers`);
});
test('an Undo that comes after somebody has asked counts, and so does one of that', () => {
  let now = 1_797_000_000_000; const s = new Store('aaaa', () => (now += 1000)), a = s.commit('me', [T('n', 'note', 'Bread')]).at; assert.equal(s.undone(a), false);
  const u = s.undo(a, 'me').change.at; assert.equal(s.undone(a), true); s.undo(u, 'me'); assert.deepEqual([s.undone(a), s.undone(u)], [false, true]);
});
test('a chain of twenty thousand, and all of them asked, from the first and from the last', () => {
  const N = 20_000, by = (x: string) => (+x + 1 < N ? [`${+x + 1}`] : []), all = Array.from({ length: N }, (_, i) => i);
  for (const order of [all, all.toReversed()]) { const known = new Map<string, boolean>(), t = own(); for (const i of order) assert.equal(overUndos(`${i}`, by, isUndone, true, known), (N - 1 - i) % 2 === 1); assert.ok(own() - t < 2000, `${own() - t} ms`); }
});
