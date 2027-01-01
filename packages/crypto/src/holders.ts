// Where the seeds come from. Every holder is one 32-byte seed, and each source keeps it differently:
//   a phone     locked by an Android Keystore key (Kotlin does that; it hands us the seed)
//   a browser   locked by a WebCrypto key that cannot be exported (the engine's browser.ts)
//   a passkey   not kept at all: the authenticator gives the same secret each time (PRF)
//   paper       not kept at all: typed in
import { type Bytes, b64, derive, rand, utf8 } from './bytes.ts'
import { type Holder, holder } from './identity.ts'

/** The vault and the sealed values have separate rings, so each holder has two seeds that do not reveal each other. */
export type Which = 'vault' | 'sealed'

export const newDeviceSeed = (): Bytes => rand(32)
/** What a device is called in the ring. Worked out from its seed, so that a device stopped halfway through coming in is the same one when it goes on. */
export const deviceId = (seed: Bytes): string => b64(derive(seed, 'vidura/1/device-id').slice(0, 16))
export const paperHolder = (secret: Bytes, which: Which): Promise<Holder> => holder(derive(secret, `vidura/1/paper-${which}`))

// --- passkeys ---

/** The two inputs the authenticator turns into two secrets, in one touch. Never change them: they are the lock. */
export const PRF_INPUT = { vault: utf8('vidura/1/unlock'), sealed: utf8('vidura/1/sealed') }
/** What came back. The PRF values are vault keys: they become holders at once and are never stored, sent or logged. */
export interface PasskeyAnswer { credential: Bytes; host: string; vault: Bytes; prf?: { vault: Bytes; sealed: Bytes } }
/**
 * The browser's or the phone's passkey call. The rules for whoever implements it:
 * ask with userVerification and residentKey 'required'; the user handle is the 32-byte vault id; bind to the app's full
 * host name and report it as `host`; if creation returned no PRF value, ask once more with `get`; believe only a returned
 * value, never the "supported" flag. No part of the credential is sent to our server, which has no use for it.
 */
export interface Passkeys {
  create(vault: Bytes, input: typeof PRF_INPUT): Promise<PasskeyAnswer>
  /** null: the person cancelled, or has none. That is never an error. */
  get(input: typeof PRF_INPUT): Promise<PasskeyAnswer | null>
}
export const passkeyHolder = (prf: { vault: Bytes; sealed: Bytes }, which: Which): Promise<Holder> => holder(derive(prf[which], 'vidura/1/passkey'))
