// Every sentence Vidura says by itself, read against the rules in docs/design/voice.md that a machine can check.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { careScreen, LINES as NUMBERS } from '../src/care.ts';
import { WISH_LINES } from '../src/wish-lines.ts';
import { count, fillAddress, say, tongue } from '../src/lines.ts';
import { COSTS } from '../src/choice-lines.ts';
import { LINES } from './phone.ts';
import { LAB_WORDS } from '../src/lab-words.ts';
import { PLACE_LINES } from '../src/place-lines.ts';
import { SHELF_LINES } from '../src/shelf-lines.ts';
import { UNSAID } from '../src/lines-unsaid.ts';

type Entry = { en: string; hi?: string };
const wishes = Object.fromEntries(Object.entries(WISH_LINES).map(([k, [en, hi]]) => [k, { en, hi }]));
const all = Object.entries({ ...LINES, ...UNSAID, ...COSTS, ...PLACE_LINES, ...LAB_WORDS, ...SHELF_LINES, ...wishes } as Record<string, Entry>).flatMap(([key, e]) => [{ key, lang: 'en', text: e.en }, ...(e.hi ? [{ key, lang: 'hi', text: e.hi }] : [])]);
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
  for (const l of all) { const own = /^untold(Bare)?$/.test(l.key); if (own) assert.equal(l.text.split(';').length, 2, l.key); assert.deepEqual(wrong(own ? l.text.replace(';', ',') : l.text), [], `${l.key} (${l.lang}): ${l.text}`); }
  assert.equal(all.filter((l) => l.lang === 'en' && /\bsorry\b/i.test(l.text)).length, 1, 'sorry is said once, for a death');
});
test('the rules can fail', () => {
  for (const t of ['Well done!', 'You should rest.', 'Kept; moved.', 'Yes, madam, {, address}.', 'It fits — maybe.', 'One. Two. Three. Four.']) assert.ok(wrong(t).length, t);
});
test('bad news, health, money trouble, our own mistakes and care never carry an address', () => {
  const plain = ['care', 'careKept', 'careJoke', 'careNobodyTold', 'corrected', 'correctedMove', 'rereadChanged', 'wrongFact', 'ifYes', 'ifNo', 'moneyReturned', 'dayDeath', 'dayBad', 'dayShortNight', 'meaning', 'medicine', 'reading', 'happened', 'taken', 'twoSay', 'mustNot', 'mustNotAlso', 'noAllergyTold', 'noneSeen', 'noneSeenYou', 'noneSeenBare', 'bellAsks', 'twoCalled', 'correctedSelf', 'correctedPart', 'notMarked', 'notDueYet', 'failed', 'offline', 'slow', 'resting', 'readingsUsed', 'secretCaught', 'sealedCaught', 'guessWrong', 'guessBack', 'youOwe', 'forgotten', 'forgetForGood', 'forgetEverything', 'shutOut', 'back'];
  for (const k of plain) for (const l of all.filter((x) => x.key === k)) assert.doesNotMatch(l.text, /address/i, k);
});
test('a Hinglish line asks for the same words as the English one', () => {
  const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  for (const [k, e] of Object.entries({ ...LINES, ...UNSAID, ...COSTS, ...PLACE_LINES, ...LAB_WORDS } as Record<string, Entry>)) if (e.hi) for (const s of slots(e.hi).split(',').filter(Boolean)) assert.ok(slots(e.en).includes(s), `${k}: ${s}`);
});
test('confirmations exist in Hinglish, and none of them marks a gender', () => {
  for (const k of ['kept', 'thing', 'several', 'money', 'moved', 'done', 'dropped', 'undone', 'corrected', 'offline', 'howMuch', 'whichDay', 'care', 'medicine', 'sealedCaught'] as const) assert.ok((LINES[k] as Entry).hi, k);
  for (const l of all.filter((x) => x.lang === 'hi')) assert.doesNotMatch(l.text, /\b(main .*sakt[ai]|karunga|karungi|raha hoon|rahi hoon|rakhunga|rakhungi|karti|karta|chahta|chahti|deta hoon|deti hoon)\b/i, l.key);
});
test('the address goes in once, cleanly, or not at all', () => {
  assert.equal(say('moved', { thing: 'The review', when: 'Saturday' }, { address: 'madam' }), 'The review is now Saturday, madam.');
  assert.equal(say('fitsFree', {}, { address: '' }), 'There is time for it.');
  assert.equal(say('firstSay', {}, { address: 'sir' }), 'Sir, then. What should I keep an eye on? One thing is enough, or everything at once.');
  assert.equal(fillAddress('{address}, it fits, {address}, today.', 'sir'), 'sir, it fits today.');
  assert.equal(say('several', { n: count(3, 'hi') }, { address: 'Kaku', lang: 'hi' }), 'Teen cheezein, sab rakh li, Kaku.');
  assert.equal(say('goalNoAmount', { thing: 'Goa' }, { address: '' }), 'Goa. How much would it take?');
});
test('the answer comes in the language of the sentence', () => {
  for (const s of ['kal ka meeting shift kar do', 'aaj 200 ka khana', 'मुझे याद दिलाना']) assert.equal(tongue(s), 'hi', s);
  for (const s of ['Paid 600 for dinner', 'Move the review to Saturday', 'do the dishes']) assert.equal(tongue(s), 'en', s);
});
test('the care screen: fixed, with a number only where one was checked', () => {
  const india = careScreen('IN', { name: 'Kiran', tel: '+91 00000 00000' });
  assert.deepEqual(india.calls.map((c) => c.tel), ['14416', '+91 00000 00000']); assert.match(india.danger, /112/);
  const other = careScreen('XX'); assert.deepEqual(other.calls.map((c) => [c.name, c.tel]), [['European Union, India', '112'], ['United States, Canada, Mexico', '911'], ['United Kingdom', '999']], 'no country: the likely numbers, by name'); assert.match(other.danger, /local emergency number/);
  for (const n of Object.values(NUMBERS)) { assert.match(n.checked, /^\d{4}-\d\d-\d\d$/); assert.ok(n.source.every((s) => s.startsWith('https://'))); }
  assert.deepEqual(wrong(`${india.danger} ${india.stay}`), []);
});
test('what nothing says is in no file of the app, and has no name that a line of the app has', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), src = new URL('../src/', import.meta.url); assert.deepEqual(Object.keys(UNSAID).filter((k) => k in LINES || k in COSTS), []);
  for (const f of readdirSync(src).filter((x) => x.endsWith('.ts') && x !== 'lines-unsaid.ts')) assert.ok(!readFileSync(new URL(f, src), 'utf8').includes('lines-unsaid'), f);
});
