// A promise about what is sent: no secret goes to the people who make Vidura.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { never } from '../src/telling.ts';

test('to the people who make Vidura goes no secret, and what may be one is one there', () => {
  for (const t of ['password is purple horse battery staple and it did not keep it', 'my wifi password\nblarg zeep is gone', 'my tpin 448213', 'it forgot that my pin is four four seven one', 'I typed netflix password Blue#Moon9', 'the wifi is purplekettle and it asked twice', '4111 1111 1111 1111 was refused']) assert.equal(never(t), 'sealed', t);
  assert.notEqual(never('it did not understand that I forgot my PIN'), 'sealed');
});
