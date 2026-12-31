// The key that Google keeps for somebody (issue 171): 32 bytes by chance. It is a lock like a fingerprint's, with the same two values made from it, and opens everything.
// It lies in the hidden folder of the person's own Drive, and in this device's own locked drawer, so that nobody is sent to Google twice. It never goes to our server, into an address or into a log.
import type { KeyStep } from '@vidura/engine';
import { keep, read } from './keep.ts';

type Touched = NonNullable<Extract<KeyStep, { step: 'finger' }>['with']>;
type Bytes = Uint8Array<ArrayBuffer>;
/** `vault`: which records it opens. `id`: the name of its file at Google. */
export interface Key { vault: Bytes; key: Bytes; id?: string }

declare const __HOSTS__: string[];
/** In the phone's app the page's own address is `localhost`, so there it is the one that the app was built for. */
const HOST = 'Capacitor' in globalThis ? __HOSTS__[0] : location.hostname;

export const b64 = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const unb64 = (s: string): Bytes => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
export const written = (k: Key): string => JSON.stringify({ v: 1, vault: b64(k.vault), key: b64(k.key) });
/** What stands in a file of the folder, if it is one of ours. */
export function readKey(words: string): Key | undefined {
  try { const x = JSON.parse(words) as Record<string, unknown>; if (x.v !== 1 || ![x.vault, x.key].every((s) => typeof s === 'string' && /^[\w-]{43}$/.test(s))) return undefined; return { vault: unb64(x.vault as string), key: unb64(x.key as string) }; } catch { return undefined; }
}
/** Before anybody begins records, a file says so. It is no key and opens nothing (decision 239). `begins`: by chance, and known to that device alone, so it finds the folder again in which it began. `at`: when. */
export interface Claim { begins: string; at: number }
export const newClaim = (): Claim => ({ begins: b64(crypto.getRandomValues(new Uint8Array(16))), at: Date.now() });
export const claimed = (c: Claim): string => JSON.stringify({ v: 1, begins: c.begins, at: c.at });
export function readClaim(words: string): Claim | undefined {
  try { const x = JSON.parse(words) as Record<string, unknown>; return x.v !== 1 || !x.begins ? undefined : { begins: String(x.begins), at: Number.isSafeInteger(x.at) ? x.at as number : 0 }; } catch { return undefined; }
}
export const newKey = (vault: Uint8Array): Key => ({ vault: new Uint8Array(vault), key: crypto.getRandomValues(new Uint8Array(32)) });
/** As the engine takes a lock that was touched. One value for the records and another for what is sealed, so neither says anything about the other. */
export async function touched(k: Key): Promise<Touched> {
  const from = await crypto.subtle.importKey('raw', k.key, 'HKDF', false, ['deriveBits']), of = async (what: string) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: k.vault, info: new TextEncoder().encode(`vidura/1/google/${what}`) }, from, 256));
  return { credential: new Uint8Array(16), host: HOST, vault: k.vault, prf: { vault: await of('records'), sealed: await of('sealed') } };
}

const DRAWER = 'google-key'; let now: Promise<Key | undefined> | undefined;
export const held = (): Promise<Key | undefined> => now ??= read<string>(DRAWER).then((x) => (x ? readKey(x) : undefined), () => undefined);
export async function hold(k: Key | undefined): Promise<void> { now = Promise.resolve(k); await keep(DRAWER, k && written(k)); }
