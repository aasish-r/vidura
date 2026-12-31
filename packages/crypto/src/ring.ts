// A keyring: a signed chain of who holds a key, and the key itself wrapped to each holder.
// The same code serves a person's vault (devices, passkeys, the paper key), their sealed values
// (the same holders, behind a fingerprint), and later one shared thing (people).
// The server orders the chain and stores it. It never holds a key.
import { type Bytes, b64, concat, derive, equal, lp, rand, text, u32, unb64, utf8 } from './bytes.ts'
import { type Holder, sign, unwrap, verify, wrapTo } from './identity.ts'
import { type Place, boxKey, epochOf, openWith, sealWith } from './envelope.ts'
import { type Kind, type Member, type Op, type Rekey, type Ring, type Role, type Signed, type Wrap, acceptMsg, accepted, commitTo, lockMsg, no, opHash, opMsg, quarter, ringIdOf, step } from './rules.ts'
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'

/** What goes with a change. `at`: when, in milliseconds. `lock`: the passkey that was just touched, or the key on paper that was typed, stands behind it. */
export type With = { at?: number; lock?: { id: string; h: Holder } | null; waited?: true }
export const signed = (op: Op, h: Holder, lock?: With['lock']): Signed => {
  if (lock && op.kind !== 'genesis') op = { ...op, lock: { id: lock.id, sig: b64(sign(lock.h, lockMsg(op))) } }
  const body = utf8(JSON.stringify(op))
  return { body, sig: sign(h, opMsg(body)) }
}
const wrapInfo = (ring: string, epoch: number, member: string) => lp('vidura/1/wrap', unb64(ring), u32(epoch), utf8(member))
export const newMemberId = (): string => b64(rand(16))
/** The key that Google keeps for somebody (docs/decisions/210) says so in its id, which every device signs for and no id is ever used twice. So whoever holds the ring knows for certain whether there ever was one. The sixteen letters behind it are by chance. */
const GOOGLES = 'google'
export const googlesId = (): string => GOOGLES + newMemberId().slice(GOOGLES.length)
export const isGoogles = (id: string): boolean => id.startsWith(GOOGLES)

/** In a ring that several people share, the first holder's id says in the same way that each of them had a key of their own from the beginning (docs/decisions/238). */
const KEYED = 'person'
export const keyedId = (): string => KEYED + newMemberId().slice(KEYED.length)
/** Is this such a ring? The first change of all is signed and never goes, so nobody can take it back. */
export const isKeyed = (r: Pick<Ring, 'joined'>): boolean => !![...r.joined].find(([, n]) => n === 0)?.[0].startsWith(KEYED)

/** The entry a holder makes for itself. Making it is its consent to be in this ring. */
export function memberEntry(ring: string, h: Holder, kind: Kind, id = newMemberId(), role: Role = 'owner', invite?: true): Member {
  const m = { id, role, kind, sign: b64(h.signPub), kem: b64(h.kemPub) }
  return { ...m, accept: b64(sign(h, acceptMsg(ring, m))), ...(invite ? { invite } : {}) }
}
const wrapFor = async (ring: string, epoch: number, m: Member, key: Bytes): Promise<Wrap> => {
  const w = await wrapTo(unb64(m.kem), wrapInfo(ring, epoch, m.id), key)
  return { enc: b64(w.enc), ct: b64(w.ct) }
}
const prevPlace = (ring: string, epoch: number) => lp('vidura/1/prev', unb64(ring), u32(epoch))
export async function rekey(ring: string, epoch: number, prev: Bytes | null, members: Iterable<Member>): Promise<{ part: Rekey; key: Bytes }> {
  const key = rand(32), wraps: Record<string, Wrap> = {}
  for (const m of members) wraps[m.id] = await wrapFor(ring, epoch, m, key)
  let prevKey = ''
  if (prev) {
    const nonce = rand(24)
    prevKey = b64(concat(nonce, xchacha20poly1305(derive(key, 'vidura/1/prev-key'), nonce, prevPlace(ring, epoch)).encrypt(prev)))
  }
  return { key, part: { epoch, commit: b64(commitTo(ring, epoch, key)), prevKey, wraps } }
}
export const follows = (s: Ring, by: string, at = Date.now()) => ({ v: 1 as const, n: s.n + 1, ring: s.ring, prev: b64(s.head), by, at: quarter(at) })

/** A new ring with one holder. One device and no passkey is a whole vault: the rest can come later. */
export async function create(h: Holder, kind: Kind = 'device', id = newMemberId(), at = Date.now()): Promise<{ op: Signed; state: Ring; me: string; key: Bytes }> {
  const salt = b64(rand(16)), ring = ringIdOf(salt, { id, sign: b64(h.signPub), kem: b64(h.kemPub) })
  const add = memberEntry(ring, h, kind, id)
  const { key, part } = await rekey(ring, 1, null, [add])
  const op = signed({ v: 1, n: 0, kind: 'genesis', at: quarter(at), salt, add, ...part }, h)
  return { op, state: apply(null, op), me: id, key }
}
export async function add(s: Ring, h: Holder, me: string, key: Bytes, m: Member, o: With = {}): Promise<Signed> {
  return signed({ ...follows(s, me, o.at), kind: 'add', add: m, wrap: await wrapFor(s.ring, s.epoch, m, key), ...(o.waited ? { waited: true } : {}) }, h, o.lock)
}
/** Take holders out and change the key in the same step, so that nothing written from now on opens for them. */
export async function remove(s: Ring, h: Holder, me: string, key: Bytes, ids: string[], o: With = {}): Promise<{ key: Bytes; op: Signed }> {
  const r = await rekey(s.ring, s.epoch + 1, key, [...s.members.values()].filter((m) => !ids.includes(m.id)))
  return { key: r.key, op: signed({ ...follows(s, me, o.at), kind: 'remove', ids, ...r.part }, h, o.lock) }
}

/** The vault's ring says which ring locks the sealed values. Without this a stranger's ring could be put there. */
export const nameSealed = (s: Ring, h: Holder, me: string, to: string, o: With = {}): Signed => signed({ ...follows(s, me, o.at), kind: 'sealed', to }, h, o.lock)
/** These keys on paper have been written down. */
export const confirm = (s: Ring, h: Holder, me: string, ids: string[], o: With = {}): Signed => signed({ ...follows(s, me, o.at), kind: 'sure', ids }, h, o.lock)
/** No lock is at hand: this device asks for a key on paper, and waits. Any holder can stop it. */
export const askPaper = (s: Ring, h: Holder, me: string, o: With = {}): Signed => signed({ ...follows(s, me, o.at), kind: 'ask' }, h)
export const stopPaper = (s: Ring, h: Holder, me: string, o: With = {}): Signed => signed({ ...follows(s, me, o.at), kind: 'stop' }, h)

/** Check one change and return the next state. Every device runs this on every change the server hands it. */
export function apply(prev: Ring | null, s: Signed, which?: 'vault' | 'sealed'): Ring {
  const { next, proofs } = step(prev, s, which)
  for (const p of proofs) if (!verify(p.pub, p.msg, p.sig)) no(p.why)
  return next
}
/** Are these all the changes of this ring from the first one on, each leading to the next, whether or not the rules of today allow them? The hash is over what was signed and the signature, so nobody can make up others that do. */
export const leadsTo = (ops: Signed[], { n, head }: Pick<Ring, 'n' | 'head'>): boolean => { try { return ops.length === n + 1 && ops.every((o, i) => equal(opHash(o), i + 1 < ops.length ? unb64((JSON.parse(text(ops[i + 1].body)) as { prev: string }).prev) : head)); } catch { return false; } }
export const replay = (ops: Signed[]): Ring => ops.reduce<Ring | null>((s, o) => apply(s, o), null) ?? no('empty')

export async function currentKey(s: Ring, me: string, h: Holder): Promise<Bytes> {
  const m = s.members.get(me) ?? no('not in the ring'), w = s.wraps[me] ?? no('no wrap'), mine = accepted(s.ring, m)
  if (m.sign !== b64(h.signPub) || m.kem !== b64(h.kemPub) || !verify(mine.pub, mine.msg, mine.sig)) no('this entry is not mine')
  const key = await unwrap(h, wrapInfo(s.ring, s.epoch, me), unb64(w.enc), unb64(w.ct))
  if (!equal(commitTo(s.ring, s.epoch, key), s.commit)) no('key does not match its commitment')
  return key
}
/** Which member this holder is. A passkey and a paper key know their seed and nothing else. */
export const memberOf = (s: Ring, h: Holder): Member | undefined => [...s.members.values()].find((m) => m.sign === b64(h.signPub) && m.kem === b64(h.kemPub))

export function keyOf(s: Ring, current: Bytes, epoch: number): Bytes {
  if (epoch > s.epoch || epoch < 1) no('no such epoch')
  let key = current
  for (let e = s.epoch; e > epoch; e--) {
    const p = unb64(s.prevKeys[e])
    key = xchacha20poly1305(derive(key, 'vidura/1/prev-key'), p.subarray(0, 24), prevPlace(s.ring, e)).decrypt(p.subarray(24))
  }
  return key
}

/** The newest key of the ring, to keep on this device beside the ring. It opens with this holder's own seed, which leads to that key anyway: from the seed, by the wrap in the ring. So the wrap
 *  need not be opened at every start. */
const keptPlace = (s: Ring) => lp('vidura/1/kept-key', unb64(s.ring), u32(s.epoch))
export const keepKey = (s: Ring, h: Holder, key: Bytes): Bytes => { const nonce = rand(24); return concat(nonce, xchacha20poly1305(derive(h.kemSeed, 'vidura/1/kept-key'), nonce, keptPlace(s)).encrypt(key)) }
/** undefined: it is another holder's, of another key of the ring, or spoiled. Then the wrap is opened. It has to be the very key that the ring names. */
export function keptKey(s: Ring, h: Holder, kept: Bytes): Bytes | undefined {
  try { const key = xchacha20poly1305(derive(h.kemSeed, 'vidura/1/kept-key'), kept.subarray(0, 24), keptPlace(s)).decrypt(kept.subarray(24)); return equal(commitTo(s.ring, s.epoch, key), s.commit) ? key : undefined } catch { return undefined }
}

/** Locked under a key this device has not been told about. Fetch the ring and try again. */
export class NewerKey extends Error {}

/** An opened ring: locks under the newest key, opens under any key the ring has had. */
export class Lock {
  readonly ring: Ring
  readonly space: Bytes
  readonly #current: Bytes
  readonly #keys = new Map<number, Bytes>()
  constructor(ring: Ring, current: Bytes) { this.ring = ring; this.space = unb64(ring.ring); this.#current = current }
  static async open(ring: Ring, me: string, h: Holder): Promise<Lock> { return new Lock(ring, await currentKey(ring, me, h)) }
  get epoch(): number { return this.ring.epoch }
  /** Only for making the next change to the ring. */
  get key(): Bytes { return this.#current }
  #for(epoch: number): Bytes {
    let k = this.#keys.get(epoch)
    if (!k) {
      k = boxKey(keyOf(this.ring, this.#current, epoch), this.space, epoch)
      this.#keys.set(epoch, k)
    }
    return k
  }
  /** What a reader without a ring gets (reader.ts): it opens the boxes of today's key, and leads to no older one and to none that comes. */
  get reading(): { epoch: number; key: Bytes } { return { epoch: this.epoch, key: this.#for(this.epoch) } }
  seal(place: Place, plain: Bytes): Bytes { return sealWith(this.#for(this.epoch), this.epoch, this.space, place, plain) }
  open(place: Place, box: Bytes): Bytes {
    const epoch = epochOf(box)
    if (epoch > this.epoch) throw new NewerKey('locked under a newer key')
    return openWith(this.#for(epoch), this.space, place, box)
  }
}
