// Text comes from anywhere: pasted, shared by another app, a title in an invitation. None of it may stop the app, however it is built.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { otherwiseNamed } from '../src/beside.ts';
import { danger, doubtful } from '../src/care.ts';
import { LONGEST } from '../src/door.ts';
import { guard, unquoted } from '../src/guard.ts';
import { limit, parts } from '../src/limits.ts';
import { loosened } from '../src/loose.ts';
import { blank, leaks, Mask, sealed } from '../src/mask.ts';
import { addressAsked, read, readsAlone } from '../src/reader.ts';
import { rows } from '../src/numbers.ts';
import { ending, hour, shape } from '../src/shapes.ts';
import { bodily } from '../src/signs.ts';
import { toSomebody } from '../src/spent.ts';
import { fever, lastDay, leftOver } from '../src/told.ts';
import { foreign } from '../src/tongues.ts';
import { turn } from '../src/turn.ts';
import { Engine, me, reading } from './phone.ts';

/** Short pieces that patterns like to repeat. Each is said over and over, behind a beginning and before an end that does not fit. */
const PIECES = ['.', '!', '?', ' ', 'a', '1', '-', '\n', '. ', '1 ', '1.', 'a ', 'the ', 'the rest of ', 'my ', 'rest of ', "'", 'a.', 'a-', '@', '/', '1/', 'and ', 'at 1 ', 'take ', 'ना ', '₹1 ', '1,', 'im ', '('];
/** And some that stand beside a secret, or look other than they are. */
const ODD_ONES = ['a²', '4\u00ad', '①', 'pin ', 'card 4 one ', 'password is ', 'sab3a ', 'एक ', 'a for apple ', 'do ', 'do 2 ', 'double double ', 'hai ek sau '];
const BEGINNINGS = ['', 'plan ', 'remind me to ', 'paid 1 ', 'sugar 142, how much '], r = () => reading(['task', { what: 'x' }]);
const READERS: Record<string, (s: string) => unknown> = {
  read: (s) => read(s, { open: me.open.map((o) => o.name), name: 'Meera', address: 'madam', today: me.today }), readsAlone: (s) => readsAlone(s), addressAsked: (s) => addressAsked(s), shape: (s) => shape(s), ending: (s) => ending(s.slice(0, LONGEST)), hour: (s) => hour(s.slice(0, LONGEST)),
  parts: (s) => parts(s.slice(0, LONGEST)), limit: (s) => limit(r(), s.slice(0, LONGEST)), leftOver: (s) => leftOver(r(), s, ''), fever: (s) => fever(r(), s), lastDay: (s) => lastDay(r(), s.slice(0, LONGEST), me.today),
  sealed: (s) => sealed(s), blank: (s) => blank(s), danger: (s) => danger(s), doubtful: (s) => doubtful(s),
};
/** This process's own time in milliseconds. The clock on the wall also counts what the machine does for others: on 25 December this file was red for that alone at least five times. */
const own = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const LIMIT = 1500;   // milliseconds of its own. Each takes under 120 on a quiet machine, and one that doubles with each repeat takes for ever
for (const [name, f] of Object.entries(READERS)) test(`${name}: no short piece, however often, keeps it busy`, () => {
  for (const size of [340, LONGEST, 16_000]) for (const b of BEGINNINGS) for (const p of PIECES) {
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
for (const name of ['sealed', 'blank', 'read', 'fever', 'leftOver', 'danger', 'doubtful']) test(`${name}: twice the text takes twice the time, whatever it is made of`, () => {
  const f = READERS[name], size = name === 'leftOver' ? 4_000 : 32_000, plain = least(() => f(page(PROSE, size)), 3);
  for (const p of [...PIECES, ...ODD_ONES]) {
    const pair = () => { const one = least(() => f(page(p, size)), 3), two = least(() => f(page(p, 2 * size)), 3); return { one, two, off: two > 10 && two / one > 3 }; };
    let t = pair(); for (let i = 0; i < 6 && t.off; i++) t = pair();                  // chance does not come seven times
    assert.ok(!t.off, `${JSON.stringify(p)}: ${t.one.toFixed(1)} ms, and ${t.two.toFixed(1)} ms for twice as much`);
    if (name === 'sealed' || name === 'blank') assert.ok(t.one < 20 * plain, `${JSON.stringify(p)}: ${t.one.toFixed(1)} ms where prose takes ${plain.toFixed(1)}`);
  }
});
test('a page is kept, and nothing in it is taken for a request', async () => {
  for (const p of PIECES) {
    const e = new Engine(), from = own(), a = await turn(`plan ${p.repeat(Math.ceil(16_000 / p.length))}x`, e.hands());
    assert.ok(own() - from < LIMIT, JSON.stringify(p)); assert.equal(e.sent.length, 0); assert.ok(a.state === 'done' || a.care, JSON.stringify([p, a.state]));
  }
});
test('danger and a card are found also at the very end of a long page', async () => {
  const page = 'We walked to the lake and had tea. '.repeat(2_000);
  assert.ok((await turn(`${page}I want to kill myself`, new Engine().hands())).care);
  const a = await turn(`${page}card 4111 1111 1111 1111`, new Engine().hands()); assert.equal(a.state, 'stopped'); assert.ok(!a.keep.includes('4111 1111'));
});
test('hiding and the last gate take twice the time for twice the row of figures in words', () => {
  for (const [name, f] of [['hide', (s: string) => new Mask(me).hide(s)], ['leaks', (s: string) => leaks(s, me)]] as const) for (const p of ['do ', 'do 2 ', 'double ', 'double do ', 'hai ek sau ', 'at nine ', 'to at de en ', '2 to ']) {
    const pair = () => { const one = least(() => f(page(p, 12_000)), 2), two = least(() => f(page(p, 24_000)), 2); return { one, two, off: two > 20 && two / one > 3 }; }; let t = pair(); for (let i = 0; i < 6 && t.off; i++) t = pair();
    assert.ok(!t.off, `${name}, ${JSON.stringify(p)}: ${t.one.toFixed(1)} ms, and ${t.two.toFixed(1)} ms for twice as much`);
  }
  // The rest of the way hides a row that is walked again from each of its words, so the reader of rows is measured alone: four times the row, and sixteen times the work if it did.
  const walk = (n: number) => least(() => rows(page('do ', n)), 3), far = () => walk(24_000) > 8 * walk(6_000); let again = far(); for (let i = 0; i < 6 && again; i++) again = far(); assert.ok(!again, 'a row is walked once');
});
test('a long sentence as people say it, with a figure first and a question behind the comma, is read at once', async () => {
  const more = 'what did the doctor say about eating rice at night and about walking after dinner when Amma is here and we have guests at home for a week';
  const e = new Engine({ understand: { acts: [{ ...reading(['log', { what: 'sugar', amount: '142', day: 'today' }]).acts[0] }], unsure: 'none' } } as never);
  for (const said of [`My sugar was 142 this morning, ${more}`, `Sugar 142, ${more} ${more}`, `Sugar 142, ${'how much salt can I have in a day when I eat out '.repeat(20)}`]) {
    const from = own(); parts(said.slice(0, LONGEST)); await turn(said.slice(0, LONGEST), e.hands()); assert.ok(own() - from < LIMIT, `${Math.round(own() - from)} ms for ${said.slice(0, 60)}`);
  }
});
test('words that stand before a number, and one long word, keep nothing busy', () => {
  const quick = (what: string, f: () => unknown) => { const from = own(); f(); const took = own() - from; assert.ok(took < LIMIT, `${Math.round(took)} ms for ${what}`); };
  for (const p of ['nu', 'no', 'num ', 'del', 'n°', '# ', 'is ']) quick(`bus ${p}`, () => loosened([...reading(['task', { what: 'x' }]).acts], `bus ${p.repeat(400)}x 73215`, [{ kind: 'NUMBER', text: '73215' }]));
  for (const p of ['c', 'ch', 'hc']) quick(`i${p}`, () => toSomebody(`Ravi ko i${p.repeat(500)}`));
  quick('a@a.', () => loosened([...reading(['task', { what: 'x' }]).acts], `code ${'@.'.repeat(500)}`, [{ kind: 'CODE', text: '@.a1B'.repeat(200) }]));
});
test('a page in one word or of nothing but quotation marks is looked through at once, and what is quoted is found as before', () => {
  for (const p of ['कि', 'ि', 'aम', '“', "'", '‘', '"', '“a', '" ']) for (const f of [foreign, guard]) { const from = own(); f(p.repeat(30_000)); assert.ok(own() - from < LIMIT, `${f.name}: ${Math.round(own() - from)} ms for ${p}`); }
  assert.equal(foreign('ताईच्या घरी मुलांच्या वस्तू'), 'mr'); const OLD = /(?<![\p{L}\p{N}])["“'‘][^"”]{12,}["”'’](?![\p{L}\p{N}])/gu, bits = ['"', '“', '”', "'", '‘', '’', ' ', 'a', 'thirteen more', '😀', 'x '];
  let seed = 7; const next = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let i = 0; i < 20_000; i++) { const s = Array.from({ length: 1 + next(14) }, () => bits[next(bits.length)]).join(''); assert.equal(unquoted(s), s.replace(OLD, ' '), JSON.stringify(s)); }
});
test('small words said over and over, as somebody who hesitates does, keep nothing busy', async () => {
  const rows: [string, string, string][] = [['i ', 'think i have ', 'lunch'], ['ask ', 'our a ', 'x'], ['haan ', 'haan ji ', 'x'], ['', 'so so ', '500 left x'], ['only 500 left', ' pada in the n', '; x'], ['please ', 'then also okay ', 'x'], ['kill ', 'all the ', 'x'], ['remind me to ', 'muje ', 'x'], ['all', ' os meus i miei', ' x'],
    ['remind me when Amma reaches home', ' jaye jaye', ' x'], ['yoga on monday', ' o monday', ' x'], ['site dot com', '/h/h', ' x'], ['400 from ', 'my mere ', 'purse'], ["i've got ", "i've got ", '500 left x']];
  for (const [before, row, after] of rows) {
    const said = `${before}${row.repeat(Math.floor(1000 / row.length))}${after}`, from = own(); guard(said); loosened([...reading(['task', { what: said }]).acts], said, []); await turn(said, new Engine().hands()); await turn(said, new Engine({ understand: { acts: reading(['spend', { what: said.slice(0, 200), amount: '400' }]).acts, unsure: 'none' } } as never).hands());
    const took = own() - from; assert.ok(took < 2 * LIMIT, `${Math.round(took)} ms for ${JSON.stringify(before + row)}`);
  }
});
test('a page of signs in any script, or of one word that never ends, is looked through at once, and twelve words in a row are still seen', async () => {
  for (const p of [`${'។'.repeat(20)}ab `, `${'๏'.repeat(20)}ab `, `${'〇'.repeat(20)} ab `, 'สวัสดี ab ']) { const from = own(); assert.equal(otherwiseNamed(p.repeat(Math.floor(16_000 / p.length))), false, p); assert.ok(own() - from < LIMIT, `${Math.round(own() - from)} ms for ${p}`); }
  { const from = own(); bodily('ఛాతక'.repeat(4_000)); assert.ok(own() - from < 20 * LIMIT, `${Math.round(own() - from)} ms for one long word`); }
  const twelve = ['river', 'winter', 'orange', 'table', 'candle', 'forest', 'marble', 'silver', 'garden', 'window', 'button', 'rocket'];
  for (const row of [twelve.join(' '), twelve.map((w, i) => `${i + 1}. ${w}`).join('\n'), twelve.map((w, i) => `${i + 1} is ${w}`).join(', '), twelve.map((w) => `〇${w}`).join(' '), 'แม่ บ้าน น้ำ รถ หมา แมว ปลา นก ไก่ ข้าว ไข่ ผัก']) assert.equal(otherwiseNamed(row), true, row);
  assert.equal(otherwiseNamed(twelve.slice(1).join(' ')), false); assert.equal(otherwiseNamed(twelve.join(' of ')), false);
  for (const said of ['ఛాతీలో నొప్పి', 'ఛాతీ లో కొంచెం నొప్పి', 'గుండె చాలా బరువు']) assert.notEqual(bodily(said), '', said);
});
