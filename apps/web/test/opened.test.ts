import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doorIn, placeIn } from '../src/opened.ts';

test('an invite and a second device open their page, whatever host is ours', () => {
  assert.equal(doorIn('https://vidura.example/i#CODE'), '/i#CODE'); assert.equal(doorIn('https://vidura.example/link#a.b-c_'), '/link#a.b-c_'); assert.equal(doorIn('https://vidura.example/with#a.b-c_'), '/with#a.b-c_');
});
test('no other address leads anywhere', () => {
  for (const url of ['https://x//evil.example/i', 'https://x/', 'https://x/i/', 'https://x/i/../link/x', 'https://x/%69', 'https://x/_capacitor_file_/data/x', 'https://x/#/you', 'http://x/i#C', 'javascript:alert(1)//i', 'data:text/html,/i', 'intent://x/i#C', 'content://x/i', '/i#C', '', 'https://'])
    assert.equal(doorIn(url), undefined, url);
});
test('a reminder names a place, and words that are none lead nowhere and break nothing', () => {
  assert.deepEqual(placeIn('{"to":"today"}'), { to: 'today' });
  for (const words of ['', '{', 'null', '7', '"today"', '[]', '{}', '{"to":7}', '{"to":{"to":"today"}}']) assert.equal(placeIn(words), undefined, words);
});
