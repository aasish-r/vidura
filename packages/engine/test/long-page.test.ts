// What is pasted into the bar or said over and over is answered in the time of its length, whatever it is made of.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from './ai.ts';
import { own } from '../../../tools/safe/own-time.ts';

const LIMIT = 5000;
// The longest one is there for the planted fault: what looks again from every letter takes 15 seconds for it and not 1.4, and for a page of 16,000 not yet one second more.
test('a page of signs is answered at once', async () => {
  for (const [p, long] of [['๏ ', 16_000], ['“', 16_000], ['k̀', 16_000], ['“', 64_000]] as const) { const e = createEngine({ clock: () => Date.parse('2026-12-28T09:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }), text = p.repeat(Math.floor(long / p.length)), from = own(); await e.say(text); assert.ok(own() - from < LIMIT, `${Math.round(own() - from)} ms for ${p}`); }
});
