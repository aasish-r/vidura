// The word for somebody's own lock: one place for it, right for each kind of device, and never a blank that was not filled in.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { own, ownLock } from '../src/own-lock.ts';

const root = path.resolve(import.meta.dirname, '../../..');
test('each kind of device has its word: a finger on Android, a face or a finger on Apple’s, and the computer’s lock elsewhere', () => {
  const on: [string, string][] = [['Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/146.0.0.0 Mobile Safari/537.36', 'your fingerprint'], ['Mozilla/5.0 (Linux; Android 16; Pixel Tablet) AppleWebKit/537.36 Chrome/146.0.0.0 Safari/537.36', 'your fingerprint'], ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1', 'your face or fingerprint'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15', 'your face or fingerprint'], ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/146.0.0.0 Safari/537.36', 'this computer’s lock'], ['Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) Chrome/146.0.0.0', 'this computer’s lock'], ['', 'this computer’s lock']];
  for (const [ua, word] of on) assert.equal(own('Lock this with {lock}.', ownLock(ua)), `Lock this with ${word}.`, ua);
  assert.equal(own('{Lock} shows one. Use {mine}, and I never receive {it}.', 'face'), 'Your face or fingerprint shows one. Use my face or fingerprint, and I never receive your face or fingerprint.'); assert.equal(own('Use {mine}. {name} stays.', 'computer'), 'Use this computer’s lock. {name} stays.');
  const card = own('{Who} checks it, the way you {known}.', ownLock(on[1][0])); assert.equal(card, 'Your tablet checks it, the way you unlock your tablet.'); for (const [ua] of on) assert.doesNotMatch(own('Lock this with {lock}, the way you {known}. {Who} checks it.', ownLock(ua)), /[{}]|\bI\b/);
});
test('no line anywhere else says "fingerprint": it would be wrong on somebody’s device', () => {
  const files = ['packages/engine/src', 'packages/assistant/src', 'apps/web/src'].flatMap((d) => (readdirSync(path.join(root, d), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(d, f))).filter((f) => !f.endsWith('own-lock.ts')); assert.ok(files.length > 100);
  const found = files.flatMap((f) => readFileSync(path.join(root, f), 'utf8').split('\n').flatMap((l, i) => { const code = l.replace(/\/\/.*$|\/\*.*?\*\/|^\s*\*.*$/g, ''); return /['"`>][^'"`<]*fingerprint/i.test(code) ? [`${f}:${i + 1}`] : []; })); assert.deepEqual(found, []);
});
