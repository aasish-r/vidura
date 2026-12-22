import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ended, faults, previews, usage } from '../../usage.ts';

test('the whole account is counted, over every Worker', () => {
  const s = (requests: number) => ({ sum: { requests } });
  const u = usage({ workersInvocationsAdaptive: [{ ...s(1), dimensions: { scriptName: 'vidura-relay' } }, { ...s(2), dimensions: { scriptName: 'vidura-vault' } }], pagesFunctionsInvocationsAdaptiveGroups: [s(50_000)], durableObjectsInvocationsAdaptiveGroups: [], durableObjectsPeriodicGroups: [{ sum: { rowsWritten: 7 } }], durableObjectsSqlStorageGroups: [{ max: { storedBytes: 5 } }, { max: { storedBytes: 3 } }],
    r2StorageAdaptiveGroups: [['files', 6, 1], ['files', 4, 1], ['other', 2, 0]].map(([bucketName, payloadSize, metadataSize]) => ({ max: { payloadSize, metadataSize } as object, dimensions: { bucketName: String(bucketName) } })),
    r2OperationsAdaptiveGroups: Object.entries({ PutObject: 5, ListObjects: 2, GetObject: 40, DeleteObject: 900, DeleteObjects: 9, SomethingNew: 1 }).map(([actionType, n]) => ({ ...s(n), dimensions: { actionType } })) });
  assert.deepEqual(u.map((x) => x.used), [50_003, 0, 7, 5, 9, 8, 40], 'of each bucket the most it held; deleting is free; a name we do not know counts as writing');
});
test('a preview is counted, and an answer that says nothing is not taken for none', () => {
  assert.equal(previews({ success: true, result: [] }), 0); assert.equal(previews({ success: true, result: [{ id: 'x' }] }), 1);
  for (const bad of [{}, { success: false, result: [] }, { success: true }, { success: true, result: null }]) assert.throws(() => previews(bad));
});
test('an error of the relay is its clock saying that the instructions go cold: one is enough, and those of other Workers are not counted', () => {
  const of = (scriptName: string, errors: number) => ({ sum: { requests: 9, errors }, dimensions: { scriptName } });
  assert.equal(faults({ workersInvocationsAdaptive: [of('vidura-vault', 4), of('vidura-relay', 0), of('something else', 7)] }), 0); assert.equal(faults({ workersInvocationsAdaptive: [of('vidura-relay', 1), of('vidura-relay', 2)] }), 3);
});
test('a request of ours that the runtime ended is told with its reason, and one that a person broke off is not', () => {
  const of = (scriptName: string, status: string, requests: number) => ({ sum: { requests }, dimensions: { scriptName, status } });
  assert.deepEqual(ended([of('vidura-vault', 'success', 9), of('vidura-vault', 'clientDisconnected', 3), of('vidura-vault', 'exceededResources', 2), of('something else', 'scriptThrewException', 7), of('vidura-app', 'scriptThrewException', 1), of('vidura-app', 'internalError', 0)]),
    ['vidura-vault: 2 times "exceededResources"', 'vidura-app: 1 times "scriptThrewException"']);
});
