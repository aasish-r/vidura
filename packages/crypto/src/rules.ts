// The rules of a keyring: a signed chain of who holds a key. Pure, small, and without the wrapping code,
// because the server runs these same rules and must stay light. Making changes is in ring.ts.
import { type Bytes, b64, equal, hash, lp, text, u32, unb64, utf8 } from './bytes.ts'

export type Role = 'owner' | 'member' | 'keeper'
/** What the holder is. A vault holds devices, passkeys and paper keys. A shared thing holds people. */
export type Kind = 'device' | 'passkey' | 'paper' | 'person'
export type Member = { id: string; role: Role; kind: Kind; sign: string; kem: string; accept: string; invite?: true }
export type Wrap = { enc: string; ct: string }
export type Rekey = { epoch: number; commit: string; prevKey: string; wraps: Record<string, Wrap> }
/** `at`: when, in quarter hours since 1970, so that the day is right in every time zone and the server learns no more than that. It holds this against its own clock.
 *  `lock`: a passkey or a key on paper signed this change as well. See "What a browser may do alone" below. */
type Follows = { v: 1; n: number; ring: string; prev: string; by: string; at: number; lock?: { id: string; sig: string } }
export type Op =
  | ({ v: 1; n: 0; kind: 'genesis'; at: number; salt: string; add: Member } & Rekey)
  | (Follows & { kind: 'add'; add: Member; wrap: Wrap; waited?: true })     // waited: a key on paper that was asked for, and has waited its three days
  | (Follows & { kind: 'claim'; add: Member } & Rekey)
  | (Follows & { kind: 'remove'; ids: string[] } & Rekey)
  | (Follows & { kind: 'leave'; heir?: string })
  | (Follows & { kind: 'rotate'; self?: Member } & Rekey)
  | (Follows & { kind: 'sealed'; to: string })        // the vault's ring names the one ring that locks the sealed values. Naming another puts it in the place of the last
  | (Follows & { kind: 'sure'; ids: string[] })       // these keys on paper have been written down
  | (Follows & { kind: 'ask' })                       // this device asks for a key on paper, because no lock is at hand. Opens nothing
  | (Follows & { kind: 'stop' })                      // anyone who is in says no to that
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
  /** when each member came, in quarter hours */
  since: Map<string, number>
  /** devices that came in with a key on paper which nobody has confirmed, and that key. Their own lock proves nothing about whose they are */
  guests: Map<string, string>
  /** devices that somebody vouched for, and the key they came in with, for as long as that is there: they know it */
  vouched: Map<string, string>
  /** who made each key on paper that is not confirmed yet */
  makers: Map<string, string>
  /** a device that waits for a key on paper */
  asked: { by: string; at: number } | null
  /** who came and who went, the newest last. Every device reads the same from the signed changes, so nobody can take a line away */
  told: Told[]
  /** the number of the change with which a device last went, -1 before any did */
  went: number
}
type Who = { id: string; kind: Kind }
/** `lock`: what was touched or typed for it. `lapsed`: nobody confirmed it. `times`: on `stop`, how often this device has asked and stopped it by itself, all in this one line. `first`: nothing but one device opened the ring yet, so there was no lock to ask for. */
export type Told = { n: number; at: number; did: 'add' | 'remove' | 'ask' | 'stop'; who: Who[]; by: Who; lock?: Kind; first?: true; waited?: true; lapsed?: true; times?: number }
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
/** Raised whenever a rule here becomes stricter. Every device then reads its vault once more from the first change on, as a new device would. */
export const RULES = 1
export const opHash = (s: Signed) => hash(lp('vidura/1/op-hash', s.body, s.sig))
/** The holder itself signs the ring's id. A server that shows a fresh device a made-up ring cannot produce this. */
export const accepted = (ring: string, m: Member): Proof =>
  ({ pub: unb64(m.sign), msg: acceptMsg(ring, m), sig: unb64(m.accept), why: 'newcomer did not accept' })

const when = (at: unknown): boolean => Number.isSafeInteger(at) && (at as number) >= 0
/** Lines kept in `told`. A person rarely has more in years. */
const TOLD = 40
/** Who came, who went, and the rest each have room of their own: what let somebody in is never pushed out by what did not. */
const room = (all: Told[]): Told[] => { const of = (is: (t: Told) => boolean) => all.filter(is).slice(-TOLD), came = (t: Told) => t.did === 'add' && t.who.some((w) => w.kind === 'device'), keep = new Set([...of(came), ...of((t) => t.did === 'add' && !came(t)), ...of((t) => t.did === 'remove'), ...of((t) => t.did === 'ask' || t.did === 'stop')]); return all.filter((t) => keep.has(t)) }
const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
export const MAX_MEMBERS = 32
/** Who holds a key and can be counted on. A key on paper that may never have been seen is not among them. */
export const counted = (r: Ring): Member[] => [...r.members.values()].filter((m) => !r.unsure.includes(m.id))
/** Besides the devices, something opens this ring: a passkey, or a key on paper that has been written down. */
export const hasSpare = (r: Ring): boolean => counted(r).some((m) => m.kind === 'passkey' || m.kind === 'paper')
/** In the sealed ring a device that lost its key there comes back as `id+1`, because an id is never used twice. This is whose it is. */
export const ownerId = (id: string): string => id.split('+')[0]
/** A browser cannot keep a key behind a finger. Its id says so, and everyone who holds the ring can see it. */
export const BARE = '~'
export const isBare = (id: string): boolean => id.startsWith(BARE)
/** Quarter hours. A key that was asked for waits three days. Made within a week after that, or it has to be asked for again. */
export const QUARTER = 900_000, WAIT = 3 * 96, LAPSE = 10 * 96, UNSURE = 96
/** How long a key on paper waits for whoever asked, and until when it can be made. A guest waits seven days, whichever way it came in: whoever is none of the
 *  person's must not win by somebody being away for a weekend. The server lets a guest wait at all only while no other device is in use. */
export const waitOf = (r: Ring, by: string): { from: number; until: number } => (r.guests.has(by) ? { from: 7 * 96, until: 14 * 96 } : { from: WAIT, until: LAPSE })
export const quarter = (ms: number): number => Math.floor(ms / QUARTER)
/** What a passkey or a key on paper signs when it stands behind a change: this change, at this place in this ring, and nothing else. */
export const lockMsg = (op: Exclude<Op, { kind: 'genesis' }>): Bytes => {
  const about = op.kind === 'add' || op.kind === 'claim' ? [op.add.id, op.add.role, op.add.kind, op.add.sign, op.add.kem] : 'ids' in op ? op.ids : op.kind === 'sealed' ? [op.to] : []
  return lp('vidura/1/lock', unb64(op.ring), unb64(op.prev), utf8(op.by), utf8(op.kind), utf8(String(op.at)), ...about.map((x) => utf8(x)))
}
/**
 * What a browser, and whoever came in as a guest, may do alone. Whoever sits at an open browser can use its key without being asked for anything, and whose a
 * guest is nobody has said. So once something else opens the ring too, they change who can open it only with that lock's signature. Nor does a guest vouch for itself or for another. Without it they ask, stop,
 * make the key on paper that has waited, and say that a key is on paper which they made themselves. They take nobody and no key out, whatever it is, because
 * that brings a new key for everybody. The server and every device run this, so a changed page gains nothing.
 */
const alone = (r: Ring, op: Exclude<Op, { kind: 'genesis' }>): boolean =>
  op.kind === 'ask' || op.kind === 'stop' || (op.kind === 'add' && !!op.waited) || (op.kind === 'sure' && op.ids.every((i) => r.makers.get(i) === op.by))
/** The key on paper that this device came in with, as long as nobody has confirmed it. If the device goes, the key goes too. */
export const knows = (r: Ring, id: string): string | undefined => { const key = r.guests.get(id) ?? r.vouched.get(id); return key !== undefined && r.unsure.includes(key) ? key : undefined }
/** Guests who came in with one of these keys, and nobody has said whose they are. */
export const cameWith = (r: Ring, keys: string[]): string[] => [...r.guests].filter(([, key]) => keys.includes(key)).map(([device]) => device)
/** Six digits for a device, from its own keys and not from a name that somebody wrote. Both screens show them where a person has to say which device they mean.
 *  Somebody can try keys until theirs has the number of another, so two that are alike in one ring are both refused. */
export const numberOf = (r: Ring, m: Member): string => {
  const had = numbers.get(m); if (had && had.ring === r.ring && had.id === m.id && had.sign === m.sign && had.kem === m.kem) return had.is
  const h = hash(lp('vidura/1/number', unb64(r.ring), utf8(m.id), unb64(m.sign), unb64(m.kem))), is = String(((h[0] * 0x1000000) + (h[1] << 16) + (h[2] << 8) + h[3]) % 1_000_000).padStart(6, '0')
  numbers.set(m, { ring: r.ring, id: m.id, sign: m.sign, kem: m.kem, is }); return is
}
/** Every page and every sentence asks who may open the records, and each time every number was made anew: a fifth of all that a test about keys did. What a number was made from is kept beside it and compared, so a changed key never shows an old one. All of it is public. */
const numbers = new WeakMap<Member, { ring: string; id: string; sign: string; kem: string; is: string }>()
/** Do these rules bind this holder, unless a lock stands behind what it does? */
export const isBound = (r: Ring, id: string): boolean => (isBare(id) || r.guests.has(id)) && !isFirst(r, id)
/** The sealed ring knows no guests, so the vault's says who they are. A guest, or a key that nobody has confirmed, may let a holder in there and nothing else: anything more would bring a new key. */
export const mayInSealed = (vault: Ring, op: { kind?: unknown; by?: unknown }): boolean =>
  op.kind === 'genesis' || op.kind === 'add' || (typeof op.by === 'string' && !vault.guests.has(ownerId(op.by)) && !vault.unsure.includes(ownerId(op.by)))
/** Is this holder a lock, which may stand behind a change? A key on paper that nobody has confirmed never is. It lets a device in, as a guest, and does nothing
 *  more, also where no other lock is there yet: so whoever has only that key can neither confirm it nor take anybody out. */
export const isLock = (r: Ring, m: Member): boolean => (m.kind === 'passkey' || m.kind === 'paper') && !r.unsure.includes(m.id)
/** Nothing opens this ring yet but this one device, and those who came in with a key that nobody has confirmed. Then there is no lock to ask it for. A guest is never the one. */
export const isFirst = (r: Ring, id: string): boolean => !r.guests.has(id) && counted(r).filter((m) => !r.guests.has(m.id)).length <= 1
/** Who may take the whole vault away by its word alone. Not a key that nobody has confirmed, nor who came in with one. And not a browser where a lock is there to
 *  ask, as with a change to this ring: then the lock says it, in a session of its own, which it opens with its signature over a challenge. */
export const mayErase = (r: Ring, id: string): boolean => !r.unsure.includes(id) && !r.guests.has(id) && !(isBare(id) && hasSpare(r))
/** A key on paper that nobody confirms ends after a day, as long as a confirmed lock is there: then it is on nobody's paper, or on a stranger's. Where nothing
 *  else opens the vault it stays, because it may be all that somebody has when the one device is lost. */
export const lapsed = (r: Ring, id: string, at: number): boolean => r.unsure.includes(id) && hasSpare(r) && at >= r.since.get(id)! + UNSURE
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
const EVERY = { v: one(1), n: whole, kind: one('genesis', 'add', 'claim', 'remove', 'leave', 'rotate', 'sealed', 'sure', 'ask', 'stop'), at: whole }      // what every change carries
const AFTER = { ...EVERY, ring: b32, prev: b32, by: id }, LOCK = { lock: fields({ id, sig: b64Bytes }) }, REKEY = { epoch: whole, commit: b32, wraps: WRAPS, prevKey: bin(72) }
const SHAPES: Record<Op['kind'], Shape> = {
  genesis: fields({ ...EVERY, ...REKEY, prevKey: one(''), salt: b16, add: MEMBER }),
  add: fields({ ...AFTER, add: MEMBER, wrap: WRAP }, { ...LOCK, waited: one(true) }), claim: fields({ ...AFTER, ...REKEY, add: MEMBER }), remove: fields({ ...AFTER, ...REKEY, ids }, LOCK),
  leave: fields(AFTER, { heir: id }), rotate: fields({ ...AFTER, ...REKEY }, { self: MEMBER }), sealed: fields({ ...AFTER, to: b32 }, LOCK), sure: fields({ ...AFTER, ids }, LOCK), ask: fields(AFTER), stop: fields(AFTER),
}
/** Nothing beside the fields either: no spaces, no field twice, no letter written another way. A kind that only a newer Vidura knows is not judged here. */
const exact = (op: Op, s: Signed, said: string): boolean => {
  if (!Object.hasOwn(SHAPES, op.kind)) return true
  return s.sig.length === 64 && s.body.length === said.length && SHAPES[op.kind](op) && JSON.stringify(op) === said
}

/** Check one change against the state. The next state holds only if every proof does too. `which`: the rules about locks are for the ring of the records. Whoever
 *  is let into the sealed one has to be in that first, and nobody changes the sealed one without having opened it. */
export function step(prev: Ring | null, s: Signed, which: 'vault' | 'sealed' = 'vault'): { next: Ring; proofs: Proof[] } {
  const said = text(s.body), op = JSON.parse(said) as Op, head = opHash(s)
  if (!isObject(op)) no('not a change')
  if (Number.isInteger(op.v) && (op.v as number) > 1) throw new TooNew('a change to the ring by a newer Vidura')
  if (op.v !== 1) no('unknown version')
  if (!exact(op, s, said)) no('a field of another shape or size')
  const by = (pub: string): Proof => ({ pub: unb64(pub), msg: opMsg(s.body), sig: s.sig, why: 'bad signature' })
  if (op.kind === 'genesis') {
    if (prev) no('second genesis')
    const m = op.add, ring = ringIdOf(op.salt, m)
    if (!when(op.at) || op.n !== 0 || op.epoch !== 1 || op.prevKey !== '' || m.role !== 'owner' || m.invite || !KINDS.includes(m.kind)) no('bad genesis')
    if (!sameSet(Object.keys(op.wraps), [m.id])) no('wraps do not match members')
    return {
      proofs: [by(m.sign), accepted(ring, m)],
      next: {
        ring, n: 0, head, heads: [b64(head)], epoch: 1, commit: unb64(op.commit), members: new Map([[m.id, m]]),
        wraps: op.wraps, prevKeys: {}, mustRotate: false, past: new Map([[m.id, [m]]]), joined: new Map([[m.id, 0]]),
        sealed: null, unsure: m.kind === 'paper' ? [m.id] : [], since: new Map([[m.id, op.at]]), guests: new Map(), vouched: new Map(), makers: new Map(), asked: null, told: [], went: -1,
      },
    }
  }
  if (!prev) return no('no genesis')
  if (op.ring !== prev.ring || op.n !== prev.n + 1 || !equal(unb64(op.prev), prev.head)) no('does not follow the chain')
  const author = prev.members.get(op.by) ?? no('author is not in the ring')
  if (author.invite && op.kind !== 'claim') no('an invite can only be claimed')
  const proofs = [by(author.sign)]
  if (!when(op.at)) no('no time')
  const lone = isFirst(prev, author.id), lock = op.lock && (prev.members.get(op.lock.id) ?? no('that lock is not in the ring'))
  if (lock) {
    if (!isLock(prev, lock)) no('that is no lock')
    proofs.push({ pub: unb64(lock.sign), msg: lockMsg(op), sig: unb64(op.lock!.sig), why: 'bad lock' })
  } else if (which === 'vault' && isBound(prev, author.id) && !alone(prev, op)) no('a browser or a guest needs the lock for this')
  if (which === 'vault' && author.kind === 'paper' && !isLock(prev, author) && !(op.kind === 'add' && op.add.kind === 'device')) no('a key that is not confirmed lets a device in, and no more')
  if (which === 'vault' && (lapsed(prev, author.id, op.at) || (op.kind === 'sure' && op.ids.some((i) => lapsed(prev, i, op.at))))) no('that key was not confirmed in time')
  // The word that a key is on paper comes from a device that was in before the key was made, and not from one that came in with it.
  if (which === 'vault' && op.kind === 'sure' && !lone && !lock && op.ids.some((i) => prev.unsure.includes(i) && prev.joined.get(author.id)! > prev.joined.get(i)!)) no('confirmed by a device that came later')
  const next: Ring = {
    ...prev, n: op.n, head, heads: [...prev.heads, b64(head)], members: new Map(prev.members), wraps: { ...prev.wraps },
    prevKeys: { ...prev.prevKeys }, past: new Map(prev.past), joined: new Map(prev.joined), unsure: [...prev.unsure],
    since: new Map(prev.since), guests: new Map(prev.guests), vouched: new Map(prev.vouched), makers: new Map(prev.makers), told: [...prev.told],
  }
  const tell = (did: Told['did'], who: Member[], more: Partial<Told> = {}) => {
    const short = ({ id, kind }: Member): Who => ({ id, kind })
    next.told = room([...next.told, { n: op.n, at: op.at, did, who: who.map(short), by: short(author), ...(lock ? { lock: lock.kind } : {}), ...more }])
  }
  const letIn = (m: Member) => {
    if (prev.past.has(m.id)) no('id already used')
    if (!ROLES.includes(m.role) || !KINDS.includes(m.kind)) no('unknown role or kind')
    proofs.push(accepted(prev.ring, m)); next.members.set(m.id, m); next.joined.set(m.id, op.n); next.since.set(m.id, op.at)
    if (m.kind === 'paper') { next.unsure.push(m.id); next.makers.set(m.id, author.id) }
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
      if (op.waited) {
        if (op.add.kind !== 'paper' || prev.asked?.by !== op.by) return no('that was not asked for')
        const time = waitOf(prev, op.by); if (op.at < prev.asked.at + time.from || op.at >= prev.asked.at + time.until) no('not at this time')
        next.asked = null
      }
      letIn(op.add); next.wraps[op.add.id] = op.wrap
      if (author.kind === 'paper' && !isLock(prev, author)) next.guests.set(op.add.id, author.id)
      tell('add', [op.add], { ...(lone && isBare(author.id) ? { first: true as const } : {}), ...(op.waited ? { waited: true as const } : {}) })
      break
    case 'claim':
      if (!author.invite) no('not an invite')
      if (op.add.invite || op.add.role !== author.role) no('claim changes the role')
      next.members.delete(author.id); letIn(op.add); takeKey(op)
      break
    case 'remove':
      if (author.role !== 'owner') no('only an owner can remove')
      if (!op.ids.length || op.ids.some((i) => !prev.members.has(i) || i === op.by)) no('bad removal')
      if (which === 'vault' && op.ids.some((i) => { const key = knows(prev, i); return key !== undefined && !op.ids.includes(key) })) no('the key it came with goes too')
      for (const i of op.ids) next.members.delete(i)
      tell('remove', op.ids.map((i) => prev.members.get(i)!), op.ids.every((i) => lapsed(prev, i, op.at)) ? { lapsed: true } : {})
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
      if (!op.ids.length || op.ids.some((i) => !prev.unsure.includes(i) && !prev.guests.has(i))) no('nothing to confirm')
      next.unsure = next.unsure.filter((i) => !op.ids.includes(i))
      // Whoever came in with this key may have seen it over a shoulder. Once it is confirmed it opens everything, so that has an answer first: that device is the person's own, or it goes, and the key with it.
      if (which === 'vault' && cameWith(prev, op.ids).some((device) => !op.ids.includes(device))) no('somebody came in with that key')
      for (const i of op.ids) if (prev.guests.has(i)) { next.vouched.set(i, prev.guests.get(i)!); next.guests.delete(i) }
      break
    case 'ask':
      if (author.kind !== 'device' || lone) no('there is nothing to wait for')
      if (prev.asked && op.at < prev.asked.at + waitOf(prev, prev.asked.by).until) no('asked for already')
      next.asked = { by: op.by, at: op.at }; tell('ask', [author])
      break
    case 'stop':
      if (!prev.asked) no('nothing to stop')
      if (op.by === prev.asked!.by) {
        // Asked and stopped by the same device: one line for all the times it did, so that these push nothing out of sight.
        const mine = next.told.filter((t) => t.who[0]?.id === op.by && (t.did === 'ask' || (t.did === 'stop' && t.times))), last = mine.findLast((t) => t.did === 'ask'), before = mine.findLast((t) => t.times)
        next.told = next.told.filter((t) => t !== last && t !== before); tell('stop', [author], { times: (before?.times ?? 0) + 1 })
      } else tell('stop', [prev.members.get(prev.asked!.by) ?? author])
      next.asked = null
      break
    default: throw new TooNew('a kind of change that only a newer Vidura knows')
  }
  if ([...prev.members.values()].some((m) => m.kind === 'device' && !next.members.has(m.id))) next.went = op.n
  // A lock of this vault stood behind what this guest did, so it is the person's own.
  if (lock && prev.guests.has(author.id)) { next.vouched.set(author.id, prev.guests.get(author.id)!); next.guests.delete(author.id) }
  next.unsure = next.unsure.filter((i) => next.members.has(i))
  for (const [device, key] of next.vouched) if (!next.members.has(device) || !next.members.has(key)) next.vouched.delete(device)
  for (const id of prev.makers.keys()) if (!next.unsure.includes(id)) next.makers.delete(id)
  if (next.asked && !next.members.has(next.asked.by)) next.asked = null
  for (const device of prev.guests.keys()) if (!next.members.has(device)) next.guests.delete(device)
  for (const [id, m] of next.members) {
    const seen = next.past.get(id) ?? []
    if (!seen.some((x) => x.sign === m.sign)) next.past.set(id, [...seen, m])
  }
  return { next, proofs }
}

/** A checked ring, to keep on a device or in the server's table, so that only the newest change is ever checked again. */
export const packRing = (r: Ring): Bytes => utf8(JSON.stringify({
  ...r, head: b64(r.head), commit: b64(r.commit), members: [...r.members], past: [...r.past], joined: [...r.joined], since: [...r.since], guests: [...r.guests], makers: [...r.makers], vouched: [...r.vouched],
}))
export const unpackRing = (b: Bytes): Ring => {
  const r = JSON.parse(text(b))
  return { ...r, head: unb64(r.head), commit: unb64(r.commit), members: new Map(r.members), past: new Map(r.past), joined: new Map(r.joined), since: new Map(r.since), guests: new Map(r.guests), vouched: new Map(r.vouched ?? []),
    // Kept before this was written down: as if it had been just now, if any ever went.
    went: r.went ?? ((r.past as [string, Member[]][]).some(([id, all]) => all.some((m) => m.kind === 'device') && !(r.members as [string, Member][]).some(([x]) => x === id)) ? r.n : -1),
    // Kept before there was such a list: the signed changes said it too.
    makers: new Map(r.makers ?? (r.told as Told[]).flatMap((t) => (t.did === 'add' ? t.who.filter((w) => r.unsure.includes(w.id)).map((w) => [w.id, t.by.id]) : [])) as [string, string][]) }
}
