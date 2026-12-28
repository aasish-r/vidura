// A browser as far as our server can tell: it has a place at a maker of browsers, and hears what is sent there. Mozilla's service speaks with every Firefox over this one line, and it takes nothing
// that is not signed with the key that the place was made for. So whoever hears a ring here knows that the server's key is whole, and that what it sends goes out. Only for the check of a server.
import { b64, rand, unb64 } from '@vidura/crypto';

const LINE = 'wss://push.services.mozilla.com/', utf8 = (s: string) => new TextEncoder().encode(s), join = (...all: Uint8Array[]) => Uint8Array.from(all.flatMap((x) => [...x]));
export interface ABrowser { url: string; key: Uint8Array; auth: Uint8Array; /** What rings next, opened. */ next(ms: number): Promise<string>; close(): void }

export async function aBrowser(serverKey: Uint8Array): Promise<ABrowser> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']) as CryptoKeyPair, key = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = rand(16);
  const line = new WebSocket(LINE), channelID = crypto.randomUUID(), heard: Record<string, unknown>[] = []; let wake = () => {};
  line.onmessage = ({ data }) => { heard.push(JSON.parse(String(data)) as Record<string, unknown>); wake(); };
  const send = (x: object) => { line.send(JSON.stringify(x)); };
  const hear = async (is: string, ms: number) => { for (const end = Date.now() + ms; ;) { const i = heard.findIndex((x) => x.messageType === is); if (i >= 0) return heard.splice(i, 1)[0]; if (Date.now() > end) throw new Error(`Mozilla's service said no "${is}" in ${ms / 1000} s`); await new Promise<void>((go) => { wake = go; setTimeout(go, 500); }); } };
  await new Promise<void>((yes, no) => { line.onopen = () => { yes(); }; line.onerror = (e) => { no(new Error(`no line to Mozilla's service: ${(e as ErrorEvent).message}`)); }; });
  send({ messageType: 'hello', uaid: '', channelIDs: [], use_webpush: true }); await hear('hello', 15_000);
  send({ messageType: 'register', channelID, key: b64(serverKey) }); const { status, pushEndpoint: url } = await hear('register', 15_000); if (status !== 200 || typeof url !== 'string') throw new Error(`Mozilla's service gave no place: ${String(status)}`);
  const bits = async (secret: Uint8Array, salt: Uint8Array, info: Uint8Array, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: salt as BufferSource, info: info as BufferSource }, await crypto.subtle.importKey('raw', secret as BufferSource, 'HKDF', false, ['deriveBits']), n * 8));
  /** RFC 8291, the half of the browser. */
  const open = async (box: Uint8Array): Promise<string> => {
    const salt = box.slice(0, 16), theirs = box.slice(21, 21 + box[20]), sealed = box.slice(21 + box[20]), shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, true, []) }, pair.privateKey, 256));
    const secret = await bits(shared, auth, join(utf8('WebPush: info\0'), key, theirs), 32), aes = await crypto.subtle.importKey('raw', await bits(secret, salt, utf8('Content-Encoding: aes128gcm\0'), 16) as BufferSource, 'AES-GCM', false, ['decrypt']);
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await bits(secret, salt, utf8('Content-Encoding: nonce\0'), 12) as BufferSource }, aes, sealed)); return new TextDecoder().decode(plain.slice(0, plain.lastIndexOf(2)));
  };
  return { url, key, auth, async next(ms) { const n = await hear('notification', ms); send({ messageType: 'ack', updates: [{ channelID, version: n.version, code: 100 }] }); return open(unb64(String(n.data))); }, close() { send({ messageType: 'unregister', channelID }); line.close(); } };
}
