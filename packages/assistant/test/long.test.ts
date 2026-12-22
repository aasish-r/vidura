// Text comes from anywhere: pasted, shared by another app, a title in an invitation. None of it may stop the app, however it is built.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { danger, doubtful } from '../src/care.ts';
import { LONGEST } from '../src/door.ts';
import { limit, parts } from '../src/limits.ts';
import { blank, sealed } from '../src/mask.ts';
import { addressAsked, read, readsAlone } from '../src/reader.ts';
import { ending, hour, shape } from '../src/shapes.ts';
import { fever, lastDay, leftOver } from '../src/told.ts';
import { turn } from '../src/turn.ts';
import { Engine, me, reading } from './phone.ts';

/** Short pieces that patterns like to repeat. Each is said over and over, behind a beginning and before an end that does not fit. */
const PIECES = ['.', '!', '?', ' ', 'a', '1', '-', '\n', '. ', '1 ', '1.', 'a ', 'the ', 'the rest of ', 'my ', 'rest of ', "'", 'a.', 'a-', '@', '/', '1/', 'and ', 'at 1 ', 'take ', 'ना ', '₹1 ', '1,', 'im ', '('];
const BEGINNINGS = ['', 'plan ', 'remind me to ', 'paid 1 '], r = () => reading(['task', { what: 'x' }]);
const READERS: Record<string, (s: string) => unknown> = {
  read: (s) => read(s, { open: me.open.map((o) => o.name), name: 'Meera', address: 'madam', today: me.today }), readsAlone: (s) => readsAlone(s), addressAsked: (s) => addressAsked(s), shape: (s) => shape(s), ending: (s) => ending(s.slice(0, LONGEST)), hour: (s) => hour(s.slice(0, LONGEST)),
  parts: (s) => parts(s.slice(0, LONGEST)), limit: (s) => limit(r(), s.slice(0, LONGEST)), leftOver: (s) => leftOver(r(), s, ''), fever: (s) => fever(r(), s), lastDay: (s) => lastDay(r(), s.slice(0, LONGEST), me.today),
  sealed: (s) => sealed(s), blank: (s) => blank(s), danger: (s) => danger(s), doubtful: (s) => doubtful(s),
};
const LIMIT = 1500;   // milliseconds. Each takes under 120 on a quiet machine, and one that doubles with each repeat takes for ever
for (const [name, f] of Object.entries(READERS)) test(`${name}: no short piece, however often, keeps it busy`, () => {
  for (const size of [340, LONGEST, 16_000]) for (const b of BEGINNINGS) for (const p of PIECES) {
    const s = `${b}${p.repeat(Math.ceil(size / p.length)).slice(0, size - b.length - 1)}x`, from = performance.now(); f(s);
    const took = performance.now() - from; assert.ok(took < LIMIT, `${Math.round(took)} ms for ${JSON.stringify(b + p)} up to ${size}`);
  }
});
test('a page is kept, and nothing in it is taken for a request', async () => {
  for (const p of PIECES) {
    const e = new Engine(), from = performance.now(), a = await turn(`plan ${p.repeat(Math.ceil(16_000 / p.length))}x`, e.hands());
    assert.ok(performance.now() - from < LIMIT, JSON.stringify(p)); assert.equal(e.sent.length, 0); assert.ok(a.state === 'done' || a.care, JSON.stringify([p, a.state]));
  }
});
test('danger and a card are found also at the very end of a long page', async () => {
  const page = 'We walked to the lake and had tea. '.repeat(2_000);
  assert.ok((await turn(`${page}I want to kill myself`, new Engine().hands())).care);
  const a = await turn(`${page}card 4111 1111 1111 1111`, new Engine().hands()); assert.equal(a.state, 'stopped'); assert.ok(!a.keep.includes('4111 1111'));
});
