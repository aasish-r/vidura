import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faults, usage } from '../../usage.ts';

test('the whole account is counted, over every Worker', () => {
  const s = (requests: number) => ({ sum: { requests } });
  const u = usage({ workersInvocationsAdaptive: [{ ...s(1), dimensions: { scriptName: 'vidura-relay' } }, { ...s(2), dimensions: { scriptName: 'vidura-vault' } }], pagesFunctionsInvocationsAdaptiveGroups: [s(50_000)], durableObjectsInvocationsAdaptiveGroups: [], durableObjectsPeriodicGroups: [{ sum: { rowsWritten: 7 } }], durableObjectsSqlStorageGroups: [{ max: { storedBytes: 5 } }, { max: { storedBytes: 3 } }] });
  assert.deepEqual(u.map((x) => x.used), [50_003, 0, 7, 5]);
});
test('an error of the relay is its clock saying that the instructions go cold: one is enough, and those of other Workers are not counted', () => {
  const of = (scriptName: string, errors: number) => ({ sum: { requests: 9, errors }, dimensions: { scriptName } });
  assert.equal(faults({ workersInvocationsAdaptive: [of('vidura-vault', 4), of('vidura-relay', 0), of('something else', 7)] }), 0); assert.equal(faults({ workersInvocationsAdaptive: [of('vidura-relay', 1), of('vidura-relay', 2)] }), 3);
});
