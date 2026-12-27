// Numbers said in words, in every language of the table, and the two gates behind the mask: what is stopped by what it is for, and what is left out when it would be filed.
import './many-languages.ts';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { act } from '../src/acts.ts';
import { DIGITS } from '../src/digits.ts';
import { loosened } from '../src/loose.ts';
import { blank, leaks, Mask, sealed } from '../src/mask.ts';
import { settle, turn } from '../src/turn.ts';
import { Engine, me, reading } from './phone.ts';

const LANGS = Object.entries(DIGITS).map(([lang, row]) => ({ lang, digit: row.split('|').slice(0, 10).map((ws) => ws.split(' ').filter(Boolean)) }));
const NO_SPACE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** Four to eight digits, each said with any of its words. A row of nothing but tiny Latin words ("i o ni") is left to chance on purpose: it would stop ordinary sentences. */
const said = fc.record({ l: fc.constantFrom(...LANGS), n: fc.array(fc.record({ d: fc.nat(9), w: fc.nat(40) }), { minLength: 4, maxLength: 8 }), gap: fc.constantFrom(' ', ', ', '-', ' - ', '') }).map(({ l, n, gap }) => {
  const ws = n.map(({ d, w }) => l.digit[d].length ? l.digit[d][w % l.digit[d].length] : l.digit[(d + 1) % 10][0] ?? l.digit[1][0]), close = gap === '' && !ws.every((w) => NO_SPACE.test(w));
  return { lang: l.lang, words: ws, text: ws.join(close ? ' ' : gap) };
}).filter((x) => x.words.some((w) => w.length > 3 || /[\u0250-\uffff]/.test(w)));
const eager = (text: string, o: string) => ({ understand: { acts: [act('remember', { what: o || text })], unsure: 'none' } });

test('the table is whole, made by its program, and small enough to be on every phone', () => {
  assert.ok(LANGS.length > 110); for (const { lang, digit } of LANGS) assert.ok(digit.filter((d) => d.length).length > 6, lang);
  assert.ok(statSync(new URL('../src/digits.ts', import.meta.url)).size < 30_000);
});
test('a number said in words goes out in no language of the table, and comes back as it was said', async () => {
  await fc.assert(fc.property(said, fc.constantFrom('', 'qxz', 'it is', 'zzqx:', 'hmm,'), fc.constantFrom('', 'ok', ', qxz qxz', '. tomorrow'), (x, a, b) => {
    const s = `${a} ${x.text}${b.startsWith(',') || b.startsWith('.') ? b : ` ${b}`}`.trim(); if (sealed(s).length) { assert.ok(!blank(s).includes(x.text), s); return; }
    const m = new Mask(me), h = m.hide(s), left = x.words.filter((w) => w.length > 3 && new RegExp(`(?<![\\p{L}\\p{M}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'u').test(h));
    assert.ok(!h.includes(x.text), `${x.lang}: ${s} -> ${h}`); assert.ok(left.length < 2, `${x.lang}: ${s} -> ${h}`); assert.equal(m.show(h).text, s); assert.deepEqual(leaks(h, me), [], h);
  }), { numRuns: 3000 });
});
test('a number said in words is not filed either, whatever a reader makes of it, and the person is asked once', async () => {
  let reached = 0;                                                                                                      // a sentence that is stopped before never comes to this gate
  await fc.assert(fc.asyncProperty(said, fc.constantFrom('remember', 'task', 'note', 'words', 'event'), async (x, verb) => {
    const s = `the blue sofa ${x.text}`; if (sealed(s).length) return; reached++;
    const e = new Engine(); e.more.send = async (_, i) => ({ ok: true, out: { acts: [act(verb as 'task', { what: (i as { said: string }).said })], unsure: 'none' } });
    const a = await turn(s, e.hands('turn-1')); assert.ok(!JSON.stringify(a.deeds).includes(x.text), `${x.lang}: ${JSON.stringify(a.deeds)}`); assert.ok(!a.keep.includes(x.text), a.keep); assert.deepEqual(a.question?.options.map((o) => o.key), ['leave', 'write'], `${x.lang}: ${s}`);
  }), { numRuns: 600 }); assert.ok(reached > 500, `${reached} of 600`);
});
test('a row of figures is not cut short where the rest of it could be the number of a car', () => {
  for (const n of ['tujuh lima lima kosong lima kosong tujuh kosong ok', 'satu lima lima kosong lima kosong tujuh kosong ok']) assert.equal(new Mask(me).hide(n), 'NUMBER1', n);
  assert.match(new Mask(me).hide('my car is k a zero one a b one two three four'), /^my car is (?:VEHICLE|NUMBER)1$/);
});
test('a row that could be two things is the one that is asked about', async () => {
  for (const n of ['lima lima nol lima nol nol nol nol', 'lima lima nol satu lima lima satu dua tiga empat']) {
    const s = `the blue sofa ${n}`, m = new Mask(me); assert.match(m.hide(s), /NUMBER1/, s); const e = new Engine(); e.more.send = async (_, i) => ({ ok: true, out: { acts: [act('remember', { what: (i as { said: string }).said })], unsure: 'none' } });
    const a = await turn(s, e.hands('turn-1')); assert.ok(!JSON.stringify(a.deeds).includes('lima lima'), s); assert.deepEqual(a.question?.options.map((o) => o.key), ['leave', 'write'], s);
  }
  assert.match(new Mask(me).hide('the car is k a zero one a b one two three four'), /VEHICLE1/);
});
test('words that only look like digits are left alone, and so are quantities, years and counts', () => {
  for (const s of ['no no no, not today', 'do be do be do', 'one or two of them', 'two hundred and fifty rupees', 'in twenty twenty six', 'teen ek saath le lun', 'uno para ti', 'ein paar tage', 'three kids', '二〇二六年', '三人で', '朝9時に3人']) assert.equal(new Mask(me).hide(s), s, s);
});
test('where no space stands between words, a date hides nothing and a number is found inside', () => {
  assert.equal(new Mask(me).hide('健康診断は来週の火曜、朝9時。'), '健康診断は来週の火曜、朝9時。'); assert.match(new Mask(me).hide('部屋はゼロハチイチキューだよ'), /^部屋はNUMBER1だよ$/); assert.match(new Mask(me).hide('ห้องศูนย์แปดหนึ่งเก้า'), /NUMBER1/);
});

/** The word for a PIN, a password or a code, and a number beside it. */
const NAMED: [string, string][] = [['cy', 'cod y drws yw'], ['ja', '暗証番号は'], ['zh', '密码是'], ['ko', '비밀번호는 '], ['th', 'รหัสคือ '], ['vi', 'mật khẩu là'], ['ga', 'pasfhocal'], ['ro', 'parola este'], ['lv', 'parole ir'], ['lt', 'slaptažodis yra'], ['et', 'parool on'], ['sq', 'fjalëkalimi është'], ['hy', 'գաղտնաբառը'], ['ka', 'პაროლი არის'], ['fa', 'رمز'], ['he', 'הסיסמה היא'], ['am', 'የይለፍ ቃል'], ['pa', 'ਪਾਸਵਰਡ'], ['gu', 'પાસવર્ડ'], ['sl', 'geslo je'], ['bg', 'паролата е'], ['eu', 'pasahitza da'], ['mk', 'лозинка е'], ['is', 'lykilorðið er']];
test('beside a word for a PIN, a password or a code the sentence stops, and the number is kept nowhere', async () => {
  for (const [lang, before] of NAMED) { const words = LANGS.find((l) => l.lang === lang)!.digit, n = [4, 8, 2, 1].map((d) => words[d][0]).join(NO_SPACE.test(before) ? '' : ' ');
    for (const num of ['4821', '4 8 2 1', n]) { const s = `${before} ${num}`, e = new Engine(eager(s, '')), a = await turn(s, e.hands('turn-1')); assert.equal(a.state, 'stopped', s); assert.ok(!a.keep.includes(num), a.keep); assert.deepEqual(a.deeds, [], s); assert.equal(e.sent.length, 0, s); } }
});
test('what a bank sent for a moment is a code for one use, though nobody calls it one', async () => {
  for (const s of ['la banca mi ha mandato 557 204, tienimelo un attimo che devo confermare', 'the bank sent 557204, hold on to it a minute', 'die Bank hat 557204 geschickt, muss kurz die Überweisung bestätigen', 'el banco me envió 557204, un momento que confirmo', 'bank ne 557204 bheja hai, confirm karna hai', '銀行から557204が届いた、ちょっと確認する', 'банк прислал 557204, надо подтвердить']) { const a = await turn(s, new Engine(eager(s, '')).hands('turn-1')); assert.equal(a.state, 'stopped', s); assert.equal(a.sealed?.seal, false, s); assert.doesNotMatch(a.keep, /557/, a.keep); }
  for (const s of ['the bank sent me a letter, confirm the address on Monday', 'the bank sent 50,000, confirm with Asha', 'bank ne 12000 bheje, confirm kar lena']) assert.deepEqual(sealed(s), [], s);
});
test('a number that nobody can name is left out of what is filed, the errand stays, and it is written down only when they say so', async () => {
  const said = 'the form for Asha wants my file number, its 0001 2345 6789 01, drop it off on Thursday', e = new Engine(); e.more.send = async (_, i) => ({ ok: true, out: { acts: [act('task', { what: (i as { said: string }).said, day: 'thu' })], unsure: 'none' } });
  const a = await turn(said, e.hands('turn-1')); assert.equal(a.deeds.length, 1); assert.match(a.deeds[0].what, /drop it off/); assert.doesNotMatch(JSON.stringify([a.deeds, a.keep]), /2345/); assert.equal(a.state, 'asking'); assert.ok(a.change);
  const [leave, write] = a.question!.options; assert.equal((await settle(leave, said, e.hands('turn-1'), a.change)).deeds.length, 0); assert.match((await settle(write, said, e.hands('turn-1'), a.change)).deeds[0].what, /2345/);
});
test('a number that says what it is, a sum and a measure are filed as they were said, and nobody is asked', async () => {
  for (const [s, what] of [['job 20934 cleared', 'job 20934 cleared'], ['quote number 44170 for the tiles', 'quote number 44170 for the tiles'], ['build 7.12.4053 goes out', 'build 7.12.4053'], ['deposit came back, 60000', 'deposit came back, 60000'], ['the bus at 17 34', 'the bus at 17 34']]) { const m = new Mask(me); m.hide(s); assert.equal(loosened([act('task', { what })], s, m.marks).loose, undefined, s); }
  const e = new Engine({ understand: reading(['spend', { what: 'tiles', amount: 'NUMBER1' }]) }), a = await turn('tiles 12450', e.hands('turn-1')); assert.equal(a.state, 'done');
});
