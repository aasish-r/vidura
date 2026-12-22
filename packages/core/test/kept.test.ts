// What the store works out once and keeps until the next write.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Store } from '../src/store.ts';

test('what was worked out before a change arrives is worked out again after it, also when every write in it loses', () => {
  let t = 1000; const here = new Store('aaaa', () => (t += 10)), there = new Store('bbbb', () => 500), task = (state: 'open' | 'waiting' | 'done') => ({ id: 'n', role: 'task' as const, name: 'Milk', by: 'me', via: 'said' as const, state });
  here.receive(there.commit('me', [task('open')])); here.commit('me', [task('waiting')]); const was = here.writes('n').length;
  const late = there.commit('me', [task('done')]); here.receive(late); assert.equal(here.thing('n').state, 'waiting'); assert.equal(here.writes('n').length, was + 1); assert.ok(here.writes('n').includes(late.at));
});
