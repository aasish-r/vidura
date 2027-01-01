// Sending one sealed reminder to one browser, or an empty message to a phone. The device has already locked the words to that browser's own push key
// (RFC 8291), so what passes through here is a time, an address at a push service, and bytes nobody here can read.
import { b64, unb64 } from '@vidura/crypto/server';
import type { Env } from './env.ts';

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
  if (endpoint.startsWith(APP_AT_GOOGLE)) return 'no';      // an app is never told an hour, only to look
  return ask(endpoint, body, { authorization: await authorisation(env, new URL(endpoint).origin, now), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '3600', urgency: 'high' });
}
/** Where Google's own library reaches an app: not a place at which one may knock with our signature, but a name that is told to Google (docs/decisions/257). It stands behind this, and nobody fetches it. */
export const APP_AT_GOOGLE = 'https://fcm.googleapis.com/app/';
/** "Wake up and look", to a phone whose app is closed. It carries nothing of anybody. Google keeps it for a phone without a connection, and only the last one. `soon`: also a phone that sleeps is woken for it.
 *  THE SWITCH for Google's wake-up: without the secret WAKE_KEY nothing is sent, and Google is asked nothing. */
export async function wakePhone(env: Env, endpoint: string, soon: boolean, now: number): Promise<Sent> {
  if (!env.WAKE_KEY || !endpoint.startsWith(APP_AT_GOOGLE)) return 'no';
  let key: { project_id: string; client_email: string; private_key: string }; try { key = JSON.parse(env.WAKE_KEY) as typeof key; } catch { return 'no'; }
  if (!/^[a-z0-9-]{4,40}$/.test(key.project_id)) return 'no';
  const pass = await passOf(key, now); if (!pass) return 'later';
  const message = { token: endpoint.slice(APP_AT_GOOGLE.length), data: { look: '1' }, android: { priority: soon ? 'HIGH' : 'NORMAL', ttl: `${28 * 86_400}s`, collapse_key: 'look' } };
  const how = await ask(`https://fcm.googleapis.com/v1/projects/${key.project_id}/messages:send`, JSON.stringify({ message }), { authorization: `Bearer ${pass}`, 'content-type': 'application/json' });
  if (how === 'no') passes.delete(key.client_email);      // it may have been taken back
  return how;
}
/** Google's leave for an hour, kept in memory alone. */
const passes = new Map<string, { pass: string; until: number }>();
async function passOf(key: { client_email: string; private_key: string }, now: number): Promise<string | undefined> {
  const had = passes.get(key.client_email); if (had && had.until > now) return had.pass;
  try {
    const signer = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']), at = Math.floor(now / 1000), door = 'https://oauth2.googleapis.com/token';
    const t = `${b64(utf8('{"alg":"RS256","typ":"JWT"}'))}.${b64(utf8(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: door, iat: at, exp: at + 3600 })))}`;
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signer, utf8(t));
    const r = await fetch(door, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10_000), body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${t}.${b64(new Uint8Array(sig))}` }) });
    if (!r.ok) { await r.body?.cancel(); return undefined; }
    const { access_token: pass, expires_in: lasts } = await r.json<{ access_token?: string; expires_in?: number }>(); if (!pass || !lasts) return undefined;
    passes.set(key.client_email, { pass, until: now + (lasts - 300) * 1000 }); return pass;
  } catch { return undefined; }
}
async function ask(to: string, body: BodyInit, headers: Record<string, string>): Promise<Sent> {
  try {
    const r = await fetch(to, { method: 'POST', body, redirect: 'manual', signal: AbortSignal.timeout(10_000), headers });
    await r.body?.cancel();
    // 404 and 410: the person took the permission back, or removed the browser. Another 4xx will not get better by asking again.
    return r.ok ? 'sent' : r.status === 404 || r.status === 410 ? 'gone' : r.status === 429 || r.status >= 500 ? 'later' : 'no';
  } catch { return 'later'; }
}
