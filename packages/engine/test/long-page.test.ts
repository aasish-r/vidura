// What is pasted into the bar or said over and over is answered in the time of its length, whatever it is made of.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { own } from '../../../tools/safe/own-time.ts';
import { createEngine } from '../src/host.ts';
import { begun } from './begun.ts';

const LIMIT = 5000;
// The short sentence comes first, as in life. A pattern that has met one is walked slowly from then on, and without it this test would see a tenth of the time.
test('a page of signs is answered at once', async () => {
  const e = createEngine({ clock: () => Date.parse('2026-12-28T09:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }); await e.say('Call Kiran at 6 pm');
  for (const p of ['“', '๏ ']) { const from = own(); await e.say(p.repeat(Math.floor(16_000 / p.length))); assert.ok(own() - from < LIMIT, `${Math.round(own() - from)} ms for ${p}`); }
});
test('thanks said many times beside a look are answered at once, and the look is drawn again', async () => {
  const l = await begun(false), id = (await l.say('Take on the choir newsletter, due 8 January')).id, from = own();
  await l.say(`${'Thank you '.repeat(27)}for the cake`, [], id); assert.ok((await l.see(id)).line); assert.ok(own() - from < LIMIT, `${Math.round(own() - from)} ms`);
});
