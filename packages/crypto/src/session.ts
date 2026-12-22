// The parts of signing in that both sides need. No signing or wrapping code here, so the server stays light.
import { type Bytes, b64, lp, unb64, utf8 } from './bytes.ts'

/** Names the host, so a look-alike site cannot pass our challenge on and use the answer. */
export const signInMsg = (host: string, vault: Bytes, key: Bytes, challenge: Bytes): Bytes =>
  lp('vidura/1/sign-in', utf8(host), vault, key, challenge)

/**
 * What a holder signs with every request that writes, costs or deletes. A token alone only reads. It names the call, the session
 * (`keep` is the hash of the token's secret) and the bytes sent, so one signature is good for nothing else.
 */
export const requestMsg = (vault: Bytes, call: string, keep: Bytes, body: Bytes): Bytes => lp('vidura/1/request', vault, utf8(call), keep, body)

/** A session token carries its vault id, so the server knows which object to ask without keeping a list. */
export const readToken = (t: string): { vault: Bytes; secret: Bytes } | null => {
  const [v, s, more] = t.split('.')
  if (!v || !s || more !== undefined) return null
  try {
    const vault = unb64(v), secret = unb64(s)
    return vault.length === 32 && secret.length === 48 ? { vault, secret } : null
  } catch { return null }
}
export const makeToken = (vault: Bytes, secret: Bytes): string => `${b64(vault)}.${b64(secret)}`
