// What is inside a box and inside a snapshot, before locking: CBOR, squeezed with deflate.
//
// Field names cost nothing worth saving once squeezed, so there is no table of names and no schema to keep in step.
// See docs/decisions/080 for the sizes measured.
import { TooNew, type Bytes } from '@vidura/crypto';
import { decode, encode } from './cbor.ts';
import type { Change, Op, Rec, Stamp, Sum } from './merge.ts';

/** The first byte of every locked text. A device that meets a higher one keeps the bytes, stops, and asks for an update. */
export const FORMAT = 1;

/** Said by the device that folded: this is what the records added up to at that point. Every device compares. */
export interface Fold { upto: number; sum: Sum }
export interface Box { changes: Change[]; fold?: Fold }
export interface PartHead { t: number; seen: Record<string, Stamp>; read: Record<string, number>; sum: Sum; count: number }
/** `head` is in part 0 only. */
export interface Part { head?: PartHead; recs: [string, Rec][] }

async function through(b: Bytes, s: CompressionStream | DecompressionStream): Promise<Bytes> {
  return new Uint8Array(await new Response(new Blob([new Uint8Array(b)]).stream().pipeThrough(s)).arrayBuffer());
}
async function wrap(v: unknown): Promise<Bytes> {
  const z = await through(encode(v), new CompressionStream('deflate-raw')), out = new Uint8Array(z.length + 1);
  out[0] = FORMAT; out.set(z, 1); return out;
}
async function unwrap(b: Bytes): Promise<unknown[]> {
  if (b[0] !== FORMAT) throw new TooNew('written by a newer Vidura');
  return decode(await through(b.subarray(1), new DecompressionStream('deflate-raw'))) as unknown[];
}

const opOut = (o: Op): unknown[] => o.k === 'set' ? [0, o.r, o.f, o.v] : o.k === 'keep' ? [1, o.r, o.f, o.v, o.over] : [2, o.r];
function opIn([k, r, f, v, over]: unknown[]): Op {
  if (k === 0) return { k: 'set', r: r as string, f: f as string, v };
  if (k === 1) return { k: 'keep', r: r as string, f: f as string, v, over: over as Stamp[] };
  if (k === 2) return { k: 'forget', r: r as string };
  throw new TooNew('a kind of write this version does not know');   // skipping it would lose it for good at the next fold
}
const changeOut = (c: Change): unknown[] => [c.s, c.ops.map(opOut), ...(c.x === undefined ? [] : [c.x])];
const changeIn = ([s, ops, x]: unknown[]): Change => ({ s: s as Stamp, ops: (ops as unknown[][]).map(opIn), ...(x === undefined ? {} : { x }) });
export const changeBytes = (c: Change): Bytes => encode(changeOut(c));
export const readChange = (b: Bytes): Change => changeIn(decode(b) as unknown[]);

export const boxOut = (b: Box): Promise<Bytes> => wrap([b.changes.map(changeOut), b.fold ? [b.fold.upto, b.fold.sum] : null]);
export async function boxIn(b: Bytes): Promise<Box> {
  const [changes, fold] = await unwrap(b) as [unknown[][], [number, Sum] | null];
  return { changes: changes.map(changeIn), ...(fold ? { fold: { upto: fold[0], sum: fold[1] } } : {}) };
}

/** Most records were made by one change, so a record is written as one stamp, the fields that carry it, and the others with their own. */
function recOut([id, r]: [string, Rec]): unknown[] {
  if (r.gone) return [id];
  const all = Object.entries(r.set), s = all[0]?.[1][0] ?? '';
  const same: Record<string, unknown> = {}, own: Record<string, unknown> = {}, taken: string[] = [];
  for (const [f, [at, v]] of all) if (at !== s) own[f] = [at, v]; else if (v === undefined) taken.push(f); else same[f] = v;
  const out: unknown[] = [id, s, same, own, r.keep, taken];
  if (!taken.length) { out.pop(); if (!Object.keys(r.keep).length) { out.pop(); if (!Object.keys(own).length) out.pop(); } }
  return out;
}
function recIn([id, s, same, own, keep, taken]: unknown[]): [string, Rec] {
  if (s === undefined) return [id as string, { gone: true, set: {}, keep: {} }];
  const set: Rec['set'] = { ...(own as Rec['set'] | undefined) };
  for (const f in same as object) set[f] = [s as Stamp, (same as Record<string, unknown>)[f]];
  for (const f of (taken as string[] | undefined) ?? []) set[f] = [s as Stamp, undefined];
  return [id as string, { set, keep: (keep as Rec['keep'] | undefined) ?? {} }];
}
export const recBytes = (id: string, r: Rec): Bytes => encode(recOut([id, r]));
export const readRec = (b: Bytes): [string, Rec] => recIn(decode(b) as unknown[]);

export const partOut = (p: Part): Promise<Bytes> => wrap([p.head ?? null, p.recs.map(recOut)]);
export async function partIn(b: Bytes): Promise<Part> {
  const [head, recs] = await unwrap(b) as [PartHead | null, unknown[][]];
  return { ...(head ? { head } : {}), recs: recs.map(recIn) };
}
