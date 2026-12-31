// Every sentence Vidura says by itself, read against the rules in docs/design/voice.md that a machine can check.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { careScreen } from '../src/care.ts';
import { count, fillAddress, say } from '../src/lines.ts';
import { COSTS } from '../src/choice-lines.ts';
import { LINES } from './phone.ts';
import { SHELF_LINES } from '../src/shelf-lines.ts';
import { LINES as NUMBERS } from '../src/whom.ts';

const all = Object.entries({ ...LINES, ...COSTS, ...SHELF_LINES } as Record<string, { en: string }>).map(([key, e]) => ({ key, text: e.en }));
const WORDS = /\b(you should|you must|great job|well done|streak|oops|unfortunately|don't worry|amazing|failed|overspent|lazy|congrat\w*|awesome|guilty|behind schedule|cheat|perfect|crush|smash|journey|elevate|please note|kindly|as an ai|happy to help|let me know|there is none)\b/i;
/** What is wrong with one line, by the rules a machine can check. */
function wrong(text: string): string[] {
  const bad: string[] = [], filled = fillAddress(text, 'madam').replace(/\{\w+\}/g, 'x'), words = filled.split(/\s+/);
  if (/[!;—–]|\p{Extended_Pictographic}/u.test(text)) bad.push('punctuation');
  if (WORDS.test(text)) bad.push('a word it never says');
  if ((filled.match(/[.?](\s|$)/g) ?? []).length > 3) bad.push('more than three sentences');
  if (words.length > 36) bad.push('too long');
  if ((filled.match(/madam/gi) ?? []).length > 1) bad.push('the address twice');
  if (/\b(sir|madam|ma'am)\b/i.test(text)) bad.push('an address written in');
  if (/ {2}| [.,?]|\{,(?! address,?\})/.test(fillAddress(text, ''))) bad.push('not clean without an address');
  return bad;
}

test('every line follows the rules of the voice', () => {
  assert.ok(all.length > 180);
  // One sentence stands with its semicolon in the philosophy and in the drawing `Fit`: "Asha has not been told; that part is yours." It has one, and no other line has any.
  for (const l of all) { const own = /^untold(Bare)?$/.test(l.key); if (own) assert.equal(l.text.split(';').length, 2, l.key); assert.deepEqual(wrong(own ? l.text.replace(';', ',') : l.text), [], `${l.key}: ${l.text}`); }
  assert.deepEqual(all.filter((l) => /\bsorry\b/i.test(l.text)), [], 'a program is not sorry');
});
test('the rules can fail', () => {
  for (const t of ['Well done!', 'You should rest.', 'Kept; moved.', 'Yes, madam, {, address}.', 'It fits — maybe.', 'One. Two. Three. Four.']) assert.ok(wrong(t).length, t);
});
test('bad news, health, money trouble, our own mistakes and care never carry an address', () => {
  const plain = ['care', 'corrected', 'wrongFact', 'ifYes', 'ifNo', 'meaning', 'medicine', 'reading', 'happened', 'twoSay', 'mustNot', 'mustNotAlso', 'noAllergyTold', 'noneSeen', 'noneSeenYou', 'noneSeenBare', 'bellAsks', 'twoCalled', 'correctedSelf', 'correctedPart', 'failed', 'offline', 'slow', 'resting', 'readingsUsed', 'secretCaught', 'sealedCaught', 'youOwe', 'forgotten', 'forgetEverything', 'shutOut', 'back'];
  for (const k of plain) { assert.ok(all.some((x) => x.key === k), k); for (const l of all.filter((x) => x.key === k)) assert.doesNotMatch(l.text, /address/i, k); }
});
test('the address goes in once, cleanly, or not at all', () => {
  assert.equal(say('moved', { thing: 'The review', when: 'Saturday' }, { address: 'madam' }), 'The review is now Saturday, madam.');
  assert.equal(say('fitsFree', {}, { address: '' }), 'There is time for it.');
  assert.equal(say('firstSay', {}, { address: 'sir' }), 'Sir, then. What should I keep an eye on? One thing is enough, or everything at once.');
  assert.equal(fillAddress('{address}, it fits, {address}, today.', 'sir'), 'sir, it fits today.');
  assert.equal(say('several', { n: count(3, 'en') }, { address: 'Kaku' }), 'Three things, all kept, Kaku.');
  assert.equal(say('goalNoAmount', { thing: 'Goa' }, { address: '' }), 'Goa. How much would it take?');
});
test('the care screen: fixed, with a number only where one was checked', () => {
  const india = careScreen('IN', { name: 'Kiran', tel: '+91 00000 00000' });
  assert.deepEqual(india.calls.map((c) => c.tel), ['14416', '+91 00000 00000', '112']); assert.deepEqual(india.calls[2], { name: 'Emergency help', tel: '112', note: 'For danger right now.' });
  const other = careScreen('XX'); assert.deepEqual(other.calls.map((c) => [c.name, c.tel]), [['European Union, India', '112'], ['United States, Canada, Mexico', '911'], ['United Kingdom', '999']], 'no country: the likely numbers, by name'); assert.match(other.danger!, /local emergency number/);
  for (const n of Object.values(NUMBERS)) { assert.match(n.checked, /^\d{4}-\d\d-\d\d$/); assert.ok(n.source.every((s) => s.startsWith('https://'))); }
  assert.deepEqual(wrong(`${other.danger} ${india.calls[0].name} ${india.calls[2].name} ${india.calls[2].note} ${india.stay}`), []);
});
