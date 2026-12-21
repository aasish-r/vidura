// The two things a stranger could make up, and why making them up gets nowhere.
import { b64u, join, mac, same, unb64u } from '@vidura/server';
import { No } from './answer.ts';
import type { Env } from './env.ts';

type Bytes = Uint8Array<ArrayBuffer>;

// A vault id is 16 random bytes and 16 bytes of our signature over them. Asking Cloudflare for an object by a made-up name
// creates that object, so a false id is refused before any object is touched. The 32 bytes are also the passkey's user handle.
export async function newVaultId(env: Env): Promise<Bytes> {
  const rand = crypto.getRandomValues(new Uint8Array(16)), id = new Uint8Array(32);
  id.set(rand); id.set(await mac(env.ID_KEY, 'vidura/1/vault', rand), 16);
  return id;
}
export const realVaultId = async (env: Env, id: Uint8Array): Promise<boolean> =>
  id.length === 32 && same(id.subarray(16), await mac(env.ID_KEY, 'vidura/1/vault', id.subarray(0, 16)));

export const vaultOf = (env: Env, id: Uint8Array) => env.VAULT.getByName(b64u(id.subarray(0, 16)));
export const doorOf = (env: Env) => env.DOOR.getByName('door');

// A challenge is 16 random bytes, the second it ends (4) and our signature for this one vault (16). Handing one out stores
// nothing. The random part becomes the session's name, and a name works once, so a challenge cannot be used twice.
const GOOD_FOR = 120;
export async function newChallenge(env: Env, vault: Uint8Array, now: number): Promise<Bytes> {
  const c = crypto.getRandomValues(new Uint8Array(36));
  new DataView(c.buffer).setUint32(16, Math.floor(now / 1000) + GOOD_FOR);
  c.set(await mac(env.ID_KEY, 'vidura/1/challenge', vault, c.subarray(0, 20)), 20);
  return c;
}
export async function realChallenge(env: Env, vault: Uint8Array, c: Uint8Array, now: number): Promise<boolean> {
  if (c.length !== 36 || !same(c.subarray(20), await mac(env.ID_KEY, 'vidura/1/challenge', vault, c.subarray(0, 20)))) return false;
  return new DataView(c.buffer, c.byteOffset).getUint32(16) * 1000 > now;
}
/** What a device or a recovery key signs to come in. */
export const signInMessage = (vault: Uint8Array, challenge: Uint8Array): Bytes => join('vidura/1/sign-in', vault, challenge);

// A session token: the vault's id (32), the session's name (16), a secret (32). The object keeps only a hash of the secret.
export interface Token { vault: Bytes; id: Bytes; secret: Bytes }
export const COOKIE = '__Host-vidura';
export const tokenText = (t: Token): string => { const b = new Uint8Array(80); b.set(t.vault); b.set(t.id, 32); b.set(t.secret, 48); return b64u(b); };
const parse = (s: string | undefined): Token | null => {
  const b = s?.length === 107 ? unb64u(s) : null;
  return b ? { vault: b.slice(0, 32), id: b.slice(32, 48), secret: b.slice(48) } : null;
};
const SOCKET = 'token.';

/** The token a request carries, and how. A browser cannot set a header on a socket, so there the phone puts it among the protocols. */
export function tokenOf(req: Request): { token: Token; cookie: boolean } | null {
  const bearer = /^Bearer (\S+)$/.exec(req.headers.get('authorization') ?? '')?.[1]
    ?? (req.headers.get('sec-websocket-protocol') ?? '').split(',').map((s) => s.trim()).find((s) => s.startsWith(SOCKET))?.slice(SOCKET.length);
  if (bearer !== undefined) { const token = parse(bearer); return token && { token, cookie: false }; }
  const cookie = (req.headers.get('cookie') ?? '').split(';').map((s) => s.trim()).find((s) => s.startsWith(`${COOKIE}=`));
  const token = parse(cookie?.slice(COOKIE.length + 1));
  return token && { token, cookie: true };
}

/** A cookie travels by itself, so a request that leans on one must come from our own page. */
export function mustBeOurPage(req: Request, ours: string[]): void {
  const origin = req.headers.get('origin'), site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') throw new No('origin');
  if (origin ? !ours.some((h) => origin === `https://${h}`) : req.method !== 'GET' || req.headers.has('upgrade')) throw new No('origin');
}
