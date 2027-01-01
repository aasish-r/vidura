// Linking a new device. Everything starts from one random secret that the server never sees: it travels in a QR code,
// after the '#' of a link. The server passes five notes through a mailbox it cannot read.
//
//   old1  the old device: which vault this is
//   new1  the new device: a fingerprint (hash) of the entry it is about to show
//   old2  the old device: a fresh random number
//   new2  the new device: the entry itself
//         ... both screens now show six digits, and the person compares them ...
//   old3  the old device: you are in
//
// Why the hash comes first: whoever photographed the code can also answer. If they could see everything before
// choosing their keys, they could try a million of them and match the six digits. Committed first, they get one guess.
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { type Bytes, concat, derive, equal, hash, lp, rand, utf8 } from './bytes.ts'

export type Note = 'old1' | 'new1' | 'old2' | 'new2' | 'old3'
export const newLinkSecret = (): Bytes => rand(32)
/** What the server files the mailbox under. Knowing it does not reveal the secret. */
export const mailboxName = (secret: Bytes): Bytes => derive(secret, 'vidura/1/lookup').slice(0, 16)

const cipher = (secret: Bytes, which: Note, nonce: Bytes) =>
  xchacha20poly1305(derive(secret, 'vidura/1/channel', utf8(which)), nonce, lp('vidura/1/channel', mailboxName(secret)))
export function sealNote(secret: Bytes, which: Note, msg: Bytes): Bytes {
  const nonce = rand(24)
  return concat(nonce, cipher(secret, which, nonce).encrypt(msg))
}
export const openNote = (secret: Bytes, which: Note, box: Bytes): Bytes => cipher(secret, which, box.slice(0, 24)).decrypt(box.slice(24))

export const commitment = (secret: Bytes, entry: Bytes): Bytes => hash(lp('vidura/1/link-commit', secret, entry))
/** The old device checks this before it shows any digits. */
export const kept = (secret: Bytes, commit: Bytes, entry: Bytes): boolean => equal(commit, commitment(secret, entry))

/**
 * `old2` of a link that waits for a day (docs/decisions/276). There the two are seldom present together, and any device of the inviter may be the one that answers. `key` is made with the link and lies in the
 * inviter's own vault: it is not in the link, so whoever holds that cannot know this number before they have bound themselves. Made from the very commitment it answers, it is the same on each of the
 * inviter's devices and after each restart, and another commitment would get another one. So nobody learns anything by asking twice.
 */
export const answerTo = (key: Bytes, old1: Bytes, new1: Bytes): Bytes => derive(key, 'vidura/1/link-answer', old1, new1)

/** Six digits both screens show, worked out from everything that was said. */
export function digits(secret: Bytes, said: { old1: Bytes; new1: Bytes; old2: Bytes; new2: Bytes }): string {
  const d = derive(secret, 'vidura/1/digits', said.old1, said.new1, said.old2, said.new2)
  return String(new DataView(d.buffer, d.byteOffset).getUint32(0) % 1_000_000).padStart(6, '0')
}
