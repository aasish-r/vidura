// What the two Workers sign with a secret of their own, with the runtime's native HMAC: sign-in challenges and tickets.
type Bytes = Uint8Array<ArrayBuffer>;
const utf8 = new TextEncoder();

const keys = new Map<string, Promise<CryptoKey>>();
const keyFor = (secret: string): Promise<CryptoKey> => {
  if (secret.length < 32) throw new Error('secret missing');   // an unset secret must stop the Worker, not sign with ''
  const k = keys.get(secret) ?? crypto.subtle.importKey('raw', utf8.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  keys.set(secret, k);
  return k;
};

/** Each part goes in behind its length, so two different lists can never read the same. */
function join(label: string, ...parts: Uint8Array[]): Bytes {
  const all = [utf8.encode(label), ...parts], out = new Uint8Array(all.reduce((n, p) => n + 4 + p.length, 0));
  let at = 0;
  for (const p of all) { new DataView(out.buffer).setUint32(at, p.length); out.set(p, at + 4); at += 4 + p.length; }
  return out;
}

/** The first 16 bytes of an HMAC-SHA256. */
export const mac = async (secret: string, label: string, ...parts: Uint8Array[]): Promise<Bytes> =>
  new Uint8Array(await crypto.subtle.sign('HMAC', await keyFor(secret), join(label, ...parts)), 0, 16).slice();

/** Takes the same time wherever the first difference is. */
export function same(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

const b64u = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
/** Null for anything that is not exactly the text `b64u` would write. */
function unb64u(s: string): Bytes | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) return null;
  const b = Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
  return b64u(b) === s ? b : null;
}

export const today = (now: number): number => Math.floor(now / 86_400_000);   // days since 1970, UTC, when the free plan's limits reset too

// A ticket: 6 random bytes, the day (2), the kind (1), a locked way back to the vault that gave it out (60), then the signature (16). It names nobody:
// the way back can be opened by the vault's Worker alone, and no two are alike, so whoever reads tickets cannot tell which two are one person's.
// The vault Worker makes it, the relay Worker checks it, and only the secret is shared between them.
export const KINDS = ['read', 'words', 'paper'] as const;
export type Kind = (typeof KINDS)[number];

const WAY = 60, HEAD = 9, LONG = HEAD + WAY + 16;
export async function makeTicket(secret: string, day: number, kind: Kind, way: Uint8Array): Promise<string> {
  if (way.length !== WAY) throw new Error('no way back');
  const b = new Uint8Array(LONG);
  crypto.getRandomValues(b.subarray(0, 6));
  new DataView(b.buffer).setUint16(6, day);
  b[8] = KINDS.indexOf(kind);
  b.set(way, HEAD);
  b.set(await mac(secret, 'vidura/2/ticket', b.subarray(0, HEAD + WAY)), HEAD + WAY);
  return b64u(b);
}
export async function readTicket(secret: string, ticket: string): Promise<{ id: number; day: number; kind: Kind; way: Bytes } | null> {
  const b = ticket.length === Math.ceil(LONG * 4 / 3) ? unb64u(ticket) : null;
  if (b?.length !== LONG || !same(b.subarray(HEAD + WAY), await mac(secret, 'vidura/2/ticket', b.subarray(0, HEAD + WAY)))) return null;
  const d = new DataView(b.buffer), kind = KINDS[b[8]];
  return kind ? { id: d.getUint16(0) * 2 ** 32 + d.getUint32(2), day: d.getUint16(6), kind, way: b.slice(HEAD, HEAD + WAY) } : null;
}
