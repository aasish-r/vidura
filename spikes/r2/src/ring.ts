// A keyring: a signed chain of who holds a key, and the key itself wrapped to each holder.
// The same code is used three times: a person's vault (holders are devices, passkeys, the recovery key),
// their sealed things (holders are fingerprint-gated keys), and one shared thing (holders are people).
// The server orders the chain and stores it. It never holds a key.
import { type Bytes, b64, concat, derive, equal, hash, lp, rand, text, u32, unb64, utf8 } from './bytes.ts'
import { type Holder, holder, sign, unwrap, verify, wrapTo } from './identity.ts'
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'

export type Role = 'owner' | 'member' | 'keeper'
export type Member = { id: string; role: Role; sign: string; kem: string; accept: string; invite?: true }
type Wrap = { enc: string; ct: string }
type Rekey = { epoch: number; commit: string; prevKey: string; wraps: Record<string, Wrap> }
export type Op =
  | ({ v: 1; n: 0; kind: 'genesis'; salt: string; add: Member } & Rekey)
  | ({ v: 1; n: number; ring: string; prev: string; by: string; kind: 'add'; add: Member; wrap: Wrap })
  | ({ v: 1; n: number; ring: string; prev: string; by: string; kind: 'claim'; add: Member } & Rekey)
  | ({ v: 1; n: number; ring: string; prev: string; by: string; kind: 'remove'; ids: string[] } & Rekey)
  | ({ v: 1; n: number; ring: string; prev: string; by: string; kind: 'leave'; heir?: string })
  | ({ v: 1; n: number; ring: string; prev: string; by: string; kind: 'rotate'; self?: Member } & Rekey)
/** `body` is the exact bytes that were signed. It is never re-serialised, so no canonical JSON is needed. */
export type Signed = { body: Bytes; sig: Bytes }
export type State = {
  ring: string; n: number; head: Bytes; heads: string[]; epoch: number; commit: Bytes; members: Map<string, Member>
  /** wraps for the current epoch; prevKeys[e] opens the key of epoch e-1 with the key of epoch e */
  wraps: Record<string, Wrap>; prevKeys: Record<number, string>; mustRotate: boolean
  /** every signing key each member id has ever held, including people who left */
  past: Map<string, Member[]>
}
const opHash = (s: Signed) => hash(lp('vidura/1/op-hash', s.body, s.sig))
const signed = (op: Op, h: Holder): Signed => {
  const body = utf8(JSON.stringify(op))
  return { body, sig: sign(h, lp('vidura/1/op', body)) }
}
const commitTo = (ring: string, epoch: number, key: Bytes) => hash(lp('vidura/1/commit', unb64(ring), u32(epoch), key))
const wrapInfo = (ring: string, epoch: number, member: string) => lp('vidura/1/wrap', unb64(ring), u32(epoch), utf8(member))
const acceptMsg = (ring: string, id: string, signPub: string, kem: string) =>
  lp('vidura/1/accept', unb64(ring), utf8(id), unb64(signPub), unb64(kem))
const ringIdOf = (salt: string, id: string, h: { sign: string; kem: string }) =>
  b64(hash(lp('vidura/1/ring', unb64(salt), utf8(id), unb64(h.sign), unb64(h.kem))))

/** The holder itself signs the ring id. A server that shows a fresh device a made-up ring cannot produce this. */
export function memberEntry(ring: string, h: Holder, role: Role, id = b64(rand(16)), invite?: true): Member {
  const s = b64(h.signPub), k = b64(h.kemPub)
  return { id, role, sign: s, kem: k, accept: b64(sign(h, acceptMsg(ring, id, s, k))), ...(invite ? { invite } : {}) }
}
const acceptOk = (ring: string, m: Member) => verify(unb64(m.sign), acceptMsg(ring, m.id, m.sign, m.kem), unb64(m.accept))

async function rekey(ring: string, epoch: number, prev: Bytes | null, members: Iterable<Member>): Promise<{ part: Rekey; key: Bytes }> {
  const key = rand(32)
  const wraps: Record<string, Wrap> = {}
  for (const m of members) {
    const w = await wrapTo(unb64(m.kem), wrapInfo(ring, epoch, m.id), key)
    wraps[m.id] = { enc: b64(w.enc), ct: b64(w.ct) }
  }
  let prevKey = ''
  if (prev) {
    const nonce = rand(24)
    prevKey = b64(concat(nonce, xchacha20poly1305(derive(key, 'vidura/1/prev-key'), nonce, lp('vidura/1/prev', unb64(ring), u32(epoch))).encrypt(prev)))
  }
  return { key, part: { epoch, commit: b64(commitTo(ring, epoch, key)), prevKey, wraps } }
}

export async function create(h: Holder): Promise<{ op: Signed; state: State; me: string; key: Bytes }> {
  const salt = b64(rand(16)), id = b64(rand(16))
  const ring = ringIdOf(salt, id, { sign: b64(h.signPub), kem: b64(h.kemPub) })
  const add = memberEntry(ring, h, 'owner', id)
  const { key, part } = await rekey(ring, 1, null, [add])
  const op = signed({ v: 1, n: 0, kind: 'genesis', salt, add, ...part }, h)
  return { op, state: apply(null, op), me: id, key }
}
const base = (s: State, by: string) => ({ v: 1 as const, n: s.n + 1, ring: s.ring, prev: b64(s.head), by })

export async function add(s: State, h: Holder, me: string, key: Bytes, m: Member): Promise<Signed> {
  const w = await wrapTo(unb64(m.kem), wrapInfo(s.ring, s.epoch, m.id), key)
  return signed({ ...base(s, me), kind: 'add', add: m, wrap: { enc: b64(w.enc), ct: b64(w.ct) } }, h)
}
export async function remove(s: State, h: Holder, me: string, key: Bytes, ids: string[]) {
  const r = await rekey(s.ring, s.epoch + 1, key, [...s.members.values()].filter((m) => !ids.includes(m.id)))
  return { key: r.key, op: signed({ ...base(s, me), kind: 'remove', ids, ...r.part }, h) }
}
/** Rotate the key; with `fresh`, also replace my own keys (after one of my devices was lost). */
export async function rotate(s: State, h: Holder, me: string, key: Bytes, fresh?: Holder) {
  const mine = s.members.get(me)!
  const self = fresh ? memberEntry(s.ring, fresh, mine.role, me) : undefined
  const r = await rekey(s.ring, s.epoch + 1, key, [...s.members.values()].map((m) => (self && m.id === me ? self : m)))
  return { key: r.key, op: signed({ ...base(s, me), kind: 'rotate', ...(self ? { self } : {}), ...r.part }, h) }
}
export const leave = (s: State, h: Holder, me: string, heir?: string): Signed =>
  signed({ ...base(s, me), kind: 'leave', ...(heir ? { heir } : {}) }, h)

/** An invite is a holder whose seed is in the link. Claiming swaps it for the person's own keys and rotates the key,
 *  so the link opens nothing written after it was used. */
export const inviteHolder = (secret: Bytes) => holder(derive(secret, 'vidura/1/invite-seed'))
export async function claim(s: State, secret: Bytes, inviteId: string, joiner: Holder) {
  const inv = await inviteHolder(secret)
  const key = await currentKey(s, inviteId, inv)
  const m = memberEntry(s.ring, joiner, s.members.get(inviteId)!.role)
  const r = await rekey(s.ring, s.epoch + 1, key, [...[...s.members.values()].filter((x) => x.id !== inviteId), m])
  return { me: m.id, key: r.key, op: signed({ ...base(s, inviteId), kind: 'claim', add: m, ...r.part }, inv) }
}

const no = (why: string): never => { throw new Error('ring: ' + why) }
const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
const MAX_MEMBERS = 32

/** Check one op against the state and return the next state. Pure. Runs on every device, and on the server too. */
export function apply(prev: State | null, s: Signed): State {
  const op = JSON.parse(text(s.body)) as Op
  if (op.v !== 1) no('unknown version')
  const msg = lp('vidura/1/op', s.body)
  if (op.kind === 'genesis') {
    if (prev) no('second genesis')
    const m = op.add
    const ring = ringIdOf(op.salt, m.id, m)
    if (op.n !== 0 || op.epoch !== 1 || op.prevKey !== '' || m.role !== 'owner' || m.invite) no('bad genesis')
    if (!verify(unb64(m.sign), msg, s.sig) || !acceptOk(ring, m)) no('bad genesis signature')
    if (!sameSet(Object.keys(op.wraps), [m.id])) no('wraps do not match members')
    return { ring, n: 0, head: opHash(s), heads: [b64(opHash(s))], epoch: 1, commit: unb64(op.commit), members: new Map([[m.id, m]]), wraps: op.wraps, prevKeys: {}, mustRotate: false, past: new Map([[m.id, [m]]]) }
  }
  if (!prev) return no('no genesis')
  if (op.ring !== prev.ring || op.n !== prev.n + 1 || !equal(unb64(op.prev), prev.head)) no('does not follow the chain')
  const by = prev.members.get(op.by) ?? no('author is not in the ring')
  if (!verify(unb64(by.sign), msg, s.sig)) no('bad signature')
  if (by.invite && op.kind !== 'claim') no('an invite can only be claimed')
  const next: State = { ...prev, n: op.n, head: opHash(s), heads: [...prev.heads, b64(opHash(s))], members: new Map(prev.members), wraps: { ...prev.wraps }, prevKeys: { ...prev.prevKeys } }
  const newcomer = (m: Member) => {
    if (prev.past.has(m.id)) no('id already used')
    if (!acceptOk(prev.ring, m)) no('newcomer did not accept')
    if (!['owner', 'member', 'keeper'].includes(m.role)) no('unknown role')
  }
  const takeKey = (r: Rekey) => {
    if (r.epoch !== prev.epoch + 1 || !r.prevKey) no('bad epoch')
    if (!sameSet(Object.keys(r.wraps), [...next.members.keys()])) no('wraps do not match members')
    next.epoch = r.epoch; next.commit = unb64(r.commit); next.wraps = r.wraps
    next.prevKeys[r.epoch] = r.prevKey; next.mustRotate = false
  }
  switch (op.kind) {
    case 'add':
      if (by.role !== 'owner') no('only an owner can add')
      if (prev.mustRotate) no('rotate first')
      if (prev.members.size >= MAX_MEMBERS) no('ring is full')
      newcomer(op.add); next.members.set(op.add.id, op.add); next.wraps[op.add.id] = op.wrap
      break
    case 'claim':
      if (!by.invite) no('not an invite')
      if (op.add.invite || op.add.role !== by.role) no('claim changes the role')
      newcomer(op.add); next.members.delete(by.id); next.members.set(op.add.id, op.add); takeKey(op)
      break
    case 'remove':
      if (by.role !== 'owner') no('only an owner can remove')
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
        if (op.self.id !== op.by || op.self.role !== by.role || op.self.invite || !acceptOk(prev.ring, op.self)) no('bad own keys')
        next.members.set(op.by, op.self)
      }
      takeKey(op)
      break
    default: no('unknown op')
  }
  next.past = new Map(prev.past)
  for (const [id, m] of next.members) {
    const seen = next.past.get(id) ?? []
    if (!seen.some((x) => x.sign === m.sign)) next.past.set(id, [...seen, m])
  }
  return next
}
export const replay = (ops: Signed[]): State => ops.reduce<State | null>((s, o) => apply(s, o), null) ?? no('empty')

export async function currentKey(s: State, me: string, h: Holder): Promise<Bytes> {
  const m = s.members.get(me) ?? no('not in the ring'), w = s.wraps[me] ?? no('no wrap')
  if (m.sign !== b64(h.signPub) || m.kem !== b64(h.kemPub) || !acceptOk(s.ring, m)) no('this entry is not mine')
  const key = await unwrap(h, wrapInfo(s.ring, s.epoch, me), unb64(w.enc), unb64(w.ct))
  if (!equal(commitTo(s.ring, s.epoch, key), s.commit)) no('key does not match its commitment')
  return key
}
export function keyOf(s: State, current: Bytes, epoch: number): Bytes {
  if (epoch > s.epoch || epoch < 1) no('no such epoch')
  let key = current
  for (let e = s.epoch; e > epoch; e--) {
    const p = unb64(s.prevKeys[e])
    key = xchacha20poly1305(derive(key, 'vidura/1/prev-key'), p.slice(0, 24), lp('vidura/1/prev', unb64(s.ring), u32(e))).decrypt(p.slice(24))
  }
  return key
}
