// The questions of suite.ts, asked of the vault in memory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryServer } from '../src/memory.ts';
import { encode, decode } from '../src/cbor.ts';
import { PER_MINUTE, Resting, SignedOut, papersFor } from '../src/protocol.ts';
import { type Got, QUESTIONS } from './suite.ts';

for (const [name, ask] of QUESTIONS) test(`in memory: ${name}`, async (t) => {
  // One clock for the server and for whoever asks: a change to a ring says when it was made.
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2036, 11, 17, 12) }); let from = 0; const server = new MemoryServer();
  await ask({
    host: server.host, invite: async (days) => server.invite(days), later: (ms) => { t.mock.timers.setTime(Date.now() + ms); }, is: (got, want, note) => { assert.deepEqual(got, want, note); }, minute: () => { server.perMinute = PER_MINUTE; },
    call: async (call, body, as, address = `one of its own, ${from++}`) => {
      const bytes = encode(body);
      try { return decode(encode(await server.handle(call, bytes, { ...papersFor(call, bytes, as), address }))) as Got<typeof call>; } catch (e) {
        if (e instanceof SignedOut) return { status: 401 } as Got<typeof call>; if (e instanceof Resting) return { status: 429 } as Got<typeof call>; throw e;
      }
    },
  });
});
