import { test } from 'node:test';
import assert from 'node:assert/strict';
import { log, where } from '../src/log.ts';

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
