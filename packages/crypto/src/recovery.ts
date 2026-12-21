// Recovery key: 128 random bits, Crockford base32, with the bech32m checksum (any 4 wrong characters are caught).
// Shown as eight groups of four.
import { type Bytes, rand } from './bytes.ts'
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const HRP = 'vidura1'

export const BECH32M = 0x2bc830a3
export function polymod(values: number[]): number {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]
  let c = 1
  for (const v of values) {
    const top = c >>> 25
    c = ((c & 0x1ffffff) << 5) ^ v
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) c ^= GEN[i]
  }
  return c >>> 0
}
export const hrpValues = (s: string): number[] => [...[...s].map((c) => c.charCodeAt(0) >> 5), 0, ...[...s].map((c) => c.charCodeAt(0) & 31)]
const hrp = hrpValues(HRP)

export const newRecoverySecret = (): Bytes => rand(16)
export function recoveryText(secret: Bytes): string {
  if (secret.length !== 16) throw new Error('need 128 bits')
  const bits = [...secret].map((b) => b.toString(2).padStart(8, '0')).join('') + '00'
  const data = Array.from({ length: 26 }, (_, i) => parseInt(bits.slice(i * 5, i * 5 + 5), 2))
  const m = polymod([...hrp, ...data, 0, 0, 0, 0, 0, 0]) ^ BECH32M
  const check = Array.from({ length: 6 }, (_, i) => (m >>> (5 * (5 - i))) & 31)
  return [...data, ...check].map((v) => ALPHABET[v]).join('').replace(/(.{4})(?=.)/g, '$1-')
}
/** Accepts lower case, spaces and dashes, and O/I/L typed for 0/1. Returns null when it cannot be a key. */
export function parseRecovery(typed: string): Bytes | null {
  const s = typed.toUpperCase().replace(/[\s-]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1')
  if (s.length !== 32) return null
  const v = [...s].map((c) => ALPHABET.indexOf(c))
  if (v.includes(-1) || polymod([...hrp, ...v]) !== BECH32M) return null
  const bits = v.slice(0, 26).map((x) => x.toString(2).padStart(5, '0')).join('')
  if (!bits.endsWith('00')) return null
  return Uint8Array.from({ length: 16 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8), 2))
}
