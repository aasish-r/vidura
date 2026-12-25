// Reading a request and writing an answer, the way packages/sync/src/protocol.ts says.
import { decode, encode } from '@vidura/sync/cbor';
import { type Call, type In, LIMITS, type No, type Out, type Why, fits } from '@vidura/sync/protocol';

type Bytes = Uint8Array<ArrayBuffer>;
export const isNo = (v: object): v is No => 'no' in v;

/** The server says no, and the client knows what to do about it. Travels as 200 with a body. */
export class Refused extends Error {
  no: No;
  constructor(why: Why, more: Partial<No> = {}) { super(why); this.name = 'Refused'; this.no = { ...more, no: why }; }
}
/** An answer without a body: sign in again, come back later, no such thing. */
export class Status extends Error {
  code: number; after?: number;
  constructor(code: number, after?: number) { super(String(code)); this.name = 'Status'; this.code = code; this.after = after; }
}

/** Set on the way from an object to the Worker, for the log's one line, and taken off before the answer leaves. */
export const WHY = 'x-why';
export function answer(v: Out<Call> | No | { codes: string[] }): Response {
  return new Response(encode(v) as Bytes, { headers: { 'content-type': 'application/cbor', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(isNo(v) ? { [WHY]: v.no } : {}) } });
}
/** Null for something we did not mean to throw. The caller logs it. */
export function told(e: unknown): Response | null {
  if (e instanceof Refused) return answer(e.no);
  if (e instanceof Status) return new Response(null, { status: e.code, headers: { 'cache-control': 'no-store', ...(e.after ? { 'retry-after': String(e.after) } : {}) } });
  return null;
}

/** Reads at most `max` bytes. */
export async function body(req: Request, max: number): Promise<Bytes> {
  const length = Number(req.headers.get('content-length') ?? Number.NaN);
  if (length > max) throw new Status(413);
  // The network holds a body to the length it named, so this can be read in one go, which costs a quarter of the CPU time (measured with 1 MB).
  if (length >= 0) return new Uint8Array(await req.arrayBuffer());
  const got: Uint8Array[] = [];
  let n = 0;
  if (req.body) for await (const part of req.body) {
    n += part.length;
    if (n > max) throw new Status(413);
    got.push(part);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const p of got) { all.set(p, at); at += p.length; }
  return all;
}
/** A message with exactly the parts it should have. One part more, such as a passkey's unlocking value, and it is refused. */
export function parse<K extends Call>(bytes: Uint8Array, call: K): In<K> {
  let v: unknown;
  try { v = decode(bytes); } catch { throw new Refused('bad'); }
  if (!fits(call, v)) throw new Refused('bad');
  return v;
}
export const read = async <K extends Call>(req: Request, call: K): Promise<In<K>> => parse(await body(req, LIMITS.body), call);
