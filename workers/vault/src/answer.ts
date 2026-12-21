import { type Value, carriesPrf, decode, encode } from '@vidura/server';

/** Every way this server says no, and the status it travels under. The app reads `why`, not the status. */
export const STATUS = {
  bad: 400,            // not a message we know
  prf: 400,            // carried a passkey's unlocking value
  version: 426,        // speaks a protocol we no longer support, or do not yet
  'signed-out': 401,   // no session, or it ended
  signature: 401,      // the proof does not hold
  removed: 403,        // this device was taken out of the ring
  origin: 403,
  invite: 403,
  device: 403,         // needs a device, not only a passkey
  'no-vault': 404, wait: 404, gone: 404,
  conflict: 409,       // the ring moved on; fetch it and try again
  ring: 409,           // the ring's own rules refuse this change
  taken: 409, gap: 409, copy: 409, 'old-key': 409, behind: 409,
  big: 413,
  full: 507,           // the vault's space, or today's number of boxes
  'one-key': 403,      // not before a passkey or a recovery key exists
  devices: 429, limit: 429,
  busy: 429,           // too many requests; wait a minute
  error: 500,
} as const;
export type Why = keyof typeof STATUS;
export type Refusal = { t: 'no'; why: Why; [more: string]: More };
type More = string | number | number[] | undefined;

export class No extends Error {
  why: Why; more: Record<string, More>;
  constructor(why: Why, more: Record<string, More> = {}) { super(why); this.name = 'No'; this.why = why; this.more = more; }
}
export const refusal = (n: No): Refusal => ({ ...n.more, t: 'no', why: n.why });
export const isNo = (v: unknown): v is Refusal => !!v && typeof v === 'object' && (v as Refusal).t === 'no';

export function answer(v: Value, headers: HeadersInit = {}): Response {
  const status = isNo(v) ? STATUS[v.why] : 200;
  return new Response(encode(v), { status, headers: { 'content-type': 'application/cbor', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(isNo(v) ? { 'x-why': v.why } : {}), ...headers } });
}

/** Reads at most `max` bytes, whatever the length header claims. */
export async function body(req: Request, max: number): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(req.headers.get('content-length') ?? 0) > max) throw new No('big');
  const got: Uint8Array[] = [];
  let n = 0;
  if (req.body) for await (const part of req.body) {
    n += part.length;
    if (n > max) throw new No('big');
    got.push(part);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const p of got) { all.set(p, at); at += p.length; }
  return all;
}

export function message(b: Uint8Array): Value {
  let v: Value;
  try { v = decode(b); } catch { throw new No('bad'); }
  if (carriesPrf(v)) throw new No('prf');
  return v;
}
