// A key holder: one 32-byte seed gives a hybrid KEM key pair and an Ed25519 signing key.
import { ed25519 } from '@noble/curves/ed25519.js'
import { type Bytes, Offline, derive, equal, rand } from './bytes.ts'
import type { Pair } from './kem.ts'

/** `pair`: worked out when it is needed. */
export type Holder = { signSecret: Bytes; signPub: Bytes; kemSeed: Bytes; kemPub: Bytes; pair?: Pair }

/** `here`: it has come, or is on its way. `bring` is another one in a test that takes the file away. */
export const kemFile: { here?: Promise<typeof import('./kem.ts')>; bring: () => Promise<typeof import('./kem.ts')> } = { bring: () => import('./kem.ts') }
export const kem = (): Promise<typeof import('./kem.ts')> => kemFile.here ??= kemFile.bring().catch(() => { kemFile.here = undefined; throw new Offline('a file did not come') })

const signer = (seed: Bytes) => { const signSecret = derive(seed, 'vidura/1/sign'); return { signSecret, signPub: ed25519.getPublicKey(signSecret), kemSeed: derive(seed, 'vidura/1/kem') } }
export async function holder(seed: Bytes = rand(32)): Promise<Holder> {
  const k = await kem(), s = signer(seed), pair = await k.pairOf(s.kemSeed)
  return { ...s, pair, kemPub: await k.publicOf(pair) }
}
/** A holder whose entry in a checked ring is known. Its key for signing is worked out; the other one is taken from the entry, and held against the seed before it opens anything (`unwrap`). */
export const known = (seed: Bytes, kemPub: Bytes): Holder => ({ ...signer(seed), kemPub })
export const sign = (h: Holder, msg: Bytes): Bytes => ed25519.sign(msg, h.signSecret)
export const verify = (pub: Bytes, msg: Bytes, sig: Bytes): boolean => {
  try { return ed25519.verify(sig, msg, pub, { zip215: false }) } catch { return false }
}
export const wrapTo = async (kemPub: Bytes, info: Bytes, secret: Bytes) => (await kem()).sealTo(kemPub, info, secret)
export async function unwrap(h: Holder, info: Bytes, enc: Bytes, ct: Bytes): Promise<Bytes> {
  const k = await kem()
  if (!h.pair) { const p = await k.pairOf(h.kemSeed); if (!equal(await k.publicOf(p), h.kemPub)) throw new Error('that entry has another key'); h.pair = p }
  return k.openFor(h.pair, info, enc, ct)
}
