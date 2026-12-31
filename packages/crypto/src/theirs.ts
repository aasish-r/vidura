// Whose device is whose where several people share one ring (docs/decisions/237). A person has a key of their own there, and is called by it: so nobody else can speak for them.
import { type Bytes, b64, derive, lp, rand, unb64, utf8 } from './bytes.ts'
import { type Holder, sign, verify } from './identity.ts'
import { ed25519 } from '@noble/curves/ed25519.js'

export const newPersonKey = (): Bytes => rand(32)
const secretOf = (key: Bytes): Bytes => derive(key, 'vidura/1/person')
/** The name that this key has among the others: its public half. */
export const personOf = (key: Bytes): string => b64(ed25519.getPublicKey(secretOf(key)))
const theirsMsg = (ring: string, device: string, person: string, name: string): Bytes => lp('vidura/1/theirs', unb64(ring), utf8(device), utf8(person), utf8(name))
const leftMsg = (ring: string, person: string): Bytes => lp('vidura/1/left', unb64(ring), utf8(person))
/** The person says it of a device, with the name they want to be known by. */
export const saysTheirs = (key: Bytes, ring: string, device: string, name: string): string => b64(ed25519.sign(theirsMsg(ring, device, personOf(key), name), secretOf(key)))
/** And the device says it of itself: nobody makes another's device their own. */
export const saysOfItself = (h: Holder, ring: string, device: string, person: string, name: string): string => b64(sign(h, theirsMsg(ring, device, person, name)))
export const saysLeft = (key: Bytes, ring: string): string => b64(ed25519.sign(leftMsg(ring, personOf(key)), secretOf(key)))
const holds = (pub: string, msg: () => Bytes, sig: unknown): boolean => { try { return typeof sig === 'string' && sig.length === 86 && pub.length === 43 && verify(unb64(pub), msg(), unb64(sig)) } catch { return false } }
/** `pub`: the person's own name, or the device's key as it stands in the ring. */
export const isTheirs = (pub: string, ring: string, device: string, person: string, name: string, sig: unknown): boolean => holds(pub, () => theirsMsg(ring, device, person, name), sig)
export const hasLeft = (ring: string, person: string, sig: unknown): boolean => holds(person, () => leftMsg(ring, person), sig)
