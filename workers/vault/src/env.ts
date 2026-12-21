import type { Door } from './door.ts';
import type { Vault } from './vault.ts';

/** Settings live in wrangler.jsonc, secrets in Cloudflare. docs/server.md says what each one does. */
export interface Env {
  VAULT: DurableObjectNamespace<Vault>;
  DOOR: DurableObjectNamespace<Door>;
  BY_ADDRESS: RateLimit;        // before anyone has signed in
  BY_VAULT: RateLimit;
  BUCKET?: R2Bucket;            // only with FILES = "r2"

  APP_HOST: string;             // where the app lives. Passkeys and cookies are checked against it
  ALSO_HOSTS: string;           // other hosts that answer during a move, with spaces between
  PHONE_ORIGIN: string;         // the Android app's own page. Signs in with a bearer token, never a cookie
  PASSKEY_ORIGINS: string;      // the origin Android names in a passkey reply, `android:apk-key-hash:…`
  FILES: 'object' | 'r2';
  LIMIT_VAULT_MB: string; LIMIT_ONE_KEY_MB: string; LIMIT_FILE_MB: string;
  LIMIT_BOXES: string; LIMIT_DEVICES: string; LIMIT_DEVICES_A_DAY: string;
  LIMIT_READ: string; LIMIT_WORDS: string; LIMIT_PAPER: string;

  ID_KEY: string;               // secret: signs vault ids and challenges
  TICKET_KEY: string;           // secret, shared with the relay
  OWNER_KEY: string;            // secret: makes invites
  VAPID: string;                // secret: the Web Push key, a P-256 JWK
}
export const hosts = (env: Env): string[] => [env.APP_HOST, ...env.ALSO_HOSTS.split(' ').filter(Boolean)];
