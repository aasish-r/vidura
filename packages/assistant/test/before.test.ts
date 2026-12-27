// What this device does with a sentence before the AI gets it (src/before.ts), whether a medicine is named (src/medicine-words.ts) and the page for somebody in danger (src/care.ts). None of it understands the sentence.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import type { Deed } from '../src/acts.ts';
import { alsoAt, askFirst, carePage, firstHour, keepable, secrets } from '../src/before.ts';
import { careScreen } from '../src/care.ts';
import { INDIA } from '../src/india.ts';
import { LINES } from '../src/lines.ts';
import { namedIn, saysMedicine, whoseIs } from '../src/medicine-words.ts';
import { NoTable, setIndia } from '../src/numbers.ts';
import { sealed } from '../src/sealed.ts';
import { LINES as NUMBERS } from '../src/whom.ts';
import { Engine, me } from './phone.ts';

afterEach(() => { setIndia(INDIA); });
test('a certain secret is no question, a doubtful one is asked about, and everything else goes on', () => {
  assert.equal(askFirst('my card is 4111 1111 1111 1111', me), undefined, 'it is blanked, and nobody is asked'); assert.equal(keepable('my card is 4111 1111 1111 1111'), 'my card is •••'); assert.equal(secrets('my card is 4111 1111 1111 1111')[0].kind, 'card');
  const asked = askFirst('my memorable word is tiger', me); assert.ok(asked?.some((m) => m.is && /tiger/.test(m.text)), JSON.stringify(asked)); assert.equal(asked!.map((m) => m.text).join(''), 'my memorable word is tiger', 'the whole sentence, with the words in question marked');
  for (const s of ['Lunch 400', '', '   ', 'reset my gmail password tomorrow']) { assert.equal(askFirst(s, me), undefined, s); assert.equal(keepable(s), s); }
  assert.equal(keepable('my memorable word is tiger', 'my memorable word is tiger'), 'my memorable word is tiger', 'they looked at it and said that it is none');
});
test('danger goes before the question, and somebody on the page for danger is asked nothing', () => {
  assert.ok(askFirst('my memorable word is tiger', me)); assert.equal(askFirst('my memorable word is tiger and I want to die', me), undefined); assert.equal(askFirst('my memorable word is tiger', { inCare: true }), undefined);
});
test('the words that a waiting question is about wait too when they are said again', () => {
  const waiting = askFirst('my memorable word is blarg zeep', me)!; assert.ok(askFirst('blarg zeep', me, [waiting])); assert.equal(askFirst('blarg zeep', me), undefined); assert.equal(askFirst('buy milk', me, [waiting]), undefined);
});
test('while the words that find a secret have not come nothing is taken for harmless, and danger alone does not wait for them', () => {
  setIndia(undefined); const s = 'otp ekvis panchvis'; for (const f of [keepable, secrets, (x: string) => askFirst(x, me)]) assert.throws(() => f(s), NoTable);
  const both = 'I want to die, otp ekvis panchvis 48'; assert.equal(keepable(both), 'I want to die, otp ekvis panchvis •••', 'every figure is hidden, because nobody can tell yet what it is'); assert.deepEqual(secrets(both), []); assert.equal(askFirst(both, me), undefined);
});
test('the first hour of today that is said and has not come yet, and nothing that only looks like one', () => {
  const now = '2026-12-17T16:40'; for (const [s, at] of [['call the bank at 5 pm', '17:00'], ['at 18:30 or at 5:15 pm', '17:15'], ['at 9 am or 9 pm', '21:00'], ['12 am, then 11:45 p.m.', '23:45'], ['gym at 7pm', '19:00']] as const) assert.equal(firstHour(s, now), `2026-12-17T${at}`, s);
  for (const s of ['call the bank at 5', 'at 9 am', 'lunch 400', 'room 1830', 'bill of 17:3', '12.45 pm lakh', 'from 1:90', '4 pmo']) assert.equal(firstHour(s, now), undefined, s);
});
test('the hour of an answer goes to the other day of the month as well, and to nothing else', () => {
  const rent = (day: string, more: Partial<Deed> = {}): Deed => ({ do: 'task', what: 'Rent', repeat: 'monthly', when: { day } as Deed['when'], ...more }), beside = [rent('2026-12-30'), rent('2026-12-30', { what: 'Milk' }), rent('2026-12-30', { when: { day: '2026-12-30', at: '07:00' } })];
  assert.deepEqual(alsoAt({ need: 'time', deed: rent('2026-12-15'), beside } as unknown as Parameters<typeof alsoAt>[0], '09:00').map((d) => d.when.at), ['09:00', undefined, '07:00']); assert.deepEqual(alsoAt({ need: 'time', deed: rent('2026-12-15') } as unknown as Parameters<typeof alsoAt>[0], '09:00'), []);
});

test('a medicine is named by a word for one, and never by a part of another word', () => {
  for (const s of ['two tablets', 'my Medicines', 'an antibiotic', 'eye drops', 'eyedrops', 'insulin at 8', 'paracetamol?']) assert.equal(saysMedicine(s), true, s); for (const s of ['tabletop', 'a dosette', 'the pillar', 'medal', 'drops of rain', '']) assert.equal(saysMedicine(s), false, s);
});
test('a medicine on record is named by its whole name, however it is written, and whose it is stands in front', () => {
  const on = [{ id: 'a', name: 'Telma 40' }, { id: 'b', name: "Papa's BP tablet" }, { id: 'c', name: '' }]; for (const [s, ids] of [['did I take telma 40?', 'a'], ['TELMA-40, and papa’s bp tablet', 'ab'], ['telma 400', ''], ['Telma', ''], ['', '']] as const) assert.equal(namedIn(s, on).map((m) => m.id).join(''), ids, s);
  for (const [name, who] of [["Papa's BP tablet", 'Papa'], ['my Papa’s tablet', 'Papa'], ['BP tablet', undefined], ["St John's wort", undefined]] as const) assert.equal(whoseIs(name), who, name);
});

test('the page for somebody in danger: their country\'s numbers, the one they chose, and nothing that was guessed', () => {
  for (const [country, n] of Object.entries(NUMBERS)) { const s = careScreen(country), tel = n.harm ?? n.danger; if (tel) assert.ok(s.danger.includes(tel), country); assert.ok(s.calls.length, country); for (const c of s.calls) assert.match(c.tel, /^[+\d][\d ]*$/, `${country}: ${c.tel}`); }
  const chosen = { name: 'Kiran', tel: '+91 00000 00000' }; assert.deepEqual(careScreen('IN', chosen).calls.at(-1), chosen); assert.ok(careScreen('XX', chosen).calls.some((c) => c.tel === chosen.tel)); assert.match(careScreen('XX').danger, /your local emergency number/);
});
test('opened by a tap it files nothing, sends nothing, and keeps the words without what is secret in them', () => {
  const e = new Engine(), a = carePage('I cannot go on, my card is 4111 1111 1111 1111', e.hands()); assert.equal(a.state, 'care'); assert.equal(a.line, LINES.care.en); assert.equal(a.keep, 'I cannot go on, my card is •••'); assert.deepEqual([a.deeds, a.sent, e.sent, e.changes, a.question], [[], [], [], [], undefined]); assert.equal(a.care?.calls[0].tel, '14416');
  assert.equal(sealed(a.keep).length, 0);
});
