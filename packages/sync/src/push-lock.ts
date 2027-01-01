// Locks the words of a ring to one browser, as RFC 8291 has it: only that browser holds the other half of `key`. The server and the browser's maker pass on bytes that neither can read.
import type { Bytes } from '@vidura/crypto';
import { streamed } from './streamed.ts';

/** What a browser hands out for this: its public key, and a secret of 16 bytes. They lie among the locked records, and the server is never told. */
export interface PushKey { key: Bytes; auth: Bytes }
const utf8 = (s: string) => new TextEncoder().encode(s), join = (...all: Uint8Array[]): Uint8Array<ArrayBuffer> => { const out = new Uint8Array(all.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of all) { out.set(x, i); i += x.length; } return out; };
/** Every ring has this many bytes inside, whatever it says: its length must not tell a tablet from a task. */
export const PUSH_TEXT = 1024;
const RECORD = 4096, CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const;
async function derived(secret: BufferSource, salt: Bytes, info: Bytes, n: number): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(salt), info: new Uint8Array(info) }, await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']), n * 8));
}
/** `pad`: how long the text is made. `mine`: the salt and the pair for one message, new each time; a test gives those of the standard. */
export const lockPush = (text: string, to: PushKey, pad = PUSH_TEXT, mine?: { salt: Bytes; pair: CryptoKeyPair }): Promise<Bytes> => lockBytes(utf8(text), to, pad, RECORD, mine);
/** The steps in which the length of a phone's list grows. The server sees the step, and not how much is to ring. */
export const LIST_STEP = 8192;
/** All that is to ring on a phone, squeezed and locked to that phone in the same way, as one long record (docs/decisions/248). */
export async function lockList(text: string, to: PushKey): Promise<Bytes> {
  const small = new Uint8Array(await new Response(streamed(utf8(text)).pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()), pad = Math.ceil((small.length + 1) / LIST_STEP) * LIST_STEP - 1;
  return lockBytes(small, to, pad, pad + 1 + 16);
}
async function lockBytes(plain: Uint8Array, to: PushKey, pad: number, record: number, mine?: { salt: Bytes; pair: CryptoKeyPair }): Promise<Bytes> {
  if (plain.length > pad) throw new RangeError('too long for a ring');
  const salt = new Uint8Array(mine?.salt ?? crypto.getRandomValues(new Uint8Array(16))), pair = mine?.pair ?? await crypto.subtle.generateKey(CURVE, false, ['deriveBits']) as CryptoKeyPair, own = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', new Uint8Array(to.key), CURVE, false, []) }, pair.privateKey, 256), first = await derived(shared, to.auth, join(utf8('WebPush: info\0'), to.key, own), 32);
  const [cek, nonce] = await Promise.all([derived(first, salt, utf8('Content-Encoding: aes128gcm\0'), 16), derived(first, salt, utf8('Content-Encoding: nonce\0'), 12)]);
  const inside = new Uint8Array(pad + 1); inside.set(plain); inside[plain.length] = 2;      // 2 ends the only record. What follows is empty
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: new Uint8Array(nonce) }, await crypto.subtle.importKey('raw', new Uint8Array(cek), 'AES-GCM', false, ['encrypt']), inside));
  const size = new Uint8Array(5); new DataView(size.buffer).setUint32(0, record); size[4] = own.length; return join(salt, size, own, locked);
}
