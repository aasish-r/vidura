import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 } from '@noble/hashes/sha2.js'

export type Bytes = Uint8Array
export const utf8 = (s: string): Bytes => new TextEncoder().encode(s)
export const text = (b: Bytes): string => new TextDecoder('utf-8', { fatal: true }).decode(b)
export const rand = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n))
export const hash = (b: Bytes): Bytes => sha256(b)

export function concat(...parts: Bytes[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}
export function u32(n: number): Bytes {
  if (!Number.isInteger(n) || n < 0 || n > 0xffffffff) throw new Error('u32 range')
  const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b
}
/** Every hash, signature, MAC, KDF label and AAD input goes through this: each part is preceded by its length,
 *  so ("ab","c") and ("a","bc") can never collide. The first part is always a purpose label. */
export const lp = (label: string, ...parts: Bytes[]): Bytes =>
  concat(...[utf8(label), ...parts].map((p) => concat(u32(p.length), p)))

export const derive = (secret: Bytes, label: string, ...ctx: Bytes[]): Bytes =>
  hkdf(sha256, secret, undefined, lp(label, ...ctx), 32)

export function equal(a: Bytes, b: Bytes): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]
  return d === 0
}
export const b64 = (b: Bytes): string => {
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}
export const unb64 = (s: string): Bytes => {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('bad base64url')
  const raw = atob(s.replaceAll('-', '+').replaceAll('_', '/')), out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  // Four letters are three bytes in one way only. What is left at the end has bits that say nothing, and they must be 0.
  const whole = Math.floor(s.length / 4)
  if (b64(out.subarray(whole * 3)) !== s.slice(whole * 4)) throw new Error('non-canonical base64url')
  return out
}
export const hex = (b: Bytes): string => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
export const unhex = (s: string): Bytes => Uint8Array.from(s.match(/../g) ?? [], (h) => parseInt(h, 16))

/** What was asked for did not come: an answer of the server's, or a file of our own (identity.ts). It says nothing about anybody's key. */
export class Offline extends Error {}
