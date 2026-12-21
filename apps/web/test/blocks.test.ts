import assert from 'node:assert/strict';
import test from 'node:test';
import * as fc from 'fast-check';
import { layOut } from '../src/parts/blocks.ts';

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
  }));
});

test('a block is never drawn shorter than it is, nor moved', async () => {
  await fc.assert(fc.property(blocks, (all) => { for (const p of layOut(all)) { assert.ok(p.tall >= p.block.minutes); assert.equal(p.at, p.block.at); } }));
});

test('a short call has room for its name when nothing follows', () => {
  assert.equal(layOut([{ at: 960, minutes: 25 }])[0].tall, 50);
  assert.equal(layOut([{ at: 960, minutes: 25 }, { at: 990, minutes: 60 }])[0].tall, 30);
  assert.equal(layOut([{ at: 0, minutes: 10 }])[0].named, false);
});
