// Checking who signs in, with the runtime's own cryptography.
import { same } from '@vidura/server';

type Bytes = Uint8Array<ArrayBuffer>;
const P256 = { name: 'ECDSA', namedCurve: 'P-256' }, SHA = { name: 'ECDSA', hash: 'SHA-256' };
export const sha256 = async (b: Bytes): Promise<Bytes> => new Uint8Array(await crypto.subtle.digest('SHA-256', b));

export async function goodDeviceKey(raw: Bytes): Promise<boolean> {
  try { await crypto.subtle.importKey('raw', raw, P256, false, ['verify']); return true; } catch { return false; }
}
/** WebCrypto signs P-256 as r and s, 64 bytes. Android and passkeys send the same two numbers in DER. */
export function plainSignature(sig: Bytes): Bytes | null {
  if (sig.length === 64) return sig;
  if (sig[0] !== 0x30 || sig[1] !== sig.length - 2) return null;
  const out = new Uint8Array(64);
  let at = 2;
  for (const end of [32, 64]) {
    const n = sig[at + 1], from = at + 2;
    if (sig[at] !== 0x02 || !(n > 0) || from + n > sig.length) return null;
    let v = sig.subarray(from, from + n);
    while (v.length > 1 && v[0] === 0) v = v.subarray(1);
    if (v.length > 32) return null;
    out.set(v, end - v.length);
    at = from + n;
  }
  return at === sig.length ? out : null;
}
export async function byDevice(key: Bytes, msg: Bytes, sig: Bytes): Promise<boolean> {
  const plain = plainSignature(sig);
  return !!plain && crypto.subtle.verify(SHA, await crypto.subtle.importKey('raw', key, P256, false, ['verify']), plain, msg);
}
export async function byHolder(key: Bytes, msg: Bytes, sig: Bytes): Promise<boolean> {
  try { return await crypto.subtle.verify('Ed25519', await crypto.subtle.importKey('raw', key, 'Ed25519', false, ['verify']), sig, msg); } catch { return false; }
}

// Passkeys. The key comes from the browser's own `getPublicKey()`, over the session of a device already in the ring, so there
// is no attestation to read. What is left to check is one signature, which is why no library is needed.
export const PASSKEY_ALGS = [-7, -8, -257] as const;   // ES256, Ed25519, and RS256 for Windows Hello
export type Alg = (typeof PASSKEY_ALGS)[number];
const kind = (alg: Alg) => (alg === -7 ? P256 : alg === -8 ? { name: 'Ed25519' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' });
export async function goodPasskey(spki: Bytes, alg: number): Promise<boolean> {
  if (!PASSKEY_ALGS.includes(alg as Alg)) return false;
  try { await crypto.subtle.importKey('spki', spki, kind(alg as Alg), false, ['verify']); return true; } catch { return false; }
}
export interface PasskeyReply { auth: Bytes; client: Bytes; sig: Bytes }
export async function byPasskey(p: { key: Bytes; alg: Alg; host: string }, r: PasskeyReply, challenge: string, origins: string[]): Promise<boolean> {
  let said: { type?: unknown; challenge?: unknown; origin?: unknown; crossOrigin?: unknown };
  try { said = JSON.parse(new TextDecoder().decode(r.client)); } catch { return false; }
  if (said.type !== 'webauthn.get' || said.challenge !== challenge || !origins.includes(said.origin as string) || said.crossOrigin === true) return false;
  // 37 bytes at least: the hash of the address the passkey belongs to, flags, a counter that synced passkeys leave at 0.
  if (r.auth.length < 37 || !same(r.auth.subarray(0, 32), await sha256(new TextEncoder().encode(p.host)))) return false;
  if ((r.auth[32] & 0x05) !== 0x05) return false;      // someone was there, and it was the right person
  const msg = new Uint8Array(r.auth.length + 32);
  msg.set(r.auth); msg.set(await sha256(r.client), r.auth.length);
  const sig = p.alg === -7 ? plainSignature(r.sig) : r.sig;
  return !!sig && crypto.subtle.verify(p.alg === -7 ? SHA : kind(p.alg).name, await crypto.subtle.importKey('spki', p.key, kind(p.alg), false, ['verify']), sig, msg);
}
