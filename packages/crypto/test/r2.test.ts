import test from 'node:test'
import assert from 'node:assert/strict'
import * as fc from 'fast-check'
import { b64, equal, lp, rand, unb64, utf8, text } from '../src/bytes.ts'
import { openRecord, pad, paddedLength, sealRecord, unpad } from '../src/envelope.ts'
import { holder, sign, unwrap, wrapTo, type Holder } from '../src/identity.ts'
import { BECH32M, hrpValues, newRecoverySecret, parseRecovery, polymod, recoveryText } from '../src/recovery.ts'
import * as R from '../src/ring.ts'
import { openFile, openShared, sealFile, sealShared } from '../src/shared.ts'
import { digits, lookup, receive, send } from '../src/link.ts'

const bytes = (n: number) => fc.uint8Array({ minLength: n, maxLength: n })
const nope = (p: Promise<unknown>) => assert.rejects(p)

test('envelope: opens to the same bytes; any changed byte or moved slot fails', async () => {
  await fc.assert(fc.property(fc.uint8Array({ maxLength: 2000, size: 'max' }), bytes(32), bytes(32), bytes(16), fc.nat(1e6), fc.nat(), fc.integer({ min: 1, max: 255 }),
    (plain, key, ring, record, rev, at, flip) => {
      const slot = { ring, record, rev }
      const env = sealRecord(key, 7, slot, plain)
      assert.ok(equal(openRecord(key, slot, env), plain))
      const bad = env.slice(); bad[at % bad.length] ^= flip
      assert.throws(() => openRecord(key, slot, bad))
      assert.throws(() => openRecord(key, { ...slot, rev: rev + 1 }, env))
      assert.throws(() => openRecord(key, { ...slot, record: rand(16) }, env))
      assert.throws(() => openRecord(key, { ...slot, ring: rand(32) }, env))
    }), { numRuns: 300 })
})
test('padding: round trip, buckets grow, waste is bounded', async () => {
  await fc.assert(fc.property(fc.nat(300000), fc.nat(255), (len, fill) => {
    const p = new Uint8Array(len).fill(fill), n = len + 1
    assert.ok(equal(unpad(pad(p)), p))
    assert.ok(paddedLength(n) >= n && (n <= 256 || paddedLength(n) <= n * 1.12))
    assert.ok(paddedLength(n + 1) >= paddedLength(n))
  }), { numRuns: 500 })
  assert.throws(() => unpad(new Uint8Array(256))); assert.throws(() => unpad(new Uint8Array(256).fill(1)))
})
test('nonces never repeat in 20,000 seals', async () => {
  const seen = new Set<string>(), k = rand(32), slot = { ring: rand(32), record: rand(16), rev: 1 }
  for (let i = 0; i < 20000; i++) seen.add(b64(sealRecord(k, 1, slot, utf8('x')).slice(6, 30)))
  assert.equal(seen.size, 20000)
})
test('length prefixes keep fields apart', async () => {
  assert.ok(!equal(lp('x', utf8('ab'), utf8('c')), lp('x', utf8('a'), utf8('bc'))))
})
test('files: round trip; cut, swapped or extended chunks fail', async () => {
  const plain = rand(65536).slice(), big = new Uint8Array(150000).map((_, i) => plain[i % 65536])
  const { fileKey, blob } = sealFile(big), size = 65552
  assert.ok(equal(openFile(fileKey, blob), big))
  assert.throws(() => openFile(fileKey, blob.slice(0, 2 * size)))
  assert.throws(() => openFile(fileKey, Uint8Array.from([...blob.slice(size, 2 * size), ...blob.slice(0, size), ...blob.slice(2 * size)])))
  assert.throws(() => openFile(fileKey, Uint8Array.from([...blob, ...blob.slice(0, size)])))
  assert.equal(openFile(...(Object.values(sealFile(new Uint8Array(0))) as [Uint8Array, Uint8Array])).length, 0)
})
test('recovery key: round trip, sloppy typing accepted, up to 4 wrong characters always caught', async () => {
  await fc.assert(fc.property(bytes(16), fc.uniqueArray(fc.nat(31), { minLength: 1, maxLength: 4 }), fc.integer({ min: 1, max: 31 }), (s, where, by) => {
    const t = recoveryText(s)
    assert.match(t, /^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/)
    assert.ok(equal(parseRecovery(t)!, s))
    assert.ok(equal(parseRecovery(' ' + t.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o').replaceAll('1', 'l'))!, s))
    const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', c = [...t.replaceAll('-', '')]
    for (const i of where) c[i] = A[(A.indexOf(c[i]) + by) % 32]
    assert.equal(parseRecovery(c.join('')), null)
  }), { numRuns: 1000 })
  assert.equal(parseRecovery('hello'), null)
  // the checksum code agrees with a published BIP-350 vector: A1LQFN3A
  assert.equal(polymod([...hrpValues('a'), ...[...'lqfn3a'].map((c) => 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.indexOf(c))]), BECH32M)
})

test('vault: a passkey, a second device and the recovery key each open it alone; a lost phone does not open what comes after', async () => {
  const phone = await holder(), passkey = await holder(), code = newRecoverySecret(), recovery = await holder(code)
  const g = await R.create(phone); let s = g.state, key = g.key; const ops = [g.op]
  const put = (o: R.Signed) => { s = R.apply(s, o); ops.push(o) }
  const pk = R.memberEntry(s.ring, passkey, 'owner'); put(await R.add(s, phone, g.me, key, pk))
  const rk = R.memberEntry(s.ring, recovery, 'owner'); put(await R.add(s, phone, g.me, key, rk))
  const old = sealRecord(key, 1, { ring: unb64(s.ring), record: rand(16).fill(1), rev: 1 }, utf8('review'))
  // a new laptop holds only the passkey secret and the chain from the server
  const fresh = R.replay(ops)
  assert.ok(equal(await R.currentKey(fresh, pk.id, passkey), key))
  const again = await holder(parseRecovery(recoveryText(code))!)
  assert.ok(equal(await R.currentKey(fresh, rk.id, again), key))
  // the phone is lost: the passkey removes it with nobody else present
  const stolenView = s, stolenKey = key
  const out = await R.remove(s, passkey, pk.id, key, [g.me]); put(out.op); key = out.key
  assert.ok(equal(await R.currentKey(s, rk.id, again), key), 'the recovery key, sitting on paper, still works')
  await nope(R.currentKey(s, g.me, phone))
  const later = sealRecord(key, s.epoch, { ring: unb64(s.ring), record: rand(16).fill(2), rev: 1 }, utf8('after'))
  assert.throws(() => openRecord(stolenKey, { ring: unb64(s.ring), record: rand(16).fill(2), rev: 1 }, later))
  assert.throws(() => R.apply(s, R.leave(stolenView, phone, g.me)))
  assert.equal(text(openRecord(R.keyOf(s, key, 1), { ring: unb64(s.ring), record: rand(16).fill(1), rev: 1 }, old)), 'review')
})
test('a made-up ring from the server is refused by a fresh device', async () => {
  const phone = await holder(), passkey = await holder(), server = await holder()
  const real = await R.create(phone); const pk = R.memberEntry(real.state.ring, passkey, 'owner')
  const fake = await R.create(server)
  // the server knows the passkey's public keys and its acceptance for the real ring, and tries to reuse them
  await assert.rejects(async () => R.apply(fake.state, await R.add(fake.state, server, fake.me, fake.key, pk)), /did not accept/)
})
test('a swapped key (valid wrap, wrong key) is refused', async () => {
  const a = await holder(), g = await R.create(a)
  const w = await wrapTo(a.kemPub, lp('vidura/1/wrap', unb64(g.state.ring), new Uint8Array([0, 0, 0, 1]), utf8(g.me)), rand(32))
  await assert.rejects(R.currentKey({ ...g.state, wraps: { [g.me]: { enc: b64(w.enc), ct: b64(w.ct) } } }, g.me, a), /commitment/)
})

test('sharing: invite, claim, read history, remove; the link dies when used', async () => {
  const meera = await holder(), kiran = await holder(), thief = await holder()
  const g = await R.create(meera); let s = g.state, key = g.key
  const secret = rand(32), inv = R.memberEntry(s.ring, await R.inviteHolder(secret), 'member', undefined, true)
  s = R.apply(s, await R.add(s, meera, g.me, key, inv))
  const rec = rand(16), first = sealShared(s, key, meera, g.me, rec, 1, 'Eggless, please.')
  const c = await R.claim(s, secret, inv.id, kiran), late = await R.claim(s, secret, inv.id, thief)
  const before = s; s = R.apply(s, c.op)
  assert.throws(() => R.apply(s, late.op), /does not follow/)
  await nope(R.claim(s, secret, inv.id, thief))
  const linkKey = await R.currentKey(before, inv.id, await R.inviteHolder(secret))
  key = await R.currentKey(s, g.me, meera); assert.ok(equal(key, c.key))
  assert.deepEqual(openShared(s, c.key, rec, 1, first), { by: g.me, body: 'Eggless, please.' })
  const second = sealShared(s, c.key, kiran, c.me, rec, 2, 'I have the restaurant.')
  assert.equal(openShared(s, key, rec, 2, second).by, c.me)
  assert.throws(() => openRecord(linkKey, { ring: unb64(s.ring), record: rec, rev: 2 }, second), 'someone who kept the link reads nothing new')
  // Kiran cannot remove people or speak as Meera
  assert.throws(() => R.apply(s, c.op))
  await assert.rejects(async () => R.apply(s, (await R.remove(s, kiran, c.me, key, [g.me])).op), /only an owner/)
  assert.throws(() => openShared(s, key, rec, 3, sealShared(s, key, kiran, g.me, rec, 3, 'as Meera')), /not signed/)
  const out = await R.remove(s, meera, g.me, key, [c.me]); s = R.apply(s, out.op)
  await nope(R.currentKey(s, c.me, kiran))
  assert.equal(openShared(s, out.key, rec, 2, second).by, c.me, 'what Kiran wrote still says Kiran')
})
test('leaving: nobody writes until the key has changed, and the leaver is out', async () => {
  const a = await holder(), b = await holder(), g = await R.create(a); let s = g.state
  const m = R.memberEntry(s.ring, b, 'member'); s = R.apply(s, await R.add(s, a, g.me, g.key, m))
  assert.throws(() => R.apply(s, R.leave(s, a, g.me)), /heir/)
  s = R.apply(s, R.leave(s, a, g.me, m.id))
  assert.equal(s.members.get(m.id)!.role, 'owner')
  assert.throws(() => sealShared(s, g.key, b, m.id, rand(16), 1, 'x'), /rotate/)
  const r = await R.rotate(s, b, m.id, g.key); s = R.apply(s, r.op)
  sealShared(s, r.key, b, m.id, rand(16), 1, 'x')
  assert.ok(!equal(r.key, g.key))
})
test('two chains shown to two people are noticed at the first record', async () => {
  const a = await holder(), b = await holder(), x = await holder(), g = await R.create(a)
  const m = R.memberEntry(g.state.ring, b, 'member'), s = R.apply(g.state, await R.add(g.state, a, g.me, g.key, m))
  const forA = R.apply(s, await R.add(s, a, g.me, g.key, R.memberEntry(s.ring, x, 'member')))
  const forB = R.apply(s, (await R.rotate(s, a, g.me, g.key)).op)
  const r = rand(16)
  assert.throws(() => openShared({ ...forB, epoch: 1 }, g.key, r, 1, sealShared(forA, g.key, a, g.me, r, 1, 'hi')), /different member list/)
})
test('a change made for another branch of the same ring does not fit, even when its number and author are right', async () => {
  const a = await holder(), g = await R.create(a), s = g.state
  const left = R.apply(s, (await R.rotate(s, a, g.me, g.key)).op), r = await R.rotate(s, a, g.me, g.key), right = R.apply(s, r.op)
  const next = (await R.rotate(right, a, g.me, r.key)).op
  R.apply(right, next)
  assert.throws(() => R.apply(left, next), /does not follow/)
})
test('random histories: members can always read, outsiders never read later epochs, forged ops never pass', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(fc.constantFrom('add', 'remove', 'rotate', 'fresh', 'leave'), fc.nat(), fc.nat()), { minLength: 1, maxLength: 8 }), async (steps) => {
    const first = await holder(), g = await R.create(first)
    let s = g.state; const ops = [g.op]
    const who = new Map<string, Holder>([[g.me, first]]), gone: { id: string; h: Holder; epoch: number; key: Uint8Array }[] = []
    for (const [what, i, j] of steps) {
      const owners = [...s.members.values()].filter((m) => m.role === 'owner'), any = [...s.members.values()]
      const by = owners[i % owners.length], h = who.get(by.id)!, key = await R.currentKey(s, by.id, h)
      let o: R.Signed
      if (what === 'add' && !s.mustRotate && any.length < 6) {
        const n = await holder(), m = R.memberEntry(s.ring, n, j % 2 ? 'owner' : 'member'); who.set(m.id, n)
        o = await R.add(s, h, by.id, key, m)
      } else if (what === 'remove' && any.length > 1) {
        const t = any.filter((m) => m.id !== by.id)[j % (any.length - 1)]
        gone.push({ id: t.id, h: who.get(t.id)!, epoch: s.epoch, key })
        o = (await R.remove(s, h, by.id, key, [t.id])).op
      } else if (what === 'fresh') {
        const n = await holder(); gone.push({ id: by.id, h, epoch: s.epoch, key }); who.set(by.id, n)
        o = (await R.rotate(s, h, by.id, key, n)).op
      } else if (what === 'leave' && any.length > 1) {
        gone.push({ id: by.id, h, epoch: s.epoch, key }); o = R.leave(s, h, by.id, any.find((m) => m.id !== by.id)!.id)
      } else o = (await R.rotate(s, h, by.id, key)).op
      const forged = { body: o.body, sig: sign(await holder(), lp('vidura/1/op', o.body)) }
      assert.throws(() => R.apply(s, forged)); const cut = { ...o, body: o.body.slice() }; cut.body[j % cut.body.length] ^= 1
      assert.throws(() => R.apply(s, cut))
      s = R.apply(s, o); ops.push(o); assert.throws(() => R.apply(s, o), 'replayed op')
    }
    const end = R.replay(ops)
    const keys = new Set<string>()
    for (const m of end.members.values()) { const k = await R.currentKey(end, m.id, who.get(m.id)!); keys.add(b64(k)); for (let e = 1; e <= end.epoch; e++) R.keyOf(end, k, e) }
    assert.equal(keys.size, 1)
    // an outsider keeps every key they ever had, and the server hands them everything it stores
    const slot = { ring: unb64(end.ring), record: rand(16), rev: 1 }
    const now = sealRecord(unb64([...keys][0]), end.epoch, slot, utf8('later'))
    for (const x of gone) if (end.epoch > x.epoch) {
      for (const [id, w] of Object.entries(end.wraps))
        await nope(unwrap(x.h, lp('vidura/1/wrap', unb64(end.ring), new Uint8Array([0, 0, 0, end.epoch]), utf8(id)), unb64(w.enc), unb64(w.ct)))
      assert.throws(() => openRecord(x.key, slot, now))
      assert.throws(() => R.keyOf(end, x.key, end.epoch - 1), 'the old key does not open the backward chain')
    }
    if (ops.length > 2) assert.throws(() => R.replay([ops[0], ...ops.slice(2)]), 'a dropped op')
  }), { numRuns: 25 })
})
test('linking: the server sees nothing useful, and a second answer changes the digits', async () => {
  const s = rand(32), box = send(s, 'new', 1, utf8('my keys'))
  assert.equal(text(receive(s, 'new', 1, box)), 'my keys')
  assert.throws(() => receive(s, 'old', 1, box)); assert.throws(() => receive(s, 'new', 2, box)); assert.throws(() => receive(rand(32), 'new', 1, box))
  assert.match(digits(s, utf8('a')), /^\d{6}$/)
  assert.ok(!equal(lookup(s), s.slice(0, 16)))
})
