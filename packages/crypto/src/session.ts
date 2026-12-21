// The parts of signing in that both sides need. No signing or wrapping code here, so the server stays light.
import { type Bytes, b64, lp, unb64, utf8 } from './bytes.ts'

/** Names the host, so a look-alike site cannot pass our challenge on and use the answer. */
export const signInMsg = (host: string, vault: Bytes, member: string, challenge: Bytes): Bytes =>
  lp('vidura/1/sign-in', utf8(host), vault, utf8(member), challenge)

/** A session token carries its vault id, so the server knows which object to ask without keeping a list. */
export const readToken = (t: string): { vault: Bytes; secret: Bytes } | null => {
  const [v, s, more] = t.split('.')
  if (!v || !s || more !== undefined) return null
  try {
    const vault = unb64(v), secret = unb64(s)
    return vault.length === 32 && secret.length === 32 ? { vault, secret } : null
  } catch { return null }
}
export const makeToken = (vault: Bytes, secret: Bytes): string => `${b64(vault)}.${b64(secret)}`
