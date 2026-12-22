// Every check looks at the plain form of a text (plain.ts), and the text itself stays as it was typed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { leaks, Mask } from '../src/mask.ts';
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
