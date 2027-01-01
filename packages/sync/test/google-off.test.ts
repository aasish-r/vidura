// What people have until Google's wake-up has worked once on the owner's own phone (docs/decisions/262).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CLOSED_PHONE } from '../src/closed-phone.ts';
import { isCall, READS } from '../src/protocol.ts';

const read = (name: string) => readFileSync(`${import.meta.dirname}/../../../${name}`, 'utf8');
test('a closed phone looks by itself, and Google wakes nobody: the app that people install has neither its library nor the right to be woken, and nothing of it is asked of our server', () => {
  assert.equal(CLOSED_PHONE, true); assert.ok(isCall('leave') && isCall('left')); assert.ok(READS.has('left') && !READS.has('leave'));
  assert.doesNotMatch(read('apps/android/app/src/main/AndroidManifest.xml'), /c2dm|firebase|WakeService/i); assert.doesNotMatch(read('apps/android/shipped.txt'), /firebase|cloud-messaging/);
  assert.match(read('apps/android/app/src/release/java/day/vidura/app/Woken.kt'), /fun place\(ctx: Context\): String\? = null/); assert.doesNotMatch(read('apps/android/app/build.gradle.kts'), /^\s*implementation\("com\.google\.firebase/m);
  assert.doesNotMatch(read('workers/vault/wrangler.jsonc'), /WAKE_KEY/);
});
