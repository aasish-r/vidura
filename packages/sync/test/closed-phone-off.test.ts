// What people have until the owner has said yes (docs/decisions/248). The same is asked of the server itself in suite.ts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CLOSED_PHONE } from '../src/closed-phone.ts';
import { CALLS, isCall, READS } from '../src/protocol.ts';

test('switched off, nobody knows the two calls for a closed phone, and the app that people install does not ask to be woken', () => {
  assert.equal(CLOSED_PHONE, false); for (const name of ['leave', 'left'] as const) { assert.ok(!isCall(name)); assert.ok(!CALLS.includes(name)); assert.ok(!READS.has(name)); }
  const main = readFileSync(`${import.meta.dirname}/../../../apps/android/app/src/main/AndroidManifest.xml`, 'utf8'); assert.doesNotMatch(main, /c2dm|WakeReceiver/);
});
