import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previews, usage } from '../../usage.ts';

test('the whole account is counted, over every Worker', () => {
  const s = (requests: number) => ({ sum: { requests } });
  const u = usage({ workersInvocationsAdaptive: [s(1), s(2)], pagesFunctionsInvocationsAdaptiveGroups: [s(50_000)], durableObjectsInvocationsAdaptiveGroups: [], durableObjectsPeriodicGroups: [{ sum: { rowsWritten: 7 } }], durableObjectsSqlStorageGroups: [{ max: { storedBytes: 5 } }, { max: { storedBytes: 3 } }],
    r2StorageAdaptiveGroups: [['files', 6, 1], ['files', 4, 1], ['other', 2, 0]].map(([bucketName, payloadSize, metadataSize]) => ({ max: { payloadSize, metadataSize } as object, dimensions: { bucketName: String(bucketName) } })),
    r2OperationsAdaptiveGroups: Object.entries({ PutObject: 5, ListObjects: 2, GetObject: 40, DeleteObject: 900, DeleteObjects: 9, SomethingNew: 1 }).map(([actionType, n]) => ({ ...s(n), dimensions: { actionType } })) });
  assert.deepEqual(u.map((x) => x.used), [50_003, 0, 7, 5, 9, 8, 40], 'of each bucket the most it held; deleting is free; a name we do not know counts as writing');
});
test('a preview is counted, and an answer that says nothing is not taken for none', () => {
  assert.equal(previews({ success: true, result: [] }), 0); assert.equal(previews({ success: true, result: [{ id: 'x' }] }), 1);
  for (const bad of [{}, { success: false, result: [] }, { success: true }, { success: true, result: null }]) assert.throws(() => previews(bad));
});
