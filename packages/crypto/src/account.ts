// A way in by an account with somebody else, such as Google. Its key is made of two random halves, and either alone says nothing about it:
//   one lies in a folder of the person's own at that company, which our server never reaches
//   one lies with our server, which gives it out against a fresh sign-in with that company
// Whoever has both comes in as a guest: see 'account' in rules.ts, and docs/decisions/140.
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { type Bytes, b64, concat, derive, lp, rand } from './bytes.ts'
import { type Holder, holder } from './identity.ts'

export const newHalf = (): Bytes => rand(32)
const seedOf = (theirs: Bytes, ours: Bytes): Bytes => {
  if (theirs.length !== 32 || ours.length !== 32) throw new Error('half a key has 32 bytes')
  return derive(concat(theirs, ours), 'vidura/1/account')
}
export const accountHolder = (theirs: Bytes, ours: Bytes): Promise<Holder> => holder(seedOf(theirs, ours))
/** What the file with the other half is called. Worked out from ours, so that the right one of several is found and its name says nothing. */
export const accountFile = (ours: Bytes): string => b64(derive(ours, 'vidura/1/account-file').slice(0, 16))
const cipher = (theirs: Bytes, ours: Bytes, nonce: Bytes) => xchacha20poly1305(derive(seedOf(theirs, ours), 'vidura/1/account-note'), nonce, lp('vidura/1/account-note'))
/** Which vault this opens, for whoever has both halves. */
export const accountNote = (theirs: Bytes, ours: Bytes, vault: Bytes): Bytes => { const nonce = rand(24); return concat(nonce, cipher(theirs, ours, nonce).encrypt(vault)) }
export const readAccountNote = (theirs: Bytes, ours: Bytes, note: Bytes): Bytes => cipher(theirs, ours, note.slice(0, 24)).decrypt(note.slice(24))
