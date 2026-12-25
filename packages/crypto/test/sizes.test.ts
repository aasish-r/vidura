// Every field of a change to a ring has one shape and one size, on the server and on every device. So the largest change is known, and taking a
// holder out always fits through the door.
import test from 'node:test'
import assert from 'node:assert/strict'
import { type Bytes, b64, rand, utf8 } from '../src/bytes.ts'
import { type Holder, holder, sign, wrapTo } from '../src/identity.ts'
import * as R from '../src/ring.ts'
import { type Member, type Op, type Ring, type Signed, MAX_MEMBERS, QUARTER, RingError, TooNew, WAIT, acceptMsg, opMsg } from '../src/rules.ts'
import { nextRing } from '../src/server.ts'
import { claim, inviteEntry, inviteHolder, leave, rotate } from '../src/shared.ts'
import { LIMITS } from '../../sync/src/protocol.ts'

const opOf = (s: Signed): Op => JSON.parse(new TextDecoder().decode(s.body))
/** Signed as it should be, whatever it says: this is what somebody with a key and an app of their own can send. */
const sent = (said: string, h: Holder): Signed => { const body = utf8(said); return { body, sig: sign(h, opMsg(body)) } }
const refused = async (at: Ring | null, s: Signed, why: RegExp, note?: string) => {
  assert.throws(() => R.apply(at, s), (e) => e instanceof RingError && why.test(e.message), `on a device: ${note}`)
  await assert.rejects(nextRing(at, s), (e) => e instanceof RingError && why.test(e.message), `on the server: ${note}`)
}
const SHAPE = /another shape or size/

/** One good change of every kind, and who signs it. */
async function every(): Promise<{ at: Ring | null; s: Signed; h: Holder }[]> {
  const a = await holder(), b = await holder(), secret = rand(32), g = await R.create(a, 'person'), s = g.state
  const plain = await R.add(s, a, g.me, g.key, R.memberEntry(s.ring, b, 'paper')), inv = inviteEntry(s.ring, await inviteHolder(secret), 'member'), invite = await R.add(s, a, g.me, g.key, inv), two = R.apply(s, invite), papers = R.apply(s, plain), paper = papers.unsure[0]
  // A vault with a passkey in it, and a device that asks for a key on paper, stops, asks again and makes it. The passkey stands behind a change as its lock.
  const v = await R.create(a), locked = R.apply(v.state, await R.add(v.state, a, v.me, v.key, R.memberEntry(v.state.ring, b, 'passkey'))), lock = { id: [...locked.members.keys()][1], h: b }, ask = R.askPaper(locked, a, v.me), asked = R.apply(locked, ask), late = Date.now() + (WAIT + 1) * QUARTER
  return [
    { at: locked, s: ask, h: a }, { at: asked, s: R.stopPaper(asked, a, v.me), h: a }, { at: asked, s: await R.add(asked, a, v.me, v.key, R.memberEntry(locked.ring, b, 'paper'), { waited: true, at: late }), h: a }, { at: locked, s: await R.add(locked, a, v.me, v.key, R.memberEntry(locked.ring, b, 'paper'), { lock }), h: a },
    { at: null, s: g.op, h: a }, { at: s, s: plain, h: a }, { at: s, s: invite, h: a }, { at: two, s: (await claim(two, secret, inv.id, b)).op, h: await inviteHolder(secret) }, { at: papers, s: (await R.remove(papers, a, g.me, g.key, [paper])).op, h: a },
    { at: papers, s: leave(papers, a, g.me, paper), h: a }, { at: s, s: leave(s, a, g.me), h: a }, { at: s, s: (await rotate(s, a, g.me, g.key, b)).op, h: a }, { at: s, s: (await rotate(s, a, g.me, g.key)).op, h: a }, { at: s, s: R.nameSealed(s, a, g.me, b64(rand(32))), h: a }, { at: papers, s: R.confirm(papers, a, g.me, [paper]), h: a },
  ]
}
type Where = { path: string; box: Record<string, unknown>; key: string }
function* places(box: Record<string, unknown>, path = ''): Generator<Where> {
  for (const key of Object.keys(box)) { yield { path: `${path}${key}`, box, key }; const v = box[key]; if (v && typeof v === 'object') yield* places(v as Record<string, unknown>, `${path}${key}.`) }
}

test('every field of every kind of change has one shape and one size, and nothing stands beside them', async () => {
  const kinds = new Set<string>(); let asked = 0
  for (const { at, s, h } of await every()) {
    const kind = opOf(s).kind; kinds.add(kind); R.apply(at, s)
    const paths = [...places(opOf(s) as never)].map((p) => p.path)
    /** The same change with one thing in it done differently. */
    const bent = async (path: string, note: string, bend: (w: Where) => void, why = SHAPE) => { const op = opOf(s), w = [...places(op as never)].find((p) => p.path === path)!; bend(w); asked++; await refused(at, sent(JSON.stringify(op), h), why, `${kind}: ${path} ${note}`) }
    for (const path of paths) {
      if (path === 'v' || path === 'kind') continue                         // another version, or a kind nobody knows: asked for in server.test.ts
      const now = [...places(opOf(s) as never)].find((p) => p.path === path)!, v = now.box[now.key], isList = Array.isArray(now.box)
      for (const [note, x] of [['is nothing', null], ['is a number', 0.5], ['is a list', [[]]], ['is very long', 'A'.repeat(40_000)], ['is yes', 'yes'], ['is true', true]] as const) if (!(/invite$|waited$/.test(path) && x === true)) await bent(path, note, (w) => { w.box[w.key] = x })
      if (typeof v === 'string') for (const [note, x] of [['is longer', `${v}A`], ['is shorter', v.slice(1)], ['has a line after it', `${v}\n`], ['has another letter', `é${v.slice(1)}`]] as const) if (x !== v) await bent(path, note, (w) => { w.box[w.key] = x })
      // The last letter of 16 or 32 bytes has bits that say nothing. They are 0, so that there is one way to write them.
      if (typeof v === 'string' && /^[\w-]+$/.test(v) && v.length % 4 && path !== 'add.role' && !/kind|role$/.test(path)) await bent(path, 'is written another way', (w) => { w.box[w.key] = `${v.slice(0, -1)}${String.fromCharCode(v.charCodeAt(v.length - 1) + 1)}` })
      if (!isList && !/invite$|^self$|^heir$|^lock$|^waited$/.test(path) && !path.startsWith('wraps.')) await bent(path, 'is missing', (w) => { delete w.box[w.key] })
      if (v && typeof v === 'object' && !Array.isArray(v)) await bent(path, 'has one more', (w) => { (w.box[w.key] as Record<string, unknown>).more = 'x' })
      if (/^wraps\.[^.]+$/.test(path)) await bent(path, 'is for a long id', (w) => { w.box['A'.repeat(40_000)] = v })
    }
    await bent('n', 'and one more field', (w) => { w.box.more = 1 }); await bent('n', 'is no whole number', (w) => { w.box.n = (w.box.n as number) + 0.5 }); await bent('n', 'is below nothing', (w) => { w.box.n = -1 })
    if (paths.includes('ids')) { await bent('ids', 'names nobody', (w) => { w.box.ids = [] }); await bent('ids', 'names one twice', (w) => { const [x] = w.box.ids as string[]; w.box.ids = [x, x] }) }
    if (paths.includes('wraps')) await bent('wraps', 'are more than a ring holds', (w) => { const x = Object.values(w.box.wraps as object)[0]; w.box.wraps = Object.fromEntries(Array.from({ length: MAX_MEMBERS + 1 }, () => [R.newMemberId(), x])) })
  }
  assert.deepEqual([...kinds].sort(), ['add', 'ask', 'claim', 'genesis', 'leave', 'remove', 'rotate', 'sealed', 'stop', 'sure']); assert.ok(asked > 700, String(asked))
})
test('the bytes of a change hold its fields once, written in one way, and a signature of 64', async () => {
  for (const { at, s, h } of await every()) {
    const said = JSON.stringify(opOf(s)), { kind } = opOf(s)
    const ways = { 'a space': said.replace('{', '{ '), 'spaces after it': said + ' '.repeat(40_000), 'a field twice': said.replace('{', '{"v":1,'), 'a hidden one': said.replace('{', '{"n":"a word",'), 'a letter written as a number': said.replace('"kind"', '"\\u006bind"'), 'a number in another way': said.replace('"v":1', '"v":1.0'), 'a mark before it': `\ufeff${said}` }
    for (const [note, x] of Object.entries(ways)) { assert.notEqual(x, said); await refused(at, sent(x, h), SHAPE, `${kind}: ${note}`) }
    await refused(at, { body: s.body, sig: rand(65) }, SHAPE, kind)
  }
  for (const x of ['null', '[]', '1', '"x"']) await refused(null, sent(x, await holder()), /not a change/, x)
})
test('ids: 16 bytes, a browser with its sign, and a second place in the sealed ring', async () => {
  const a = await holder(), g = await R.create(a), h = await holder(), id = R.newMemberId(), asks = (x: string) => R.add(g.state, a, g.me, g.key, R.memberEntry(g.state.ring, h, 'device', x))
  for (const x of [id, `~${id}`, `${id}+2`, `${id}+${b64(rand(6))}`, `~${id}+${b64(rand(6))}`]) assert.ok(R.apply(g.state, await asks(x)).members.has(x), x)
  for (const x of ['', 'x', `~~${id}`, `${id}+`, `${id}+123456789`, `${id}+1+1`, `+1`, ` ${id}`, `${id}+é`, b64(rand(15)), b64(rand(17)), b64(rand(30_000)), '__proto__']) await refused(g.state, await asks(x), SHAPE, x.slice(0, 40))
})
test('nobody comes in with a key that the others could not lock to, or that stands for no one', async () => {
  const a = await holder(), g = await R.create(a), s = g.state, h = await holder(), kem = (at: number, ...b: number[]) => { const k = h.kemPub.slice(); k.set(b, at); return k }
  const entry = (o: { kem?: Bytes; sign?: Bytes }): Member => { const m = { id: R.newMemberId(), sign: b64(o.sign ?? h.signPub), kem: b64(o.kem ?? h.kemPub) }; return { ...m, role: 'owner', kind: 'passkey', accept: b64(sign(h, acceptMsg(s.ring, m))) } }
  const change = (m: Member) => R.signed({ ...R.follows(s, g.me), kind: 'add', add: m, wrap: { enc: b64(rand(1120)), ct: b64(rand(48)) } }, a)
  const P = 2n ** 255n - 19n, le = (n: bigint) => Uint8Array.from({ length: 32 }, (_, i) => Number((n >> BigInt(8 * i)) & 255n)), opens = (k: Bytes) => wrapTo(k, rand(3), rand(32)).then(() => true, () => false)
  // What the rule says about a key is what the lock itself says, at both ends and in the middle, and up to the very number.
  for (const at of [0, 3 * 191, 1149]) for (const [b, good] of [[[0x00, 0x0d, 0x00], true], [[0x01, 0x0d, 0x00], false], [[0x00, 0x00, 0xd0], true], [[0x00, 0x10, 0xd0], false], [[255, 255, 255], false]] as [number[], boolean][]) {
    // 0xd00 is 3328, the last that is allowed.
    const k = kem(at, ...b); assert.equal(await opens(k), good, `${at}: ${b}`); if (good) R.apply(s, change(entry({ kem: k }))); else await refused(s, change(entry({ kem: k })), SHAPE, `${at}: ${b}`)
  }
  const lows = [0n, 1n, P - 1n, P, P + 1n, 0x00b8495f16056286fdb1329ceb8d09da6ac49ff1fae35616aeb8413b7c7aebe0n, 0x57119fd0dd4e22d8868e1c58c45c44045bef839c55b1d0b1248c50a3bc959c5fn]
  for (const n of lows) for (const top of [0n, 2n ** 255n]) { const k = kem(1184, ...le(n + top)); assert.equal(await opens(k), false, String(n)); await refused(s, change(entry({ kem: k })), SHAPE, `lock ${n}`) }
  for (const n of [0n, 1n, P - 1n, P, P + 1n, 0x05fc536d880238b13933c6d305acdfd5f098eff289f4c345b027b2c28f95e826n, 0x7a03ac9277fdc74ec6cc392cfa53202a0f67100d760b3cba4fd84d3d706a17c7n]) for (const top of [0n, 2n ** 255n]) await refused(s, change(entry({ sign: le(n + top) })), SHAPE, `sign ${n}`)
  R.apply(s, change(entry({})))
})
test('whoever is taken out of the largest ring there can be, the change fits, with room to spare', async () => {
  // Written down as large as the rules allow: the longest ids and the largest numbers. No wrapping, because only sizes count here.
  const long = () => `${R.newMemberId()}+${b64(rand(6))}`, last = 0xffffffff * QUARTER, a = await holder(), other = await holder(), g = await R.create(a, 'device', long()); let s = g.state
  const wrap = () => ({ enc: b64(rand(1120)), ct: b64(rand(48)) }), wraps = (ids: Iterable<string>) => Object.fromEntries([...ids].map((id) => [id, wrap()]))
  for (let i = 1; i < MAX_MEMBERS; i++) s = R.apply(s, R.signed({ ...R.follows(s, g.me, last), kind: 'add', add: R.memberEntry(s.ring, other, 'passkey', long()), wrap: wrap() }, a))
  s = { ...s, n: 0xfffffff0, epoch: 0xfffffff0 }
  const everyone = [...s.members.keys()], key = { epoch: s.epoch + 1, commit: b64(rand(32)), prevKey: b64(rand(72)) }
  const removal = (many: number) => { const ids = everyone.slice(1, 1 + many); return R.signed({ ...R.follows(s, g.me, last), kind: 'remove', ids, ...key, wraps: wraps(everyone.filter((x) => !ids.includes(x))) }, a, { id: everyone.at(-1)!, h: other }) }
  const fresh = R.signed({ ...R.follows(s, g.me, last), kind: 'rotate', self: R.memberEntry(s.ring, other, 'device', g.me), ...key, wraps: wraps(everyone) }, a)
  const sizes = [1, 2, 15, 31].map((n) => { const x = removal(n); assert.equal(R.apply(s, x).members.size, MAX_MEMBERS - n); return x.body.length }), largest = Math.max(...sizes); R.apply(s, fresh)
  assert.equal(largest, sizes[0], 'the more who go, the smaller'); assert.ok(largest * 1.1 < LIMITS.ringChange, `${largest} of ${LIMITS.ringChange}`); assert.ok(fresh.body.length * 1.04 < LIMITS.ringChange && fresh.body.length > largest, `${fresh.body.length} of ${LIMITS.ringChange}`)
  assert.throws(() => R.apply(s, R.signed({ ...R.follows(s, g.me, last), kind: 'add', add: R.memberEntry(s.ring, other, 'passkey'), wrap: wrap() }, a)), /ring is full/)
  // And one that is wrapped as a device does it.
  const small = await R.create(a), out = await R.remove(R.apply(small.state, await R.add(small.state, a, small.me, small.key, R.memberEntry(small.state.ring, other, 'device'))), a, small.me, small.key, []); assert.equal(Object.keys((opOf(out.op) as { wraps: object }).wraps).length, 2)
})
test('a kind of change that only a newer Vidura knows is not judged by its fields', async () => {
  const a = await holder(), g = await R.create(a), op = R.signed({ ...R.follows(g.state, g.me), kind: 'something new', more: 'x'.repeat(100) } as never, a)
  assert.throws(() => R.apply(g.state, op), TooNew)
})
