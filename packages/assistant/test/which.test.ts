// Which medicine a sentence changes. The person's own words decide, and in doubt nothing changes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Medicine } from '../src/hands.ts';
import { namedIn } from '../src/medicine.ts';
import { aboutIt, hourSaid } from '../src/which.ts';

const ON: Medicine[] = [{ id: 'a', name: 'Thyronorm' }, { id: 'b', name: 'BP tablet' }, { id: 'c', name: 'Heart tablet' }, { id: 'd', name: 'Dinner pill' }, { id: 'e', name: 'Night syrup' }, { id: 'f', name: 'Vitamin D' }];
test('a word of the body, a meal or an hour names no medicine by itself', () => {
  const ids = (s: string) => namedIn(s, ON).map((m) => m.id).join('');
  for (const [s, id] of [['skip the heart tablet', 'c'], ['heart ki goli chhod do', 'c'], ['took the pill for dinner', 'd'], ['BP ki dawai le li', 'b'], ['బీపీ మాత్ర వేసుకున్నాను', 'b'], ['took thyronrom', 'a'], ['vitamin d le li', 'f'], ['night syrup done', 'e']]) assert.equal(ids(s), id, s);
  for (const s of ['Skip the heart to heart with Kiran', 'skip dinner tonight', 'BP 130/80', 'took BP', 'move the night walk to nine', 'heart rate after the run', 'dinner done, then a long walk and a pill box to buy']) assert.equal(ids(s), '', s);
});
test('"it" is tied to a medicine only by a sentence about it', () => {
  for (const s of ['skipped it', 'I took it', 'move it to nine', 'move to nine', 'chhod do', 'isko 9 baje kar do', 'skip tonight', 'skipped it because of the gym', 'the tablet is done', 'le li', 'नहीं ली']) assert.ok(aboutIt(s), s);
  for (const s of ['Skip dinner tonight', 'Move dinner to nine', 'Cancel the run', 'Push the review to tomorrow', 'I am not going to the gym tonight', 'Call Asha', 'Skip dinner, it is late', 'Lunch 450', 'it was a long day', 'No, at nine', 'not tonight']) assert.ok(!aboutIt(s), s);
});
test('an hour counts when it was said, in digits or in words', () => {
  for (const [at, s] of [['21:00', 'at nine'], ['21:00', 'raat 9 baje'], ['21:00', 'रात 9 बजे'], ['20:00', 'రాత్రి ౮ కి'], ['20:00', 'आठ बजे'], ['12:00', 'at noon'], ['20:45', 'quarter to nine'], ['18:30', '6.30'], ['18:30', '630 pm']]) assert.ok(hourSaid(at, s), `${at} ${s}`);
  for (const [at, s] of [['21:00', 'took it'], ['21:00', 'at eight'], ['08:00', 'in the evening'], ['21:00', 'took 2 tablets'], ['14:00', 'took 2 tablets'], ['14:00', 'took two tablets']]) assert.ok(!hourSaid(at, s), `${at} ${s}`);
});
