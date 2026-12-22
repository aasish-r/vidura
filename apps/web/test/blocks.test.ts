import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import { clockAt, landing, layOut } from '../src/parts/blocks.ts';

const blocks = fc.array(fc.record({ at: fc.integer({ min: 0, max: 1100 }), minutes: fc.integer({ min: 5, max: 300 }) }), { maxLength: 12 });
const meet = (a: number, aTall: number, b: number, bTall: number) => a < b + bTall && b < a + aTall;

test('no two blocks are drawn on top of each other', async () => {
  await fc.assert(fc.property(blocks, (all) => {
    const drawn = layOut(all);
    assert.equal(drawn.length, all.length);
    for (const [i, a] of drawn.entries()) for (const b of drawn.slice(i + 1)) {
      const sideways = a.lane / a.lanes < (b.lane + 1) / b.lanes && b.lane / b.lanes < (a.lane + 1) / a.lanes;
      assert.ok(!(sideways && meet(a.at, a.tall, b.at, b.tall)), JSON.stringify([a, b]));
    }
  }), { examples: [[[{ at: 1, minutes: 20 }, { at: 0, minutes: 5 }, { at: 21, minutes: 5 }, { at: 0, minutes: 5 }, { at: 21, minutes: 5 }]]] });   // three beside each other, then two: found by chance
});

test('a block is never drawn shorter than it is, nor moved', async () => {
  await fc.assert(fc.property(blocks, (all) => { for (const p of layOut(all)) { assert.ok(p.tall >= p.block.minutes); assert.equal(p.at, p.block.at); } }));
});

test('only whole lines of a name are drawn: as many as fit, and none where not one does', async () => {
  const px = (minutes: number) => (minutes * 26) / 60;
  await fc.assert(fc.property(blocks, (all) => { for (const p of layOut(all)) if (p.named) assert.ok(p.lines >= 1 && p.lines * 14 + 2 <= px(p.tall), JSON.stringify(p)); }));
  assert.deepEqual([60, 90, 120, 480].map((minutes) => layOut([{ at: 0, minutes }])[0].lines), [1, 2, 3, 14]);
  assert.equal(layOut([{ at: 960, minutes: 30 }, { at: 990, minutes: 60 }])[0].named, false);
});

test('a short call has room for its name when nothing follows', () => {
  assert.equal(layOut([{ at: 960, minutes: 25 }])[0].tall, 60);
  assert.equal(layOut([{ at: 960, minutes: 25 }, { at: 990, minutes: 60 }])[0].tall, 30);
  assert.equal(layOut([{ at: 0, minutes: 10 }])[0].named, false);
});

test('a dragged block lands on a quarter of an hour, inside the week', async () => {
  assert.deepEqual(landing({ at: 780, minutes: 90 }, { days: 1.2, minutes: -52 }, { before: 3, after: 3, end: 1140 }), { days: 1, at: 735 });
  await fc.assert(fc.property(fc.integer({ min: 0, max: 1100 }), fc.integer({ min: 5, max: 300 }), fc.float({ min: -20, max: 20, noNaN: true }), fc.float({ min: -5000, max: 5000, noNaN: true }), fc.integer({ min: 0, max: 6 }), (at, minutes, days, by, index) => {
    const to = landing({ at, minutes }, { days, minutes: by }, { before: index, after: 6 - index, end: 1140 });
    return to.at % 15 === 0 && to.at >= 0 && to.at + minutes <= 1140 + Math.max(0, minutes - 1140) && index + to.days >= 0 && index + to.days <= 6;
  }));
  assert.equal(clockAt('05:00', 735), '17:15');
});
