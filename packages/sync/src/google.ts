// Whose sign-in is this? Google signs a short text that says so, and this checks it. It asks for no name and no address, and refuses a text that carries one,
// so that a mistake in what the page asks for is noticed here and not in somebody's log.
import { type Bytes, b64, hash, unb64 } from '@vidura/crypto/server';

export interface GoogleKey { kid: string; kty: string; n: string; e: string }
export const GOOGLE_KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
const FROM = new Set(['https://accounts.google.com', 'accounts.google.com']), FRESH = 600, SKEW = 60;
/** What it may say. Anything else is more than was asked for. */
const SAYS = new Set(['iss', 'azp', 'aud', 'sub', 'at_hash', 'nonce', 'iat', 'nbf', 'exp', 'jti', 'auth_time', 'amr', 'acr']);

/** Google's own number for this person, or null. `seed`: 32 random bytes that only the page which began this knows. Google was shown their hash. */
export async function signedIn(token: string, seed: Bytes, o: { client: string; keys: (kid: string) => Promise<GoogleKey | undefined>; now: number }): Promise<string | null> {
  if (!o.client) return null;
  const [head, body, sig, more] = token.split('.'); if (!head || !body || !sig || more !== undefined) return null;
  try {
    const read = (s: string) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(unb64(s))) as Record<string, unknown>, h = read(head), says = read(body);
    if (h.alg !== 'RS256' || typeof h.kid !== 'string') return null;
    const now = o.now / 1000, { iss, aud, azp, sub, nonce, iat, exp } = says;
    if (!FROM.has(iss as string) || aud !== o.client || (azp !== undefined && azp !== o.client) || nonce !== b64(hash(seed))) return null;
    if (typeof exp !== 'number' || exp <= now || typeof iat !== 'number' || iat > now + SKEW || iat < now - FRESH) return null;
    if (typeof sub !== 'string' || !/^[0-9]{1,255}$/.test(sub) || Object.keys(says).some((k) => !SAYS.has(k))) return null;
    const jwk = await o.keys(h.kid); if (jwk?.kty !== 'RSA') return null;
    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256' }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, new Uint8Array(unb64(sig)), new TextEncoder().encode(`${head}.${body}`)) ? sub : null;
  } catch { return null; }
}
