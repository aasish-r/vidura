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
export interface Box { changes: Bytes[]; forgets?: boolean; fold?: Fold; wants?: Lost[]; lacksMore?: number; has?: Lost[] }
/** `read`: per device, the number of its last box inside this snapshot. */
export interface Head { face: string; read: Record<string, number>; lost?: Lost[]; pool?: number[] }
/** `head` is in part 0 only. */
export interface Part { head?: Head; body: Bytes }

async function through(b: Bytes, s: CompressionStream | DecompressionStream): Promise<Bytes> {
  return new Uint8Array(await new Response(new Blob([new Uint8Array(b)]).stream().pipeThrough(s)).arrayBuffer());
}
async function wrap(v: unknown): Promise<Bytes> {
  const z = await through(encode(v), new CompressionStream('deflate-raw')), out = new Uint8Array(z.length + 1);
  out[0] = FORMAT; out.set(z, 1); return out;
}
async function unwrap(b: Bytes): Promise<unknown> {
  // A lower one is from an app before this, and is read. Whoever raises FORMAT must still know how each lower one is made.
  if (b[0] < 1 || b[0] > FORMAT) throw new TooNew('written by a newer Vidura');
  return decode(await through(b.subarray(1), new DecompressionStream('deflate-raw')));
}
export const boxOut = (b: Box): Promise<Bytes> => wrap(b);
export const boxIn = async (b: Bytes): Promise<Box> => await unwrap(b) as Box;
export const partOut = (p: Part): Promise<Bytes> => wrap(p);
export const partIn = async (b: Bytes): Promise<Part> => await unwrap(b) as Part;
