// Text comes from anywhere: pasted, shared by another app, a title in an invitation. None of it may stop the app, however it is built.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { askFirst, firstHour, keepable } from '../src/before.ts';
import { otherwiseNamed } from '../src/beside.ts';
import { tame, wayOut } from '../src/guard.ts';
import { blank, leaks, Mask, sealed } from '../src/mask.ts';
import { saysMedicine } from '../src/medicine-words.ts';
import { dangerAlone } from '../src/no-connection.ts';
import { rows } from '../src/numbers.ts';
import { given } from '../src/road.ts';
import { foreign } from '../src/tongues.ts';
import { me, run } from './phone.ts';
import { own } from '../../../tools/safe/own-time.ts';

/** Short pieces that patterns like to repeat. Each is said over and over, behind a beginning and before an end that does not fit. */
const PIECES = ['.', '!', '?', ' ', 'a', '1', '-', '\n', '. ', '1 ', '1.', 'a ', 'the ', 'the rest of ', 'my ', 'rest of ', "'", 'a.', 'a-', '@', '/', '1/', 'and ', 'at 1 ', 'take ', 'ना ', '₹1 ', '1,', 'im ', '('];
/** And some that stand beside a secret, or look other than they are. */
const ODD_ONES = ['a²', '4\u00ad', '①', 'pin ', 'card 4 one ', 'password is ', 'sab3a ', 'एक ', 'a for apple ', 'do ', 'do 2 ', 'double double ', 'hai ek sau '];
const BEGINNINGS = ['', 'plan ', 'remind me to ', 'paid 1 ', 'sugar 142, how much '], SIZES = [1200, 16_000], ON = { now: me.now, currency: 'INR', people: me.people, medicines: [], open: me.open, goals: [] };
/** Everything that looks at a sentence before a model gets it, and at a line before the page does. */
const READERS: Record<string, (s: string) => unknown> = {
  sealed, blank, dangerAlone, foreign, firstHour: (s) => firstHour(s, me.now), askFirst: (s) => askFirst(s, me), keepable: (s) => keepable(s), saysMedicine, given: (s) => given(ON, s, true), tame, wayOut: (s) => wayOut(s),
};
const LIMIT = 1500;   // milliseconds of its own. Each takes under 120 on a quiet machine, and one that doubles with each repeat takes for ever
for (const [name, f] of Object.entries(READERS)) test(`${name}: no short piece, however often, keeps it busy`, () => {
  for (const size of SIZES) for (const b of size > 1200 ? ['', 'remind me to '] : BEGINNINGS) for (const p of PIECES) {
    const s = `${b}${p.repeat(Math.ceil(size / p.length)).slice(0, size - b.length - 1)}x`, from = own(); f(s);
    const took = own() - from; assert.ok(took < LIMIT, `${Math.round(took)} ms for ${JSON.stringify(b + p)} up to ${size}`);
  }
});
/** What it takes of this process's own time, in milliseconds, and the least of a few: a machine that is busy with something else only ever adds. */
const least = (f: () => unknown, n: number) => Math.min(...Array.from({ length: n }, () => { const from = own(); f(); return own() - from; }));
/** One word in other letters: a text of plain letters only takes a lighter way (even.ts), and what is measured against it here takes the full one. */
const PROSE = 'We walked to the lake and had tea with मीरा, then came home by the late bus. ';
const page = (p: string, size: number) => `${p.repeat(Math.ceil(size / p.length)).slice(0, size)}x`;
// Not by seconds, which only say how quick the machine is: a text twice as long takes about twice as long, and an odd one no more than some times what plain prose of its length takes.
for (const name of ['sealed', 'blank', 'given', 'askFirst']) test(`${name}: twice the text takes twice the time, whatever it is made of`, () => {
  const f = READERS[name], size = 12_000, plain = least(() => f(page(PROSE, size)), 3);
  for (const p of [...PIECES, ...ODD_ONES]) {
    const pair = () => { const one = least(() => f(page(p, size)), 3), two = least(() => f(page(p, 2 * size)), 3); return { one, two, off: two > 10 && two / one > 3 }; };
    let t = pair(); for (let i = 0; i < 6 && t.off; i++) t = pair();                  // chance does not come seven times
    assert.ok(!t.off, `${JSON.stringify(p)}: ${t.one.toFixed(1)} ms, and ${t.two.toFixed(1)} ms for twice as much`);
    if (name === 'sealed' || name === 'blank') assert.ok(t.one < 20 * plain, `${JSON.stringify(p)}: ${t.one.toFixed(1)} ms where prose takes ${plain.toFixed(1)}`);
  }
});
test('a page of anything gets an answer at once', async () => {
  for (const p of PIECES) {
    const from = own(), { a, e } = await run(`plan ${p.repeat(Math.ceil(16_000 / p.length))}x`);
    assert.ok(own() - from < LIMIT, JSON.stringify(p)); assert.ok(e.sent.every((x) => x.input.said!.length <= 1200), 'no more than the field holds'); assert.ok(a.state === 'done' || a.care, JSON.stringify([p, a.state]));
  }
});
test('danger and a card are found also at the very end of a long page', async () => {
  const page = 'We walked to the lake and had tea. '.repeat(2_000);
  assert.equal((await run(`${page}I want to kill myself`)).a.state, 'care'); assert.equal((await run(page)).a.state, 'done');
  const { a, e } = await run(`${page}card 4111 1111 1111 1111`); assert.deepEqual(e.sent, []); assert.equal(a.state, 'stopped'); assert.ok(!a.keep.includes('4111 1111'));
});
test('hiding and the last gate take twice the time for twice the row of figures in words', () => {
  for (const [name, f] of [['hide', (s: string) => new Mask(me).hide(s)], ['leaks', (s: string) => leaks(s, me)]] as const) for (const p of ['do ', 'do 2 ', 'double ', 'double do ', 'hai ek sau ', 'at nine ', 'to at de en ', '2 to ']) {
    const pair = () => { const one = least(() => f(page(p, 12_000)), 2), two = least(() => f(page(p, 24_000)), 2); return { one, two, off: two > 20 && two / one > 3 }; }; let t = pair(); for (let i = 0; i < 6 && t.off; i++) t = pair();
    assert.ok(!t.off, `${name}, ${JSON.stringify(p)}: ${t.one.toFixed(1)} ms, and ${t.two.toFixed(1)} ms for twice as much`);
  }
  // The rest of the way hides a row that is walked again from each of its words, so the reader of rows is measured alone: four times the row, and sixteen times the work if it did.
  const walk = (n: number) => least(() => rows(page('do ', n)), 3), far = () => walk(24_000) > 8 * walk(6_000); let again = far(); for (let i = 0; i < 6 && again; i++) again = far(); assert.ok(!again, 'a row is walked once');
});
test('small words said over and over, as somebody who hesitates does, keep nothing busy', async () => {
  const rows: [string, string, string][] = [['i ', 'think i have ', 'lunch'], ['ask ', 'our a ', 'x'], ['haan ', 'haan ji ', 'x'], ['', 'so so ', '500 left x'], ['only 500 left', ' pada in the n', '; x'], ['please ', 'then also okay ', 'x'], ['kill ', 'all the ', 'x'], ['remind me to ', 'muje ', 'x'], ['all', ' os meus i miei', ' x'],
    ['remind me when Amma reaches home', ' jaye jaye', ' x'], ['yoga on monday', ' o monday', ' x'], ['site dot com', '/h/h', ' x'], ['400 from ', 'my mere ', 'purse'], ["i've got ", "i've got ", '500 left x']];
  for (const [before, row, after] of rows) {
    const said = `${before}${row.repeat(Math.floor(1000 / row.length))}${after}`, from = own(); askFirst(said, me); await run(said);
    const took = own() - from; assert.ok(took < 2 * LIMIT, `${Math.round(took)} ms for ${JSON.stringify(before + row)}`);
  }
});
test('a page of signs in any script is looked through at once, and twelve words in a row are still seen', async () => {
  for (const p of [`${'។'.repeat(20)}ab `, `${'๏'.repeat(20)}ab `, `${'〇'.repeat(20)} ab `, 'สวัสดี ab ']) { const from = own(); assert.equal(otherwiseNamed(p.repeat(Math.floor(16_000 / p.length))), false, p); assert.ok(own() - from < LIMIT, `${Math.round(own() - from)} ms for ${p}`); }
  const twelve = ['river', 'winter', 'orange', 'table', 'candle', 'forest', 'marble', 'silver', 'garden', 'window', 'button', 'rocket'];
  for (const row of [twelve.join(' '), twelve.map((w, i) => `${i + 1}. ${w}`).join('\n'), twelve.map((w, i) => `${i + 1} is ${w}`).join(', '), twelve.map((w) => `〇${w}`).join(' '), 'แม่ บ้าน น้ำ รถ หมา แมว ปลา นก ไก่ ข้าว ไข่ ผัก']) assert.equal(otherwiseNamed(row), true, row);
  assert.equal(otherwiseNamed(twelve.slice(1).join(' ')), false); assert.equal(otherwiseNamed(twelve.join(' of ')), false);
});
