// Locking a key to one holder, so that nobody else opens it: hybrid, ML-KEM-768 with X25519. A file of its own, 80 KB of it, because it is needed only when
// somebody comes in or the key changes, and not at every opening (identity.ts fetches it).
import * as HPKE from 'hpke'
import { AEAD_ChaCha20Poly1305, KDF_HKDF_SHA256, KEM_MLKEM768_X25519 } from '@panva/hpke-noble'
import type { Bytes } from './bytes.ts'

const suite = new HPKE.CipherSuite(KEM_MLKEM768_X25519, KDF_HKDF_SHA256, AEAD_ChaCha20Poly1305)
export type Pair = HPKE.KeyPair
export const pairOf = (seed: Bytes): Promise<Pair> => suite.DeriveKeyPair(seed, true)
export const publicOf = (p: Pair): Promise<Bytes> => suite.SerializePublicKey(p.publicKey)
export async function sealTo(pub: Bytes, info: Bytes, secret: Bytes) {
  const r = await suite.Seal(await suite.DeserializePublicKey(pub), secret, { info })
  return { enc: r.encapsulatedSecret, ct: r.ciphertext }
}
export const openFor = (p: Pair, info: Bytes, enc: Bytes, ct: Bytes): Promise<Bytes> => suite.Open(p, enc, ct, { info })
