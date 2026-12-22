// Signing in answers one question: may this device fetch these locked records? It opens nothing.
// Any holder in the vault's ring may sign in, with the key the ring already lists. So there is no second list of
// devices to keep in step, and taking a holder out of the ring ends its access in the same step.
import { type Bytes, b64, concat, derive, hash, lp, rand } from './bytes.ts'
import { type Holder, sign } from './identity.ts'
import { readToken, requestMsg, signInMsg } from './session.ts'
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'

export const signIn = (h: Holder, host: string, vault: Bytes, challenge: Bytes): Bytes => sign(h, signInMsg(host, vault, h.signPub, challenge))

/** Goes with one request: whoever holds only the token cannot make it. `body` is the very bytes that are sent. */
export const prove = (h: Holder, token: string, call: string, body: Bytes): string => {
  const { vault, secret } = readToken(token)!
  return b64(sign(h, requestMsg(vault, call, hash(secret), hash(body))))
}

// A paper key works alone: no name, no email. It leaves a note at the door that says which vault it opens.
// The note is filed under a name only the paper key can work out, and locked, so the door cannot tell whose it is.
export const paperName = (secret: Bytes): Bytes => derive(secret, 'vidura/1/paper-name').slice(0, 16)
const paperCipher = (secret: Bytes, nonce: Bytes) => xchacha20poly1305(derive(secret, 'vidura/1/paper-note'), nonce, lp('vidura/1/paper-note', paperName(secret)))
export const paperNote = (secret: Bytes, vault: Bytes): Bytes => { const nonce = rand(24); return concat(nonce, paperCipher(secret, nonce).encrypt(vault)) }
export const readPaperNote = (secret: Bytes, note: Bytes): Bytes => paperCipher(secret, note.slice(0, 24)).decrypt(note.slice(24))
