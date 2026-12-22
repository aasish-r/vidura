// The questions of suite.ts, asked of the vault in memory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type Ring, type Signed, add, apply, create, holder, memberEntry, prove, remove, signIn } from '@vidura/crypto';
import { MemoryServer } from '../src/memory.ts';
import { encode, decode } from '../src/cbor.ts';
import { LIMITS, PER_MINUTE, Resting, SignedOut, papersFor } from '../src/protocol.ts';
import { asGoogle, type Got, GOOGLE_CLIENT, QUESTIONS } from './suite.ts';

const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']), [secret, open] = await Promise.all([pair.privateKey, pair.publicKey].map((k) => crypto.subtle.exportKey('jwk', k)));
const google = { client: GOOGLE_CLIENT, keys: async (kid: string) => (kid === 'test' ? { kid, kty: 'RSA', n: open.n!, e: open.e! } : undefined) };

for (const [name, ask] of QUESTIONS) test(`in memory: ${name}`, async (t) => {
  // One clock for the server and for whoever asks: a change to a ring says when it was made.
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2036, 11, 17, 12) }); let from = 0; const server = new MemoryServer(); server.google = google;
  await ask({
    google: (head, body) => asGoogle(secret, head, body),
    host: server.host, invite: async (days) => server.invite(days), later: (ms) => { t.mock.timers.setTime(Date.now() + ms); }, is: (got, want, note) => { assert.deepEqual(got, want, note); }, minute: () => { server.perMinute = PER_MINUTE; },
    call: async (call, body, as, address = `one of its own, ${from++}`) => {
      const bytes = encode(body);
      try { return decode(encode(await server.handle(call, bytes, { ...papersFor(call, bytes, as), address }))) as Got<typeof call>; } catch (e) {
        if (e instanceof SignedOut) return { status: 401 } as Got<typeof call>; if (e instanceof Resting) return { status: 429 } as Got<typeof call>; throw e;
      }
    },
  });
});

test('in memory: changes to a ring count towards the size of a vault, and a full one takes none but a removal', async () => {
  const server = new MemoryServer(), h = await holder(), g = await create(h), t = server.transport(), begun = await t.call('begin', { code: server.invite(), ring: [g.op], sealed: [] }), vault = 'vault' in begun ? begun.vault : assert.fail();
  const space = [...server.spaces.values()][0], c = await t.call('challenge', { vault }), s = 'challenge' in c ? await t.call('session', { vault, key: h.signPub, challenge: c.challenge, sig: signIn(h, server.host, vault, c.challenge) }) : assert.fail(), token = 'token' in s ? s.token : assert.fail();
  const ask = (op: Signed) => t.call('ringAdd', { vault: [op], sealed: [] }, { token, prove: (name, b) => prove(h, token, name, b) }), entry = async (r: Ring) => add(r, h, g.me, g.key, memberEntry(r.ring, await holder(), 'passkey'));
  assert.equal(space.bytes, g.op.body.length + 64); const one = await entry(g.state), two = apply(g.state, one); assert.deepEqual(await ask(one), {}); assert.equal(space.bytes, g.op.body.length + one.body.length + 128);
  const next = await entry(two), box = new Uint8Array(LIMITS.vault - space.bytes - next.body.length - 63); space.log.push({ seq: 1, dev: 0, n: 1, box }); assert.deepEqual(await ask(next), { no: 'full' });
  space.log[0].box = box.subarray(1); assert.deepEqual(await ask(next), {}); const three = apply(two, next); space.log[0].box = box;
  assert.deepEqual(await ask((await remove(three, h, g.me, g.key, [...three.members.keys()].slice(1))).op), {});
});
