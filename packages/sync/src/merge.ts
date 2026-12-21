// The merge rules, with no knowledge of network, database or keys. The same changes give the same records on every device,
// in whatever order they arrive. If a rule here changes, two app versions can disagree: raise FORMAT in format.ts with it.
import { encode } from './cbor.ts';

/** 11 base-36 characters of time (milliseconds * 1000, plus a counter), then 4 of the device's number. Sorts as text. */
export type Stamp = string;
export const stampOf = (t: number, dev: number): Stamp => t.toString(36).padStart(11, '0') + tagOf(dev);
export const tagOf = (dev: number): string => dev.toString(36).padStart(4, '0');
export const timeOf = (s: Stamp): number => parseInt(s.slice(0, 11), 36);
/** Which device wrote it: the number of the ring change that let it in. */
export const devOf = (s: Stamp): number => parseInt(s.slice(11), 36);
/** Later than anything this device has written or read, so an edit made after seeing another always wins, however wrong the clock is. */
export const tick = (last: number, wallMs: number): number => Math.max(last + 1, Math.floor(wallMs) * 1000);

export type Op =
  | { k: 'set'; r: string; f: string; v: unknown }                   // the newest write wins, field by field
  | { k: 'keep'; r: string; f: string; v: unknown; over: Stamp[] }   // words a person wrote. `over` lists the versions this one knowingly replaces
  | { k: 'forget'; r: string };                                      // final: the content goes, only the id stays
/** One thing the person did. Applied whole or not at all. `x` belongs to the app and is carried unread. */
export interface Change { s: Stamp; ops: Op[]; x?: unknown }

export interface Rec {
  gone?: true;                                       // forgotten. Not the same as deleted, which is an ordinary field
  set: Record<string, [Stamp, unknown]>;
  keep: Record<string, Record<Stamp, unknown>>;      // more than one version: two devices wrote without seeing each other
}
export const FORGOTTEN: Rec = { gone: true, set: {}, keep: {} };

/** One write into one record. Gives back a new record and leaves the old one alone. */
export function merge(r: Rec | undefined, s: Stamp, op: Op): Rec {
  if (r?.gone) return r;                             // nothing brings a forgotten record back
  if (op.k === 'forget') return FORGOTTEN;
  const { set, keep } = r ?? { set: {}, keep: {} };
  if (op.k === 'set') {
    const cur = set[op.f];
    return cur && cur[0] >= s ? r! : { set: { ...set, [op.f]: [s, op.v] }, keep };
  }
  const versions = { ...keep[op.f], [s]: op.v };
  for (const o of op.over) delete versions[o];
  return { set, keep: { ...keep, [op.f]: versions } };
}

/** Take in a record from a snapshot, without losing anything this device has that the snapshot had not seen. */
export function join(a: Rec | undefined, b: Rec, aSaw: (s: Stamp) => boolean, bSaw: (s: Stamp) => boolean): Rec {
  if (a?.gone || b.gone) return FORGOTTEN;
  const set = { ...a?.set }, keep: Rec['keep'] = {};
  for (const f in b.set) if (!set[f] || b.set[f][0] > set[f][0]) set[f] = b.set[f];
  for (const f of new Set([...Object.keys(a?.keep ?? {}), ...Object.keys(b.keep)])) {
    const ka = a?.keep[f] ?? {}, kb = b.keep[f] ?? {}, m: Record<Stamp, unknown> = {};
    // A version missing on one side was replaced there if that side had seen it, and is news to it otherwise.
    for (const s in ka) if (s in kb || !bSaw(s)) m[s] = ka[s];
    for (const s in kb) if (s in ka || !aSaw(s)) m[s] = kb[s];
    keep[f] = m;
  }
  return { set, keep };
}

/** Give a record's stamps new names, after this device had to take a new number. */
export function rename(r: Rec, to: ReadonlyMap<Stamp, Stamp>): Rec {
  if (r.gone) return r;
  const n = (s: Stamp) => to.get(s) ?? s;
  return {
    set: Object.fromEntries(Object.entries(r.set).map(([f, [s, v]]) => [f, [n(s), v]])),
    keep: Object.fromEntries(Object.entries(r.keep).map(([f, m]) => [f, Object.fromEntries(Object.entries(m).map(([s, v]) => [n(s), v]))])),
  };
}

// ---- a checksum of everything ----
// Each record gives two 32-bit numbers and the state is their sum, so one edit costs one record and not fifty thousand.
// It is there to catch our own mistakes. It does not have to stop an attacker: it only travels inside locked boxes.

export type Sum = [number, number];
const sorted = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sorted)
  : v && typeof v === 'object' && !(v instanceof Uint8Array) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)]))
  : v;
export function sumOf(id: string, r: Rec): Sum {
  const b = encode(r.gone ? [id] : [id, sorted(r.set), sorted(Object.fromEntries(Object.entries(r.keep).filter(([, m]) => Object.keys(m).length)))]);
  let x = 0xdeadbeef, y = 0x41c6ce57;                // cyrb53, by bryc (public domain), over bytes
  for (const c of b) { x = Math.imul(x ^ c, 2654435761); y = Math.imul(y ^ c, 1597334677); }
  x = Math.imul(x ^ (x >>> 16), 2246822507) ^ Math.imul(y ^ (y >>> 13), 3266489909);
  y = Math.imul(y ^ (y >>> 16), 2246822507) ^ Math.imul(x ^ (x >>> 13), 3266489909);
  return [x >>> 0, y >>> 0];
}
export const plus = (a: Sum, b: Sum): Sum => [(a[0] + b[0]) >>> 0, (a[1] + b[1]) >>> 0];
export const minus = (a: Sum, b: Sum): Sum => [(a[0] - b[0]) >>> 0, (a[1] - b[1]) >>> 0];
export const alike = (a: Sum, b: Sum): boolean => a[0] === b[0] && a[1] === b[1];
