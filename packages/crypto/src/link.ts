// Device linking and invites: everything starts from one random secret that the server never sees
// (it travels in a QR code or in the part of a link after '#').
import { type Bytes, concat, derive, lp, rand } from './bytes.ts'
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'

export type Side = 'old' | 'new'
/** What the server files the exchange under. Knowing it does not reveal the secret. */
export const lookup = (secret: Bytes): Bytes => derive(secret, 'vidura/1/lookup').slice(0, 16)
const chan = (secret: Bytes, from: Side | 'offer', step: number) => derive(secret, 'vidura/1/channel', new TextEncoder().encode(from), new Uint8Array([step]))

export function send(secret: Bytes, from: Side | 'offer', step: number, msg: Bytes): Bytes {
  const nonce = rand(24)
  return concat(nonce, xchacha20poly1305(chan(secret, from, step), nonce, lp('vidura/1/channel', lookup(secret))).encrypt(msg))
}
export const receive = (secret: Bytes, from: Side | 'offer', step: number, box: Bytes): Bytes =>
  xchacha20poly1305(chan(secret, from, step), box.slice(0, 24), lp('vidura/1/channel', lookup(secret))).decrypt(box.slice(24))

/** Six digits both screens show. Someone who photographed the QR code and answered first gets different digits. */
export function digits(secret: Bytes, ...transcript: Bytes[]): string {
  const d = derive(secret, 'vidura/1/digits', ...transcript)
  return String(new DataView(d.buffer, d.byteOffset).getUint32(0) % 1_000_000).padStart(6, '0')
}
