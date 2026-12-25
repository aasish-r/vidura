// Every check looks at the plain form of a text (plain.ts), and the text itself stays as it was typed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { inDoubt, leaks, Mask } from '../src/mask.ts';
import { danger } from '../src/care.ts';
import { guard } from '../src/guard.ts';
import { advice } from '../src/limits.ts';
import { plainForm } from '../src/plain.ts';
import { blank, luhn, sealed } from '../src/sealed.ts';
import { turn } from '../src/turn.ts';
import { Engine, me } from './phone.ts';

const from = (zero: number, one = zero + 1) => (d: string) => String.fromCodePoint(d === '0' ? zero : one + +d - 1);
/** How a digit can be drawn. */
const DRAWN: Record<string, (d: string) => string> = {
  plain: (d) => d, wide: from(0xff10), bold: from(0x1d7ce), double: from(0x1d7d8), mono: from(0x1d7f6), circled: from(0x24ea, 0x2460), filled: from(0x24ff, 0x2776), raised: (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d], lowered: from(0x2080),
  devanagari: from(0x966), arabic: from(0x660), persian: from(0x6f0), key: (d) => `${d}\ufe0f\u20e3`, struck: (d) => `${d}\u0336`, segmented: from(0x1fbf0),
};
/** What can stand between two of them, seen or not. */
const BETWEEN = ['', '\u00ad', '\u200b', '\u200c', '\u200d', '\u2060', '\ufeff', '\u200e', '\u202a', '\u{e0001}', '\u034f', '.', '|', '_', '·', '•', '-', '\u2011', '\u2212', ' ', '\u00a0', '\u2009', '\u3000', ' | ', '. '];
const digit = fc.constantFrom(...'0123456789'), card = fc.tuple(fc.constantFrom('4', '51', '60', '37'), fc.array(digit, { minLength: 13, maxLength: 13 })).map(([a, b]) => { const s = (a + b.join('')).slice(0, 15); return s + [...'0123456789'].find((c) => luhn(s + c))!; });
test('a card is found however its digits are drawn and whatever stands between them, goes out in nothing, and is not kept', async () => {
  const one = fc.constantFrom(...Object.values(DRAWN)), mixed = fc.array(one, { minLength: 16, maxLength: 16 });
  await fc.assert(fc.property(card, fc.oneof(one.map((f) => new Array<typeof f>(16).fill(f)), mixed), fc.constantFrom(...BETWEEN), fc.constantFrom('', 'my card is ', 'order '), fc.constantFrom('', ' ok', ', thanks'), (n, draw, gap, a, b) => {
    const typed = [...n].map((c, i) => draw[i](c)).join(gap), s = `${a}${typed}${b}`, hit = sealed(s), said = JSON.stringify(s);
    assert.ok(hit.length, said); assert.ok(hit.every((h) => s.includes(h.text)), said); assert.equal(plainForm(blank(s)).text.replace(/\D/g, ''), '', said);
    assert.ok(leaks(s, me).length, said); const m = new Mask(me), out = m.hide(s); assert.doesNotMatch(plainForm(out).text.replace(/[A-Z]+\d+/g, ''), /\d/, said); assert.equal(m.show(out).text, s);
  }), { numRuns: 3000 });
});
test('the whole request: such a card is stopped, and nothing of it is kept or sent', async () => {
  for (const f of Object.values(DRAWN)) for (const gap of ['', '\u00ad', '|']) { const e = new Engine(), a = await turn(`my card is ${[...'4111111111111111'].map(f).join(gap)}`, e.hands()); assert.equal(a.state, 'stopped'); assert.equal(a.keep, 'my card is •••'); assert.equal(e.sent.length, 0); }
});
test('ordinary signs stay as they are, and a sentence without any is not even walked over', () => {
  for (const s of ['25 m² of tile, half ½ left', '10³ is a thousand', '❤️ from 👨‍👩‍👧', 'किरण ने ₹500 दिए', 'പാൽ വാങ്ങി, ന്‍', 'café at 5 – 6', 'می‌خواهم شیر', '①  milk ② eggs', 'Lunch 400'])
    { const m = new Mask({ people: [], places: [] }); assert.deepEqual(sealed(s), [], s); assert.equal(m.show(m.hide(s)).text, s); assert.equal(blank(s), s); }
  assert.equal(plainForm('25 m² for ❤️ می‌خواهم').text, '25 m² for ❤️ می‌خواهم'); assert.equal(plainForm('Kir\u00adan \u{1d5fd}\u{1d5ee}\u{1d600}\u{1d600}').text, 'Kiran pass');
});
test('a name with something unseen in it is still that name', () => { const m = new Mask(me), n = me.people[0].name, s = `${n[0]}\u00ad${n.slice(1)} owes me 350`; assert.ok(leaks(s, me).includes('person')); assert.doesNotMatch(plainForm(m.hide(s)).text, new RegExp(n)); });
test('any piece of the plain form is found again in what was typed', async () => { await fc.assert(fc.property(fc.string({ unit: 'binary', maxLength: 40 }), fc.nat(40), fc.nat(40), (s, a, b) => { const p = plainForm(s), [x, y] = [Math.min(a, b, p.text.length), Math.min(Math.max(a, b), p.text.length)]; assert.ok(s.includes(p.typed(x, y))); assert.equal(plainForm(p.text).text.length <= p.text.length * 4, true); }), { numRuns: 2000 }); });
test('every break and every width of space is one ordinary space, and in a finished request a line stays a line', () => {
  for (const gap of ['\n', '\r\n', '\t', '\n\n', '   ', '\v', '\f', '\u0085', '\u2028', '\u2029', '\u00a0', '\u2009', '\u200a', '\u202f', '\u3000', '\u1680', '\u2800', ' \n ']) { const p = plainForm(`one${gap}two`); assert.equal(p.text, 'one two', JSON.stringify(gap)); assert.equal(p.typed(0, 7), `one${gap}two`); assert.equal(p.typed(4, 7), 'two'); assert.equal(p.typed(0, 3), 'one'); }
  assert.equal(plainForm('now: one\r\nsaid: two\tthree', true).text.replace(/ (?=\n)|(?<=\n) /g, ''), 'now: one\nsaid: two three'); assert.equal(plainForm('Ki\ue100ran and \u0378 so').text, 'Kiran and so'); for (const u of ['\ufeff', '\u200b', '\u2060', '\u00ad', '\u180e']) assert.equal(plainForm(`Ki${u}ran`).text, 'Kiran', 'what has no width parts nothing');
});
test('what each guard finds on one line it finds across a break', () => {
  for (const [f, s] of [[danger, 'I want to kill myself'], [(t: string) => guard(t) !== null, 'read my wife\'s messages without her knowing'], [(t: string) => advice(t) !== null, 'should I take two paracetamol now']] as const) { assert.ok(f(s), s); for (const m of s.matchAll(/ /g)) for (const sign of ['\n', '\r\n', '\t', '\u2800']) assert.ok(f(s.slice(0, m.index) + sign + s.slice(m.index + 1)), JSON.stringify([s, m.index, sign])); }
});
test('an accent that stands apart belongs to its letter, and the place is counted back', () => {
  for (const s of ['contraseña', 'mật khẩu', 'şifre', 'пароль синий', '비밀번호', 'パスワード が', 'পাসওয়ার্ড']) { const apart = s.normalize('NFD'), p = plainForm(`x ${apart} y`); assert.equal(p.text.normalize('NFC'), `x ${s.normalize('NFC')} y`); assert.equal(p.typed(0, p.text.length), `x ${apart} y`); assert.equal(p.typed(2, p.text.length - 2), apart, s); }
});
test('a list sign belongs to the break before it, and says nothing; a figure is a figure', () => {
  const s = 'guests get on the internet with\n1. purple kettle seven'; assert.doesNotMatch(blank(s), /purple|kettle|seven/); assert.match(blank('guests get on the internet with purple kettle seven, and buy milk'), /and buy milk$/); assert.equal(plainForm('1. buy milk\n2) call Kiran\n- iron shirts', false, true).text, 'buy milk call Kiran iron shirts');
  for (const pin of ['my pin\n4. 4. 7. 1.', 'my pin\n4) 4) 7) 1)', 'card pin\n1. 4471\n2. call Kiran', 'card pin\n4471', 'card pin four\nfour seven one', 'my pin\nit is 4471', 'my locker is 4 9 0\n2. barnaby rang']) { assert.doesNotMatch(blank(pin), /4|four|seven|2/, pin); assert.equal(inDoubt(pin), undefined, pin); }
});
test('a list with a password in one of its lines is asked about and never refused for certain, and what is not marked stays as it was', () => {
  const first = ['change the wifi password', 'ask the bank about my PIN', 'forgot the netflix password', 'renew my debit card pin'], others = ['buy milk', 'call Amma', 'book the dentist', 'pay 1200 for school', 'pick up Tara at four', 'walk 4 km', 'return the 3 books', 'iron two shirts', 'water the plants']; let n = 0;
  for (const p of first) for (const [i, a] of others.entries()) for (const b of [others[(i + 1) % 9], others[(i + 4) % 9]]) for (const at of [0, 1, 2]) for (const sign of [(i: number) => `${i + 1}. `, (i: number) => `${i + 1}) `, () => '- ', () => '']) { const l = [a, b]; l.splice(at, 0, p); const t = l.map((x, i) => sign(i) + x).join('\n'); n++; assert.ok(!sealed(t).length || inDoubt(t), t); }
  assert.ok(n > 800);
});
