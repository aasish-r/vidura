// What the server checks, as functions without storage. Import from '@vidura/crypto/server': it leaves out all the
// wrapping code, and uses the runtime's own Ed25519, because a check in JavaScript is too slow for a free Worker.
import { hmac } from '@noble/hashes/hmac.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { type Bytes, b64, concat, equal, hash, lp, rand, unb64, utf8 } from './bytes.ts'
import { type Member, type Ring, type Signed, RingError, no, step } from './rules.ts'
import { makeToken, readToken, signInMsg } from './session.ts'

export { type Bytes, b64, equal, unb64 } from './bytes.ts'
export { TooNew, epochOf } from './envelope.ts'
export { type Kind, type Member, type Ring, type Signed, RingError, packRing, unpackRing } from './rules.ts'
export { readToken } from './session.ts'

async function verifyNative(pub: Bytes, msg: Bytes, sig: Bytes): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey('raw', new Uint8Array(pub), 'Ed25519', false, ['verify'])
    return await crypto.subtle.verify('Ed25519', key, new Uint8Array(sig), new Uint8Array(msg))
  } catch { return false }
}

/** What a change to a vault's ring did, and who signed it. `out` lists the holders whose sessions end now. */
export interface RingStep { ring: Ring; by: string; in: Member[]; out: string[] }
/**
 * Check only the newest change, against the ring kept from last time. Throws RingError if it may not be stored.
 * A vault holds one person's devices, passkeys and paper keys. Anything about other people is refused until sharing ships.
 */
export async function nextRing(kept: Ring | null, change: Signed): Promise<RingStep> {
  let made: ReturnType<typeof step>
  try { made = step(kept, change) } catch (e) { throw e instanceof RingError ? e : new RingError('ring: not a change') }
  const { next, proofs } = made
  const old = kept?.members ?? new Map<string, Member>()
  const added = [...next.members.values()].filter((m) => !old.has(m.id))
  if (added.some((m) => m.role !== 'owner' || m.kind === 'person' || m.invite)) no('a vault holds one person')
  for (const p of proofs) if (!(await verifyNative(p.pub, p.msg, p.sig))) no(p.why)
  const by = [...(kept ?? next).members.values()].find((m) => m.sign === b64(proofs[0].pub))!.id
  return { ring: next, by, in: added, out: [...old.keys()].filter((id) => !next.members.has(id)) }
}

const mac = (secret: Bytes, label: string, ...parts: Bytes[]) => hmac(sha256, secret, lp(label, ...parts)).slice(0, 16)
/**
 * 16 bytes that look random, then the server's 16-byte signature over them. Worked out from the ring's id, so that a person
 * whose first request was answered but never arrived gets the same vault the second time, and no list is needed.
 */
export const makeVaultId = (secret: Bytes, ring: string): Bytes => {
  const name = mac(secret, 'vidura/1/vault-name', unb64(ring))
  return concat(name, mac(secret, 'vidura/1/vault-id', name))
}
/** Before any storage object is opened. A made-up id costs us nothing. */
export const isVaultId = (secret: Bytes, id: Bytes): boolean => id.length === 32 && equal(id.slice(16), mac(secret, 'vidura/1/vault-id', id.slice(0, 16)))

export const newChallenge = (): Bytes => rand(32)
/** Who is signing in, or null. The challenge must be one we gave, unused and under two minutes old. That part is the caller's. */
export async function signInOk(ring: Ring, host: string, vault: Bytes, key: Bytes, challenge: Bytes, sig: Bytes): Promise<Member | null> {
  const m = [...ring.members.values()].find((x) => x.sign === b64(key))
  return m && (await verifyNative(key, signInMsg(host, vault, key, challenge), sig)) ? m : null
}
/** Give `token` to the device and store only `keep`. */
export function newSession(vault: Bytes): { token: string; keep: Bytes } {
  const secret = rand(32)
  return { token: makeToken(vault, secret), keep: hash(secret) }
}
/** Which vault a request is for, and what to look for in its session table. null: not a token, or not an id of ours. */
export function sessionOf(secret: Bytes, token: string): { vault: Bytes; keep: Bytes } | null {
  const t = readToken(token)
  return t && isVaultId(secret, t.vault) ? { vault: t.vault, keep: hash(t.secret) } : null
}

const CODE = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
/** 50 random bits, single use. Read aloud or typed by hand, so without I, L, O and U. */
export const newInviteCode = (): string => [...rand(10)].map((b) => CODE[b & 31]).join('')
/** Store this, not the code. Sloppy typing is forgiven, as it is for a paper key. */
export const inviteCodeHash = (typed: string): Bytes =>
  hash(lp('vidura/1/invite-code', utf8(typed.toUpperCase().replace(/[\s-]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1'))))
