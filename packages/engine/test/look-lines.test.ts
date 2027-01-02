// The lines of a look ahead: what each part of life says about one choice, and what Keep and Undo do with it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tapped, type Look } from '../src/ahead.ts';
import { saysIn } from '../src/ahead-lines.ts';
import { linesOf, pickKey, picked, type Seen, asLine } from '../src/look-lines.ts';

const look: Look = { wants: [], said: {}, way: 'asked' };
test('the lines stand as work, home, money and their own things, whoever gives them first', () => {
  const x = { l: look } as Seen, made = linesOf(x, [() => [{ id: 'run', area: 'you', name: 'Run' }], () => [{ id: 'goa', area: 'money', name: 'Goa' }, { id: 'launch', area: 'work', name: 'Launch page' }]]);
  assert.deepEqual(made.map((l) => l.id), ['launch', 'goa', 'run']);
});
test('a line is one sentence for whoever hears it, and what Keep writes stays in the engine', () => {
  const say = saysIn('2027-02-08'), l = asLine({ id: 'launch', area: 'work', name: 'Launch page', from: 'Fri 12', to: 'Wed 10', writes: [], of: ['launch'] }, say);
  assert.equal(l.spoken, 'Work: Launch page, from Fri 12 to Wed 10.'); assert.ok(!('writes' in l) && !('of' in l));
  assert.equal(asLine({ id: 'amma', area: 'you', name: 'Call with Amma', stays: 'stays,', to: 'Sun 14' }, say).spoken, 'You: Call with Amma, stays, Sun 14.');
});
test('a way in a line is picked by its key, another takes its place, the same once more takes it off, and "undo" brings it back', () => {
  const a = tapped(look, pickKey('call', 'join'))!; assert.equal(picked(a, 'call'), 'join');
  const b = tapped(a, pickKey('call', 'out'))!; assert.equal(picked(b, 'call'), 'out'); assert.equal(picked(tapped(b, pickKey('call', 'out'))!, 'call'), undefined);
  assert.equal(picked(tapped(b, 'undo')!, 'call'), 'join'); assert.equal(picked(a, 'pickup'), undefined);
});
