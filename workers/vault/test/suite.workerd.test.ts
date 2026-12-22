// The questions of packages/sync/test/suite.ts, asked of the real Worker in Cloudflare's own runtime.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { decode, encode } from '@vidura/sync/cbor';
import { papersFor } from '@vidura/sync/protocol';
import { asGoogle, type Got, QUESTIONS } from '../../../packages/sync/test/suite.ts';
import { E, HOST, invite, newAddress, raw, roomInMinute } from './client.ts';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2036, 11, 17, 12) }); });
afterEach(() => { vi.useRealTimers(); });

for (const [name, ask] of QUESTIONS) test(name, { timeout: 60_000 }, async () => {
  await ask({
    google: (head, body) => asGoogle(JSON.parse((E as unknown as { GOOGLE_SECRET: string }).GOOGLE_SECRET) as JsonWebKey, head, body),
    host: HOST, invite: async (days = 30) => (await invite(1, days))[0], later: (ms) => { vi.setSystemTime(Date.now() + ms); }, is: (got, want, note) => { expect(got, note).toEqual(want); }, minute: roomInMinute,
    call: async (call, body, as, address = newAddress()) => {
      const bytes = encode(body), r = await raw(call, bytes, { ...papersFor(call, bytes, as), address });
      return (r.status === 200 ? decode(new Uint8Array(await r.arrayBuffer())) : { status: r.status }) as Got<typeof call>;
    },
  });
});
