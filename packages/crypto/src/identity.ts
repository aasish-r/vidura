// A key holder: one 32-byte seed gives a hybrid KEM key pair and an Ed25519 signing key.
import * as HPKE from 'hpke'
import { AEAD_ChaCha20Poly1305, KDF_HKDF_SHA256, KEM_MLKEM768_X25519 } from '@panva/hpke-noble'
import { ed25519 } from '@noble/curves/ed25519.js'
import { type Bytes, derive, rand } from './bytes.ts'

export const suite = new HPKE.CipherSuite(KEM_MLKEM768_X25519, KDF_HKDF_SHA256, AEAD_ChaCha20Poly1305)
export type Holder = { signSecret: Bytes; signPub: Bytes; kem: HPKE.KeyPair; kemPub: Bytes }

export async function holder(seed: Bytes = rand(32)): Promise<Holder> {
  const signSecret = derive(seed, 'vidura/1/sign')
  const kem = await suite.DeriveKeyPair(derive(seed, 'vidura/1/kem'), true)
  return { signSecret, signPub: ed25519.getPublicKey(signSecret), kem, kemPub: await suite.SerializePublicKey(kem.publicKey) }
}
export const sign = (h: Holder, msg: Bytes): Bytes => ed25519.sign(msg, h.signSecret)
export const verify = (pub: Bytes, msg: Bytes, sig: Bytes): boolean => {
  try { return ed25519.verify(sig, msg, pub, { zip215: false }) } catch { return false }
}
export async function wrapTo(kemPub: Bytes, info: Bytes, secret: Bytes) {
  const r = await suite.Seal(await suite.DeserializePublicKey(kemPub), secret, { info })
  return { enc: r.encapsulatedSecret, ct: r.ciphertext }
}
export const unwrap = (h: Holder, info: Bytes, enc: Bytes, ct: Bytes): Promise<Bytes> => suite.Open(h.kem, enc, ct, { info })
