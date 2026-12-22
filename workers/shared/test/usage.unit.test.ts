import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previews, usage } from '../../usage.ts';

test('the whole account is counted, over every Worker', () => {
  const s = (requests: number) => ({ sum: { requests } });
  const u = usage({ workersInvocationsAdaptive: [s(1), s(2)], pagesFunctionsInvocationsAdaptiveGroups: [s(50_000)], durableObjectsInvocationsAdaptiveGroups: [], durableObjectsPeriodicGroups: [{ sum: { rowsWritten: 7 } }], durableObjectsSqlStorageGroups: [{ max: { storedBytes: 5 } }, { max: { storedBytes: 3 } }] });
  assert.deepEqual(u.map((x) => x.used), [50_003, 0, 7, 5]);
});
test('a preview is counted, and an answer that says nothing is not taken for none', () => {
  assert.equal(previews({ success: true, result: [] }), 0); assert.equal(previews({ success: true, result: [{ id: 'x' }] }), 1);
  for (const bad of [{}, { success: false, result: [] }, { success: true }, { success: true, result: null }]) assert.throws(() => previews(bad));
});
