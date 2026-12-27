// The lists compare small letters with small letters, and find what `i` and `u` would find (src/even.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { Even, plainSource, small, smallSource } from '../src/even.ts';

/** Every letter that has another form somewhere. */
const CASED = Array.from({ length: 0x110000 }, (_, p) => p).filter((p) => p < 0xd800 || p > 0xdfff).map((p) => String.fromCodePoint(p)).filter((c) => c.toLowerCase() !== c || c.toUpperCase() !== c || small(c) !== c);
test('every letter keeps its place, and means the same letters as with i and u', () => {
  assert.ok(CASED.length > 2900, String(CASED.length)); const all = CASED.join(''), even = new Map<string, string[]>(); for (const c of CASED) { assert.equal(small(c).length, c.length, c); const k = small(c); even.set(k, [...even.get(k) ?? [], c]); }
  for (const c of CASED) assert.deepEqual([...all.matchAll(new RegExp(c, 'giu'))].map((m) => m[0]), even.get(small(c)), `${c} ${c.codePointAt(0)!.toString(16)}`);
});
test('signs with a meaning stay as they are', () => {
  assert.equal(smallSource(String.raw`(?<Open>\S\D\W\B\P{Lu}\p{Script=Han}\u00DF\k<Open>)[A-Z\-É]\\ABC(?!X)`), String.raw`(?<Open>\S\D\W\B\P{Lu}\p{Script=Han}\u00DF\k<Open>)[a-z\-é]\\abc(?!x)`);
});
test('every sign there is belongs to the same classes as with i and u, but for the four forms of the Greek iota: here they are letters and no marks', () => {
  const all = Array.from({ length: 0x110000 }, (_, p) => p).filter((p) => p < 0xd800 || p > 0xdfff).map((p) => String.fromCodePoint(p)), iota = ['\u0345', '\u0399', '\u03b9', '\u1fbe'], CLASSES: [string, string[]][] = [[String.raw`\p{L}`, []], [String.raw`[^\p{L}]`, []], [String.raw`\p{N}`, []], [String.raw`\P{N}`, []], [String.raw`[\p{L}\p{M}\p{N}]`, []], [String.raw`[^\p{L}\p{M}]`, []], [String.raw`\w`, []], [String.raw`\W`, []], [String.raw`\P{L}`, iota], [String.raw`\p{M}`, iota], [String.raw`[^\p{M}]`, iota]];
  for (const [c, differ] of CLASSES) { const was = new RegExp(c, 'iu'), now = new Even(c, 'iu'); assert.deepEqual(all.filter((x) => was.test(x) !== now.test(x)), differ, c); }
  for (const c of iota) { assert.ok(new Even(String.raw`\p{L}`, 'iu').test(c)); assert.ok(!new Even(String.raw`\P{L}`, 'iu').test(c)); assert.ok(!new Even(String.raw`\p{M}`, 'iu').test(c)); }
});
test('signs that count as plain are no letter, no mark and no figure', () => { for (const c of '₹€£–—‘’“”…•·\ue000\ue001\ue002') assert.doesNotMatch(c, /[\p{L}\p{M}\p{N}\w]/u, c); });
test('the light one asks for a to z where any letter was asked for, and stands back when it does not know', () => {
  assert.equal(plainSource(String.raw`(?<![\p{L}\p{M}\p{N}])a\p{L}{0,3}[^\s\p{L}]\P{L}\p{Nd}`, true), String.raw`(?<![a-z0-9])a[a-z]{0,3}[^\sa-z][^a-z][0-9]`); assert.equal(plainSource(String.raw`[\P{L}x]`, true), undefined); assert.equal(plainSource(String.raw`\p{Extended_Pictographic}`, true), undefined);
});
test('capitals in an expression for any case are refused, and in one that minds the case they work', () => {
  assert.throws(() => new Even(String.raw`\p{Lu}x`, 'iu')); assert.equal(new Even(String.raw`\p{Lu}\p{Ll}+`, 'u').exec('an Abc')?.[0], 'Abc'); assert.equal(new Even(String.raw`\p{Lu}\p{Ll}+`, 'u').exec('an Écu')?.[0], 'Écu');
});
test('an expression of this kind finds the same, at the same place, as typed, whatever way it is asked', async () => {
  const RES = [String.raw`(?<![\p{L}\p{M}\p{N}])(?:pass ?word|Straße|ΟΔΟΣ|şifre\p{L}{0,4}|κωδικ\p{L}+|пароль?\p{L}{0,3}|kort\p{L}{0,3}|İzmir|K2)(?![\p{L}\p{M}])`, String.raw`[^A-Z]\w+É`, String.raw`(card|KARTE)\p{L}* (?:no|NR)`, String.raw`(?<![\p{L}\p{N}])\p{L}{2,4}[\p{M}\p{L}]?[^\p{L}\s]?`, String.raw`[^\p{L}]\p{N}`];
  const bit = fc.oneof(fc.constantFrom('PASSWORD', 'pass word', 'STRASSE', 'straße', 'STRAẞE', 'οδος', 'ΟΔΟΣ', 'ŞİFRE', 'Şifrem', 'ΚΩΔΙΚΟΣ', 'ПАРОЛЬ', 'Korten', 'izmir', 'İZMİR', '\u212a2', 'k2', 'Karte Nr', 'CARDS no', ' ', '. ', '1', 'É', '₹', '–', 'card nr', 'Ab', '42'), fc.constantFrom(...CASED), fc.string({ unit: 'binary', maxLength: 3 }));
  await fc.assert(fc.property(fc.array(bit, { maxLength: 9 }).map((x) => x.join('')), fc.constantFrom(...RES), fc.constantFrom('giu', 'gu'), (s, src, flags) => {
    const was = new RegExp(src, flags), now = new Even(src, flags), of = (r: RegExp) => [...s.matchAll(r)].map((m) => [m.index, ...m]);
    assert.deepEqual(of(now), of(was)); assert.equal(s.replace(now, '#'), s.replace(was, '#')); was.lastIndex = now.lastIndex = 0; assert.equal(now.test(s), was.test(s)); assert.equal(now.lastIndex, was.lastIndex);
  }), { numRuns: 4000 });
});
test('every match in a text is what a plain expression finds, with nothing in it too, and the expression stands where it stood', () => {
  for (const source of ['a*', '', '(?=b)', '\\p{L}+', '(?<!\\p{L})(?:pin|кот)(?!\\p{L})', '\\d+(?: \\d+)*']) for (const flags of ['giu', 'gu']) for (const text of ['', 'a pin, PIN 12 34', 'Кот ab😀b', 'पिन 7', 'baab 1']) {
    const mine = new Even(source, flags); assert.deepEqual([...text.matchAll(mine)].map((m) => [m.index, ...m]), [...text.matchAll(new RegExp(source, flags))].map((m) => [m.index, ...m]), `${source} ${flags} in "${text}"`); assert.equal(mine.lastIndex, 0);
  }
});
