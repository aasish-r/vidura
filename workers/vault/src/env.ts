import { b64, unb64 } from '@vidura/crypto/server';
import { OPENS } from '@vidura/sync/protocol';
import type { Door } from './door.ts';
import type { Vault } from './vault.ts';

/** Settings live in wrangler.jsonc, secrets in Cloudflare. docs/server.md says what each one does. */
export interface Env {
  VAULT: DurableObjectNamespace<Vault>;
  DOOR: DurableObjectNamespace<Door>;
  BY_ADDRESS: RateLimit;        // before anyone has signed in
  BY_LINK: RateLimit;           // the same, for looking into a mailbox: two devices in one home ask every other second
  BY_SESSION: RateLimit;        // once signed in. By session and not by vault, so that nobody's made-up token uses up the owner's minute
  BUCKET?: R2Bucket;            // with FILES = "r2", and after it for as long as anything lies there

  APP_HOST: string;             // where the app lives. A sign-in names it, so a look-alike site cannot use one
  ALSO_HOSTS: string;           // other hosts that answer during a move, with spaces between
  FILES: 'object' | 'r2';
  LIMIT_READ: string; LIMIT_WORDS: string; LIMIT_PAPER: string;   // model calls of each kind, per person per day
  OPEN_FOR_ALL?: string;        // words of OPENS, with spaces between, that every vault has. Taken out again here, they close for whoever has no code for them
  VERSION?: string;             // which commit runs, set by the script that puts it online

  ID_KEY: string;               // secret, 32 bytes as base64url: signs vault ids and challenges
  TICKET_KEY: string;           // secret, shared with the relay
  OWNER_KEY: string;            // secret: makes invites
  USE_STEPS?: string;           // secret: the owner's figures for the steps of use, as JSON. Without it: took a ticket this month, or not
  COUNT_KEY?: string;           // secret, shared with the relay: reads sums, and opens nothing else. Without it nobody can
  VAPID: string;                // secret: the Web Push key, a P-256 JWK
}
export const hosts = (env: Env): string[] => [env.APP_HOST, ...env.ALSO_HOSTS.split(' ').filter(Boolean)];
/** What is open for everybody. It decides nothing about a vault: `decided` says that, and it is what a medicine that rings hangs on. */
export const forAll = (env: Env): string[] => (env.OPEN_FOR_ALL ?? '').split(' ').filter((w) => (OPENS as readonly string[]).includes(w) && w !== 'medicines');
export const idKey = (env: Env): Uint8Array => {
  const k = unb64(env.ID_KEY ?? '');
  if (k.length !== 32) throw new Error('secret missing');
  return k;
};
/** Asking for an object by name creates it. Only ever call this with an id that carries our signature. */
export const vaultOf = (env: Env, id: Uint8Array) => env.VAULT.getByName(b64(id.subarray(0, 16)));
export const doorOf = (env: Env) => env.DOOR.getByName('door');
