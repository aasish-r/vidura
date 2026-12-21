// One lock for everything that leaves a device.
//   byte 0      format version = 1
//   byte 1      suite = 1 (XChaCha20-Poly1305, HKDF-SHA256)
//   bytes 2-5   key epoch, big endian
//   bytes 6-29  random 24-byte nonce
//   bytes 30-   ciphertext of the padded text, then a 16-byte tag
// Where a box belongs is bound into its lock. A server that moves, swaps, renumbers or relabels one is caught.
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { type Bytes, concat, derive, lp, rand, u32, utf8 } from './bytes.ts'

export type Place =
  | { at: 'box'; dev: number; n: number }                          // device `dev`'s n-th box
  | { at: 'part'; upto: number; i: number; parts: number }         // part i of the snapshot that covers the log up to `upto`
  | { at: 'file'; file: Bytes; i: number; parts: number }          // part i of an attachment
  | { at: 'value'; record: string; field: string }                 // a sealed value, inside a record (the second lock)
  | { at: 'record'; record: Bytes; rev: number }                   // one record of a shared thing

const HEAD = 30
/** What the lock adds to the padded text. */
export const LOCK_BYTES = HEAD + 16

const where = (p: Place): Bytes[] => {
  switch (p.at) {
    case 'box': return [u32(p.dev), u32(p.n)]
    case 'part': return [u32(p.upto), u32(p.i), u32(p.parts)]
    case 'file': return [p.file, u32(p.i), u32(p.parts)]
    case 'value': return [utf8(p.record), utf8(p.field)]
    case 'record': return [p.record, u32(p.rev)]
  }
}
const bound = (head: Bytes, space: Bytes, p: Place) => lp(`vidura/1/${p.at}`, head, space, ...where(p))

/** 256 bytes at least, then Padme sizes: at most about 12% extra, and a size says little. */
export function paddedLength(n: number): number {
  if (n <= 256) return 256
  const e = Math.floor(Math.log2(n))
  const s = Math.floor(Math.log2(e)) + 1
  const step = 2 ** (e - s)
  return Math.ceil(n / step) * step
}
export function pad(p: Bytes): Bytes {
  const out = new Uint8Array(paddedLength(p.length + 1))
  out.set(p); out[p.length] = 0x80
  return out
}
export function unpad(p: Bytes): Bytes {
  let i = p.length - 1
  while (i >= 0 && p[i] === 0) i--
  if (i < 0 || p[i] !== 0x80) throw new Error('bad padding')
  return p.subarray(0, i)
}

/** Slow (a key derivation), so callers that lock many boxes keep the result. See Lock. */
export const boxKey = (epochKey: Bytes, space: Bytes, epoch: number): Bytes => derive(epochKey, 'vidura/1/record-key', space, u32(epoch))

/** `nonce` is a parameter only so that test vectors can be made. Lock.seal, which product code uses, has no such parameter. */
export function sealWith(key: Bytes, epoch: number, space: Bytes, place: Place, plain: Bytes, nonce: Bytes = rand(24)): Bytes {
  const head = concat(new Uint8Array([1, 1]), u32(epoch), nonce)
  return concat(head, xchacha20poly1305(key, nonce, bound(head, space, place)).encrypt(pad(plain)))
}
/** Written by a newer Vidura. Keep the bytes, change nothing, ask for an update. */
export class TooNew extends Error {}
/** The key epoch a box was locked under. The server reads this too, and refuses an old one. */
export function epochOf(box: Bytes): number {
  if (box.length < LOCK_BYTES) throw new Error('short box')
  if (box[0] !== 1 || box[1] !== 1) throw new TooNew('unknown lock version')
  return new DataView(box.buffer, box.byteOffset).getUint32(2)
}
export function openWith(key: Bytes, space: Bytes, place: Place, box: Bytes): Bytes {
  epochOf(box)
  const head = box.subarray(0, HEAD)
  return unpad(xchacha20poly1305(key, head.subarray(6), bound(head, space, place)).decrypt(box.subarray(HEAD)))
}
