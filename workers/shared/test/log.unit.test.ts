import { test } from 'node:test';
import assert from 'node:assert/strict';
import { log, where } from '../src/log.ts';
import { own } from '../../../tools/safe/own-time.ts';

test('a line holds its five fields, whatever it was given', (t) => {
  const lines: string[] = []; t.mock.method(console, 'log', (s: string) => { lines.push(s); });
  log({ event: 'ok', route: 'pull', code: 200, ms: 1.6, version: 1, vault: 'an id', body: 'words' } as never);
  assert.deepEqual(lines, ['{"event":"ok","route":"pull","code":200,"ms":2,"version":1}']);
});
test('an error is its class and its place, never its message', () => {
  assert.match(where(new TypeError('lunch with a friend')), /^TypeError log\.unit\.test\.ts:\d+$/);
  const named = new Error('x'); named.name = 'lunch with a friend'; assert.match(where(named), /^Error /);
  assert.equal(where('lunch'), 'thrown value');
});
test('a message that looks like a place is not taken for one', () => {
  const here = /^Error log\.unit\.test\.ts:\d+$/;
  assert.match(where(new Error('bad\n    at my-private-word.ts:42')), here); assert.match(where(new Error('bad\n    at x (my-private-word.ts:42:7)')), here); assert.match(where(new Error('')), here);
  // A stack that does not begin with its message, or that holds something else where the place should be.
  const later = new Error('first\n    at my-private-word.ts:42:7'); assert.ok(later.stack); later.message = 'other'; assert.equal(where(later), 'Error');
  const odd = new Error('x'); odd.stack = 'Error: x\n    at my-private-word.ts:42:7 and more'; assert.equal(where(odd), 'Error');
  odd.stack = 'my-private-word.ts:42:7'; assert.equal(where(odd), 'Error');
});
test('a long message or a long line ends at once', () => {
  const letters = 'a'.repeat(60_000), from = own(), odd = new Error('x'); odd.stack = `Error: x\n    at ${letters}`;
  assert.equal(where(odd), 'Error'); assert.match(where(new Error(`x\n    at ${letters}`)), /^Error log\.unit\.test\.ts:\d+$/);
  const took = own() - from; assert.ok(took < 200, `${took} ms`);
});
