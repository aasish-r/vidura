import { type Bytes, b64, hash, rand } from '@vidura/crypto';
import { asGoogle, GOOGLE_CLIENT } from './suite.ts';

/** Google's part for one test in memory: its keys go to the server, and what comes back signs for whoever is named. */
export async function playGoogle(server: { google?: { client: string; keys: (kid: string) => Promise<{ kid: string; kty: string; n: string; e: string } | undefined> } }): Promise<(sub: string, ms: number) => Promise<{ token: string; seed: Bytes }>> {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']), secret = await crypto.subtle.exportKey('jwk', pair.privateKey), { n, e } = await crypto.subtle.exportKey('jwk', pair.publicKey);
  server.google = { client: GOOGLE_CLIENT, keys: async (kid) => (kid === 'test' ? { kid, kty: 'RSA', n: n!, e: e! } : undefined) };
  return async (sub, ms) => { const seed = rand(32), now = Math.floor(ms / 1000); return { seed, token: await asGoogle(secret, {}, { iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT, sub, nonce: b64(hash(seed)), iat: now, exp: now + 3600 }) }; };
}
