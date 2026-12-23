// What is inside a box and inside a part of a snapshot, before locking: CBOR around the parcels, all of it squeezed with deflate.
// The parcels are the core's (JSON). See docs/decisions/080 for why, and for the sizes measured.
import { TooNew, type Bytes } from '@vidura/crypto';
import { decode, encode } from './cbor.ts';

/** The first byte of every locked text. A device that meets a higher one keeps the bytes, stops, and asks for an update. */
export const FORMAT = 1;

/** Said by the device that folded: this is what its records looked like after row `upto`. Every device compares. */
/** `lost`: it went on without these boxes, which it could not open (Sync.goOn). Nobody compares with such records, and a device that has one of the boxes folds again. */
/** `pool`: no device had everything, so this holds what these devices had, by number, and the others add theirs. Once all are in, it is a snapshot like any other. */
export interface Fold { upto: number; face: string; lost?: Lost[]; pool?: number[] }
/** A box by its writer's number and its own. */
export type Lost = [dev: number, n: number];
/** `forgets`: something in here is a forget, so the log must be folded within the day. `wants`: this device lacks these boxes, and asks one that has them to fold. `lacksMore`: part of the snapshot up to this row was lost to it as well, so it may lack anything. `has`: another device lacks these, and this one has them. */
export interface Box { changes: Bytes[]; forgets?: boolean; fold?: Fold; wants?: Lost[]; lacksMore?: number; has?: Lost[]; /** Written after a lock of the person's stood behind this device, which came by an account: `Account.proof`. */ proof?: string }
/** `read`: per device, the number of its last box inside this snapshot. */
export interface Head { face: string; read: Record<string, number>; lost?: Lost[]; pool?: number[]; /** What guests had written by then, by their numbers. */ laid?: Record<string, number> }
/** `head` is in part 0 only. */
export interface Part { head?: Head; body: Bytes }

async function through(b: Bytes, s: CompressionStream | DecompressionStream): Promise<Bytes> {
  return new Uint8Array(await new Response(new Blob([new Uint8Array(b)]).stream().pipeThrough(s)).arrayBuffer());
}
async function wrap(v: unknown): Promise<Bytes> {
  const z = await through(encode(v), new CompressionStream('deflate-raw')), out = new Uint8Array(z.length + 1);
  out[0] = FORMAT; out.set(z, 1); return out;
}
/** The most that a guest's box unpacks to. Ours hold a quarter of it at the most. */
const GUEST_MOST = 4_000_000;
/** What is in a guest's box: its changes, and nothing else that it says. Whoever is behind it may have an app of their own making, so whatever does not fit counts as an empty box, the same for every device. */
export async function guestIn(b: Bytes): Promise<Pick<Box, 'changes' | 'proof'>> {
  try {
    if (b[0] !== FORMAT) return { changes: [] };
    const parts: Uint8Array[] = [], from = new Blob([new Uint8Array(b.subarray(1))]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(); let size = 0;
    for (;;) { const { done, value } = await from.read(); if (done) break; size += value.length; if (size > GUEST_MOST) { void from.cancel().catch(() => {}); return { changes: [] }; } parts.push(value); }
    const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
    const box = decode(all) as Partial<Box> | null, { changes, proof } = box ?? {}; if (!Array.isArray(changes) || !changes.every((c) => c instanceof Uint8Array)) return { changes: [] };
    return { changes, ...(typeof proof === 'string' ? { proof } : {}) };
  } catch { return { changes: [] }; }
}
async function unwrap(b: Bytes): Promise<unknown> {
  if (b[0] !== FORMAT) throw new TooNew('written by a newer Vidura');
  return decode(await through(b.subarray(1), new DecompressionStream('deflate-raw')));
}
export const boxOut = (b: Box): Promise<Bytes> => wrap(b);
export const boxIn = async (b: Bytes): Promise<Box> => await unwrap(b) as Box;
export const partOut = (p: Part): Promise<Bytes> => wrap(p);
export const partIn = async (b: Bytes): Promise<Part> => await unwrap(b) as Part;
