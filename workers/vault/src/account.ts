// Where our half of the key of a Google account lies. Google's public keys are the only thing this service fetches from there, and nothing about anybody goes along.
import { type Bytes, accountName } from '@vidura/crypto/server';
import { GOOGLE_KEYS, type GoogleKey, signedIn } from '@vidura/sync/server';
import { Status } from './answer.ts';
import { type Env, idKey } from './env.ts';

/** Google's keys could not be had. That says nothing about whoever asks. */
class NoKeys extends Error {}
let asking: Promise<void> | undefined;
let kept: { keys: GoogleKey[]; until: number; asked: number } = { keys: [], until: 0, asked: 0 };
/** They change every few weeks. A name that is not among them makes us look again, once a minute at most, or a stranger with made-up names could have us ask all day. */
async function keyOf(kid: string, now: number): Promise<GoogleKey | undefined> {
  const has = () => (now < kept.until ? kept.keys.find((k) => k.kid === kid) : undefined), there = has(); if (there || (now < kept.until && now - kept.asked < 60_000)) return there;
  // Those who come together wait for one answer. After one that failed we wait ten seconds.
  if (!asking) { if (now - kept.asked < 10_000) throw new NoKeys(); kept.asked = now; asking = fetchKeys(now).finally(() => { asking = undefined; }); }
  try { await asking; } catch { throw new NoKeys(); }
  return has();
}
async function fetchKeys(now: number): Promise<void> {
  const r = await fetch(GOOGLE_KEYS, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error('no keys');
  const age = Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') ?? '')?.[1] ?? 0), { keys } = await r.json<{ keys: GoogleKey[] }>();
  kept = { keys, asked: now, until: now + Math.min(86_400, Math.max(300, age)) * 1000 };
}
/** The row of whoever signed in, or null. Google's number for them is used here and written nowhere. */
export async function accountOf(env: Env, token: string, seed: Bytes, now: number): Promise<Bytes | null> {
  let dry = false; const keys = (kid: string) => keyOf(kid, now).catch(() => { dry = true; return undefined; }), who = await signedIn(token, seed, { client: env.GOOGLE_CLIENT ?? '', keys, now });
  if (dry) throw new Status(503, 10);
  return who ? accountName(idKey(env), who) : null;
}
