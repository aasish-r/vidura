// The gentle tone: what it does over its minute, that the file on the phone is that minute and no more, and that an open page begins and ends it. Nobody hears anything here: it is measured.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { type TestContext, test } from 'node:test';
import { ringer } from '../src/ringer.ts';
import { LASTS, round, swell, TONE } from '../src/tone.ts';
import { BOWL, BREATH, whole } from '../../../apps/android/tone.ts';

const RATE = 8000, loud = (a: Float32Array, from: number, to: number) => { let n = 0; for (let i = from * RATE; i < to * RATE; i++) n += a[i] ** 2; return Math.sqrt(n / ((to - from) * RATE)); };
test('each of the three begins softly, grows, is never too loud for the phone, and ends within the minute without a click', () => {
  for (const p of [BOWL, TONE, BREATH]) {
    const a = whole(p, RATE), steps = [0, 12, 24, 36].map((s) => loud(a, s, s + 12)); assert.ok(a.length / RATE < 60); assert.ok(steps.every((x, i) => !i || x > steps[i - 1]), `it grows: ${steps}`); assert.ok(steps[3] > 4 * steps[0]); assert.ok(loud(a, 0, 4) > 0.005, 'and is there from the start');
    let most = 0, jump = 0; for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i])); assert.ok(most <= 0.9 && most > 0.8); assert.ok(Math.abs(a[0]) < 0.001 && Math.abs(a.at(-1)!) < 0.001);
    // Where the phrase begins again there is no larger step than inside it.
    const one = round(p, RATE); for (let i = 1; i < one.length; i++) jump = Math.max(jump, Math.abs(one[i] - one[i - 1])); assert.ok(Math.abs(one[0] - one.at(-1)!) <= jump);
  }
  assert.equal(swell(-1), 0); assert.equal(swell(LASTS), 0); assert.ok(swell(40) === 1);
});
test('the file that the phone plays lasts as long as the tone, and not a second more: nothing else would stop it', () => {
  const f = readFileSync(new URL('../../../apps/android/app/src/main/res/raw/reminder.ogg', import.meta.url)), first = f.indexOf('\x01vorbis', 0, 'latin1'), rate = f.readUInt32LE(first + 12), last = f.lastIndexOf('OggS', undefined, 'latin1');
  assert.ok(first > 0 && f.length < 300_000, `${f.length} bytes`); assert.ok(Math.abs(Number(f.readBigUInt64LE(last + 6)) / rate - LASTS) < 0.1); assert.ok(LASTS <= 60); assert.ok(!f.includes('LOOPSTART'), 'Android goes round for ever where a file says so');
});

/** A browser's own sound, written down and not heard. */
function played(t: TestContext, state = 'running') {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 }); const on = new Set<object>(); let closed = 0, begun = 0;
  const make = () => {
    const begins = Date.now(), c = { state, sampleRate: RATE, get currentTime() { return (Date.now() - begins) / 1000; }, destination: {}, resume: async () => {}, close: async () => { c.state = 'closed'; closed++; on.clear(); }, createBuffer: () => ({ copyToChannel() {} }), createGain: () => ({ gain: { setValueCurveAtTime() {} }, connect: (x: object) => x }),
      createBufferSource: () => { const s = { onended: undefined as (() => void) | undefined, connect: (x: object) => x, start: () => { begun++; on.add(s); }, stop: (at?: number) => { const ends = () => { if (on.delete(s)) s.onended?.(); }; if (at === undefined) ends(); else setTimeout(ends, at * 1000 - c.currentTime * 1000); } }; return s; } };
    return c as unknown as AudioContext;
  };
  return { ring: ringer(make), sounds: () => on.size, begun: () => begun, closed: () => closed };
}
test('an open page plays it once for two at one minute, and it ends at any answer', async (t) => {
  const p = played(t); assert.ok(await p.ring.start('a')); assert.ok(await p.ring.start('b')); assert.equal(p.sounds(), 1); assert.equal(p.begun(), 1); p.ring.stop('elsewhere'); assert.equal(p.sounds(), 1, 'one that did not ring stops nothing'); p.ring.stop('b'); assert.equal(p.sounds(), 0); assert.equal(p.closed(), 1);
});
test('two that come in one moment, before the first has begun, are one sound; and an answer in that moment counts', async (t) => {
  const p = played(t); await Promise.all([p.ring.start('a'), p.ring.start('b')]); assert.equal(p.begun(), 1); assert.equal(p.sounds(), 1); p.ring.stop('a'); assert.equal(p.sounds(), 0);
  const said = p.ring.start('c'); p.ring.stop('c'); assert.equal(await said, false); assert.equal(p.sounds(), 0); await p.ring.start('d'); assert.equal(p.sounds(), 1, 'and the next one rings'); p.ring.stop('d');
});
test('nobody answers: it ends by itself within the minute, and the next one rings again', async (t) => {
  const p = played(t); await p.ring.start('a'); t.mock.timers.tick((LASTS - 1) * 1000); assert.equal(p.sounds(), 1); t.mock.timers.tick(1500); assert.equal(p.sounds(), 0); assert.equal(p.closed(), 1); await p.ring.start('c'); assert.equal(p.sounds(), 1); p.ring.stop('c');
});
test('one that comes half a minute later has its own whole minute, and they are still one sound', async (t) => {
  const p = played(t); await p.ring.start('a'); t.mock.timers.tick(30_000); await p.ring.start('b'); assert.equal(p.sounds(), 1); assert.equal(p.begun(), 2); t.mock.timers.tick(40_000); assert.equal(p.sounds(), 1, 'the end of the first is not the end'); t.mock.timers.tick(20_000); assert.equal(p.sounds(), 0);
});
test('a browser that lets no sound out yet stays silent, and nothing begins later out of nowhere', async (t) => {
  const p = played(t, 'suspended'), said = p.ring.start('a'); for (let i = 0; i < 5; i++) await Promise.resolve(); t.mock.timers.tick(600); assert.equal(await said, false); assert.equal(p.sounds(), 0); assert.equal(p.closed(), 1);
});
