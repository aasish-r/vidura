// Sending one sealed reminder to one browser. The device has already locked the words to that browser's own push key
// (RFC 8291), so what passes through here is a time, an address at a push service, and bytes nobody here can read.
import { b64, unb64 } from '@vidura/crypto/server';
import type { Env } from './env.ts';

// The address comes from a client. Without this list the server would send requests wherever it was told.
const SERVICES = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^(?:[a-z0-9-]+\.)?push\.apple\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];
export function goodEndpoint(url: string): boolean {
  const u = URL.parse(url);
  return !!u && u.protocol === 'https:' && u.port === '' && !u.username && !u.password && SERVICES.some((s) => s.test(u.hostname));
}

const utf8 = (s: string) => new TextEncoder().encode(s);
/** The public half, as a browser wants it for `applicationServerKey`. */
export function pushKey(env: Env): Uint8Array {
  const jwk = JSON.parse(env.VAPID) as JsonWebKey, b = new Uint8Array(65);
  b[0] = 4; b.set(unb64(jwk.x!), 1); b.set(unb64(jwk.y!), 33);
  return b;
}
async function authorisation(env: Env, audience: string, now: number): Promise<string> {
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID) as JsonWebKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const claims = { aud: audience, exp: Math.floor(now / 1000) + 12 * 3600, sub: `https://${env.APP_HOST}` };
  const t = `${b64(utf8('{"typ":"JWT","alg":"ES256"}'))}.${b64(utf8(JSON.stringify(claims)))}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(t));
  return `vapid t=${t}.${b64(new Uint8Array(sig))}, k=${b64(pushKey(env))}`;
}

export type Sent = 'sent' | 'gone' | 'no' | 'later';
export async function sendPush(env: Env, endpoint: string, body: ArrayBuffer, now: number): Promise<Sent> {
  try {
    const r = await fetch(endpoint, { method: 'POST', body, redirect: 'manual', signal: AbortSignal.timeout(10_000),
      headers: { authorization: await authorisation(env, new URL(endpoint).origin, now), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '3600', urgency: 'high' } });
    await r.body?.cancel();
    // 404 and 410: the person took the permission back, or removed the browser. Another 4xx will not get better by asking again.
    return r.ok ? 'sent' : r.status === 404 || r.status === 410 ? 'gone' : r.status === 429 || r.status >= 500 ? 'later' : 'no';
  } catch { return 'later'; }
}
