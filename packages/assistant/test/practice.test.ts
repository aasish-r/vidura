// A few sentences are read in the quiet after the first day, so that the first real one does not wait for every expression (src/practice.ts). Nobody said them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stillWaiting } from '../src/later.ts';
import { practise } from '../src/practice.ts';
import { turn } from '../src/turn.ts';
import { Engine } from './phone.ts';

test('practice makes every table, lets others in between its pieces, and leaves nothing behind for the first real sentence', async () => {
  const fresh = new Engine(), first = await turn('Lunch 400', fresh.hands()); let breaths = 0;
  await practise(async () => { breaths++; await new Promise((r) => { setImmediate(r); }); });
  assert.equal(stillWaiting(), 0); assert.ok(breaths > 50, String(breaths));
  const e = new Engine(), again = await turn('Lunch 400', e.hands()); assert.deepEqual({ ...again, change: '' }, { ...first, change: '' }); assert.equal(e.sent.length, fresh.sent.length); assert.equal(e.changes.length, fresh.changes.length);
});
