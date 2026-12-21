// Record envelope v1.
//   byte 0      format version = 1
//   byte 1      suite = 1 (XChaCha20-Poly1305, HKDF-SHA256)
//   bytes 2-5   key epoch, big endian
//   bytes 6-29  random 24-byte nonce
//   bytes 30-   ciphertext of padded plaintext, then 16-byte tag
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { type Bytes, concat, derive, lp, rand, u32, utf8 } from './bytes.ts'

export type Slot = { ring: Bytes; record: Bytes; rev: number }
const HEAD = 30

/** Bucket sizes: 256 bytes minimum, then Padme (at most about 12% waste). */
export function paddedLength(n: number): number {
  if (n <= 256) return 256
  const e = Math.floor(Math.log2(n))
  const s = Math.floor(Math.log2(e)) + 1
  const mask = 2 ** (e - s) - 1
  return Math.ceil(n / (mask + 1)) * (mask + 1)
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
  return p.slice(0, i)
}
const recordKey = (epochKey: Bytes, ring: Bytes, epoch: number) => derive(epochKey, 'vidura/1/record-key', ring, u32(epoch))
const aad = (head: Bytes, s: Slot) => lp('vidura/1/record', head, s.ring, s.record, u32(s.rev))

/** `nonce` is a parameter only so that test vectors can be made. Product code must not expose it. */
export function sealRecord(epochKey: Bytes, epoch: number, slot: Slot, plain: Bytes, nonce: Bytes = rand(24)): Bytes {
  const head = concat(new Uint8Array([1, 1]), u32(epoch), nonce)
  return concat(head, xchacha20poly1305(recordKey(epochKey, slot.ring, epoch), nonce, aad(head, slot)).encrypt(pad(plain)))
}
export function epochOf(env: Bytes): number {
  if (env.length < HEAD + 16) throw new Error('short envelope')
  if (env[0] !== 1) throw new Error('unknown envelope version')
  if (env[1] !== 1) throw new Error('unknown suite')
  return new DataView(env.buffer, env.byteOffset).getUint32(2)
}
export function openRecord(epochKey: Bytes, slot: Slot, env: Bytes): Bytes {
  const epoch = epochOf(env)
  const head = env.slice(0, HEAD)
  return unpad(xchacha20poly1305(recordKey(epochKey, slot.ring, epoch), head.slice(6), aad(head, slot)).decrypt(env.slice(HEAD)))
}
