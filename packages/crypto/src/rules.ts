// The rules of a keyring: a signed chain of who holds a key. Pure, small, and without the wrapping code,
// because the server runs these same rules and must stay light. Making changes is in ring.ts.
import { type Bytes, b64, equal, hash, lp, text, u32, unb64, utf8 } from './bytes.ts'

export type Role = 'owner' | 'member' | 'keeper'
/** What the holder is. A vault holds devices, passkeys and paper keys. A shared thing holds people. */
export type Kind = 'device' | 'passkey' | 'paper' | 'person'
export type Member = { id: string; role: Role; kind: Kind; sign: string; kem: string; accept: string; invite?: true }
export type Wrap = { enc: string; ct: string }
export type Rekey = { epoch: number; commit: string; prevKey: string; wraps: Record<string, Wrap> }
type Follows = { v: 1; n: number; ring: string; prev: string; by: string }
export type Op =
  | ({ v: 1; n: 0; kind: 'genesis'; salt: string; add: Member } & Rekey)
  | (Follows & { kind: 'add'; add: Member; wrap: Wrap })
  | (Follows & { kind: 'claim'; add: Member } & Rekey)
  | (Follows & { kind: 'remove'; ids: string[] } & Rekey)
  | (Follows & { kind: 'leave'; heir?: string })
  | (Follows & { kind: 'rotate'; self?: Member } & Rekey)
  | (Follows & { kind: 'sealed'; to: string })        // the vault's ring names the one ring that locks the sealed values. Naming another puts it in the place of the last
  | (Follows & { kind: 'sure'; ids: string[] })       // these keys on paper have been written down
/** `body` is the exact bytes that were signed. It is never written out again, so no canonical JSON is needed. */
export type Signed = { body: Bytes; sig: Bytes }
export type Ring = {
  ring: string; n: number; head: Bytes; heads: string[]; epoch: number; commit: Bytes; members: Map<string, Member>
  /** wraps for the current epoch; prevKeys[e] opens the key of epoch e-1 with the key of epoch e */
  wraps: Record<string, Wrap>; prevKeys: Record<number, string>; mustRotate: boolean
  /** every signing key each member id has ever held, including people who left */
  past: Map<string, Member[]>
  /** the number of the change that let each member in. Never reused, and every device and the server agree on it:
   *  it is the number a device writes its boxes under. */
  joined: Map<string, number>
  /** the ring that locks the sealed values, or null: in the vault's ring only */
  sealed: string | null
  /** keys on paper that nobody has said they wrote down. They open the ring, and do not count as another way in */
  unsure: string[]
}
/** A signature the caller must check before believing the step. Split out so that a device can use noble and the server the runtime's own Ed25519. */
export type Proof = { pub: Bytes; msg: Bytes; sig: Bytes; why: string }

export class RingError extends Error {}
/** Written by a newer Vidura: a box, or a change to a ring. Keep the bytes, change nothing, ask for an update. */
export class TooNew extends Error {}
export const no = (why: string): never => { throw new RingError('ring: ' + why) }

export const opMsg = (body: Bytes): Bytes => lp('vidura/1/op', body)
export const commitTo = (ring: string, epoch: number, key: Bytes): Bytes => hash(lp('vidura/1/commit', unb64(ring), u32(epoch), key))
export const acceptMsg = (ring: string, m: { id: string; sign: string; kem: string }): Bytes =>
  lp('vidura/1/accept', unb64(ring), utf8(m.id), unb64(m.sign), unb64(m.kem))
export const ringIdOf = (salt: string, m: { id: string; sign: string; kem: string }): string =>
  b64(hash(lp('vidura/1/ring', unb64(salt), utf8(m.id), unb64(m.sign), unb64(m.kem))))
const opHash = (s: Signed) => hash(lp('vidura/1/op-hash', s.body, s.sig))
/** The holder itself signs the ring's id. A server that shows a fresh device a made-up ring cannot produce this. */
export const accepted = (ring: string, m: Member): Proof =>
  ({ pub: unb64(m.sign), msg: acceptMsg(ring, m), sig: unb64(m.accept), why: 'newcomer did not accept' })

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
export const MAX_MEMBERS = 32
/** Who holds a key and can be counted on. A key on paper that may never have been seen is not among them. */
export const counted = (r: Ring): Member[] => [...r.members.values()].filter((m) => !r.unsure.includes(m.id))
/** Besides the devices, something opens this ring: a passkey, or a key on paper that has been written down. */
export const hasSpare = (r: Ring): boolean => counted(r).some((m) => m.kind === 'passkey' || m.kind === 'paper')
/** In the sealed ring a device that lost its key there comes back as `id+1`, because an id is never used twice. This is whose it is. */
export const ownerId = (id: string): string => id.split('+')[0]
const ROLES: Role[] = ['owner', 'member', 'keeper'], KINDS: Kind[] = ['device', 'passkey', 'paper', 'person']

// ---- the exact shape and size of a change ----
// Every field of every kind stands here, and one that does not is refused. So the largest change there can be is known, and LIMITS.ringChange in
// @vidura/sync is set from it: whoever may be taken out, the change that does it always fits.
type Shape = (v: unknown) => boolean
/** So many bytes, in the one way base64url writes them. */
const bin = (bytes: number): Shape => {
  const re = new RegExp(`^[\\w-]{${Math.floor((bytes * 4) / 3)}}${['', '[AQgw]', '[AEIMQUYcgkosw048]'][bytes % 3]}$`)
  return (v) => typeof v === 'string' && re.test(v)
}
const one = (...of: unknown[]): Shape => (v) => of.includes(v)
const whole: Shape = (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 0xffffffff
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const fields = (must: Record<string, Shape>, may: Record<string, Shape> = {}): Shape => {
  const all = { ...may, ...must }, needed = Object.keys(must)
  return (v) => isObject(v) && needed.every((k) => Object.hasOwn(v, k)) && Object.keys(v).every((k) => Object.hasOwn(all, k) && all[k](v[k]))
}
/** 16 random bytes. A browser's begins with ~, and in the sealed ring one that came back has + and up to eight more. */
const id: Shape = (v) => typeof v === 'string' && /^~?[\w-]{21}[AQgw](?:\+[\w-]{1,8})?$/.test(v)
const ids: Shape = (v) => Array.isArray(v) && v.length > 0 && v.length <= MAX_MEMBERS && v.every(id) && new Set(v).size === v.length
/** A point on the curve of our keys that is written in the one right way and is no trivial one. `low`: the two of those that are not 0, 1 or -1. */
const P = 2n ** 255n - 19n
const point = (key: string, from: number, low: bigint[]): boolean => {
  let x = '0x'
  for (let i = 31; i >= 0; i--) x += (key.charCodeAt(from + i) & (i === 31 ? 127 : 255)).toString(16).padStart(2, '0')
  const y = BigInt(x)
  return y > 1n && y < P - 1n && !low.includes(y)
}
/** The bytes of a key as letters. Its shape has been checked, and unb64 would check it again, which a first request on the free plan has no time for. */
const raw = (v: unknown): string => atob((v as string).replaceAll('-', '+').replaceAll('_', '/'))
const LOW_SIGN = [0x05fc536d880238b13933c6d305acdfd5f098eff289f4c345b027b2c28f95e826n, 0x7a03ac9277fdc74ec6cc392cfa53202a0f67100d760b3cba4fd84d3d706a17c7n]
const LOW_LOCK = [0x00b8495f16056286fdb1329ceb8d09da6ac49ff1fae35616aeb8413b7c7aebe0n, 0x57119fd0dd4e22d8868e1c58c45c44045bef839c55b1d0b1248c50a3bc959c5fn]
/** Whoever changes the key locks it to everybody who stays, so a key that cannot be locked to would stop them: ML-KEM-768 (numbers of 12 bits, each below 3329), then X25519. */
const lockable = (k: string): boolean => {
  for (let i = 0; i < 1152; i += 3) {
    const b = k.charCodeAt(i + 1)
    if ((k.charCodeAt(i) | ((b & 15) << 8)) >= 3329 || ((b >> 4) | (k.charCodeAt(i + 2) << 4)) >= 3329) return false
  }
  return point(k, 1184, LOW_LOCK)
}
const b16 = bin(16), b32 = bin(32), b64Bytes = bin(64), b1216 = bin(1216)
const MEMBER = fields({
  id, role: one(...ROLES), kind: one(...KINDS), sign: (v) => b32(v) && point(raw(v), 0, LOW_SIGN), kem: (v) => b1216(v) && lockable(raw(v)), accept: b64Bytes,
}, { invite: one(true) })
const WRAP = fields({ enc: bin(1120), ct: bin(48) })
const WRAPS: Shape = (v) => isObject(v) && Object.keys(v).length <= MAX_MEMBERS && Object.entries(v).every(([k, w]) => id(k) && WRAP(w))
const EVERY = { v: one(1), n: whole, kind: one('genesis', 'add', 'claim', 'remove', 'leave', 'rotate', 'sealed', 'sure') }      // what every change carries
const AFTER = { ...EVERY, ring: b32, prev: b32, by: id }, REKEY = { epoch: whole, commit: b32, wraps: WRAPS, prevKey: bin(72) }
const SHAPES: Record<Op['kind'], Shape> = {
  genesis: fields({ ...EVERY, ...REKEY, prevKey: one(''), salt: b16, add: MEMBER }),
  add: fields({ ...AFTER, add: MEMBER, wrap: WRAP }), claim: fields({ ...AFTER, ...REKEY, add: MEMBER }), remove: fields({ ...AFTER, ...REKEY, ids }),
  leave: fields(AFTER, { heir: id }), rotate: fields({ ...AFTER, ...REKEY }, { self: MEMBER }), sealed: fields({ ...AFTER, to: b32 }), sure: fields({ ...AFTER, ids }),
}
/** Nothing beside the fields either: no spaces, no field twice, no letter written another way. A kind that only a newer Vidura knows is not judged here. */
const exact = (op: Op, s: Signed, said: string): boolean => {
  if (!Object.hasOwn(SHAPES, op.kind)) return true
  return s.sig.length === 64 && s.body.length === said.length && SHAPES[op.kind](op) && JSON.stringify(op) === said
}

/** Check one change against the state. The next state holds only if every proof does too. */
export function step(prev: Ring | null, s: Signed): { next: Ring; proofs: Proof[] } {
  const said = text(s.body), op = JSON.parse(said) as Op, head = opHash(s)
  if (!isObject(op)) no('not a change')
  if (Number.isInteger(op.v) && (op.v as number) > 1) throw new TooNew('a change to the ring by a newer Vidura')
  if (op.v !== 1) no('unknown version')
  if (!exact(op, s, said)) no('a field of another shape or size')
  const by = (pub: string): Proof => ({ pub: unb64(pub), msg: opMsg(s.body), sig: s.sig, why: 'bad signature' })
  if (op.kind === 'genesis') {
    if (prev) no('second genesis')
    const m = op.add, ring = ringIdOf(op.salt, m)
    if (op.n !== 0 || op.epoch !== 1 || op.prevKey !== '' || m.role !== 'owner' || m.invite || !KINDS.includes(m.kind)) no('bad genesis')
    if (!sameSet(Object.keys(op.wraps), [m.id])) no('wraps do not match members')
    return {
      proofs: [by(m.sign), accepted(ring, m)],
      next: {
        ring, n: 0, head, heads: [b64(head)], epoch: 1, commit: unb64(op.commit), members: new Map([[m.id, m]]),
        wraps: op.wraps, prevKeys: {}, mustRotate: false, past: new Map([[m.id, [m]]]), joined: new Map([[m.id, 0]]),
        sealed: null, unsure: m.kind === 'paper' ? [m.id] : [],
      },
    }
  }
  if (!prev) return no('no genesis')
  if (op.ring !== prev.ring || op.n !== prev.n + 1 || !equal(unb64(op.prev), prev.head)) no('does not follow the chain')
  const author = prev.members.get(op.by) ?? no('author is not in the ring')
  if (author.invite && op.kind !== 'claim') no('an invite can only be claimed')
  const proofs = [by(author.sign)]
  const next: Ring = {
    ...prev, n: op.n, head, heads: [...prev.heads, b64(head)], members: new Map(prev.members), wraps: { ...prev.wraps },
    prevKeys: { ...prev.prevKeys }, past: new Map(prev.past), joined: new Map(prev.joined), unsure: [...prev.unsure],
  }
  const letIn = (m: Member) => {
    if (prev.past.has(m.id)) no('id already used')
    if (!ROLES.includes(m.role) || !KINDS.includes(m.kind)) no('unknown role or kind')
    proofs.push(accepted(prev.ring, m)); next.members.set(m.id, m); next.joined.set(m.id, op.n)
    if (m.kind === 'paper') next.unsure.push(m.id)
  }
  const takeKey = (r: Rekey) => {
    if (r.epoch !== prev.epoch + 1 || !r.prevKey) no('bad epoch')
    if (!sameSet(Object.keys(r.wraps), [...next.members.keys()])) no('wraps do not match members')
    next.epoch = r.epoch; next.commit = unb64(r.commit); next.wraps = r.wraps
    next.prevKeys[r.epoch] = r.prevKey; next.mustRotate = false
  }
  switch (op.kind) {
    case 'add':
      if (author.role !== 'owner') no('only an owner can add')
      if (prev.mustRotate) no('rotate first')
      if (prev.members.size >= MAX_MEMBERS) no('ring is full')
      letIn(op.add); next.wraps[op.add.id] = op.wrap
      break
    case 'claim':
      if (!author.invite) no('not an invite')
      if (op.add.invite || op.add.role !== author.role) no('claim changes the role')
      next.members.delete(author.id); letIn(op.add); takeKey(op)
      break
    case 'remove':
      if (author.role !== 'owner') no('only an owner can remove')
      if (!op.ids.length || op.ids.some((i) => !prev.members.has(i) || i === op.by)) no('bad removal')
      for (const i of op.ids) next.members.delete(i)
      takeKey(op)
      break
    case 'leave': {
      next.members.delete(op.by); delete next.wraps[op.by]; next.mustRotate = true
      const people = [...next.members.values()].filter((m) => !m.invite)
      if (people.length && !people.some((m) => m.role === 'owner')) {
        const heir = next.members.get(op.heir ?? '')
        if (!heir || heir.invite) return no('the last owner must name an heir')
        next.members.set(heir.id, { ...heir, role: 'owner' })
      }
      break
    }
    case 'rotate':
      if (op.self) {
        if (op.self.id !== op.by || op.self.role !== author.role || op.self.kind !== author.kind || op.self.invite) no('bad own keys')
        proofs.push(accepted(prev.ring, op.self)); next.members.set(op.by, op.self)
      }
      takeKey(op)
      break
    case 'sealed':
      if (author.role !== 'owner') no('only an owner can name the sealed ring')
      if (unb64(op.to).length !== 32 || op.to === prev.sealed || op.to === prev.ring) no('bad sealed ring')
      next.sealed = op.to
      break
    case 'sure':
      if (author.role !== 'owner') no('only an owner can confirm')
      if (!op.ids.length || op.ids.some((i) => !prev.unsure.includes(i))) no('nothing to confirm')
      next.unsure = next.unsure.filter((i) => !op.ids.includes(i))
      break
    default: throw new TooNew('a kind of change that only a newer Vidura knows')
  }
  next.unsure = next.unsure.filter((i) => next.members.has(i))
  for (const [id, m] of next.members) {
    const seen = next.past.get(id) ?? []
    if (!seen.some((x) => x.sign === m.sign)) next.past.set(id, [...seen, m])
  }
  return { next, proofs }
}

/** A checked ring, to keep on a device or in the server's table, so that only the newest change is ever checked again. */
export const packRing = (r: Ring): Bytes => utf8(JSON.stringify({
  ...r, head: b64(r.head), commit: b64(r.commit), members: [...r.members], past: [...r.past], joined: [...r.joined],
}))
export const unpackRing = (b: Bytes): Ring => {
  const r = JSON.parse(text(b))
  return { ...r, head: unb64(r.head), commit: unb64(r.commit), members: new Map(r.members), past: new Map(r.past), joined: new Map(r.joined) }
}
