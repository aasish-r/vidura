// What is inside a box and inside a part of a snapshot, before locking: CBOR around the parcels, all of it squeezed with deflate.
// The parcels are the core's (JSON). See docs/decisions/080 for why, and for the sizes measured.
import { TooNew, type Bytes } from '@vidura/crypto';
import { decode, encode } from './cbor.ts';
import { streamed } from './streamed.ts';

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

/** The most that a box, and a part of a snapshot, may hold once it is unpacked, in bytes. A box has little more than one change at its largest (CHANGE_MAX), and a part one record more than its
 *  share of a long life. 200 MB of nothing squeeze to 194 KB, so it is counted while it unpacks and never after. */
export const UNPACKED = { box: 4_000_000, part: 32_000_000 } as const;
/** The most changes in a box. Ours has never put more than this into one, in no version: a first link after three years makes some 1,400, and 256 KB of the smallest changes there are make 2,500. */
export const CHANGES = 5_000;
/** The most single values in a box or a part, whatever they are and whatever their name is. The lists below at their longest and all the changes come to 205,000. Four million bytes hold as many values, and each of them weighs far more than its byte. */
export const VALUES = 300_000;
/** What a change and what a number weigh beside their bytes, about, once they are open. */
const EACH = { change: 200, number: 30 } as const;
/** What was locked opened, and is not what a device writes. Whoever wrote it has a fault or is no app of ours. It counts as empty, and because the bytes alone decide, it does so on every device. */
export class Unfit extends Error { override name = 'Unfit'; }

async function through(b: Bytes, s: CompressionStream | DecompressionStream, most = Infinity): Promise<Bytes> {
  const from = streamed(b).pipeThrough(s).getReader(), all: Bytes[] = []; let size = 0;
  for (;;) {
    const { done, value } = await from.read(); if (done) break;
    size += value.length; if (size > most) { await from.cancel().catch(() => {}); throw new Unfit('too much'); }
    all.push(value);
  }
  const out = new Uint8Array(size); let at = 0; for (const x of all) { out.set(x, at); at += x.length; } return out;
}
async function wrap(v: unknown): Promise<Bytes> {
  const z = await through(encode(v), new CompressionStream('deflate-raw')), out = new Uint8Array(z.length + 1);
  out[0] = FORMAT; out.set(z, 1); return out;
}
async function unwrap(b: Bytes, most: number, weighs?: (n: number) => void): Promise<unknown> {
  if (b[0] > FORMAT) throw new TooNew('written by a newer Vidura');
  if (b[0] < 1) throw new Unfit('no format');              // a lower one is from an app before this, and is read. Whoever raises FORMAT must still know how each lower one is made
  try { const all = await through(b.subarray(1), new DecompressionStream('deflate-raw'), most); weighs?.(all.length); return decode(all, VALUES); } catch (e) { throw e instanceof Unfit ? e : new Unfit('not packed as ours'); }
}

// ---- the shape ----
// As in shape.ts of the core: every version has to say the same about the same bytes, so this is never made stricter or looser. A name that is not known here is somebody's who is newer, and is passed over.
/** How many boxes one device may name at a time. As many as anybody may send in a day, so whoever went on without all of them can still say so. */
export const NAMED = 20_000;
type Check = (v: unknown) => boolean;
const whole: Check = (v) => Number.isSafeInteger(v) && (v as number) >= 0, dev: Check = (v) => whole(v) && (v as number) < 36 ** 4, bytes: Check = (v) => v instanceof Uint8Array, flag: Check = (v) => typeof v === 'boolean', face: Check = (v) => typeof v === 'string' && v.length <= 200;
const some = (one: Check, most = NAMED): Check => (v) => Array.isArray(v) && v.length <= most && v.every(one), lost = some((x) => Array.isArray(x) && x.length === 2 && dev(x[0]) && whole(x[1]));
const like = (v: unknown, must: Record<string, Check>, may: Record<string, Check>): boolean => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || v instanceof Uint8Array) return false; const o = v as Record<string, unknown>;
  return Object.entries(must).every(([k, c]) => Object.hasOwn(o, k) && c(o[k])) && Object.entries(may).every(([k, c]) => !Object.hasOwn(o, k) || o[k] === undefined || c(o[k]));
};
const read: Check = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([k, n]) => /^(0|[1-9]\d{0,6})$/.test(k) && dev(+k) && whole(n));
const BOX = { changes: some(bytes, CHANGES) }, MORE = { forgets: flag, fold: (v: unknown) => like(v, { upto: whole, face }, { lost, pool: some(dev) }), wants: lost, lacksMore: whole, has: lost };
export const boxOut = (b: Box): Promise<Bytes> => wrap(b);
/** Throws `TooNew` for what a later version wrote, and `Unfit` for what nobody of ours did. */
/** Only what this version knows is held on to. `weighs` hears how much that is, also of what is no box. */
export async function boxIn(b: Bytes, weighs?: (n: number) => void): Promise<Box> {
  const v = await unwrap(b, UNPACKED.box, weighs); if (!like(v, BOX, MORE)) throw new Unfit('no box'); const { changes, forgets, fold, wants, lacksMore, has } = v as Box;
  weighs?.(EACH.change * changes.length + EACH.number * (3 * ((wants?.length ?? 0) + (has?.length ?? 0) + (fold?.lost?.length ?? 0) + (fold?.pool?.length ?? 0))));
  return { changes, ...(forgets === undefined ? {} : { forgets }), ...(fold ? { fold } : {}), ...(wants ? { wants } : {}), ...(lacksMore === undefined ? {} : { lacksMore }), ...(has ? { has } : {}) };
}
export const partOut = (p: Part): Promise<Bytes> => wrap(p);
export async function partIn(b: Bytes): Promise<Part> { const v = await unwrap(b, UNPACKED.part); if (!like(v, { body: bytes }, { head: (h) => like(h, { face, read }, { lost, pool: some(dev) }) })) throw new Unfit('no part'); return v as Part; }
