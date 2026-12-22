import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxOut, guestIn } from '../src/format.ts';

test('a guest’s parcel unpacks to no more than a few megabytes, and says nothing but its changes', async () => {
  const one = new Uint8Array(1_000_000); assert.deepEqual(await guestIn(await boxOut({ changes: [one, one], forgets: true, wants: [], proof: 'w' })), { changes: [one, one], proof: 'w' });
  assert.equal((await guestIn(await boxOut({ changes: Array.from({ length: 5 }, () => one) }))).changes.length, 0);
});
