// Not exported: sharing between people waits for an outside review. It stays here, tested, so that the keyring
// and the lock keep being able to carry it.
//
// A record in a shared ring: signed by its author, then sealed with the ring's key. The server sees neither author nor text.
// The signature also names the chain head the author saw, so a server that shows two people different chains is caught.
import { type Bytes, b64, derive, lp, text, u32, unb64, utf8 } from './bytes.ts'
import { type Holder, holder, sign, verify } from './identity.ts'
import { type Place, epochOf } from './envelope.ts'
import type { Member, Ring, Signed } from './rules.ts'
import { type Lock, currentKey, follows, memberEntry, newMemberId, rekey, signed } from './ring.ts'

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

const place = (record: Bytes, rev: number): Place => ({ at: 'record', record, rev })
const msg = (ring: string, record: Bytes, rev: number, epoch: number, by: string, n: number, head: string, body: Bytes) =>
  lp('vidura/1/shared-record', unb64(ring), record, u32(rev), u32(epoch), utf8(by), u32(n), unb64(head), body)

export function sealShared(lock: Lock, h: Holder, me: string, record: Bytes, rev: number, body: string): Bytes {
  const s = lock.ring
  if (s.mustRotate) throw new Error('someone left: change the key before writing')
  const head = b64(s.head)
  const sig = b64(sign(h, msg(s.ring, record, rev, s.epoch, me, s.n, head, utf8(body))))
  return lock.seal(place(record, rev), utf8(JSON.stringify({ by: me, n: s.n, head, sig, body })))
}
export function openShared(lock: Lock, record: Bytes, rev: number, box: Bytes): { by: string; body: string } {
  const s = lock.ring, p = JSON.parse(text(lock.open(place(record, rev), box)))
  if (s.heads[p.n] !== p.head) throw new Error('the author saw a different member list')
  const m = s.past.get(p.by)
  // `past` keeps the public keys of people who left, so what they wrote still shows who wrote it.
  if (!m?.some((x) => verify(unb64(x.sign), msg(s.ring, record, rev, epochOf(box), p.by, p.n, p.head, utf8(p.body)), unb64(p.sig)))) throw new Error('not signed by a member')
  return { by: p.by, body: p.body }
}
