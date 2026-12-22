// A challenge is 12 random bytes, the second it ends (4) and our signature for this one vault (16). Handing one out stores
// nothing, so anyone may ask. Its random part is written down when it is used, and that is what makes it good for one use.
import { mac, same } from '@vidura/server';
import { TIMES } from '@vidura/sync/protocol';
import type { Env } from './env.ts';

type Bytes = Uint8Array<ArrayBuffer>;
export async function newChallenge(env: Env, vault: Uint8Array, now: number): Promise<Bytes> {
  const c = new Uint8Array(32);
  crypto.getRandomValues(c.subarray(0, 12));
  new DataView(c.buffer).setUint32(12, Math.ceil((now + TIMES.challenge) / 1000));
  c.set(await mac(env.ID_KEY, 'vidura/1/challenge', vault, c.subarray(0, 16)), 16);
  return c;
}
export async function goodChallenge(env: Env, vault: Uint8Array, c: Uint8Array, now: number): Promise<boolean> {
  return same(c.subarray(16), await mac(env.ID_KEY, 'vidura/1/challenge', vault, c.subarray(0, 16)))
    && new DataView(c.buffer, c.byteOffset).getUint32(12) * 1000 > now;
}
export const nameOf = (c: Uint8Array): Bytes => c.slice(0, 12);
