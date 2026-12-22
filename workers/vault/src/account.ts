// Where our half of the key of a Google account lies. Google's public keys are the only thing this service fetches from there, and nothing about anybody goes along.
import { type Bytes, accountName } from '@vidura/crypto/server';
import { GOOGLE_KEYS, type GoogleKey, signedIn } from '@vidura/sync/server';
import { type Env, idKey } from './env.ts';

let kept: { keys: GoogleKey[]; until: number; asked: number } = { keys: [], until: 0, asked: 0 };
/** They change every few weeks. A name that is not among them makes us look again, once a minute at most, or a stranger with made-up names could have us ask all day. */
async function keyOf(kid: string, now: number): Promise<GoogleKey | undefined> {
  const has = () => (now < kept.until ? kept.keys.find((k) => k.kid === kid) : undefined), there = has(); if (there || now - kept.asked < 60_000) return there;
  kept.asked = now;
  const r = await fetch(GOOGLE_KEYS, { signal: AbortSignal.timeout(5000) }); if (!r.ok) return undefined;
  const age = Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') ?? '')?.[1] ?? 0), { keys } = await r.json<{ keys: GoogleKey[] }>();
  kept = { keys, asked: now, until: now + Math.min(86_400, Math.max(300, age)) * 1000 };
  return has();
}
/** The row of whoever signed in, or null. Google's number for them is used here and written nowhere. */
export async function accountOf(env: Env, token: string, seed: Bytes, now: number): Promise<Bytes | null> {
  const who = await signedIn(token, seed, { client: env.GOOGLE_CLIENT ?? '', keys: (kid) => keyOf(kid, now), now });
  return who ? accountName(idKey(env), who) : null;
}
