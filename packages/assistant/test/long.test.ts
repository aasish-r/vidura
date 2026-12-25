// Text comes from anywhere: pasted, shared by another app, a title in an invitation. None of it may stop the app, however it is built.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { danger, doubtful } from '../src/care.ts';
import { LONGEST } from '../src/door.ts';
import { limit, parts } from '../src/limits.ts';
import { blank, leaks, Mask, sealed } from '../src/mask.ts';
import { addressAsked, read, readsAlone } from '../src/reader.ts';
import { rows } from '../src/numbers.ts';
import { ending, hour, shape } from '../src/shapes.ts';
import { fever, lastDay, leftOver } from '../src/told.ts';
import { turn } from '../src/turn.ts';
import { Engine, me, reading } from './phone.ts';

/** Short pieces that patterns like to repeat. Each is said over and over, behind a beginning and before an end that does not fit. */
const PIECES = ['.', '!', '?', ' ', 'a', '1', '-', '\n', '. ', '1 ', '1.', 'a ', 'the ', 'the rest of ', 'my ', 'rest of ', "'", 'a.', 'a-', '@', '/', '1/', 'and ', 'at 1 ', 'take ', 'ना ', '₹1 ', '1,', 'im ', '('];
/** And some that stand beside a secret, or look other than they are. */
const ODD_ONES = ['a²', '4\u00ad', '①', 'pin ', 'card 4 one ', 'password is ', 'sab3a ', 'एक ', 'a for apple ', 'do ', 'do 2 ', 'double double ', 'hai ek sau '];
const BEGINNINGS = ['', 'plan ', 'remind me to ', 'paid 1 '], r = () => reading(['task', { what: 'x' }]);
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
