// What the server signs with its own secrets: vault ids, sign-in challenges and tickets. One secret, one label for each use.
type Bytes = Uint8Array<ArrayBuffer>;
const utf8 = new TextEncoder();

const keys = new Map<string, Promise<CryptoKey>>();
const keyFor = (secret: string): Promise<CryptoKey> => {
  if (secret.length < 32) throw new Error('secret missing');   // an unset secret must stop the Worker, not sign with ''
  let k = keys.get(secret);
  if (!k) keys.set(secret, k = crypto.subtle.importKey('raw', utf8.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']));
  return k;
};

/** Each part goes in behind its length, so two different lists can never read the same. */
export function join(label: string, ...parts: Uint8Array[]): Bytes {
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

export const b64u = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
/** Null for anything that is not exactly the text `b64u` would write. */
export function unb64u(s: string): Bytes | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) return null;
  const b = Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
  return b64u(b) === s ? b : null;
}

export const today = (now: number): number => Math.floor(now / 86_400_000);   // days since 1970, UTC, when the free plan's limits reset too

// A ticket: 6 random bytes, the day (2), the kind (1), then the signature (16). It names nobody.
// The vault Worker makes it, the relay Worker checks it, and only the secret is shared between them.
export const KINDS = ['read', 'words', 'paper'] as const;
export type Kind = (typeof KINDS)[number];

export async function makeTicket(secret: string, day: number, kind: Kind): Promise<string> {
  const b = new Uint8Array(25);
  crypto.getRandomValues(b.subarray(0, 6));
  new DataView(b.buffer).setUint16(6, day);
  b[8] = KINDS.indexOf(kind);
  b.set(await mac(secret, 'vidura/1/ticket', b.subarray(0, 9)), 9);
  return b64u(b);
}
export async function readTicket(secret: string, ticket: string): Promise<{ id: number; day: number; kind: Kind } | null> {
  const b = ticket.length === 34 ? unb64u(ticket) : null;
  if (!b || !same(b.subarray(9), await mac(secret, 'vidura/1/ticket', b.subarray(0, 9)))) return null;
  const d = new DataView(b.buffer), kind = KINDS[b[8]];
  return kind ? { id: d.getUint16(0) * 2 ** 32 + d.getUint32(2), day: d.getUint16(6), kind } : null;
}
