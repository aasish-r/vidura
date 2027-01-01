// Entries of a ring that the app never makes: a key that is changed, somebody who leaves, and an invite that is a holder of its own. What people share came another way (decision 212).
// The rules for them stand in every copy of `rules.ts`, the server's too, so the tests have to be able to make them.
import { type Bytes, derive } from '../src/bytes.ts'
import { type Holder, holder } from '../src/identity.ts'
import type { Member, Ring, Signed } from '../src/rules.ts'
import { currentKey, follows, memberEntry, newMemberId, rekey, signed } from '../src/ring.ts'

/** Change the key; with `fresh`, also replace my own keys (after one of my devices was lost). */
export async function rotate(s: Ring, h: Holder, me: string, key: Bytes, fresh?: Holder): Promise<{ key: Bytes; op: Signed }> {
  const mine = s.members.get(me)!
  const self = fresh ? memberEntry(s.ring, fresh, mine.kind, me, mine.role) : undefined
  const r = await rekey(s.ring, s.epoch + 1, key, [...s.members.values()].map((m) => (self && m.id === me ? self : m)))
  return { key: r.key, op: signed({ ...follows(s, me), kind: 'rotate', ...(self ? { self } : {}), ...r.part }, h) }
}
export const leave = (s: Ring, h: Holder, me: string, heir?: string): Signed =>
  signed({ ...follows(s, me), kind: 'leave', ...(heir ? { heir } : {}) }, h)

/** An invite is a holder whose seed is in the link. Claiming swaps it for the person's own keys and changes the key,
 *  so the link opens nothing written after it was used. */
export const inviteHolder = (secret: Bytes): Promise<Holder> => holder(derive(secret, 'vidura/1/invite-seed'))
export const inviteEntry = (ring: string, inv: Holder, role: Member['role']): Member => memberEntry(ring, inv, 'person', newMemberId(), role, true)
export async function claim(s: Ring, secret: Bytes, inviteId: string, joiner: Holder): Promise<{ me: string; key: Bytes; op: Signed }> {
  const inv = await inviteHolder(secret)
  const key = await currentKey(s, inviteId, inv)
  const m = memberEntry(s.ring, joiner, 'person', newMemberId(), s.members.get(inviteId)!.role)
  const r = await rekey(s.ring, s.epoch + 1, key, [...[...s.members.values()].filter((x) => x.id !== inviteId), m])
  return { me: m.id, key: r.key, op: signed({ ...follows(s, inviteId), kind: 'claim', add: m, ...r.part }, inv) }
}
