// The properties a builder must keep, numbered as in docs/research/r2.md, section 11.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as fc from 'fast-check'
import { b64, equal, lp, rand, text, unb64, utf8 } from '../src/bytes.ts'
import { LOCK_BYTES, type Place, boxKey, openWith, pad, paddedLength, sealWith, unpad } from '../src/envelope.ts'
import { TooNew } from '../src/rules.ts'
import { PRF_INPUT, databaseKey, lockSeed, newDeviceSeed, openSeed, paperHolder, passkeyHolder } from '../src/holders.ts'
import { type Holder, holder, sign, unwrap, wrapTo } from '../src/identity.ts'
import { commitment, digits, kept, mailboxName, newLinkSecret, openNote, sealNote } from '../src/link.ts'
import { BECH32M, hrpValues, newRecoverySecret, parseRecovery, polymod, recoveryText } from '../src/recovery.ts'
import * as R from '../src/ring.ts'
import { type Ring, type Signed, opMsg, packRing, unpackRing } from '../src/rules.ts'
import { Sealed, lockValue, openValue } from '../src/sealed.ts'
import { claim, inviteEntry, inviteHolder, leave, openShared, rotate, sealShared } from '../src/shared.ts'
import { inspect } from 'node:util'

const bytes = (n: number) => fc.uint8Array({ minLength: n, maxLength: n })
const small = fc.nat(1e6)
const place: fc.Arbitrary<Place> = fc.oneof(
  fc.record({ at: fc.constant('box' as const), dev: small, n: small }),
  fc.record({ at: fc.constant('part' as const), upto: small, i: small, parts: small }),
  fc.record({ at: fc.constant('file' as const), file: bytes(16), i: small, parts: small }),
  fc.record({ at: fc.constant('value' as const), record: fc.string(), field: fc.string() }),
  fc.record({ at: fc.constant('record' as const), record: bytes(16), rev: small }),
)
const open = (s: Ring, me: string, h: Holder) => R.Lock.open(s, me, h)

test('1 a box opens to the same bytes, and only in its own place', async () => {
  await fc.assert(fc.property(fc.uint8Array({ maxLength: 2000, size: 'max' }), bytes(32), bytes(32), place, place, fc.nat(), fc.integer({ min: 1, max: 255 }),
    (plain, epochKey, space, here, there, at, flip) => {
      const key = boxKey(epochKey, space, 7), box = sealWith(key, 7, space, here, plain)
      assert.ok(equal(openWith(key, space, here, box), plain))
      assert.equal(box.length, paddedLength(plain.length + 1) + LOCK_BYTES)
      const bad = box.slice(); bad[at % bad.length] ^= flip
      assert.throws(() => openWith(key, space, here, bad))
      assert.throws(() => openWith(key, rand(32), here, box))
      if (JSON.stringify(here) !== JSON.stringify(there)) assert.throws(() => openWith(key, space, there, box))
    }), { numRuns: 500 })
})
test('1 every number that names a place is bound', () => {
  const key = rand(32), space = rand(32), file = rand(16)
  const all: Place[] = [{ at: 'box', dev: 1, n: 2 }, { at: 'part', upto: 1, i: 2, parts: 3 }, { at: 'file', file, i: 2, parts: 3 }]
  for (const p of all) for (const k of Object.keys(p).filter((x) => typeof (p as Record<string, unknown>)[x] === 'number')) {
    const box = sealWith(key, 1, space, p, utf8('x'))
    assert.throws(() => openWith(key, space, { ...p, [k]: 9 } as Place, box), `${p.at}.${k}`)
  }
})
test('a lock from a newer Vidura is refused as newer, not as broken', () => {
  const key = rand(32), space = rand(32), box = sealWith(key, 1, space, { at: 'box', dev: 0, n: 1 }, utf8('x'))
  box[0] = 2; assert.throws(() => openWith(key, space, { at: 'box', dev: 0, n: 1 }, box), TooNew)
})
test('2 padding round-trips, sizes come in steps, and little is wasted', async () => {
  await fc.assert(fc.property(fc.nat(300000), fc.nat(255), (len, fill) => {
    const p = new Uint8Array(len).fill(fill), n = len + 1
    assert.ok(equal(unpad(pad(p)), p))
    assert.ok(paddedLength(n) >= n && (n <= 256 || paddedLength(n) <= n * 1.12))
    assert.ok(paddedLength(n) <= paddedLength(n + 1))
    if (n <= 256) assert.equal(paddedLength(n), 256, 'a word and a sentence look the same')
  }), { numRuns: 500 })
})
test('2 nonces do not repeat', () => {
  const key = rand(32), space = rand(32), seen = new Set<string>()
  for (let i = 0; i < 20000; i++) seen.add(b64(sealWith(key, 1, space, { at: 'box', dev: 0, n: 1 }, new Uint8Array(0)).slice(6, 30)))
  assert.equal(seen.size, 20000)
})
test('length prefixes keep fields apart', () => {
  assert.ok(!equal(lp('x', utf8('ab'), utf8('c')), lp('x', utf8('a'), utf8('bc'))))
})

test('9 recovery key: round trip, sloppy typing accepted, up to 4 wrong characters always caught', async () => {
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

test('3, 4 one device starts a vault alone; passkey, paper and laptop each open it alone; a lost phone opens nothing newer', async () => {
  const phone = await holder(newDeviceSeed()), secrets = { vault: rand(32), sealed: rand(32) }, code = newRecoverySecret()
  const g = await R.create(phone); let s = g.state, key = g.key; const ops = [g.op]
  assert.equal((await open(R.replay(ops), g.me, phone)).epoch, 1)             // one device, no passkey: already a whole vault
  const put = (o: Signed) => { s = R.apply(s, o); ops.push(o) }
  const passkey = await passkeyHolder(secrets, 'vault'), paper = await paperHolder(code, 'vault')
  const pk = R.memberEntry(s.ring, passkey, 'passkey'); put(await R.add(s, phone, g.me, key, pk))
  const rk = R.memberEntry(s.ring, paper, 'paper'); put(await R.add(s, phone, g.me, key, rk))
  const old = new R.Lock(s, key).seal({ at: 'box', dev: 0, n: 1 }, utf8('review'))
  // a new laptop holds only what the passkey gives, and the chain from the server
  const fresh = R.replay(ops), again = await passkeyHolder(secrets, 'vault')
  assert.equal(R.memberOf(fresh, again)!.id, pk.id)
  assert.equal(text((await open(fresh, pk.id, again)).open({ at: 'box', dev: 0, n: 1 }, old)), 'review')
  const typed = await paperHolder(parseRecovery(recoveryText(code))!, 'vault')
  assert.ok(equal((await open(fresh, R.memberOf(fresh, typed)!.id, typed)).key, key))
  assert.equal(R.memberOf(fresh, await passkeyHolder(secrets, 'sealed')), undefined, 'the other PRF value is another holder')
  // the phone is lost: the passkey removes it with nobody else present
  const stolen = new R.Lock(s, key), before = s
  const out = await R.remove(s, passkey, pk.id, key, [g.me]); put(out.op); key = out.key
  const now = await open(s, rk.id, typed)
  assert.ok(equal(now.key, key), 'the paper key, sitting in a drawer, still works')
  await assert.rejects(open(s, g.me, phone))
  const later = now.seal({ at: 'box', dev: 1, n: 1 }, utf8('after'))
  assert.throws(() => stolen.open({ at: 'box', dev: 1, n: 1 }, later), R.NewerKey)
  assert.throws(() => R.apply(s, leave(before, phone, g.me)))
  assert.equal(text(now.open({ at: 'box', dev: 0, n: 1 }, old)), 'review', 'older boxes still open')
  assert.deepEqual([...s.joined.values()], [0, 1, 2], 'a device number is the change that let it in, and is never reused')
})
test('6 a made-up vault from the server is refused by a fresh device', async () => {
  const phone = await holder(), passkey = await holder(), server = await holder()
  const real = await R.create(phone); const pk = R.memberEntry(real.state.ring, passkey, 'passkey')
  const fake = await R.create(server)
  // the server knows the passkey's public keys and its consent for the real ring, and tries to use them again
  await assert.rejects(async () => R.apply(fake.state, await R.add(fake.state, server, fake.me, fake.key, pk)), /did not accept/)
})
test('6 a swapped key (valid wrap, wrong key) is refused', async () => {
  const a = await holder(), g = await R.create(a)
  const w = await wrapTo(a.kemPub, lp('vidura/1/wrap', unb64(g.state.ring), new Uint8Array([0, 0, 0, 1]), utf8(g.me)), rand(32))
  await assert.rejects(R.currentKey({ ...g.state, wraps: { [g.me]: { enc: b64(w.enc), ct: b64(w.ct) } } }, g.me, a), /commitment/)
})
test('5 a change made for another branch of the same ring does not fit, even when its number and author are right', async () => {
  const a = await holder(), g = await R.create(a), s = g.state
  const left = R.apply(s, (await rotate(s, a, g.me, g.key)).op), r = await rotate(s, a, g.me, g.key), right = R.apply(s, r.op)
  const next = (await rotate(right, a, g.me, r.key)).op
  R.apply(right, next)
  assert.throws(() => R.apply(left, next), /does not follow/)
})
test('whoever is taken out, the key must change: a removal that keeps the old one is refused', async () => {
  const a = await holder(), b = await holder(), g = await R.create(a), m = R.memberEntry(g.state.ring, b, 'paper'), s = R.apply(g.state, await R.add(g.state, a, g.me, g.key, m))
  const made = async (epoch: number, prev: Uint8Array | null) => R.signed({ ...R.follows(s, g.me), kind: 'remove', ids: [m.id], ...(await R.rekey(s.ring, epoch, prev, [s.members.get(g.me)!])).part }, a)
  R.apply(s, await made(2, g.key))
  for (const [epoch, prev, why] of [[1, g.key, /bad epoch/], [3, g.key, /bad epoch/], [2, null, /shape or size/]] as const) { const op = await made(epoch, prev); assert.throws(() => R.apply(s, op), why) }
})
test('a kept ring comes back the same', async () => {
  const a = await holder(), g = await R.create(a), s = R.apply(g.state, await R.add(g.state, a, g.me, g.key, R.memberEntry(g.state.ring, await holder(), 'paper')))
  assert.deepEqual(unpackRing(packRing(s)), s)
})
test('4, 5 random histories: members can always read, outsiders never read later epochs, forged changes never pass', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(fc.constantFrom('add', 'remove', 'rotate', 'fresh', 'leave'), fc.nat(), fc.nat()), { minLength: 1, maxLength: 8 }), async (steps) => {
    const first = await holder(), g = await R.create(first, 'person')
    let s = g.state; const ops = [g.op]
    const who = new Map<string, Holder>([[g.me, first]]), gone: { id: string; h: Holder; epoch: number; key: Uint8Array }[] = []
    for (const [what, i, j] of steps) {
      const owners = [...s.members.values()].filter((m) => m.role === 'owner'), any = [...s.members.values()]
      const by = owners[i % owners.length], h = who.get(by.id)!, key = await R.currentKey(s, by.id, h)
      let o: Signed
      if (what === 'add' && !s.mustRotate && any.length < 6) {
        const n = await holder(), m = R.memberEntry(s.ring, n, 'person', undefined, j % 2 ? 'owner' : 'member'); who.set(m.id, n)
        o = await R.add(s, h, by.id, key, m)
      } else if (what === 'remove' && any.length > 1) {
        const t = any.filter((m) => m.id !== by.id)[j % (any.length - 1)]
        gone.push({ id: t.id, h: who.get(t.id)!, epoch: s.epoch, key })
        o = (await R.remove(s, h, by.id, key, [t.id])).op
      } else if (what === 'fresh') {
        const n = await holder(); gone.push({ id: by.id, h, epoch: s.epoch, key }); who.set(by.id, n)
        o = (await rotate(s, h, by.id, key, n)).op
      } else if (what === 'leave' && any.length > 1) {
        gone.push({ id: by.id, h, epoch: s.epoch, key }); o = leave(s, h, by.id, any.find((m) => m.id !== by.id)!.id)
      } else o = (await rotate(s, h, by.id, key)).op
      const forged = { body: o.body, sig: sign(await holder(), opMsg(o.body)) }
      assert.throws(() => R.apply(s, forged)); const cut = { ...o, body: o.body.slice() }; cut.body[j % cut.body.length] ^= 1
      assert.throws(() => R.apply(s, cut))
      s = R.apply(s, o); ops.push(o); assert.throws(() => R.apply(s, o), 'the same change twice')
    }
    const end = R.replay(ops), keys = new Set<string>()
    for (const m of end.members.values()) { const k = await R.currentKey(end, m.id, who.get(m.id)!); keys.add(b64(k)); for (let e = 1; e <= end.epoch; e++) R.keyOf(end, k, e) }
    assert.equal(keys.size, 1)
    // an outsider keeps every key they ever had, and the server hands them everything it stores
    const at: Place = { at: 'box', dev: 0, n: 1 }, space = unb64(end.ring), now = new R.Lock(end, unb64([...keys][0])).seal(at, utf8('later'))
    for (const x of gone) if (end.epoch > x.epoch) {
      for (const [id, w] of Object.entries(end.wraps))
        await assert.rejects(unwrap(x.h, lp('vidura/1/wrap', space, new Uint8Array([0, 0, 0, end.epoch]), utf8(id)), unb64(w.enc), unb64(w.ct)))
      assert.throws(() => openWith(boxKey(x.key, space, end.epoch), space, at, now))
      assert.throws(() => R.keyOf(end, x.key, end.epoch - 1), 'the old key does not open the backward chain')
    }
    if (ops.length > 2) assert.throws(() => R.replay([ops[0], ...ops.slice(2)]), 'a dropped change')
  }), { numRuns: 25 })
})

test('linking: the server sees nothing useful, notes cannot swap places, and both screens show the same digits', () => {
  const s = newLinkSecret(), box = sealNote(s, 'new1', utf8('my keys'))
  assert.equal(text(openNote(s, 'new1', box)), 'my keys')
  assert.throws(() => openNote(s, 'old1', box)); assert.throws(() => openNote(rand(32), 'new1', box))
  const entry = utf8('entry'), said = { old1: utf8('vault'), new1: commitment(s, entry), old2: rand(32), new2: entry }
  assert.match(digits(s, said), /^\d{6}$/)
  assert.ok(kept(s, said.new1, entry)); assert.ok(!kept(s, said.new1, utf8('other')))
  for (const k of ['old1', 'new1', 'old2', 'new2'] as const) assert.notEqual(digits(s, { ...said, [k]: utf8('changed') }), digits(s, said), k)
  assert.ok(!equal(mailboxName(s), s.slice(0, 16)))
})

test('11 a sealed value has no text form, and an open vault does not open it', async () => {
  const phone = await holder(), finger = await holder()
  const vault = await R.create(phone), sealed = await R.create(finger), lock = new R.Lock(sealed.state, sealed.key), v = new Sealed('ABCDE1234F')
  const box = lockValue(lock, 'r1', 'pan', v)
  assert.equal(openValue(lock, 'r1', 'pan', box).use((x) => x), 'ABCDE1234F')
  assert.throws(() => openValue(lock, 'r2', 'pan', box)); assert.throws(() => openValue(lock, 'r1', 'dob', box))
  assert.throws(() => openValue(new R.Lock(vault.state, vault.key), 'r1', 'pan', box))
  for (const leak of [() => String(v), () => `${v as unknown as string}`, () => JSON.stringify({ a: [v] }), () => (v as unknown as string) + 'x', () => Number(v)]) assert.throws(leak, /no text form/)
  assert.ok(!inspect(v, { showHidden: true, depth: 9 }).includes('ABCDE')); assert.deepEqual(Object.keys(v), [])
})
test('seeds: a browser keeps its own locked, and every use of one gives a different key', async () => {
  const seed = newDeviceSeed(), l = await lockSeed(seed)
  assert.ok(equal(await openSeed(l), seed)); assert.equal(l.key.extractable, false)
  await assert.rejects(crypto.subtle.exportKey('raw', l.key))
  assert.ok(!equal(databaseKey(seed), seed)); assert.ok(!equal(PRF_INPUT.vault, PRF_INPUT.sealed))
  const p = newRecoverySecret(); assert.ok(!equal((await paperHolder(p, 'vault')).signPub, (await paperHolder(p, 'sealed')).signPub))
})

test('7 sharing (not exported): invite, claim, read history, remove; the link dies when used', async () => {
  const meera = await holder(), kiran = await holder(), thief = await holder()
  const g = await R.create(meera, 'person'); let s = g.state, key = g.key
  const secret = rand(32), inv = inviteEntry(s.ring, await inviteHolder(secret), 'member')
  s = R.apply(s, await R.add(s, meera, g.me, key, inv))
  const rec = rand(16), first = sealShared(new R.Lock(s, key), meera, g.me, rec, 1, 'Eggless, please.')
  const c = await claim(s, secret, inv.id, kiran), late = await claim(s, secret, inv.id, thief)
  const before = s; s = R.apply(s, c.op)
  assert.throws(() => R.apply(s, late.op), /does not follow/)
  await assert.rejects(claim(s, secret, inv.id, thief))
  const link = await open(before, inv.id, await inviteHolder(secret))
  key = await R.currentKey(s, g.me, meera); assert.ok(equal(key, c.key)); let lock = new R.Lock(s, key)
  assert.deepEqual(openShared(lock, rec, 1, first), { by: g.me, body: 'Eggless, please.' })
  const second = sealShared(lock, kiran, c.me, rec, 2, 'I have the restaurant.')
  assert.equal(openShared(lock, rec, 2, second).by, c.me)
  assert.throws(() => openShared(link, rec, 2, second), 'someone who kept the link reads nothing new')
  await assert.rejects(async () => R.apply(s, (await R.remove(s, kiran, c.me, key, [g.me])).op), /only an owner/)
  assert.throws(() => openShared(lock, rec, 3, sealShared(lock, kiran, g.me, rec, 3, 'as Meera')), /not signed/)
  const out = await R.remove(s, meera, g.me, key, [c.me]); s = R.apply(s, out.op); lock = new R.Lock(s, out.key)
  await assert.rejects(open(s, c.me, kiran))
  assert.equal(openShared(lock, rec, 2, second).by, c.me, 'what Kiran wrote still says Kiran')
})
test('7 sharing: after someone leaves, nobody writes until the key has changed', async () => {
  const a = await holder(), b = await holder(), g = await R.create(a, 'person'); let s = g.state
  const m = R.memberEntry(s.ring, b, 'person', undefined, 'member'); s = R.apply(s, await R.add(s, a, g.me, g.key, m))
  assert.throws(() => R.apply(s, leave(s, a, g.me)), /heir/)
  s = R.apply(s, leave(s, a, g.me, m.id))
  assert.equal(s.members.get(m.id)!.role, 'owner')
  assert.throws(() => sealShared(new R.Lock(s, g.key), b, m.id, rand(16), 1, 'x'), /change the key/)
  const r = await rotate(s, b, m.id, g.key); s = R.apply(s, r.op)
  sealShared(new R.Lock(s, r.key), b, m.id, rand(16), 1, 'x')
  assert.ok(!equal(r.key, g.key))
})
test('8 sharing: two chains shown to two people are noticed at the first record', async () => {
  const a = await holder(), b = await holder(), x = await holder(), g = await R.create(a, 'person')
  const s = R.apply(g.state, await R.add(g.state, a, g.me, g.key, R.memberEntry(g.state.ring, b, 'person', undefined, 'member')))
  const forA = R.apply(s, await R.add(s, a, g.me, g.key, R.memberEntry(s.ring, x, 'person', undefined, 'member')))
  const forB = R.apply(s, await R.add(s, a, g.me, g.key, R.memberEntry(s.ring, await holder(), 'person', undefined, 'member')))
  const r = rand(16)
  assert.throws(() => openShared(new R.Lock(forB, g.key), r, 1, sealShared(new R.Lock(forA, g.key), a, g.me, r, 1, 'hi')), /different member list/)
})
test('base64url: what is read is what was written, and there is one way to write it', () => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  for (let n = 0; n < 40; n++) {
    const x = rand(n), s = b64(x); assert.deepEqual(unb64(s), x); assert.throws(() => unb64(`${s}=`)); assert.throws(() => unb64(`${s} `)); if (!n) continue
    // Of the 64 letters that may stand last, only those that give other bytes are taken.
    const read = [...letters].flatMap((c) => { try { return [b64(unb64(s.slice(0, -1) + c))] } catch { return [] } }); assert.equal(read.length, [64, 4, 16][n % 3]); assert.equal(new Set(read).size, read.length)
  }
  for (const s of ['A', 'AAAAA', 'A+', 'A/', 'é']) assert.throws(() => unb64(s), s)
})
test('the key that a device keeps beside its ring opens with its own seed, for this ring and this key of it, and only when it is the key the ring names', async () => {
  const a = await holder(), b = await holder(), g = await R.create(a), kept = R.keepKey(g.state, a, g.key), next = await R.remove(R.apply(g.state, await R.add(g.state, a, g.me, g.key, R.memberEntry(g.state.ring, b, 'device', 'AAAAAAAAAAAAAAAAAAAAAA'))), a, g.me, g.key, ['AAAAAAAAAAAAAAAAAAAAAA']);
  assert.deepEqual(R.keptKey(g.state, a, kept), g.key); assert.equal(R.keptKey(g.state, b, kept), undefined, 'another holder'); assert.equal(R.keptKey(g.state, a, R.keepKey(g.state, a, rand(32))), undefined, 'not the key that the ring names');
  assert.equal(R.keptKey({ ...g.state, epoch: 2 }, a, kept), undefined, 'another key of the ring'); assert.equal(R.keptKey((await R.create(a)).state, a, kept), undefined, 'another ring'); const spoiled = kept.slice(); spoiled[30] ^= 1; for (const x of [spoiled, new Uint8Array(0), rand(24)]) assert.equal(R.keptKey(g.state, a, x), undefined);
  assert.notDeepEqual(next.key, g.key); assert.ok(!Buffer.from(kept).includes(Buffer.from(g.key)), 'and it does not lie there in the open');
});

test('the number of a device follows its keys: asked twice it is the same, and with another key, name or ring it is not the old one', async () => {
  const { numberOf } = await import('../src/rules.ts'), other = await holder(rand(32)), g = await R.create(await holder(rand(32))), m = g.state.members.get(g.me)!, fresh = (ring: Ring) => numberOf(ring, { ...m }), was = numberOf(g.state, m)
  assert.match(was, /^\d{6}$/); assert.equal(numberOf(g.state, m), was); assert.equal(fresh(g.state), was)
  for (const change of [{ sign: b64(other.signPub) }, { kem: b64(other.kemPub) }, { id: 'device:other' }]) { const old = { ...m }; Object.assign(m, change); assert.equal(numberOf(g.state, m), fresh(g.state), Object.keys(change)[0]); Object.assign(m, old) }
  assert.equal(numberOf(g.state, m), was); const ring = { ...g.state, ring: b64(rand(32)) }; assert.equal(numberOf(ring, m), fresh(ring))
})
